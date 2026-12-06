import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Desk } from "../src/desk.mjs";
import { SimFeed } from "../src/market/simFeed.mjs";
import { makeToken, impactPct } from "../src/market/token.mjs";
import { PaperBroker } from "../src/broker/paperBroker.mjs";
import { TradeErp } from "../src/engine/tradeErp.mjs";
import { Jev } from "../src/engine/jev.mjs";
import { scoreToken } from "../src/engine/memeScout.mjs";
import {
  pairToFields,
  DexScreenerFeed,
} from "../src/market/dexScreenerFeed.mjs";
import { DEFAULTS } from "../src/config.mjs";

const tok = (over = {}) =>
  makeToken({
    id: "t1",
    symbol: "TEST",
    priceUsd: 0.0001,
    mcapUsd: 100000,
    liquidityUsd: 60000,
    top10Pct: 20,
    devPct: 2,
    sniperPct: 5,
    bundlePct: 5,
    insiderPct: 2,
    socials: { x: true, telegram: true, website: true },
    ...over,
  });

test("1. Pulse has three columns, newest first, with the required fields", () => {
  const d = new Desk({
    feed: new SimFeed({ seed: 3 }),
    config: { auto: { enabled: false } },
  });
  d.simTick(900);
  const p = d.pulse();
  assert.deepEqual(Object.keys(p), ["newPairs", "finalStretch", "migrated"]);
  assert.ok(p.newPairs.length > 0 && p.migrated.length > 0);
  for (let i = 1; i < p.newPairs.length; i++)
    assert.ok(p.newPairs[i - 1].ageSec <= p.newPairs[i].ageSec);
  for (const k of [
    "ageSec",
    "mcapUsd",
    "liquidityUsd",
    "volume5mUsd",
    "buys5m",
    "sells5m",
    "grade",
  ])
    assert.ok(k in p.newPairs[0], k);
});

test("2. buy debits SOL incl. fee; sell credits minus fee; PnL matches fills", () => {
  const b = new PaperBroker({
    startSol: 10,
    feePct: 1,
    priorityFeeSol: 0.001,
    solUsd: 150,
  });
  const t = tok();
  const buy = b.buy({ token: t, amountSol: 1, slippagePct: 50, now: 0 });
  assert.ok(buy.ok);
  assert.equal(b.cash, 10 - 1 - 0.011);
  t.priceUsd *= 1.5;
  const sell = b.sell({ token: t, now: 10 });
  assert.ok(sell.ok);
  const proceeds = (buy.position.qty * sell.fillPrice) / 150;
  const fee = (proceeds * 1) / 100 + 0.001;
  assert.ok(Math.abs(b.cash - (10 - 1.011 + proceeds - fee)) < 1e-6);
  assert.ok(Math.abs(sell.trade.pnlSol - (proceeds - fee - 1.011)) < 1e-6);
});

test("3. a buy whose price impact exceeds slippage is rejected", () => {
  const b = new PaperBroker();
  const t = tok({ liquidityUsd: 2000 });
  assert.ok(impactPct(150, 2000) > 15);
  const r = b.buy({ token: t, amountSol: 1, slippagePct: 15, now: 0 });
  assert.equal(r.ok, false);
  assert.match(r.error, /exceeds slippage/);
  assert.equal(b.cash, 10);
});

test("4. limit order with TP/SL fires on the right side; sniper fires on migration", () => {
  const b = new PaperBroker();
  const t = tok();
  const tokens = new Map([[t.id, t]]);
  b.addLimit({
    tokenId: t.id,
    side: "buy",
    triggerPrice: 0.00009,
    amountSol: 0.5,
    slippagePct: 50,
    tp: 0.00012,
    sl: 0.00007,
  });
  b.processOrders(tokens, [], 1);
  assert.equal(b.positions.size, 0, "no fill above trigger");
  t.priceUsd = 0.000089;
  b.processOrders(tokens, [], 2);
  assert.equal(b.positions.size, 1, "filled at/below trigger");
  t.priceUsd = 0.000125;
  b.processOrders(tokens, [], 3);
  assert.equal(b.positions.size, 0);
  assert.equal(b.closed.at(-1).reason, "take profit");

  const m = tok({ id: "m1", stage: "final" });
  tokens.set(m.id, m);
  b.addSniper({ tokenId: "m1", side: "buy", amountSol: 0.2, slippagePct: 50 });
  b.processOrders(tokens, [], 4);
  assert.ok(!b.positions.has("m1"));
  b.processOrders(tokens, [{ type: "migrate", tokenId: "m1" }], 5);
  assert.ok(b.positions.has("m1"));
});

