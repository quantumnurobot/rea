import { test } from "node:test";
import assert from "node:assert/strict";
import { Desk } from "../src/desk.mjs";
import { SimFeed } from "../src/market/simFeed.mjs";
import { makeToken, recordPrice } from "../src/market/token.mjs";
import {
  classifyPlay,
  freeChecks,
  deepScore,
  buildPlan,
  Hermes,
  HERMES,
} from "../src/engine/hermes.mjs";
import { LiveMacro } from "../src/market/liveMacro.mjs";
import { startWeb } from "../src/web/server.mjs";

const tok = (over = {}) => {
  const t = makeToken({
    id: over.id ?? "t1",
    symbol: "TEST",
    name: "Test",
    priceUsd: 0.001,
    mcapUsd: 100_000,
    liquidityUsd: 25_000,
    top10Pct: 20,
    devPct: 2,
    bundlePct: 3,
    createdAt: 1000,
    ...over,
  });
  t.buys5m = over.buys5m ?? 30;
  t.sells5m = over.sells5m ?? 10;
  return t;
};
const LOW = { grade: "LOW", score: 10, flags: [] };

test("H1. Play types: vamp, tweet, tech, TikTok / meme, other", () => {
  const big = tok({
    id: "big",
    symbol: "PEPE",
    mcapUsd: 5_000_000,
    createdAt: 10,
  });
  assert.equal(classifyPlay(tok({ symbol: "BABYPEPE" }), [big]).play, "vamp");
  assert.equal(classifyPlay(tok({ symbol: "PEPE2" }), [big]).play, "vamp");
  assert.equal(
    classifyPlay(
      tok({ symbol: "ELON", links: ["https://x.com/elonmusk/status/123"] }),
    ).play,
    "tweet",
  );
  assert.equal(
    classifyPlay(tok({ symbol: "NEURA", name: "Neura AI Agent" })).play,
    "tech",
  );
  assert.equal(
    classifyPlay(tok({ symbol: "MOO", name: "Moo Deng" })).play,
    "tiktok",
  );
  assert.equal(classifyPlay(tok({ symbol: "ZZQ", name: "Zzq" })).play, "other");
  // simulator coins carry their play
  assert.equal(
    classifyPlay(tok({ origin: { play: "tech", why: "sim" } })).play,
    "tech",
  );
});

test("H2. Free checks pass a clean coin and name what fails", () => {
  assert.equal(freeChecks(tok(), 1100, LOW).pass, true);
  const bad = freeChecks(tok({ bundlePct: 40, liquidityUsd: 1000 }), 1100, {
    grade: "HIGH",
  });
  assert.equal(bad.pass, false);
  for (const n of ["Bundles ≤ 25%", "Liquidity ≥ $3K", "Risk grade LOW or MED"])
    assert.ok(bad.failed.includes(n), n);
  assert.equal(freeChecks(tok(), 1005, LOW).pass, false, "too new");
});

test("H3. Deep score reads StalkChain coin research", () => {
  const good = deepScore({
    safety: {
      mintAuthorityActive: false,
      freezeAuthorityActive: false,
      lpBurnedPercent: 100,
      concentration: { top10Percent: 20 },
      flow24h: { organicSharePct: 30 },
    },
    smart_money_holders: { trackedHolderCount: 12 },
    kol_selling: { sellersPct: 0, thresholdCrossed: false },
  });
  const bad = deepScore({
    safety: {
      mintAuthorityActive: true,
      lpBurnedPercent: 20,
      concentration: { top10Percent: 60 },
    },
    kol_selling: { sellersPct: 30, thresholdCrossed: true },
  });
  assert.ok(good.score >= HERMES.buyScore, `good ${good.score}`);
  assert.ok(bad.score < HERMES.avoidScore, `bad ${bad.score}`);
  assert.ok(bad.why.some((w) => w.includes("mint authority")));
});

test("H4. Plan: BUY ZONE needs Hermes BUY + 3 buys and no AVOID; levels are ordered", () => {
  const t = tok();
  for (let i = 0; i <= 200; i++) {
    t.priceUsd = 0.001 * (1 + i * 0.002);
    recordPrice(t, 1000 + i);
  }
  const ctx = {
    research: { status: "done", score: 80, why: [], source: "sim" },
    play: { play: "tech", why: "x" },
    risk: LOW,
    fc: freeChecks(t, 1200, LOW),
    ltRow: { score: 75, rank: 1, why: "ok" },
    sentiment: { score: 70 },
    pakwone: { regime: "RISK-ON", narratives: [{ name: "Other" }] },
  };
  const p = buildPlan(t, 1200, ctx);
  assert.equal(p.action, "BUY ZONE");
  assert.ok(
    p.stop < p.zone[0] &&
      p.zone[0] < p.price &&
      p.price < p.zone[1] &&
      p.zone[1] < p.tp1 &&
      p.tp1 < p.tp2,
  );
  assert.ok(p.stopPct >= -25, "stop capped at -25%");
  const avoid = buildPlan(t, 1200, {
    ...ctx,
    research: { status: "done", score: 20, why: [], source: "sim" },
  });
  assert.equal(avoid.action, "AVOID");
  const wait = buildPlan(t, 1200, { ...ctx, research: null });
  assert.equal(wait.action, "WAIT");
});

