import test from "node:test";
import assert from "node:assert/strict";
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const { buildReport, reportHtml, verdict } = await import("../js/report.js");

const now = Date.parse("2026-12-15T18:00:00Z");
const iso = (h) => new Date(now - h * 3600000).toISOString();
const row = (o) => ({
  token: "t",
  symbol: "AAA",
  openedAt: iso(o.age + 1),
  closedAt: iso(o.age),
  pnlUsd: o.pnl,
  costUsd: 10,
  riskPct: 10,
  preset: o.preset,
  presetLabel: o.preset,
  book: o.book || "pwe.paper.sim.solana",
  ...o.extra,
});

test("buildReport keeps the last 3 days and groups by strategy, day and book", () => {
  const rows = [
    row({ age: 2, pnl: 5, preset: "hummingbird", extra: { token: "a" } }),
    row({ age: 30, pnl: -2, preset: "breakout", extra: { token: "b" } }),
    row({
      age: 50,
      pnl: 3,
      preset: "breakout",
      book: "pwe.paper",
      extra: { token: "c" },
    }),
    row({ age: 100, pnl: 99, preset: "old", extra: { token: "d" } }), // too old
  ];
  const r = buildReport(rows, { now, days: 3, tz: "UTC" });
  assert.equal(r.trades, 3);
  assert.equal(r.wins, 2);
  assert.equal(r.realized, 6);
  assert.equal(r.byStrategy.find((s) => s.preset === "breakout").count, 2);
  assert.equal(r.byDay.length, 3);
  assert.equal(r.byBook.length, 2);
  assert.equal(r.best[0].pnlUsd, 5);
  assert.equal(r.worst[0].pnlUsd, -2);
  assert.ok(Math.abs(r.avgR - 2) < 1e-9); // risk $1 each: (5 − 2 + 3) ÷ 3
  assert.equal(r.profitFactor, 4);
  assert.match(verdict(r), /3 finished practice trades ended up/);
  const html = reportHtml(r, { tz: "UTC" });
  assert.match(html, /Strategies used/);
  assert.match(html, /Not financial advice/);
});

test("empty period reads plainly", () => {
  const r = buildReport([], { now });
  assert.equal(r.trades, 0);
  assert.match(verdict(r), /No finished practice trades/);
  assert.match(reportHtml(r), /No finished trades in this period/);
});

test("analyzeHours splits the last 3 h by entry and exit", async () => {
  const { analyzeHours, analysisText, entryType, exitType } =
    await import("../js/report.js");
  const row = (sym, h, pnl, entryWhy, exitWhy) => ({
    token: sym,
    symbol: sym,
    openedAt: iso(h + 0.1),
    closedAt: iso(h),
    costUsd: 100,
    pnlUsd: pnl,
    partial: false,
    entryWhy,
    exitWhy,
  });
  const rows = [
    row("A", 0.5, 30, "Auto practice buy on ⚡ Flow: A", "🎯 Trailing stop"),
    row("B", 1, -20, "Auto practice buy on ⚡ Flow: B", "🛑 Stop-loss"),
    row(
      "C",
      2,
      -10,
      "Auto · 🎯 Agents snipe C",
      "🚨 RUG-WATCH (dev wallet sold)",
    ),
    row("D", 5, 99, "Auto practice buy on ⚡ Flow: D", "manual"),
  ];
  const a = analyzeHours(rows, { now, hours: 3 });
  assert.equal(a.trades, 3);
  assert.equal(a.wins, 1);
  assert.equal(a.avgWin, 30);
  assert.equal(a.avgLoss, -15);
  const flow = a.byEntry.find((x) => x.key === "⚡ Flow");
  assert.equal(flow.trades, 2);
  assert.equal(exitType("manual"), "✋ Manual sell");
  assert.equal(
    entryType("Auto · 🎯 Agents snipe X: pump.fun live: 5 buys"),
    "🔴 pump.fun burst",
  );
  assert.match(analysisText(a), /coin flip/);
});
