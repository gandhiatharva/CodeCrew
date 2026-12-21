// Runs code using the free paiza.io API (https://paiza.io).
// All code-execution logic lives here, so switching to another provider only changes this file.
//
// paiza.io works in two steps:
//   1. submit the code  -> we get back a run id
//   2. ask for the result with that id, again and again, until it is "completed"

import languages from "./languages.js";

const PAIZA_URL = "https://api.paiza.io/runners";
const API_KEY = "guest"; // paiza.io's free public key, no sign-up needed

const POLL_INTERVAL_MS = 500;
const MAX_WAIT_MS = 20000;
const REQUEST_TIMEOUT_MS = 10000;

// Returns { status, output, error }, where status is one of:
// "success", "compile_error", "runtime_error" or "timeout".
// Expects a supported language (index.js checks this first).
// Throws if paiza.io cannot be reached or does not finish in time.
export async function runCode(language, code, input = "") {
  const runId = await submitCode(languages[language].paizaName, code, input);
  const details = await waitForResult(runId);
  return formatResult(details);
}

async function submitCode(paizaLanguage, code, input) {
  const params = new URLSearchParams({
    language: paizaLanguage,
    source_code: code,
    input,
    api_key: API_KEY,
  });

  const response = await fetch(`${PAIZA_URL}/create`, {
    method: "POST",
    body: params,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = await readJson(response);
  return data.id;
}

async function waitForResult(runId) {
  const deadline = Date.now() + MAX_WAIT_MS;

  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);

    const params = new URLSearchParams({ id: runId, api_key: API_KEY });
    const response = await fetch(`${PAIZA_URL}/get_details?${params}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const details = await readJson(response);
    if (details.status === "completed") return details;
  }

  throw new Error("paiza.io did not finish in time");
}

// paiza.io reports some problems (like a wrong language) as { error: "..." }.
async function readJson(response) {
  if (!response.ok) {
    throw new Error(`paiza.io responded with status ${response.status}`);
  }
  const data = await response.json();
  if (data.error) {
    throw new Error(`paiza.io error: ${data.error}`);
  }
  return data;
}

// Turns paiza.io's details into the shape our frontend uses.
function formatResult(details) {
  // The code did not compile, so it never ran.
  if (details.build_result === "failure") {
    return { status: "compile_error", output: "", error: details.build_stderr };
  }

  const output = details.stdout || "";

  if (details.result === "timeout") {
    return { status: "timeout", output, error: "Time limit exceeded: the program ran too long." };
  }

  if (details.result !== "success") {
    // Some crashes come with no message, so fall back to the exit code.
    const error = details.stderr || `Program exited with code ${details.exit_code}.`;
    return { status: "runtime_error", output, error };
  }

  return { status: "success", output, error: details.stderr || "" };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
