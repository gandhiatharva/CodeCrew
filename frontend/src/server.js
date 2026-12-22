// Everything that talks to the backend: the Socket.IO connection and two HTTP calls.
// They all go to the same address the page came from. When hosted, one server serves
// both; in development, Vite forwards them to the backend (see vite.config.js).

import { io } from "socket.io-client";

// One connection for the whole app. It reconnects by itself if the network drops.
export const socket = io();

// Creates a room and returns its id, e.g. "k7x-92p".
// If it fails, the error's message says why, in words we can show the user.
export async function createRoom() {
  let response, data;
  try {
    response = await fetch("/api/rooms", { method: "POST" });
    data = await response.json();
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }
  // The server said no, and its message explains why (for example, too many rooms).
  if (!response.ok) throw new Error(data.error);
  return data.roomId;
}

// Returns { roomId, users } for a room, or null if the room does not exist.
export async function getRoomInfo(roomId) {
  const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`);
  if (response.status === 404) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
