// Starts the server: a few HTTP routes (Express), real-time events (Socket.IO),
// and the built React app, so the whole site runs from this one server.

import express from "express";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import config from "./config.js";
import { createRoom, getRoom, getUsers } from "./rooms.js";
import { registerSocketHandlers } from "./socketHandlers.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// The built frontend (created by `npm run build` in frontend/).
const FRONTEND_DIR = path.join(import.meta.dirname, "../frontend/dist");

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

// TEMPORARY: shows what the server sees about the caller's address, to choose the
// "trust proxy" setting on Render. Removed in the next commit.
app.get("/api/my-ip", (req, res) => {
  res.json({
    socketAddress: req.socket.remoteAddress,
    forwardedFor: req.headers["x-forwarded-for"] ?? null,
    cfConnectingIp: req.headers["cf-connecting-ip"] ?? null,
    trueClientIp: req.headers["true-client-ip"] ?? null,
  });
});

// Serves the frontend's files (JavaScript, CSS, favicon).
app.use(express.static(FRONTEND_DIR));

// Every other address, like /room/k7x-92p, gets the React app, which shows the right page.
app.get("/{*path}", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

registerSocketHandlers(io);

server.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
