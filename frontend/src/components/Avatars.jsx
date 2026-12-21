// Overlapping coloured circles with each person's first letter. Hover a circle to see the name.

import "./Avatars.css";

const MAX_SHOWN = 5;

export default function Avatars({ users, myId, size = "small" }) {
  const shown = users.slice(0, MAX_SHOWN);
  const hiddenCount = users.length - shown.length;
  const names = users.map((user) => user.name).join(", ");

  return (
    <div className={`avatars avatars-${size}`}>
      <span className="visually-hidden">In this room: {names}</span>
      {shown.map((user) => (
        <span
          key={user.id ?? user.name}
          className="avatar"
          style={{ background: user.color }}
          title={user.id === myId ? `${user.name} (you)` : user.name}
          aria-hidden="true"
        >
          {user.name[0].toUpperCase()}
        </span>
      ))}
      {hiddenCount > 0 && (
        <span className="avatar avatar-more" aria-hidden="true">
          +{hiddenCount}
        </span>
      )}
    </div>
  );
}
