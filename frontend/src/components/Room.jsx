// A room once you have joined: top bar, code editor, and the input/output panel.
// All live data comes from useRoom; this component only lays it out.

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import CodeEditor from "./CodeEditor.jsx";
import MessageCard from "./MessageCard.jsx";
import OutputPanel from "./OutputPanel.jsx";
import TopBar from "./TopBar.jsx";
import { useRoom } from "../hooks/useRoom.js";
import { getLanguage } from "../languages.js";
import "./Room.css";

export default function Room({ roomId, userName }) {
  const room = useRoom(roomId, userName);
  const navigate = useNavigate();
  const [input, setInput] = useState(""); // each person's own stdin, not shared

  function handleRun() {
    if (!room.isRunning) room.runCode(input);
  }

  // Cmd/Ctrl + Enter runs the code, wherever the cursor is.
  // Listening in the "capture" phase lets us catch it before the editor,
  // which would otherwise also insert a new line.
  // No dependency list: the listener is re-added after every render, so it always uses the latest input.
  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        handleRun();
      }
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  });

  if (room.status === "error") return <MessageCard title="Could not join the room" message={room.joinError} />;
  if (room.status === "joining") return <MessageCard title="Joining room…" isLoading />;

  const language = getLanguage(room.language);

  return (
    <div className="room">
      <TopBar
        roomId={roomId}
        users={room.users}
        myId={room.myId}
        language={room.language}
        onLanguageChange={room.changeLanguage}
        isRunning={room.isRunning}
        onRun={handleRun}
        onLeave={() => navigate("/")}
      />

      <div className="room-body">
        <section className="room-editor" aria-label="Code editor">
          <div className="room-tabs">
            <span className="room-tab">{language.fileName}</span>
          </div>

          <div className="room-editor-area">
            <CodeEditor code={room.code} language={room.language} onChange={room.updateCode} />
          </div>

          <footer className="room-statusbar">
            <span>{room.typingUser && `${room.typingUser} is typing…`}</span>
            <span className="room-connection">
              <span className={room.isConnected ? "room-dot" : "room-dot room-dot-offline"} aria-hidden="true" />
              {room.isConnected ? "Connected" : "Reconnecting…"} · {language.label}
            </span>
          </footer>
        </section>

        <OutputPanel
          input={input}
          onInputChange={setInput}
          isRunning={room.isRunning}
          runBy={room.runBy}
          result={room.result}
          runError={room.runError}
        />
      </div>
    </div>
  );
}
