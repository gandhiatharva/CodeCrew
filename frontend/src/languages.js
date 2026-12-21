// The languages shown in the language picker.
// The ids match the backend (backend/languages.js) and Monaco editor's language names.

const languages = [
  { id: "python", label: "Python", fileName: "main.py" },
  { id: "javascript", label: "JavaScript", fileName: "main.js" },
  { id: "cpp", label: "C++", fileName: "main.cpp" },
  { id: "c", label: "C", fileName: "main.c" },
  { id: "java", label: "Java", fileName: "Main.java" },
];

export function getLanguage(id) {
  return languages.find((language) => language.id === id) ?? languages[0];
}

export default languages;
