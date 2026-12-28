import assert from "node:assert/strict";
import { test } from "node:test";
import { isNotesKey, notesLabel, showsWhileHidden } from "../js/notes.js";

test("only errors and live-trade notices show while notifications are hidden", () => {
  assert.equal(showsWhileHidden("error"), true);
  assert.equal(showsWhileHidden("soft real"), true);
  for (const k of ["soft", "ok", "info", "warn"])
    assert.equal(showsWhileHidden(k), false);
});

test("the button says what a press does or how many are hidden", () => {
  assert.equal(notesLabel(false, 0), "🔕 Hide notifications");
  assert.equal(notesLabel(true, 0), "🔔 Hidden");
  assert.equal(notesLabel(true, 7), "🔔 7 hidden");
  assert.equal(notesLabel(true, 140), "🔔 99+ hidden");
});

test("Shift+N only, not plain N or browser shortcuts", () => {
  assert.equal(isNotesKey({ shiftKey: true, key: "N" }), true);
  assert.equal(isNotesKey({ shiftKey: true, key: "n" }), true);
  assert.equal(isNotesKey({ key: "n" }), false);
  assert.equal(isNotesKey({ shiftKey: true, ctrlKey: true, key: "N" }), false);
});
