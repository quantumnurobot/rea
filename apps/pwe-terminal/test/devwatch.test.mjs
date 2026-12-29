import { test } from "node:test";
import assert from "node:assert/strict";
import {
  devActivity,
  earlyStage,
  earlyStatus,
  isNewCoin,
  launchWallets,
  noteEarlySells,
} from "../js/devwatch.js";
import { lockLevel } from "../js/trail.js";

const now = Date.parse("2026-12-16T20:00:00Z");
const at = (min) => new Date(now - min * 60_000).toISOString();

test("dev buying when the dev bought recently and never sold", () => {
  const t = [
    { time: at(2), kind: "buy", wallet: "DEV" },
    { time: at(3), kind: "sell", wallet: "x" },
  ];
  assert.equal(devActivity(t, "dev", { now }).state, "buying");
});

test("dev selling wins over buys", () => {
  const t = [
    { time: at(1), kind: "buy", wallet: "dev" },
    { time: at(5), kind: "sell", wallet: "dev" },
  ];
  assert.equal(devActivity(t, "dev", { now }).state, "selling");
});

test("dev quiet outside the window, unknown without an address", () => {
  const t = [{ time: at(90), kind: "buy", wallet: "dev" }];
  assert.equal(devActivity(t, "dev", { now }).state, "quiet");
  assert.equal(devActivity(t, null, { now }).state, "unknown");
});

test("new coin = pool under 24 h old", () => {
  assert.equal(isNewCoin({ createdAt: at(60) }, now), true);
  assert.equal(isNewCoin({ createdAt: at(60 * 30) }, now), false);
  assert.equal(isNewCoin({}, now), false);
});

test("profit lock tightens as the peak climbs", () => {
  assert.equal(lockLevel(1, 1.03), 0);
  assert.equal(lockLevel(1, 1.06), 1.01);
  assert.ok(Math.abs(lockLevel(1, 1.2) - 1.104) < 1e-9); // 8% under 1.2
  assert.ok(Math.abs(lockLevel(1, 2) - 1.92) < 1e-9); // 4% under 2
  assert.ok(lockLevel(1, 1.6) >= 1.52 - 1e-9); // 5% under 1.6
});

test("devSoldSince: only dev sells after our entry count", async () => {
  const { devSoldSince } = await import("../js/devwatch.js");
  const t = (s, kind, wallet, usd = 10) => ({
    time: new Date(1_000_000 + s * 1000).toISOString(),
    kind,
    wallet,
    usd,
  });
  const tr = [t(0, "sell", "DEV"), t(5, "buy", "DEV"), t(20, "sell", "x")];
  assert.equal(devSoldSince(tr, "dev", 1_000_000 + 2000), null);
  const r = devSoldSince([...tr, t(30, "sell", "Dev", 50)], "dev", 1_002_000);
  assert.equal(r.n, 1);
  assert.equal(r.usd, 50);
  assert.equal(devSoldSince(tr, null, 0), null);
});

test("launchBundle: 4+ wallets in the launch block = bundled", async () => {
  const { launchBundle } = await import("../js/devwatch.js");
  const born = new Date(2_000_000).toISOString();
  const t = (s, w, kind = "buy") => ({
    time: new Date(2_000_000 + s * 1000).toISOString(),
    kind,
    wallet: w,
    usd: 100,
  });
  const b = launchBundle(
    [
      t(0, "dev"),
      t(0, "a"),
      t(0, "b"),
      t(0, "c"),
      t(1, "d"),
      t(1, "e"),
      t(1, "f"),
      t(9, "g"),
    ],
    { devAddr: "dev", createdAt: born },
  );
  assert.equal(b.known, true);
  assert.equal(b.bundled, true);
  assert.equal(b.wallets, 6);
  const ok = launchBundle([t(0, "a"), t(2, "b"), t(5, "c"), t(6, "d")], {
    createdAt: born,
  });
  assert.equal(ok.bundled, false);
  const late = launchBundle([t(400, "a")], { createdAt: born });
  assert.equal(late.known, false);
  assert.equal(launchBundle([]).known, false);
});

const T0 = Date.parse("2026-12-22T20:00:00Z");
const tr = (s, kind, wallet, extra = {}) => ({
  time: new Date(T0 + s * 1000).toISOString(),
  kind,
  wallet,
  usd: 100,
  id: `${s}-${kind}-${wallet}`,
  ...extra,
});

test("early wallets are the launch-second buyers, without the dev", () => {
  const r = launchWallets(
    [
      tr(0, "buy", "DEV"),
      tr(0, "buy", "A"),
      tr(1, "buy", "b"),
      tr(1, "sell", "c"),
      tr(9, "buy", "late"),
    ],
    { devAddr: "dev", createdAt: new Date(T0).toISOString() },
  );
  assert.equal(r.known, true);
  assert.deepEqual([...r.wallets].sort(), ["a", "b"]);
});

test("later buyers are never taken for early wallets", () => {
  const late = [tr(60, "buy", "a"), tr(61, "buy", "b")];
  const createdAt = new Date(T0).toISOString();
  assert.equal(launchWallets(late, { createdAt }).known, false);
  assert.equal(launchWallets(late, {}).known, false);
  assert.equal(launchWallets([], { complete: true }).known, false);
  // The full list reaches the first trade, however late it came.
  assert.equal(launchWallets(late, { createdAt, complete: true }).known, true);
});

test("a sell reported by two feeds counts once", () => {
  const seen = new Map();
  const w = new Set(["a"]);
  noteEarlySells([tr(5, "sell", "A", { tx: "t1" })], w, seen);
  noteEarlySells([tr(6, "sell", "A", { tx: "t1", id: "pp-t1" })], w, seen);
  noteEarlySells([tr(6, "sell", "x"), tr(7, "buy", "a")], w, seen);
  assert.equal(earlyStatus(seen, 1, T0).usd, 100);
});

test("early alerts: first sell, half, all; old sells stay quiet", () => {
  assert.deepEqual(
    [0, 1, 2, 4].map((n) => earlyStage(n, 4)),
    [0, 1, 2, 3],
  );
  const w = new Set(["a", "b", "c", "d"]);
  const seen = noteEarlySells([tr(2, "sell", "a")], w, new Map());
  const since = T0 + 10_000;
  assert.equal(earlyStatus(seen, 4, since).alert, false);
  noteEarlySells([tr(20, "sell", "a", { id: "n" })], w, seen);
  let s = earlyStatus(seen, 4, since);
  assert.equal(s.alert, true);
  assert.equal(earlyStatus(seen, 4, since, s.stage).alert, false);
  noteEarlySells([tr(21, "sell", "b")], w, seen);
  s = earlyStatus(seen, 4, since, s.stage);
  assert.deepEqual([s.alert, s.stage, s.sold], [true, 2, 2]);
  noteEarlySells([tr(22, "sell", "c")], w, seen);
  assert.equal(earlyStatus(seen, 4, since, 2).alert, false);
  noteEarlySells([tr(23, "sell", "d")], w, seen);
  assert.deepEqual(
    [
      earlyStatus(seen, 4, since, 2).alert,
      earlyStatus(seen, 4, since, 2).stage,
    ],
    [true, 3],
  );
});
