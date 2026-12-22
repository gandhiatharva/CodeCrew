// All the live data for one room, kept in sync with the server over Socket.IO.
// This is the only place that listens to the socket: pages and components
// just use what this hook returns.

import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { socket } from "../server.js";

// How long "Alice is typing…" stays after her last keystroke.
const TYPING_MESSAGE_MS = 2000;

// Marks changes that came from the server, so we don't send them back to it.
const FROM_SERVER = "server";

// Applies code changes the server sent. Socket.IO gives binary data as an ArrayBuffer.
function applyServerUpdate(doc, update) {
  Y.applyUpdate(doc, new Uint8Array(update), FROM_SERVER);
}

export function useRoom(roomId, userName) {
  const [status, setStatus] = useState("joining"); // "joining", "joined" or "error"
  const [joinError, setJoinError] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [users, setUsers] = useState([]);
  // Our copy of the room's code, as a Yjs document (see backend/rooms.js).
  // useState keeps the same document for as long as we are in this room.
  const [doc] = useState(() => new Y.Doc());
  const [language, setLanguage] = useState("python");
  const [typingUser, setTypingUser] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [runBy, setRunBy] = useState(""); // who started the current or last run
  const [result, setResult] = useState(null); // the last run's { status, output, error }
  const [runError, setRunError] = useState(""); // why my Run click was refused
  const typingTimer = useRef(null);

  // Join the room, listen for updates, and clean everything up when leaving the page.
  useEffect(() => {
    function join() {
      socket.emit("join", { roomId, userName });
    }

    // After a reconnect the server sees a brand-new connection, so join again.
    function handleConnect() {
      setIsConnected(true);
      join();
    }

    function handleDisconnect() {
      setIsConnected(false);
    }

    function handleRoomState(room) {
      applyServerUpdate(doc, room.codeState);
      // After a reconnect, send everything we have, so edits made while offline reach the server.
      socket.emit("codeChange", Y.encodeStateAsUpdate(doc));
      setLanguage(room.language);
      setUsers(room.users);
      setStatus("joined");
    }

    function handleJoinError(message) {
      setJoinError(message);
      setStatus("error");
    }

    function handleCodeUpdate(update) {
      applyServerUpdate(doc, update);
    }

    function handleLanguageUpdate(update) {
      setLanguage(update.language);
      applyServerUpdate(doc, update.codeState);
    }

    // Our own edits (typed in the editor) go to the server, which passes them on.
    function handleDocUpdate(update, origin) {
      if (origin === FROM_SERVER) return;
      socket.emit("codeChange", update);
      socket.emit("typing");
    }

    function handleUserTyping(name) {
      setTypingUser(name);
      // Restart the timer on every keystroke, so the message hides 2 s after the last one.
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTypingUser(""), TYPING_MESSAGE_MS);
    }

    function handleCodeRunning(name) {
      setIsRunning(true);
      setRunBy(name);
      setResult(null);
      setRunError("");
    }

    function handleCodeResult(newResult) {
      setIsRunning(false);
      setResult(newResult);
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("roomState", handleRoomState);
    socket.on("joinError", handleJoinError);
    socket.on("usersChanged", setUsers);
    socket.on("codeUpdate", handleCodeUpdate);
    socket.on("languageUpdate", handleLanguageUpdate);
    socket.on("userTyping", handleUserTyping);
    socket.on("codeRunning", handleCodeRunning);
    socket.on("codeResult", handleCodeResult);
    socket.on("runError", setRunError);
    doc.on("update", handleDocUpdate);

    // If the socket connected before we started listening, "connect" will not fire again,
    // so do what handleConnect does now: mark us connected and join.
    if (socket.connected) handleConnect();

    return () => {
      socket.emit("leaveRoom");
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("roomState", handleRoomState);
      socket.off("joinError", handleJoinError);
      socket.off("usersChanged", setUsers);
      socket.off("codeUpdate", handleCodeUpdate);
      socket.off("languageUpdate", handleLanguageUpdate);
      socket.off("userTyping", handleUserTyping);
      socket.off("codeRunning", handleCodeRunning);
      socket.off("codeResult", handleCodeResult);
      socket.off("runError", setRunError);
      doc.off("update", handleDocUpdate);
      clearTimeout(typingTimer.current);
    };
  }, [roomId, userName, doc]);

  // ---------- Actions the page can call ----------

  // The server sends the new language back to everyone (us included), with the code.
  function changeLanguage(newLanguage) {
    socket.emit("languageChange", { language: newLanguage });
  }

  function runCode(input) {
    setRunError("");
    socket.emit("runCode", { input });
  }

  return {
    myId: socket.id, // to mark "you" in the list of users
    status,
    joinError,
    isConnected,
    users,
    sharedCode: doc.getText("code"), // the text everyone edits; the editor syncs with it
    language,
    typingUser,
    isRunning,
    runBy,
    result,
    runError,
    changeLanguage,
    runCode,
  };
}
