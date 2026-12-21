// A full page with one small card, for "Loading…" and error messages.

import { Link } from "react-router";
import { LoaderCircle } from "lucide-react";
import Logo from "./Logo.jsx";

export default function MessageCard({ title, message, isLoading = false }) {
  return (
    <div className="centered-page">
      <header className="page-header">
        <Logo />
      </header>
      <main className="page-main">
        <div className="card message-card">
          {isLoading && <LoaderCircle className="spin" size={24} color="var(--text-muted)" aria-hidden="true" />}
          <h1 className="message-title">{title}</h1>
          {message && <p className="message-text">{message}</p>}
          {!isLoading && (
            <Link to="/" className="button button-secondary">
              Back to home
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