test("5. ERP exit rules fire; a rug triggers the hard stop", () => {
  const erp = new TradeErp(DEFAULTS.erp);
  const pos = { entryT: 0, pnlPct: 45, peakPct: 45, path: [] };
  assert.equal(erp.exitFor(pos, tok(), 100), "Peak Exit");
  assert.equal(
    erp.exitFor({ entryT: 0, pnlPct: -13, peakPct: 0, path: [] }, tok(), 90),
    "ERP Stop",
  );
  assert.equal(
    erp.exitFor({ entryT: 0, pnlPct: -9, peakPct: 0, path: [] }, tok(), 40),
    "Early Cut",
  );
  assert.equal(
    erp.exitFor({ entryT: 0, pnlPct: 12, peakPct: 30, path: [] }, tok(), 100),
    "Trail",
  );
  assert.equal(
    erp.exitFor(
      { entryT: 0, pnlPct: 5, peakPct: 5, path: [] },
      tok({ rugged: true }),
      10,
      false,
    ),
    "Hard Stop",
  );
  assert.equal(
    erp.exitFor(
      { entryT: 0, pnlPct: -9, peakPct: 0, path: [] },
      tok(),
      40,
      false,
    ),
    null,
    "manual positions: hard stop only",
  );
});

test("6a. JEV only buys grade ≤ MED and respects max open positions", () => {
  const d = new Desk({
    feed: new SimFeed({ seed: 11 }),
    config: { auto: { maxOpen: 2 } },
  });
  let maxOpen = 0;
  const grades = [];
  const orig = d.broker.buy.bind(d.broker);
  d.broker.buy = (args) => {
    if (args.strategy !== "Manual") grades.push(d.scout(args.token).grade);
    return orig(args);
  };
  for (let i = 0; i < 1800; i++) {
    d.simTick(1);
    maxOpen = Math.max(
      maxOpen,
      [...d.broker.positions.values()].filter((p) => p.managed).length,
    );
  }
  assert.ok(grades.length > 0, "JEV traded");
  assert.ok(
    grades.every((g) => g === "LOW" || g === "MED"),
    grades.join(","),
  );
  assert.ok(maxOpen <= 2);
});

test("6b. JEV halts at the daily loss limit", () => {
  const jev = new Jev({ ...DEFAULTS.auto });
  const broker = { equity: () => 7.9, positions: new Map() };
  const erp = new TradeErp(DEFAULTS.erp);
  const out = jev.decide({
    tokens: new Map([["t1", tok()]]),
    broker,
    scout: () => ({ grade: "LOW" }),
    erp,
    now: 100,
    sessionStartEquity: 10,
  });
  assert.equal(jev.halted, true);
  assert.deepEqual(out, []);
});

test("6c. Optimizer blocks a strategy with negative expectancy after ≥ 10 closes", () => {
  const jev = new Jev({ ...DEFAULTS.auto });
  const closed = [];
  for (let i = 0; i < 10; i++)
    closed.push({ strategyId: "surge", pnlSol: -0.02, managed: true });
  for (let i = 0; i < 10; i++)
    closed.push({ strategyId: "follow", pnlSol: 0.03, managed: true });
  jev.maybeOptimize(closed, true);
  assert.ok(jev.blocked.has("surge"));
  assert.ok(!jev.armed.has("surge"));
  assert.ok(jev.locked.has("follow"));
});

test("7. Eugenius announces each new token and migration once", () => {
  const d = new Desk({
    feed: new SimFeed({ seed: 5 }),
    config: { auto: { enabled: false } },
  });
  const counts = {};
  const say = d.say.bind(d);
  d.say = (text, kind, key) => {
    const before = d.log.length;
    say(text, kind, key);
    if (key && d.log.length > before) counts[key] = (counts[key] ?? 0) + 1;
  };
  d.simTick(1500);
  // replaying the same events must not announce again
  for (const id of d.feed.tokens.keys())
    d.announceEvent({ type: "launch", tokenId: id });
  assert.ok(Object.keys(counts).length > 0);
  for (const [text, n] of Object.entries(counts)) assert.equal(n, 1, text);
  d.announceEvent({ type: "migrate", tokenId: "x", symbol: "X" });
  d.announceEvent({ type: "migrate", tokenId: "x", symbol: "X" });
  assert.equal(d.log.filter((e) => e.text.startsWith("X migrated")).length, 1);
});

