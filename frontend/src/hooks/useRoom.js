// All the live data for one room, kept in sync with the server over Socket.IO.
// This is the only place that listens to the socket: pages and components
// just use what this hook returns.

import { useEffect, useRef, useState } from "react";
import { socket } from "../server.js";

// How long "Alice is typing…" stays after her last keystroke.
const TYPING_MESSAGE_MS = 2000;

export function useRoom(roomId, userName) {
  const [status, setStatus] = useState("joining"); // "joining", "joined" or "error"
  const [joinError, setJoinError] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [users, setUsers] = useState([]);
  const [code, setCode] = useState("");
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
      setCode(room.code);
      setLanguage(room.language);
      setUsers(room.users);
      setStatus("joined");
    }

    function handleJoinError(message) {
      setJoinError(message);
      setStatus("error");
    }

    function handleLanguageUpdate(update) {
      setLanguage(update.language);
      setCode(update.code);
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
    socket.on("codeUpdate", setCode);
    socket.on("languageUpdate", handleLanguageUpdate);
    socket.on("userTyping", handleUserTyping);
    socket.on("codeRunning", handleCodeRunning);
    socket.on("codeResult", handleCodeResult);
    socket.on("runError", setRunError);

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
      socket.off("codeUpdate", setCode);
      socket.off("languageUpdate", handleLanguageUpdate);
      socket.off("userTyping", handleUserTyping);
      socket.off("codeRunning", handleCodeRunning);
      socket.off("codeResult", handleCodeResult);
      socket.off("runError", setRunError);
      clearTimeout(typingTimer.current);
    };
  }, [roomId, userName]);

  // ---------- Actions the page can call ----------

  function updateCode(newCode) {
    setCode(newCode);
    socket.emit("codeChange", { code: newCode });
    socket.emit("typing");
  }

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
    code,
    language,
    typingUser,
    isRunning,
    runBy,
    result,
    runError,
    updateCode,
    changeLanguage,
    runCode,
  };
}
