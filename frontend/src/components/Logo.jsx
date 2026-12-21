// The CodeCrew logo: an indigo square with code brackets, and the name. Links to the home page.

import { Link } from "react-router";

export default function Logo() {
  return (
    <Link to="/" className="logo">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="var(--accent)" />
        <path
          d="M11 9l-4 5 4 5M17 9l4 5-4 5"
          stroke="var(--bg-panel)"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="logo-text">CodeCrew</span>
    </Link>
  );
}