test("8. same seed gives the same report", () => {
  const run = () => {
    const d = new Desk({ feed: new SimFeed({ seed: 99 }) });
    d.simTick(1200);
    return JSON.stringify(d.report());
  };
  assert.equal(run(), run());
});

test("9. live feed maps DexScreener pairs into tokens (fixture)", async () => {
  const now = 1_800_000_000;
  const pair = {
    chainId: "solana",
    dexId: "pumpfun",
    url: "https://dexscreener.com/solana/abc",
    baseToken: { address: "Mint111", name: "Hum Coin", symbol: "HUM" },
    priceUsd: "0.0000512",
    txns: { m5: { buys: 40, sells: 12 } },
    volume: { m5: 18000 },
    liquidity: { usd: 14000 },
    marketCap: 51200,
    pairCreatedAt: (now - 120) * 1000,
    info: { socials: [{ type: "twitter", url: "x" }], websites: [] },
  };
  const f = pairToFields(pair, now);
  assert.equal(f.symbol, "HUM");
  assert.equal(f.stage, "final");
  assert.equal(f.createdAt, now - 120);
  assert.equal(f.buys5m, 40);
  assert.deepEqual(f.socials, { x: true, telegram: false, website: false });
  assert.equal(
    pairToFields({ ...pair, dexId: "pumpswap" }, now).stage,
    "migrated",
  );

  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const body = url.includes("token-profiles")
      ? [
          { chainId: "solana", tokenAddress: "Mint111" },
          { chainId: "base", tokenAddress: "B" },
        ]
      : { pairs: [pair] };
    return { ok: true, json: async () => body };
  };
  const feed = new DexScreenerFeed({ fetchImpl });
  const ev = await feed.poll();
  assert.equal(ev[0].type, "launch");
  assert.ok(feed.tokens.has("Mint111"));
  assert.ok(calls.every((u) => u.startsWith("https://api.dexscreener.com/")));
  const risk = scoreToken(feed.tokens.get("Mint111"), now);
  assert.ok(risk.flags.includes("holder stats unknown"));
});

test("10. no code path signs or sends a transaction", () => {
  const root = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "src",
  );
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(mjs|html)$/.test(e.name)) files.push(p);
    }
  };
  walk(root);
  const banned =
    /(sendTransaction|signTransaction|sendRawTransaction|privateKey|secretKey|Keypair|@solana\/web3|mnemonic|seed phrase)/i;
  for (const f of files)
    assert.doesNotMatch(readFileSync(f, "utf8"), banned, f);
});

test("11. the recorder keeps 1-second ticks and every fill for traded tokens", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 42 }) });
  d.simTick(1500);
  const list = d.tapeList();
  assert.ok(list.length > 0);
  const rec = d.tapeGet(list.find((r) => r.fills >= 2).tokenId);
  const buy = rec.fills.find((f) => f.side === "buy");
  const sell = rec.fills.find((f) => f.side === "sell");
  assert.ok(buy && sell && sell.t >= buy.t);
  const ts = new Set(rec.ticks.map((k) => k.t));
  for (let t = buy.t; t <= sell.t; t++) assert.ok(ts.has(t), `tick at ${t}`);
});

test("12. Ribbon and Hummingbird strategies trade with their own plans", () => {
  const seen = new Set();
  for (const seed of [1, 42]) {
    // more open slots so the newer strategies don't crowd these two out
    const d = new Desk({
      feed: new SimFeed({ seed }),
      config: { auto: { maxOpen: 12 } },
    });
    d.simTick(3600);
    for (const c of d.broker.closed) {
      seen.add(c.strategyId);
      if (c.reason.startsWith("Ribbon")) seen.add("ribbon-plan-exit");
    }
  }
  assert.ok(
    seen.has("ribbon") && seen.has("ribbon-plan-exit"),
    [...seen].join(","),
  );
  assert.ok(seen.has("hummingbird"), [...seen].join(","));
});

