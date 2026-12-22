// Everything that happens over Socket.IO.
//
// Browser -> server:
//   join { roomId, userName }   leaveRoom   typing
//   codeChange update   languageChange { language }   runCode { input }
//
// Server -> browser:
//   roomState { roomId, codeState, language, users }   sent to you when you join
//   joinError message                                  the join failed
//   usersChanged users                                 someone joined or left
//   codeUpdate update   languageUpdate { language, codeState }   userTyping name
//   codeRunning name   codeResult { status, output, error }   sent to the whole room
//   runError message                                   your Run click was refused (only you get it)
//
// "update" and "codeState" are Yjs updates: binary data describing changes to the code
// (see rooms.js). codeState holds the whole code; update holds one change.
//
// Each connection remembers its room and name in socket.data, which Socket.IO keeps
// separately for every connected user. Handlers read the room from socket.data, never
// from the message, so nobody can send into a room they have not joined.
//
// Handlers read their data as `data ?? {}` because a client can send a message with
// no data (or null), and reading a field of undefined would crash the server.

import { isSupportedLanguage } from "./languages.js";
import { runCode } from "./runCode.js";
import {
  MAX_USERS_PER_ROOM,
  getRoom,
  addUser,
  removeUser,
  getUsers,
  changeLanguage,
  getCode,
  getCodeState,
  applyCodeUpdate,
  trimCode,
} from "./rooms.js";

const MAX_NAME_LENGTH = 30;
const MAX_CODE_LENGTH = 50000;
const MAX_INPUT_LENGTH = 10000;
// One change is usually a few bytes. Catching up after being offline sends the whole code.
const MAX_UPDATE_BYTES = 200000;

// The Socket.IO server, set once by registerSocketHandlers.
let io;

export function registerSocketHandlers(socketServer) {
  io = socketServer;
  io.on("connection", handleConnection);
}

function handleConnection(socket) {
  socket.on("join", (data) => handleJoin(socket, data));
  socket.on("leaveRoom", () => leaveCurrentRoom(socket));
  socket.on("codeChange", (data) => handleCodeChange(socket, data));
  socket.on("typing", () => handleTyping(socket));
  socket.on("languageChange", (data) => handleLanguageChange(socket, data));
  socket.on("runCode", (data) => handleRunCode(socket, data));
  socket.on("disconnect", () => leaveCurrentRoom(socket));
}

// The room this socket is in, or undefined if it has not joined one.
function currentRoom(socket) {
  return getRoom(socket.data.roomId);
}

// ---------- Joining and leaving ----------

function handleJoin(socket, data) {
  const { roomId, userName } = data ?? {};
  const name = typeof userName === "string" ? userName.trim() : "";

  if (name === "" || name.length > MAX_NAME_LENGTH) {
    socket.emit("joinError", `Please enter a name of 1 to ${MAX_NAME_LENGTH} characters.`);
    return;
  }

  const room = getRoom(roomId);
  if (!room) {
    socket.emit("joinError", "This room does not exist or has ended.");
    return;
  }
  if (room.users.size >= MAX_USERS_PER_ROOM) {
    socket.emit("joinError", "This room is full.");
    return;
  }

  // A user can only be in one room, so leave the old one first.
  leaveCurrentRoom(socket);

  addUser(room, socket.id, name);
  socket.data.roomId = room.id;
  socket.data.userName = name;
  socket.join(room.id);

  // The new user gets everything needed to show the room as it is right now.
  socket.emit("roomState", {
    roomId: room.id,
    codeState: getCodeState(room),
    language: room.language,
    users: getUsers(room),
  });
  socket.to(room.id).emit("usersChanged", getUsers(room));
}

function leaveCurrentRoom(socket) {
  const room = currentRoom(socket);
  if (!room) return;

  removeUser(room, socket.id);
  socket.leave(room.id);
  socket.to(room.id).emit("usersChanged", getUsers(room));

  socket.data.roomId = null;
  socket.data.userName = null;
}

// ---------- Editing ----------

function handleCodeChange(socket, update) {
  const room = currentRoom(socket);
  // Socket.IO delivers binary data as a Buffer, which is a kind of Uint8Array.
  if (!room || !(update instanceof Uint8Array) || update.length > MAX_UPDATE_BYTES) return;

  // The server keeps its own copy of the code, so people who join later get it.
  try {
    applyCodeUpdate(room, update);
  } catch {
    return; // not a valid Yjs update: ignore it
  }

  // The code may not grow past the limit, or one person could fill the server's memory.
  // If it did, cut it back and send everyone (the sender too) the corrected code.
  if (trimCode(room, MAX_CODE_LENGTH)) {
    io.to(room.id).emit("codeUpdate", getCodeState(room));
    return;
  }

  // socket.to() sends to everyone in the room except the sender.
  socket.to(room.id).emit("codeUpdate", update);
}

function handleTyping(socket) {
  const room = currentRoom(socket);
  if (!room) return;

  socket.to(room.id).emit("userTyping", socket.data.userName);
}

function handleLanguageChange(socket, data) {
  const { language } = data ?? {};
  const room = currentRoom(socket);
  if (!room || !isSupportedLanguage(language)) return;

  changeLanguage(room, language);
  // The code is sent too, because changing language can swap in new starter code.
  io.to(room.id).emit("languageUpdate", { language: room.language, codeState: getCodeState(room) });
}

// ---------- Running code ----------

async function handleRunCode(socket, data) {
  const { input = "" } = data ?? {};
  const room = currentRoom(socket);

  const problem = findRunProblem(room, input);
  if (problem) {
    // Only the person who clicked Run needs to see this.
    socket.emit("runError", problem);
    return;
  }

  // Lock the room so only one run happens at a time.
  room.isRunning = true;
  io.to(room.id).emit("codeRunning", socket.data.userName);

  try {
    // Run the room's code, so the result always matches what everyone sees.
    const result = await runCode(room.language, getCode(room), input);
    io.to(room.id).emit("codeResult", result);
  } catch (error) {
    // The execution service failed (not the user's code).
    // Without this catch, a failed request would crash the whole server.
    console.error("Code execution failed:", error.message);
    io.to(room.id).emit("codeResult", {
      status: "error",
      output: "",
      error: "Could not run the code right now. Please try again.",
    });
  } finally {
    // Always unlock the room, even if the run failed.
    room.isRunning = false;
  }
}

// Returns a message saying why the code cannot run, or null if it can.
function findRunProblem(room, input) {
  if (!room) return "Join a room before running code.";
  if (room.isRunning) return "Code is already running in this room.";
  if (typeof input !== "string") return "Invalid request.";
  if (input.length > MAX_INPUT_LENGTH) return "Input is too long.";
  return null;
}
