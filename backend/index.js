import express from "express";
import http from "http";
import { Server } from "socket.io";
import config from "./config.js";
import { isSupportedLanguage } from "./languages.js";
import { runCode } from "./runCode.js";
import { addUser, removeUser, getUsers } from "./rooms.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: config.clientUrl },
});

// Lets the host (and us) check that the server is up.
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// ---------- Socket event handlers ----------
// Each connection remembers its own room and name in socket.data,
// which Socket.IO keeps separately for every connected user.
// Handlers read the room from socket.data, never from the message,
// so nobody can send into a room they have not joined.
//
// Handlers read their data as `data ?? {}` because a client can send a message
// with no data (or null), and reading a field of undefined would crash the server.

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
}

function leaveCurrentRoom(socket) {
  const { roomId, userName } = socket.data;
  if (!roomId) return;

  removeUser(roomId, userName);
  socket.leave(roomId);
  io.to(roomId).emit("userJoined", getUsers(roomId));

  socket.data.roomId = null;
  socket.data.userName = null;
}

function handleJoin(socket, data) {
  const { roomId, userName } = data ?? {};
  if (!isNonEmptyString(roomId) || !isNonEmptyString(userName)) return;

  // A user can only be in one room, so leave the old one first.
  leaveCurrentRoom(socket);

  socket.data.roomId = roomId;
  socket.data.userName = userName;
  socket.join(roomId);
  addUser(roomId, userName);

  io.to(roomId).emit("userJoined", getUsers(roomId));
}

function handleCodeChange(socket, data) {
  const { code } = data ?? {};
  const { roomId } = socket.data;
  if (!roomId || typeof code !== "string") return;

  // socket.to() sends to everyone in the room except the sender.
  socket.to(roomId).emit("codeUpdate", code);
}

function handleTyping(socket) {
  const { roomId, userName } = socket.data;
  if (!roomId) return;

  socket.to(roomId).emit("userTyping", userName);
}

function handleLanguageChange(socket, data) {
  const { language } = data ?? {};
  const { roomId } = socket.data;
  if (!roomId || !isSupportedLanguage(language)) return;

  io.to(roomId).emit("languageUpdate", language);
}

// ---------- Running code ----------

const MAX_CODE_LENGTH = 50000;
const MAX_INPUT_LENGTH = 10000;

// Rooms with a run in progress. Only one run per room at a time,
// so nobody can spam the Run button or flood the execution service.
const roomsRunningCode = new Set();

// Returns an error message if the request is invalid, otherwise null.
function validateRunRequest(roomId, { language, code, input }) {
  if (!roomId) return "Join a room before running code.";
  if (roomsRunningCode.has(roomId)) return "Code is already running in this room.";
  if (!isSupportedLanguage(language)) return `Unsupported language: ${language}`;
  if (typeof code !== "string" || typeof input !== "string") return "Invalid request.";
  if (code.length > MAX_CODE_LENGTH) return "Code is too long.";
  if (input.length > MAX_INPUT_LENGTH) return "Input is too long.";
  return null;
}

async function handleRunCode(socket, data) {
  const request = data ?? {};
  const { roomId, userName } = socket.data;

  const problem = validateRunRequest(roomId, request);
  if (problem) {
    // Only the person who clicked Run needs to see this.
    socket.emit("codeResult", { error: problem });
    return;
  }

  roomsRunningCode.add(roomId);
  io.to(roomId).emit("codeRunning", userName);

  try {
    const result = await runCode(request.language, request.code, request.input);
    io.to(roomId).emit("codeResult", result);
  } catch (error) {
    // The execution service failed (not the user's code).
    // Without this catch, a failed request would crash the whole server.
    console.error("Code execution failed:", error.message);
    io.to(roomId).emit("codeResult", { error: "Could not run the code right now. Please try again." });
  } finally {
    // Always unlock the room, even if the run failed.
    roomsRunningCode.delete(roomId);
  }
}

function handleConnection(socket) {
  console.log("User connected:", socket.id);

  socket.on("join", (data) => handleJoin(socket, data));
  socket.on("codeChange", (data) => handleCodeChange(socket, data));
  socket.on("typing", () => handleTyping(socket));
  socket.on("languageChange", (data) => handleLanguageChange(socket, data));
  socket.on("runCode", (data) => handleRunCode(socket, data));
  socket.on("leaveRoom", () => leaveCurrentRoom(socket));
  socket.on("disconnect", () => {
    leaveCurrentRoom(socket);
    console.log("User disconnected:", socket.id);
  });
}

io.on("connection", handleConnection);

server.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
