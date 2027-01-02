import test from "node:test";
import assert from "node:assert/strict";
import { parse, spokenTf } from "../js/voicecmd.js";

const ctx = {
  tfs: ["1s", "5s", "1m", "5m", "15m", "1h", "4h"],
  coins: [
    { pool: "p1", symbol: "SUTOAD", name: "Sun Toad", liquidity: 9000 },
    { pool: "p2", symbol: "NEWHALE", name: "New Whale", liquidity: 20000 },
  ],
};

test("timeframes in words and digits", () => {
  assert.equal(spokenTf("five minute chart"), "5m");
  assert.equal(spokenTf("go to 1 hour"), "1h");
  assert.equal(spokenTf("thirty seconds"), "30s");
  assert.equal(spokenTf("4h please"), "4h");
  assert.deepEqual(parse("switch to five minutes", ctx), {
    kind: "tf",
    tf: "5m",
  });
  assert.equal(parse("thirty seconds", ctx).kind, "unknown");
});

test("commands", () => {
  assert.deepEqual(parse("Start Auto.", ctx), { kind: "auto", on: true });
  assert.deepEqual(parse("stop the auto", ctx), { kind: "auto", on: false });
  assert.equal(parse("open the top pick", ctx).kind, "toppick");
  assert.equal(parse("show skydive", ctx).kind, "skydive");
  assert.deepEqual(parse("exit full page", ctx), { kind: "full", on: false });
  assert.deepEqual(parse("3D view", ctx), { kind: "view", view: "3d" });
  assert.deepEqual(parse("white background", ctx), { kind: "bg", bg: "white" });
  assert.deepEqual(parse("use strategy elliott wave", ctx), {
    kind: "strategy",
    key: "elliott",
  });
  assert.equal(parse("paper short this", ctx).kind, "short");
  assert.equal(parse("buy it", ctx).kind, "buy");
});

test("coins by symbol or name", () => {
  assert.equal(parse("open sutoad", ctx).pool, "p1");
  assert.equal(parse("show me new whale", ctx).pool, "p2");
  assert.equal(parse("open banana", ctx).kind, "unknown");
});
