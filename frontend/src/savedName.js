// Remembers the user's name in this browser, so they don't have to type it every time.

const STORAGE_KEY = "codecrew-name";

export function getSavedName() {
  return localStorage.getItem(STORAGE_KEY) ?? "";
}

export function saveName(name) {
  localStorage.setItem(STORAGE_KEY, name);
}
