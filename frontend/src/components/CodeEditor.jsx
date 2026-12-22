// The code editor: Monaco (the editor inside VS Code) with our own colours,
// kept in sync with the room's shared code.

import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { syncEditor } from "../editorSync.js";

// Editor colours that match theme.css.
const CODECREW_THEME = {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "comment", foreground: "8b919c", fontStyle: "italic" },
    { token: "keyword", foreground: "c678dd" },
    { token: "string", foreground: "98c379" },
    { token: "number", foreground: "d19a66" },
    { token: "type", foreground: "e5c07b" },
  ],
  colors: {
    "editor.background": "#0e0f13",
    "editor.foreground": "#e8eaf0",
    "editor.lineHighlightBackground": "#15171c",
    "editor.selectionBackground": "#8b8cf840",
    "editorCursor.foreground": "#8b8cf8",
    "editorLineNumber.foreground": "#4b5060",
    "editorLineNumber.activeForeground": "#a1a7b3",
    "editorIndentGuide.background1": "#1d2027",
  },
};

const EDITOR_OPTIONS = {
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: 14,
  lineHeight: 22,
  tabSize: 4,
  minimap: { enabled: false },
  // Hide the marker strip on the right edge, for a cleaner look.
  overviewRulerLanes: 0,
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
  scrollBeyondLastLine: false,
  padding: { top: 16 },
  automaticLayout: true, // resize with the window
};

function addTheme(monaco) {
  monaco.editor.defineTheme("codecrew", CODECREW_THEME);
}

export default function CodeEditor({ sharedCode, language }) {
  const [editor, setEditor] = useState(null);

  // Once the editor exists, keep it in sync with the shared code (and stop when it closes).
  useEffect(() => {
    if (editor) return syncEditor(editor, sharedCode);
  }, [editor, sharedCode]);

  function handleMount(newEditor, monaco) {
    // Monaco measures the font when it starts. Our font loads from the web,
    // so measure again once it has loaded, or the cursor would sit in the wrong place.
    document.fonts.ready.then(() => monaco.editor.remeasureFonts());
    setEditor(newEditor);
  }

  return (
    <Editor
      height="100%"
      theme="codecrew"
      language={language}
      options={EDITOR_OPTIONS}
      beforeMount={addTheme}
      onMount={handleMount}
      loading={<span className="editor-loading">Loading editor…</span>}
    />
  );
}
