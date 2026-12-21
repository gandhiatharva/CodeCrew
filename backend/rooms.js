// Keeps track of which users are in which room.
// Stored in memory: roomId -> Set of user names.
// (Step 2 replaces this with a proper room object.)

const rooms = new Map();

export function addUser(roomId, userName) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Set());
  }
  rooms.get(roomId).add(userName);
}

export function removeUser(roomId, userName) {
  rooms.get(roomId)?.delete(userName);
}

export function getUsers(roomId) {
  return Array.from(rooms.get(roomId) ?? []);
}
