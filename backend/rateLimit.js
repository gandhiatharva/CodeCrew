// Limits how many rooms one visitor can create, so nobody can fill the server
// with rooms (it holds at most 500) and lock everyone else out.
// Visitors are told apart by their IP address.

const MAX_ROOMS_PER_VISITOR = 10;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

// IP address -> how many rooms it created in the current 10 minutes.
const roomsCreated = new Map();

// Every 10 minutes, everyone starts again from zero.
setInterval(() => roomsCreated.clear(), WINDOW_MS);

// Returns true (and counts it) if this IP may create another room.
export function allowRoomCreation(ip) {
  const count = roomsCreated.get(ip) ?? 0;
  if (count >= MAX_ROOMS_PER_VISITOR) return false;

  roomsCreated.set(ip, count + 1);
  return true;
}