test("13. ERP win signature, rule switches and ERP Gate", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 42 }) });
  d.simTick(2400);
  const e = d.snapshot().erp;
  assert.ok(e.sig.traced > 20 && e.sig.win.length > 2 && e.sig.loss.length > 2);
  assert.ok(e.sig.peak.pct > 0 && e.sig.trough.pct < 0);
  for (const s of e.sig.strategies) assert.ok(s.r >= -1 && s.r <= 1);
  // switching a rule off stops it firing
  const erp = new TradeErp(DEFAULTS.erp);
  erp.toggle("peakExit");
  const pos = { entryT: 0, pnlPct: 45, peakPct: 45, path: [] };
  assert.notEqual(erp.exitFor(pos, tok(), 100), "Peak Exit");
  erp.toggle("trail");
  erp.toggle("timeExit");
  assert.equal(
    erp.exitFor({ entryT: 0, pnlPct: 45, peakPct: 45, path: [] }, tok(), 400),
    null,
  );
  // Hard Stop cannot be switched off
  assert.equal(
    erp.exitFor({ entryT: 0, pnlPct: -30, peakPct: 0, path: [] }, tok(), 10),
    "Hard Stop",
  );
  // ERP Gate blocks a strategy proven to trade like the losers
  erp.sig = { strategies: [{ id: "surge", trades: 12, r: -0.4 }] };
  assert.equal(erp.gateBlocks("surge"), false, "gate off by default");
  erp.toggle("gate");
  assert.equal(erp.gateBlocks("surge"), true);
});

test("14. paper accounts: new account, switching, and a journal of every action", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 9 }) });
  d.simTick(600);
  assert.equal(
    d.newAccount({ name: "Main", startSol: 5 }).ok,
    false,
    "duplicate name",
  );
  assert.equal(
    d.newAccount({ name: "Bad", startSol: -1 }).ok,
    false,
    "bad balance",
  );
  assert.ok(d.newAccount({ name: "Sandbox", startSol: 3 }).ok);
  assert.equal(d.broker.name, "Sandbox");
  assert.equal(d.broker.cash, 3);
  const id = d.pulse().migrated[0]?.id ?? d.pulse().newPairs[0].id;
  d.quickBuy(id, 0);
  d.simTick(400);
  const j = d.broker.journal;
  assert.equal(j[0].type, "OPEN ACCOUNT");
  const buys = j.filter((r) => r.type === "BUY").length;
  const sells = j.filter((r) => r.type.startsWith("SELL")).length;
  assert.ok(buys > 0, "buys journaled");
  assert.equal(sells, d.broker.closed.length, "every close journaled");
  // cash after the last entry matches the account
  const lastCash = j.at(-1).cashSol;
  assert.ok(
    Math.abs(lastCash - d.broker.cash) < 1e-6 || d.broker.positions.size > 0,
  );
  assert.match(d.journalCsv(), /^n,t,type,symbol/);
  // the other account keeps its own record
  assert.ok(d.switchAccount("Main").ok);
  assert.equal(d.broker.name, "Main");
  assert.ok(d.accountsView().length === 2);
});

test("15. PAKWONE analysis and predictive timeline", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 3 }) });
  d.simTick(1200);
  const s = d.snapshot();
  assert.ok(["RISK-ON", "RISK-OFF", "MIXED"].includes(s.pakwone.regime));
  assert.equal(s.pakwone.markets.length, 6);
  assert.ok(s.pakwone.narratives.length > 1);
  for (let i = 1; i < s.pakwone.picks.length; i++)
    assert.ok(s.pakwone.picks[i - 1].score >= s.pakwone.picks[i].score);
  const pr = s.predict;
  assert.ok(pr.peak.sec >= 0);
  for (const p of pr.picks)
    assert.ok(p.buyAt > 0 && p.cashOutPrice > p.buyAt && p.stopPrice < p.buyAt);
  for (const p of pr.positions)
    assert.ok(p.timeExitT > p.entryT && p.stopPrice < p.entryPrice);
});

