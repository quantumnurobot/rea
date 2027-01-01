import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gateOf,
  newTally,
  note,
  noteScan,
  rows,
  topGate,
} from "../js/skiptally.js";

test("reasons sort into gates", () => {
  assert.equal(
    gateOf("📈 COOKIE: waiting for a close above EMA 20 and EMA 50").key,
    "ema",
  );
  assert.equal(
    gateOf("🧯 X: buying and selling right away loses 9.0%, over 6%").key,
    "trip",
  );
  assert.equal(
    gateOf("🧯 X: pool $3.2K, under the $10K Auto needs").key,
    "tiny",
  );
  assert.equal(gateOf("🔮 X left alone: 70% crash chance").key, "crash");
  assert.equal(gateOf("something new").key, "other");
});

test("each coin and reason counts once, most first", () => {
  const t = newTally(0);
  note(t, "📈 A: waiting for a close above EMA 20 and EMA 50");
  note(t, "📈 A: waiting for a close above EMA 20 and EMA 50");
  note(t, "📈 B: waiting for a close above EMA 20 and EMA 50");
  note(t, "🔮 C left alone: 60% crash chance");
  noteScan(t);
  noteScan(t);
  const r = rows(t);
  assert.deepEqual(
    r.map((x) => [x.key, x.n]),
    [
      ["ema", 2],
      ["crash", 1],
      ["scan", 2],
    ],
  );
  assert.equal(topGate(t).key, "ema");
  assert.equal(topGate(newTally()), null);
});
