import { test } from "node:test";
import assert from "node:assert/strict";
import { segment, HOSTS } from "../js/podcast.js";

const snap = {
  symbol: "FROG",
  strength: { score: 72, label: "Strong" },
  dayPos: 0.8,
  buyShare: 0.6,
  momentum: 0.3,
  hype: 7,
  auto: true,
  todayPnl: 42,
  todayTrades: 5,
};

test("two hosts, a welcome first, then no repeats of the same thing", () => {
  assert.equal(HOSTS.length, 2);
  const mem = {};
  const a = segment(snap, mem);
  assert.match(a.lines[0].text, /PWE Podcast/);
  assert.match(a.lines[0].text, /not financial advice/);
  const seen = new Set([a.topic]);
  for (let i = 0; i < 6; i++) {
    const s = segment(snap, mem);
    if (!s) break;
    assert.ok(!seen.has(s.topic), `repeated ${s.topic}`);
    seen.add(s.topic);
  }
  assert.equal(segment(snap, mem), null, "nothing new: stays quiet");
});

test("trade events come first and close-time talk is the exit rules", () => {
  const mem = {};
  const s = segment(
    {
      ...snap,
      events: [{ kind: "buy", symbol: "FROG", at: 1 }],
      trade: { pnlPct: 4.2, nextTpPct: 6, stopPct: -9, minutes: 3 },
    },
    mem,
  );
  assert.equal(s.topic, "event");
  const t = segment(
    { ...snap, trade: { pnlPct: 4.2, nextTpPct: 6, stopPct: -9 } },
    mem,
  );
  assert.equal(t.topic, "trade");
  assert.match(t.lines[1].text, /Not a forecast/);
});

test("hype segment says X posts can't be read", () => {
  const mem = { n: 5, keys: {}, lastTopic: "coin" };
  const s = segment({ symbol: "FROG", hype: 6 }, mem);
  assert.equal(s.topic, "hype");
  assert.match(s.lines[1].text, /X/);
});

test("geometric reasoner segment reads shapes and confluence, not promises", () => {
  const mem = { n: 3, keys: {}, lastTopic: "coin" };
  const s = segment(
    {
      symbol: "FROG",
      geo: {
        score: 50,
        hits: ["Fib 61.8%", "Heavy traded volume"],
        harmonic: {
          name: "Gartley",
          bullish: true,
          complete: true,
          przPct: -2,
        },
        chartPattern: { name: "Bull flag", state: "forming", targetPct: 12 },
        pakwone: "GR",
      },
    },
    mem,
  );
  assert.equal(s.topic, "geometry");
  assert.match(s.lines[0].text, /Gartley/);
  assert.match(s.lines[1].text, /doesn't promise/);
});
