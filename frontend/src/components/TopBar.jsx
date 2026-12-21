// The bar at the top of a room: room code, invite link, people, language, Run and Leave.

import { useState } from "react";
import { Check, ChevronDown, Copy, LoaderCircle, LogOut, Play } from "lucide-react";
import Avatars from "./Avatars.jsx";
import Logo from "./Logo.jsx";
import { copyToClipboard } from "../clipboard.js";
import languages from "../languages.js";
import "./TopBar.css";

// Shows the right shortcut on the Run button: ⌘↵ on a Mac, Ctrl ↵ elsewhere.
const RUN_SHORTCUT = navigator.userAgent.includes("Mac") ? "⌘↵" : "Ctrl ↵";

export default function TopBar({ roomId, users, myId, language, onLanguageChange, isRunning, onRun, onLeave }) {
  const [copied, setCopied] = useState(false);

  async function copyInviteLink() {
    const inviteLink = `${window.location.origin}/room/${roomId}`;
    const copiedOk = await copyToClipboard(inviteLink);

    if (copiedOk) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      // The browser blocked copying: show the link so it can be copied by hand.
      window.prompt("Copy this invite link:", inviteLink);
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-group">
        <Logo />
        <span className="topbar-divider" aria-hidden="true" />
        <span className="topbar-room-id">{roomId}</span>
        <button type="button" className="button button-secondary button-small" onClick={copyInviteLink}>
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? "Copied!" : "Copy invite link"}
        </button>
      </div>

      <div className="topbar-group">
        <Avatars users={users} myId={myId} />

        <label htmlFor="language" className="visually-hidden">
          Language
        </label>
        {/* The browser's own arrow is hidden in CSS; this icon replaces it. */}
        <div className="topbar-select-wrap">
          <select
            id="language"
            className="topbar-select"
            value={language}
            onChange={(event) => onLanguageChange(event.target.value)}
          >
            {languages.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="topbar-select-arrow" size={16} aria-hidden="true" />
        </div>

        <button type="button" className="button button-primary button-small" onClick={onRun} disabled={isRunning}>
          {isRunning ? (
            <LoaderCircle className="spin" size={14} aria-hidden="true" />
          ) : (
            <Play size={14} fill="currentColor" aria-hidden="true" />
          )}
          {isRunning ? "Running" : "Run"}
          {!isRunning && <span className="topbar-shortcut">{RUN_SHORTCUT}</span>}
        </button>

        <button
          type="button"
          className="button button-secondary button-small topbar-leave"
          onClick={onLeave}
          aria-label="Leave room"
          title="Leave room"
        >
          <LogOut size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
