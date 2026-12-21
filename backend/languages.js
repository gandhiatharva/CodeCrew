// The languages users can run, and the name paiza.io uses for each.
// The keys match Monaco editor's language ids, so the frontend can use them directly.

const languages = {
  python: { label: "Python", paizaName: "python3" },
  javascript: { label: "JavaScript", paizaName: "javascript" },
  cpp: { label: "C++", paizaName: "cpp" },
  c: { label: "C", paizaName: "c" },
  // Java: the class with main() must be called Main (paiza.io saves the code as Main.java).
  java: { label: "Java", paizaName: "java" },
};

// Object.hasOwn, not languages[language], so built-in names like "toString" don't count.
export function isSupportedLanguage(language) {
  return Object.hasOwn(languages, language);
}

export default languages;
