// All room data, kept in memory.
//
// rooms: roomId -> {
//   id, language,
//   doc: the room's code, as a Yjs document (see "The shared code" below),
//   users: Map of socketId -> { id, name, color },
//   isRunning: true while code is being run (one run per room at a time),
//   deleteTimer: set while the room is empty and waiting to be deleted
// }

import { randomInt } from "crypto";
import * as Y from "yjs";
import languages, { DEFAULT_LANGUAGE } from "./languages.js";

const MAX_ROOMS = 500;
export const MAX_USERS_PER_ROOM = 10;

// An empty room is kept for a while, so refreshing the page does not end it.
const EMPTY_ROOM_LIFETIME_MS = 5 * 60 * 1000;

// Room ids look like "k7x-92p". Letters and digits that are easy to confuse (0/o, 1/l/i) are left out.
const ID_CHARACTERS = "abcdefghjkmnpqrstuvwxyz23456789";

// Each user in a room gets the first colour no one else in the room is using.
const USER_COLORS = ["#fbbf24", "#60a5fa", "#f472b6", "#2dd4bf", "#fb923c", "#a3e635"];

const rooms = new Map();

function randomText(length) {
  let text = "";
  for (let i = 0; i < length; i++) {
    text += ID_CHARACTERS[randomInt(ID_CHARACTERS.length)];
  }
  return text;
}

function createRoomId() {
  let id;
  do {
    id = `${randomText(3)}-${randomText(3)}`;
  } while (rooms.has(id));
  return id;
}

function pickColor(room) {
  const usedColors = Array.from(room.users.values(), (user) => user.color);
  const freeColor = USER_COLORS.find((color) => !usedColors.includes(color));
  // More users than colours: start reusing them.
  return freeColor ?? USER_COLORS[room.users.size % USER_COLORS.length];
}

function scheduleDelete(room) {
  clearTimeout(room.deleteTimer);
  room.deleteTimer = setTimeout(() => rooms.delete(room.id), EMPTY_ROOM_LIFETIME_MS);
}

// Returns the new room, or null if the server already has too many rooms.
export function createRoom() {
  if (rooms.size >= MAX_ROOMS) return null;

  const room = {
    id: createRoomId(),
    language: DEFAULT_LANGUAGE,
    doc: new Y.Doc(),
    users: new Map(),
    isRunning: false,
    deleteTimer: null,
  };
  setCode(room, languages[DEFAULT_LANGUAGE].starterCode);
  rooms.set(room.id, room);

  // Deleted if nobody joins it.
  scheduleDelete(room);
  return room;
}

export function getRoom(roomId) {
  return rooms.get(roomId);
}

export function addUser(room, socketId, name) {
  // Someone joined, so the room is no longer waiting to be deleted.
  clearTimeout(room.deleteTimer);
  room.deleteTimer = null;

  const user = { id: socketId, name, color: pickColor(room) };
  room.users.set(socketId, user);
  return user;
}

export function removeUser(room, socketId) {
  room.users.delete(socketId);
  if (room.users.size === 0) {
    scheduleDelete(room);
  }
}

export function getUsers(room) {
  return Array.from(room.users.values());
}

// Switching language replaces the code with the new language's starter code,
// but only if nobody has changed the old starter code yet. Real work is never thrown away.
export function changeLanguage(room, language) {
  const code = getCode(room);
  const codeIsUntouched = code.trim() === "" || code === languages[room.language].starterCode;

  room.language = language;
  if (codeIsUntouched) {
    setCode(room, languages[language].starterCode);
  }
}

// ---------- The shared code ----------
//
// The code is a Yjs document instead of a plain string. When someone types, only that
// change is sent ("insert 'a' at position 12"), and Yjs merges changes from different
// people, so two people can type at the same time without losing each other's work.
// A Yjs "update" is a small piece of binary data describing changes.

export function getCode(room) {
  return room.doc.getText("code").toString();
}

function setCode(room, newCode) {
  const text = room.doc.getText("code");
  // transact groups the delete and insert into one change.
  room.doc.transact(() => {
    text.delete(0, text.length);
    text.insert(0, newCode);
  });
}

// The whole document as one update, for people who join (or need to catch up).
export function getCodeState(room) {
  return Y.encodeStateAsUpdate(room.doc);
}

// Applies an update someone sent. Throws if the data is not a valid update.
export function applyCodeUpdate(room, update) {
  Y.applyUpdate(room.doc, update);
}

// If the code is longer than maxLength, cuts off the extra at the end.
// Returns true if it cut something.
export function trimCode(room, maxLength) {
  const text = room.doc.getText("code");
  if (text.length <= maxLength) return false;

  text.delete(maxLength, text.length - maxLength);
  return true;
}