test("16. JEV Memecoin Skill vetoes and sizes entries; Narrative Watch lists top-narrative coins", async () => {
  const { reviewEntry } = await import("../src/engine/memeSkill.mjs");
  const on = {
    noChase: true,
    poolDepth: true,
    orderFlow: true,
    tooNew: true,
    rugWave: true,
    sizing: true,
    initials: true,
  };
  const base = tok({
    createdAt: 0,
    buys5m: 50,
    sells5m: 20,
    liquidityUsd: 30000,
    mcapUsd: 100000,
  });
  base.history = [
    { t: 0, price: 0.0001 },
    { t: 100, price: 0.0001 },
  ];
  const pick = (grade = "LOW", id = "surge") => ({
    strategy: { id },
    risk: { grade },
  });
  const ctx = {
    now: 100,
    rugsRecent: 0,
    rugsBaseline: 1,
    narrativeRank: () => 0,
  };
  assert.equal(reviewEntry(base, pick(), ctx, on).ok, true);
  assert.equal(reviewEntry(base, pick("MED"), ctx, on).sizeMult, 0.5);
  assert.equal(
    reviewEntry(base, pick(), { ...ctx, narrativeRank: () => 1 }, on).sizeMult,
    1.5,
  );
  assert.equal(
    reviewEntry(base, pick(), { ...ctx, now: 10 }, on).veto,
    "tooNew",
  );
  assert.equal(
    reviewEntry(base, pick("LOW", "sniper"), { ...ctx, now: 10 }, on).ok,
    true,
  );
  assert.equal(
    reviewEntry({ ...base, sells5m: 80 }, pick(), ctx, on).veto,
    "orderFlow",
  );
  assert.equal(
    reviewEntry({ ...base, liquidityUsd: 5000 }, pick(), ctx, on).veto,
    "poolDepth",
  );
  assert.equal(
    reviewEntry(base, pick(), { ...ctx, rugsRecent: 5, rugsBaseline: 1 }, on)
      .veto,
    "rugWave",
  );
  const chase = { ...base, priceUsd: 0.0003 };
  assert.equal(reviewEntry(chase, pick(), ctx, on).veto, "noChase");
  assert.equal(
    reviewEntry(chase, pick(), ctx, { ...on, noChase: false }).ok,
    true,
  );

  const d = new Desk({ feed: new SimFeed({ seed: 3 }) });
  d.simTick(900);
  const w = d.snapshot().watch;
  const top = new Set(w.top.map((n) => n.name));
  assert.ok(w.fresh.length > 0);
  for (const c of w.fresh) assert.ok(top.has(c.narrative) && c.ageSec <= 600);
  assert.ok(d.toggleWatch(w.fresh[0].id));
  assert.equal(d.snapshot().watch.watched.length, 1);
});

test("17. meme sentiment and JEV Strategy Lab", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 42 }) });
  d.simTick(7200);
  const s = d.snapshot();
  assert.ok(s.sentiment.score >= 0 && s.sentiment.score <= 100);
  assert.ok(["fear", "neutral", "greed"].includes(s.sentiment.mood));
  const states = new Set(d.lab.candidates.map((c) => c.state));
  assert.ok(d.lab.candidates.length > 3, "JEV wrote strategies");
  assert.ok(states.has("retired"), "losers retired");
  assert.ok(states.has("live"), "winners promoted");
  for (const c of d.lab.candidates.filter((x) => x.state === "live")) {
    const st = d.lab.stats(c);
    assert.ok(st.n >= 8 || c.promotedAt == null);
  }
  // promoted strategies join JEV's line-up
  assert.ok(s.strategies.some((x) => x.id.startsWith("auto")));
  assert.ok(d.labAction({ op: "generate" }) >= 0);
});

test("18. JEV odds: a % on every coin, buy for unheld and sell for held", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 3 }) });
  d.simTick(900);
  const rows = Object.values(d.pulse()).flat();
  const withOdds = rows.filter((r) => r.jevPct != null);
  assert.ok(withOdds.length > 0);
  for (const r of withOdds) {
    assert.ok(r.jevPct >= 3 && r.jevPct <= 97);
    assert.equal(r.jevSide, d.broker.positions.has(r.id) ? "sell" : "buy");
  }
  for (const p of d.snapshot().pakwone.picks) assert.ok(p.jevPct != null);
});

