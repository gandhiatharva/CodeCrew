// The right-hand panel of a room: input for the program (stdin) and the result of the last run.

import "./OutputPanel.css";

// What the badge says for each result status from the server, and its colour.
const BADGES = {
  success: { text: "Success", tone: "success" },
  compile_error: { text: "Compilation failed", tone: "error" },
  runtime_error: { text: "Runtime error", tone: "error" },
  timeout: { text: "Time limit exceeded", tone: "warning" },
  error: { text: "Could not run", tone: "error" },
};

// The text inside the output box.
function renderOutput(result, isRunning) {
  if (isRunning) return null;
  if (!result) {
    return <span className="output-faint">Run your code to see the output here.</span>;
  }
  if (!result.output && !result.error) {
    return <span className="output-faint">The program printed nothing.</span>;
  }
  const errorClass = result.status === "timeout" ? "output-warning" : "output-error";
  // Start the error on its own line, even if the output didn't end with one.
  const lineBreak = result.output && result.error && !result.output.endsWith("\n") ? "\n" : "";
  return (
    <>
      {result.output}
      {lineBreak}
      {result.error && <span className={errorClass}>{result.error}</span>}
    </>
  );
}

export default function OutputPanel({ input, onInputChange, isRunning, runBy, result, runError }) {
  const badge = isRunning ? { text: "Running…", tone: "muted" } : BADGES[result?.status];

  return (
    <aside className="output-panel" aria-label="Input and output">
      <div className="output-section">
        <label htmlFor="stdin" className="output-label">
          Input <span className="output-label-hint">· stdin</span>
        </label>
        <textarea
          id="stdin"
          className="output-input"
          rows={4}
          spellCheck={false}
          placeholder="Input your program reads (optional)"
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
        />
      </div>

      <div className="output-section output-section-grow">
        <div className="output-header">
          <span className="output-label">Output</span>
          {badge && <span className={`badge badge-${badge.tone}`}>{badge.text}</span>}
        </div>

        {runBy && <p className="output-meta">{isRunning ? `${runBy} is running the code…` : `Run by ${runBy}`}</p>}
        {runError && (
          <p className="output-run-error" role="alert">
            {runError}
          </p>
        )}

        <pre className="output-box" aria-live="polite">
          {renderOutput(result, isRunning)}
        </pre>
      </div>
    </aside>
  );
}