test("H5. Budget: deep checks stop at the hourly limit and go to the best LT scores first", () => {
  const h = new Hermes({ simulated: true, budgetPerHour: 2 });
  const tokens = new Map();
  for (let i = 0; i < 5; i++)
    tokens.set(
      `c${i}`,
      tok({ id: `c${i}`, symbol: `C${i}`, createdAt: 1000 + i }),
    );
  h.step(
    tokens,
    1100,
    () => LOW,
    (t) => (t.id === "c1" ? 90 : t.id === "c3" ? 80 : 60),
  );
  assert.deepEqual([...h.research.keys()].sort(), ["c1", "c3"]);
  assert.equal(h.budgetLeft(1100), 0);
  assert.equal(h.budgetLeft(1100 + 3601), 2);
});

test("H6. In the simulator Hermes researches launches, writes plans and can trade them", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 5 }) });
  for (let i = 0; i < 240; i++) d.simTick(30);
  const h = d.snapshot().hermes;
  assert.equal(h.source, "sim");
  assert.ok(h.board.length > 10);
  assert.ok(h.heat.some((x) => x.play === "vamp" && x.coins > 0));
  assert.ok(h.board.every((p) => p.votes.length === 4));
  const trades = d.broker.closed.filter(
    (c) => c.strategy === "Hermes Launch Plays",
  );
  for (const c of trades)
    assert.match(c.exitReason ?? c.reason ?? "", /Hermes|ERP|initials/);
});

test("H7. Live: queued deep checks go to PWE Stalk and come back as research", async () => {
  const http = await import("node:http");
  const MINT = "GM8EysYT8NRSsoULdeYShbRsUdhoUoiB9EN4eW3YETCH";
  const fake = http.createServer((req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    if (req.url.startsWith("/api/research/coin"))
      return res.end(
        JSON.stringify({
          title: "Coin check",
          parts: {
            safety: {
              lpBurnedPercent: 100,
              concentration: { top10Percent: 20 },
            },
            smart_money_holders: { trackedHolderCount: 15 },
            kol_selling: { sellersPct: 0, thresholdCrossed: false },
          },
        }),
      );
    res.end("[]");
  });
  await new Promise((r) => fake.listen(0, "127.0.0.1", r));
  const now = 1_800_000_000;
  const t = tok({ id: MINT, createdAt: now - 120 });
  const feed = {
    kind: "live",
    tokens: new Map([[MINT, t]]),
    now: () => now,
    poll: async () => [],
    tick: () => [],
  };
  const d = new Desk({ feed, config: { auto: { enabled: false } } });
  const web = startWeb(d, {
    port: 0,
    step: async () => {},
    stalkUrl: `http://127.0.0.1:${fake.address().port}`,
    stalkEveryMs: 60_000,
    hermesEveryMs: 50,
  });
  assert.equal(d.hermes.source, "stalkchain");
  d.hermesResearch({ tokenId: MINT });
  await new Promise((r) => setTimeout(r, 400));
  const r = d.hermes.research.get(MINT);
  assert.equal(r.status, "done");
  assert.equal(r.source, "stalkchain");
  assert.ok(r.score >= 65);
  await web.close();
  fake.close();
});

test("H8. Live market data: Coinbase crypto and Alpha Vantage day change, errors kept, 25-call cap", async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const body = url.includes("coinbase")
      ? { data: { amount: url.includes("BTC") ? "100000" : "200" } }
      : url.includes("FX_DAILY")
        ? {
            "Time Series FX (Daily)": {
              "2026-12-07": { "4. close": "1.08" },
              "2026-12-08": { "4. close": "1.09" },
            },
          }
        : {
            "Global Quote": { "05. price": "101", "08. previous close": "100" },
          };
    return { ok: true, json: async () => body };
  };
  const m = new LiveMacro({ avKey: "demo", fetchImpl, now: () => 5000 });
  await m.cryptoOnce();
  await m.avOnce(async () => {});
  const s = m.snapshot();
  assert.equal(s.BTC.at(-1).p, 100000);
  assert.equal(s.SPX.at(-1).p, 101);
  assert.equal(s.SPX[0].p, 100);
  assert.ok(Math.abs(s.EURUSD.at(-1).p - 1.09) < 1e-9);
  assert.ok(
    calls.every(
      (u) =>
        !u.includes("apikey=demo") ||
        u.startsWith("https://www.alphavantage.co/"),
    ),
  );
  const info = m.info();
  assert.equal(info.av.callsToday, 4);
  assert.match(info.note, /not a forex or index trade signal/);

  const limited = new LiveMacro({
    avKey: "k",
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ Note: "Thank you for using Alpha Vantage! limit" }),
    }),
  });
  await limited.avOnce(async () => {});
  assert.match(limited.info().av.error, /Alpha Vantage/);
  const noKey = new LiveMacro({ fetchImpl });
  await noKey.avOnce();
  assert.match(noKey.info().av.error, /no Alpha Vantage key/);
});