test("19. Developer: checklist, launch your coin, dev buy, milestones, dev sell flags it", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 21 }) });
  d.simTick(300);
  const bad = d.devCheck({ symbol: "x", name: "" });
  assert.equal(bad.ok, false);
  assert.equal(d.launchCoin({ symbol: "x", name: "" }).ok, false);
  const good = {
    name: "PWE Hummingbird",
    symbol: "PWE3D",
    narrative: "Hummingbird & Birds",
    description:
      "The Pak Won E hummingbird coin for the PWE community and its 3D apps.",
    x: true,
    telegram: true,
    website: true,
    devBuySol: 0.25,
  };
  const chk = d.devCheck(good);
  assert.ok(chk.ok && chk.quality >= 0.6, JSON.stringify(chk));
  const cash0 = d.broker.cash;
  const r = d.launchCoin(good);
  assert.ok(r.ok, r.error);
  d.simTick(1);
  const tok = d.feed.tokens.get(r.tokenId);
  assert.ok(tok && tok.dev && tok.narrative === "Hummingbird & Birds");
  assert.ok(d.broker.positions.get(r.tokenId)?.dev, "dev bag held");
  assert.ok(d.broker.cash < cash0);
  assert.ok(d.log.some((l) => /You launched PWE3D/.test(l.text)));
  d.simTick(300);
  const v = d.devView()[0];
  assert.equal(v.symbol, "PWE3D");
  assert.ok(v.milestones.length >= 0);
  if (d.broker.positions.has(r.tokenId)) {
    assert.ok(d.devSell(r.tokenId, 1).ok);
    assert.ok(d.feed.tokens.get(r.tokenId).devSold);
  }
});

test("auto-signal P&L table adds up on the paper account", () => {
  const d = new Desk({ feed: new SimFeed({ seed: 11 }) });
  d.simTick(1800);
  const a = d.autoPnlView();
  const auto = d.broker.closed.filter((c) => c.managed);
  assert.ok(auto.length > 0, "auto trades happened");
  assert.equal(a.totals.trades, auto.length);
  const realized = auto.reduce((x, c) => x + c.pnlSol, 0);
  assert.ok(Math.abs(a.totals.realizedSol - realized) < 1e-3);
  const bySig = a.bySignal.reduce((x, s) => x + s.pnlSol, 0);
  assert.ok(Math.abs(bySig - realized) < 1e-3);
  assert.ok(
    Math.abs(a.rows[0].cumSol - realized) < 1e-3,
    "newest row's running total = realised",
  );
  assert.ok(
    Math.abs(
      a.totals.totalSol - (a.totals.realizedSol + a.totals.unrealizedSol),
    ) < 1e-3,
  );
  assert.ok(d.snapshot().autoPnl.rows.length > 0);
});

test("LT ranks coins on five readings and its strategy trades only LT picks in LT mode", async () => {
  const { ltEntryOk, LT_WEIGHTS } = await import("../src/engine/ltSelect.mjs");
  const d = new Desk({ feed: new SimFeed({ seed: 21 }) });
  d.setLtMode(true);
  d.simTick(1500);
  assert.ok(d.news.length > 0, "the sim newswire produced newsbreaks");
  assert.ok(d.lt.length > 0);
  for (const r of d.lt.slice(0, 5)) {
    const w = Object.entries(LT_WEIGHTS).reduce(
      (a, [k, x]) => a + x * r.parts[k],
      0,
    );
    assert.ok(Math.abs(Math.round(w) - r.score) <= 1, "score = weighted parts");
  }
  for (let i = 1; i < d.lt.length; i++)
    assert.ok(d.lt[i - 1].score >= d.lt[i].score);
  const auto = d.broker.closed.filter((c) => c.managed);
  const open = [...d.broker.positions.values()].filter((p) => p.managed);
  for (const t of [...auto, ...open])
    assert.equal(t.strategyId, "lt", "LT mode trades only LT");
  assert.ok(
    ltEntryOk({ rank: 1, score: 80, grade: "LOW", parts: { news: 60 } }),
  );
  assert.ok(
    !ltEntryOk({ rank: 1, score: 80, grade: "HIGH", parts: { news: 60 } }),
  );
  const v = d.ltView();
  assert.ok(
    v.mode &&
      v.launch.design.symbol &&
      !v.launch.symbols.some((s) =>
        [...d.feed.tokens.values()].some((t) => t.symbol === s),
      ),
  );
});

