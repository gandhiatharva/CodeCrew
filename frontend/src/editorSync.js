// Keeps the Monaco editor and the shared code (a Yjs text, see useRoom.js) the same:
//   - typing in the editor changes the shared code (which useRoom sends to the others)
//   - changes from others change the editor, without moving your cursor
//
// Monaco and Yjs describe a position differently: Monaco uses line + column,
// Yjs uses a character offset from the start. Monaco's model converts between them.

// Starts syncing. Returns a function that stops it.
export function syncEditor(editor, sharedCode) {
  const model = editor.getModel();

  // True while we write others' changes into the editor, so we don't send them back out.
  let isApplyingRemoteChange = false;

  // Start with the shared code. Use "\n" line endings on every computer (Windows
  // would use "\r\n"), so the same character offset means the same place for everyone.
  model.setValue(sharedCode.toString());
  model.setEOL(0); // 0 means "\n"

  // 1. Your typing -> shared code.
  const editorListener = model.onDidChangeContent((event) => {
    if (isApplyingRemoteChange) return;

    // One event can hold several changes (for example, with several cursors). Their
    // offsets refer to the text before the event, so apply them from the end of the
    // text backwards: then each change leaves the offsets of the ones before it correct.
    const changes = [...event.changes].sort((a, b) => b.rangeOffset - a.rangeOffset);
    sharedCode.doc.transact(() => {
      for (const change of changes) {
        sharedCode.delete(change.rangeOffset, change.rangeLength);
        sharedCode.insert(change.rangeOffset, change.text);
      }
    });
  });

  // 2. Changes from others -> editor.
  // Yjs describes a change as a list of steps from the start of the text:
  // { retain: 5 } skip 5 characters, { insert: "ab" } insert text here, { delete: 2 } delete 2 characters.
  function handleSharedCodeChange(event, transaction) {
    if (transaction.local) return; // your own typing: it is already in the editor

    isApplyingRemoteChange = true;
    let offset = 0;
    for (const step of event.delta) {
      if (step.retain !== undefined) {
        offset += step.retain;
      } else if (step.insert !== undefined) {
        replaceText(model, offset, offset, step.insert);
        offset += step.insert.length;
      } else if (step.delete !== undefined) {
        replaceText(model, offset, offset + step.delete, "");
      }
    }
    isApplyingRemoteChange = false;
  }
  sharedCode.observe(handleSharedCodeChange);

  return () => {
    editorListener.dispose();
    sharedCode.unobserve(handleSharedCodeChange);
  };
}

// Replaces the text between two character offsets.
// Monaco moves your cursor along with the text, so it stays where you were typing.
function replaceText(model, startOffset, endOffset, text) {
  const start = model.getPositionAt(startOffset);
  const end = model.getPositionAt(endOffset);
  const range = {
    startLineNumber: start.lineNumber,
    startColumn: start.column,
    endLineNumber: end.lineNumber,
    endColumn: end.column,
  };
  model.applyEdits([{ range, text }]);
}