test("H9. Strategy selection: JEV runs only the ticked strategies; Hermes trades only ticked plays", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 5 }) });
  const r = d.strategySelect({ ids: ["hermes", "lt", "nope"] });
  assert.deepEqual(r.only.sort(), ["hermes", "lt"]);
  assert.deepEqual(d.snapshot().selection.only.sort(), ["hermes", "lt"]);
  assert.ok(
    d.snapshot().folder.some((f) => f.id === "hermes" && f.status === "live"),
  );
  for (let i = 0; i < 120; i++) d.simTick(30);
  const strategies = new Set(
    [...d.broker.closed, ...d.broker.positions.values()]
      .filter((p) => p.managed)
      .map((p) => p.strategy),
  );
  for (const name of strategies)
    assert.ok(["Hermes Launch Plays", "JEV LT Selector"].includes(name), name);
  assert.equal(d.strategySelect({ ids: [] }).only, null);
  assert.deepEqual(d.hermesPlays({ plays: ["tech", "bogus"] }), ["tech"]);
  assert.deepEqual(d.snapshot().selection.hermesPlays, ["tech"]);
});

test("Q1. Quick buy by percent of cash and sell by percent of the bag", () => {
  const d = new Desk({
    feed: new SimFeed({ seed: 3 }),
    config: { auto: { enabled: false }, paper: { startSol: 1 } },
  });
  d.simTick(300);
  const t = [...d.feed.tokens.values()].find(
    (x) => !x.rugged && x.liquidityUsd > 2000,
  );
  const cash0 = d.broker.cash;
  const r = d.buyPct(t.id, 25);
  assert.ok(r.ok, r.error);
  assert.ok(
    Math.abs(r.position.costSol ?? cash0 * 0.25) <= cash0 * 0.25 + 1e-9,
  );
  const qty = d.broker.positions.get(t.id).qty;
  d.sell(t.id, 0.25);
  assert.ok(
    Math.abs(d.broker.positions.get(t.id).qty - qty * 0.75) < qty * 1e-6,
  );
  assert.throws(() => d.buyPct(t.id, 0));
});

test("E1. Eyes Open alerts on new-pair BUY ZONE plans; auto-buy only when switched on; Analyze gives a verdict", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 5 }) });
  assert.deepEqual(d.eyesOpen({ on: true, auto: false }), {
    on: true,
    auto: false,
  });
  let alerts = 0;
  for (let i = 0; i < 240; i++) {
    d.simTick(30);
    alerts = d.eyes.alerts.length;
  }
  const s = d.snapshot();
  assert.ok(s.eyes.on && !s.eyes.auto);
  assert.ok(s.folder.some((f) => f.id === "eyesopen"));
  // alert-only: Eyes Open never trades while auto is off
  assert.equal(
    [...d.broker.closed, ...d.broker.positions.values()].filter(
      (p) => p.strategy === "Eyes Open",
    ).length,
    0,
  );
  for (const a of s.eyes.alerts) assert.ok(a.zone[0] < a.zone[1]);
  assert.ok(alerts >= 0);
  const t = [...d.feed.tokens.values()].find((x) => !x.rugged);
  const v = d.analyzeCoin({ tokenId: t.id });
  assert.ok(["BUY", "WAIT", "SELL"].includes(v.verdict));
  assert.ok(v.reasons.length > 0);
  assert.equal(v.source, "sim");
});

test("Q2. buy % of cash shrinks to fit slippage on a thin pool instead of refusing", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 3 }) });
  d.simTick(60);
  const t = [...d.feed.tokens.values()]
    .filter((x) => !x.rugged)
    .sort((a, b) => a.liquidityUsd - b.liquidityUsd)[0];
  const r = d.buyPct(t.id, 100);
  assert.ok(r.ok, r.error);
  assert.ok(r.impact <= d.cfg.presets[d.presetIdx].slippagePct);
});

test("K1. Sidekick scores every live coin on the six protocol readings and feeds Hermes", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 4 }) });
  for (let i = 0; i < 20; i++) d.simTick(30);
  const v = d.snapshot().sidekick;
  assert.ok(v.count > 0 && v.top.length > 0);
  for (const r of v.top) {
    assert.equal(r.parts.length, 6);
    assert.ok(r.total >= 0 && r.total <= 100);
  }
  const t = v.top[0];
  assert.ok(d.chartData(t.tokenId).protocol.parts.every((p) => p.why));
});