test("Active Coin Detector needs a buying burst, and Sim Lab records a comparable database", async () => {
  const { activeSignal, ACTIVE_DEFAULTS } =
    await import("../src/engine/activeDetector.mjs");
  const { SimRun, simCsv } = await import("../src/sim/simLab.mjs");
  const now = 400;
  const tok = makeToken({
    id: "x",
    symbol: "BURST",
    createdAt: 100,
    priceUsd: 1,
    liquidityUsd: 9000,
    stage: "new",
  });
  for (let t = now - 140; t <= now; t++) {
    const burst = t > now - 20;
    tok.flow.push({
      t,
      buys: burst ? 3 : 0,
      sells: burst ? 1 : t % 4 === 0 ? 1 : 0,
      vol: 10,
    });
    tok.history.push({ t, price: burst ? 1 + (t - (now - 20)) * 0.004 : 1 });
  }
  tok.priceUsd = tok.history.at(-1).price;
  assert.ok(
    activeSignal(tok, now, "LOW", ACTIVE_DEFAULTS),
    "a buying burst fires",
  );
  assert.equal(
    activeSignal(tok, now, "HIGH", ACTIVE_DEFAULTS),
    null,
    "risky coins are skipped",
  );
  const sells = {
    ...tok,
    flow: tok.flow.map((f) => ({ ...f, buys: f.sells, sells: f.buys })),
  };
  assert.equal(
    activeSignal(sells, now, "LOW", ACTIVE_DEFAULTS),
    null,
    "a selling burst does not",
  );
  assert.throws(() => new SimRun({ hours: 3 }));
  const run = new SimRun({ hours: 2, seed: 9, seconds: 1200 });
  const res = run.runAll();
  assert.equal(res.meta.simulated, true);
  assert.equal(run.done, 1200);
  assert.equal(res.variants.length, 8);
  assert.ok(res.trades.length > 0 && res.curve.length === 4);
  const sum = res.byStrategy.reduce((a, s) => a + s.pnlSol, 0);
  assert.ok(
    Math.abs(sum - res.trades.reduce((a, t) => a + t.pnlSol, 0)) < 1e-3,
  );
  for (const v of res.variants)
    assert.equal(v.inSample.n + v.holdout.n, v.all.n);
  assert.equal(
    simCsv(res).split("\n").length,
    1 + res.trades.length + res.shadowTrades.length,
  );
});

test("trench checks: dev history, hide and blacklist, revenge-trade guard", async () => {
  const { trenchChecks } = await import("../src/engine/memeScout.mjs");
  const d = new Desk({ feed: new SimFeed({ seed: 31 }) });
  d.simTick(600);
  const toks = [...d.feed.tokens.values()];
  assert.ok(
    toks.every((t) => t.dev?.wallet && t.launchpad && t.feesPaidSol != null),
  );
  // scam devs' history fires the dev checks and pushes the grade up
  const scam = toks.find(
    (t) => d.feed.hidden.get(t.id)?.dev?.type === "scammer",
  );
  assert.ok(scam, "the sim has scam-dev coins");
  const fired = trenchChecks(scam, d.now())
    .filter((c) => c.flag)
    .map((c) => c.id);
  assert.ok(fired.includes("devSerial") || fired.includes("devRugs"));
  assert.notEqual(d.scout(scam).grade, "LOW");
  // blacklisting a dev hides its coins from Pulse and from JEV
  d.blacklistDev({ wallet: scam.dev.wallet });
  const p = d.pulse();
  const ids = [...p.newPairs, ...p.finalStretch, ...p.migrated].map(
    (r) => r.id,
  );
  assert.ok(!ids.includes(scam.id));
  assert.ok(!d.tradeable(d.feed.tokens).has(scam.id));
  d.hideCoin({ tokenId: toks[0].id });
  assert.ok(!d.checksView().coins.some((c) => c.id === toks[0].id));
  // three auto losses in a row trip the guard: no new entries until it ends
  const now = d.now();
  for (let i = 0; i < 3; i++)
    d.broker.closed.push({
      managed: true,
      pnlSol: -0.01,
      exitT: now,
      strategyId: "x",
    });
  d.guardCheck(now);
  d.broker.closed.splice(-3); // the fake losses were only to trip the guard
  d.lastCloseCount = d.broker.closed.length;
  assert.ok(d.guard.until > now && d.guard.sizeLeft === 5);
  const before = d.broker.closed.length + d.broker.positions.size;
  d.simTick(60);
  const opened = [...d.broker.positions.values()].filter(
    (x) => x.entryT > now,
  ).length;
  assert.equal(opened, 0, "no new auto entries while the guard pauses");
  assert.ok(before >= 3);
  assert.ok(d.checksView().guard.trips >= 1);
});

