import { test } from "node:test";
import assert from "node:assert/strict";
import { moodFor, MOODS, VOLUMES } from "../js/music.js";

test("music mood follows the trade", () => {
  assert.equal(moodFor({}), "scan");
  assert.equal(moodFor({ armed: true }), "armed");
  assert.equal(moodFor({ inTrade: true, pnlPct: 3 }), "profit");
  assert.equal(moodFor({ inTrade: true, pnlPct: -1 }), "red");
  for (const m of Object.values(MOODS))
    assert.ok(m.bpm > 60 && m.chords.length === 4);
  assert.ok(VOLUMES.every((v) => v > 0 && v <= 0.5));
});
