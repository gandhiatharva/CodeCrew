// Starts the server: a few HTTP routes (Express) and real-time events (Socket.IO).

import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import config from "./config.js";
import { createRoom, getRoom, getUsers } from "./rooms.js";
import { registerSocketHandlers } from "./socketHandlers.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: config.clientUrl },
});

// Only our frontend may call these routes from a browser.
app.use(cors({ origin: config.clientUrl }));

// Lets the host (and us) check that the server is up.
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Creates a new room and returns its id. People then join it over Socket.IO.
app.post("/api/rooms", (req, res) => {
  const room = createRoom();
  if (!room) {
    res.status(503).json({ error: "Too many rooms are open right now. Please try again later." });
    return;
  }
  res.status(201).json({ roomId: room.id });
});

// Who is in a room, for the join page ("Alice and Rahul are already here").
app.get("/api/rooms/:roomId", (req, res) => {
  const room = getRoom(req.params.roomId);
  if (!room) {
    res.status(404).json({ error: "This room does not exist or has ended." });
    return;
  }
  const users = getUsers(room).map((user) => ({ name: user.name, color: user.color }));
  res.json({ roomId: room.id, users });
});

registerSocketHandlers(io);

server.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
