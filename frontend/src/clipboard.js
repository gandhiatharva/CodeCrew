// Copies text to the clipboard. Returns true if it worked.
// Tries the modern Clipboard API first. Some browsers, settings or extensions block it,
// so it falls back to the older "select the text and copy" method.

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyBySelecting(text);
  }
}

// Puts the text in a hidden text box, selects it and copies the selection.
function copyBySelecting(text) {
  const box = document.createElement("textarea");
  box.value = text;
  box.style.position = "fixed";
  box.style.opacity = "0";
  document.body.appendChild(box);
  box.select();
  const worked = document.execCommand("copy");
  box.remove();
  return worked;
}
