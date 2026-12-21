// The home page: create a room, or join one with a code or invite link.
// Your name is asked on the next screen (JoinPage), right before you enter the room.

import { useState } from "react";
import { useNavigate } from "react-router";
import { Link2, Play, Plus, Users } from "lucide-react";
import Logo from "../components/Logo.jsx";
import { createRoom, getRoomInfo } from "../server.js";
import "./HomePage.css";

// Accepts a room code ("k7x-92p") or a whole invite link ("http://…/room/k7x-92p").
function readRoomId(text) {
  const afterRoom = text.trim().split("/room/").pop();
  return afterRoom.split(/[/?#]/)[0].toLowerCase();
}

export default function HomePage() {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  async function handleCreate() {
    setIsBusy(true);
    setError("");
    try {
      const roomId = await createRoom();
      // isNewRoom lets the next screen say "Your room is ready" instead of "You're invited".
      navigate(`/room/${roomId}`, { state: { isNewRoom: true } });
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsBusy(false);
    }
  }

  async function handleJoin(event) {
    event.preventDefault();
    const roomId = readRoomId(roomCode);
    if (roomId === "") {
      setError("Enter a room code or invite link.");
      return;
    }

    setIsBusy(true);
    setError("");
    try {
      const room = await getRoomInfo(roomId);
      if (room) {
        navigate(`/room/${roomId}`);
        return;
      }
      setError("That room does not exist or has ended.");
    } catch {
      setError("Could not reach the server. Please try again.");
    }
    setIsBusy(false);
  }

  return (
    <div className="centered-page">
      <header className="page-header">
        <Logo />
      </header>

      <main className="page-main">
        <div className="home-hero">
          <h1 className="home-title">Coding interviews, together in one editor.</h1>
          <p className="home-subtitle">
            Write and run code with your candidate in real time. Share a link to start — no sign-up needed.
          </p>
        </div>

        <div className="card">
          <button type="button" className="button button-primary" onClick={handleCreate} disabled={isBusy}>
            <Plus size={18} aria-hidden="true" />
            Create a room
          </button>

          <div className="home-divider">or join one</div>

          <form className="home-join" onSubmit={handleJoin}>
            <label htmlFor="room-code" className="visually-hidden">
              Room code or invite link
            </label>
            <input
              id="room-code"
              className="input home-code-input"
              placeholder="Room code or link"
              autoComplete="off"
              value={roomCode}
              onChange={(event) => setRoomCode(event.target.value)}
            />
            <button type="submit" className="button button-secondary" disabled={isBusy}>
              Join
            </button>
          </form>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <ul className="home-features">
          <li>
            <Users size={16} aria-hidden="true" /> Live editing with your team
          </li>
          <li>
            <Play size={16} aria-hidden="true" /> Run Python, JavaScript, C++, C and Java
          </li>
          <li>
            <Link2 size={16} aria-hidden="true" /> Invite anyone with a link
          </li>
        </ul>
      </main>
    </div>
  );
}
