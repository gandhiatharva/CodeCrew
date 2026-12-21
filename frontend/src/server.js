// Everything that talks to the backend: the Socket.IO connection and two HTTP calls.

import { io } from "socket.io-client";

// Set VITE_SERVER_URL in frontend/.env; defaults to the local backend.
const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:4000";

// One connection for the whole app. It reconnects by itself if the network drops.
export const socket = io(SERVER_URL);

// Creates a room and returns its id, e.g. "k7x-92p".
export async function createRoom() {
  const response = await fetch(`${SERVER_URL}/api/rooms`, { method: "POST" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data.roomId;
}

// Returns { roomId, users } for a room, or null if the room does not exist.
export async function getRoomInfo(roomId) {
  const response = await fetch(`${SERVER_URL}/api/rooms/${encodeURIComponent(roomId)}`);
  if (response.status === 404) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
