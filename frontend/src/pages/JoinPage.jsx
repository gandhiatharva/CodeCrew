// The one place that asks for your name, right before entering a room.
// Shown after creating a room, joining with a code, or opening an invite link.

import { useEffect, useState } from "react";
import Avatars from "../components/Avatars.jsx";
import Logo from "../components/Logo.jsx";
import MessageCard from "../components/MessageCard.jsx";
import { getRoomInfo } from "../server.js";
import { getSavedName } from "../savedName.js";
import "./JoinPage.css";

// "Alice is already here.", "Alice and Rahul are already here.", …
function describeUsers(users) {
  const names = users.map((user) => user.name);
  if (names.length === 0) return "Nobody is here yet — you'll be the first.";
  if (names.length === 1) return `${names[0]} is already here.`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are already here.`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more are already here.`;
}

export default function JoinPage({ roomId, isNewRoom, onJoin }) {
  const [room, setRoom] = useState(undefined); // undefined while loading, null if the room does not exist
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState(getSavedName);
  const [nameError, setNameError] = useState("");

  // Look the room up once, when the page opens.
  useEffect(() => {
    let isCurrent = true; // false once this page is gone, so a late answer is ignored
    getRoomInfo(roomId)
      .then((info) => {
        if (isCurrent) setRoom(info);
      })
      .catch(() => {
        if (isCurrent) setLoadError("Could not reach the server. Please try again in a moment.");
      });
    return () => {
      isCurrent = false;
    };
  }, [roomId]);

  function handleSubmit(event) {
    event.preventDefault();
    if (name.trim() === "") {
      setNameError("Please enter your name.");
      return;
    }
    onJoin(name.trim());
  }

  if (loadError) return <MessageCard title="Something went wrong" message={loadError} />;
  if (room === undefined) return <MessageCard title="Loading room…" isLoading />;
  if (room === null) return <MessageCard title="Room not found" message="This room does not exist or has ended." />;

  return (
    <div className="centered-page">
      <header className="page-header">
        <Logo />
      </header>

      <main className="page-main">
        <form className="card" onSubmit={handleSubmit}>
          <div className="join-invite">
            {room.users.length > 0 && <Avatars users={room.users} size="large" />}
            <h1 className="join-title">{isNewRoom ? "Your room is ready" : "You're invited to a coding room"}</h1>
            <p className="join-text">
              {isNewRoom ? "Enter your name to go in. Then share the invite link." : describeUsers(room.users)}
            </p>
            <span className="join-room-id">
              <span className="join-room-dot" aria-hidden="true" />
              {roomId}
            </span>
          </div>

          <div className="field">
            <label htmlFor="join-name" className="label">
              Your name
            </label>
            <input
              id="join-name"
              className="input"
              placeholder="e.g. Atharva"
              maxLength={30}
              autoComplete="name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {nameError && (
              <p className="form-error" role="alert">
                {nameError}
              </p>
            )}
          </div>

          <button type="submit" className="button button-primary">
            {isNewRoom ? "Enter room" : "Join room"}
          </button>
        </form>
      </main>
    </div>
  );
}