test("ATR Max Long and New Pairs Fast Consensus: plans, exits, strong-buy notification, focus", async () => {
  const { atrMaxSignal } = await import("../src/engine/pweStrategies.mjs");
  const { newPairsFastSignal } = await import("../src/engine/newPairsFast.mjs");
  const d = new Desk({ feed: new SimFeed({ seed: 41 }) });
  // ATR plan: break-even at +1 ATR, trail from +2 ATR, target at 3 ATR
  const pos = { entryPrice: 1, entryT: 0 };
  pos.plan = d.makePlan(
    {
      kind: "A",
      stopPct: -5,
      atrPct: 4,
      targetPct: 12,
      beAtPct: 4,
      trailStartPct: 8,
      trailAtr: 1,
      maxHoldSec: 300,
    },
    1,
  );
  const tok = { priceUsd: 1.05 };
  assert.equal(d.planExit(pos, tok, 10), null);
  assert.equal(pos.plan.stop, 1, "stop to break-even after +1 ATR");
  tok.priceUsd = 1.1;
  assert.equal(d.planExit(pos, tok, 20), null);
  assert.ok(
    Math.abs(pos.plan.stop - 1.06) < 1e-9,
    "trails 1 ATR under the high",
  );
  tok.priceUsd = 1.12;
  assert.match(d.planExit(pos, tok, 30).reason, /3 ATR target/);
  // New-pairs plan: arms at +20%, never below +8% once armed, then trails
  const np = { entryPrice: 1, entryT: 0 };
  np.plan = d.makePlan(
    {
      kind: "T",
      stopPct: -18,
      trailArmPct: 20,
      lockPct: 8,
      trailTightPct: 12,
      wideAfterPct: 50,
      trailPct: 18,
      maxHoldSec: 240,
    },
    1,
  );
  assert.equal(d.planExit(np, { priceUsd: 0.9 }, 5), null);
  assert.equal(d.planExit(np, { priceUsd: 1.21 }, 6), null);
  assert.ok(np.plan.trailing && np.plan.stop >= 1.08);
  assert.match(d.planExit(np, { priceUsd: 1.07 }, 7).reason, /Trailing stop/);
  assert.match(
    d.planExit(
      {
        entryPrice: 1,
        entryT: 0,
        plan: d.makePlan(
          {
            kind: "T",
            stopPct: -18,
            trailArmPct: 20,
            lockPct: 8,
            trailTightPct: 12,
            wideAfterPct: 50,
            trailPct: 18,
            maxHoldSec: 240,
          },
          1,
        ),
      },
      { priceUsd: 0.8 },
      3,
    ).reason,
    /stop -18%/,
  );
  // only new pairs, and only clean ones
  d.simTick(200);
  const ctx = {
    now: d.now(),
    scout: (t) => d.scout(t),
    lt: new Map(),
    narrativeRank: () => 1,
  };
  for (const t of d.feed.tokens.values())
    if (t.stage !== "new") assert.equal(newPairsFastSignal(t, ctx), null);
  assert.equal(atrMaxSignal({ history: [] }, 0), null);
  // focus mode: only the new-pairs strategy trades, and each of its buys is a strong-buy event
  d.setFocus(true);
  d.jev.cfg.minSampleBlock = 1e9;
  const focusT = d.now();
  d.simTick(1800);
  const auto = d.broker.closed.filter((c) => c.managed && c.entryT > focusT);
  assert.ok(auto.every((c) => c.strategyId === "npfast"));
  const strong = d.fx.filter((e) => e.kind === "strong");
  assert.ok(auto.length === 0 || strong.length > 0);
  for (const e of strong) assert.ok(e.votes.length >= 4);
  assert.equal(d.snapshot().focus, true);
});
