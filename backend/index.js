// Starts the server: a few HTTP routes (Express), real-time events (Socket.IO),
// and the built React app, so the whole site runs from this one server.

import express from "express";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import config from "./config.js";
import { allowRoomCreation } from "./rateLimit.js";
import { createRoom, getRoom, getUsers } from "./rooms.js";
import { registerSocketHandlers } from "./socketHandlers.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// On Render, every request passes through 3 proxies before reaching us
// (Cloudflare, Render's load balancer, and a local proxy). Each one adds the address
// it got the request from to the X-Forwarded-For header. This setting tells Express
// to skip those 3 and use the visitor's real address as req.ip. Locally, with no
// proxies, req.ip is simply the caller's address.
app.set("trust proxy", 3);

// The built frontend (created by `npm run build` in frontend/).
const FRONTEND_DIR = path.join(import.meta.dirname, "../frontend/dist");

// Lets the host (and us) check that the server is up.
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Creates a new room and returns its id. People then join it over Socket.IO.
app.post("/api/rooms", (req, res) => {
  if (!allowRoomCreation(req.ip)) {
    res.status(429).json({ error: "You have created too many rooms. Please wait a few minutes." });
    return;
  }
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

// Any other /api address does not exist: answer in JSON, not with the web page.
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found." });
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
