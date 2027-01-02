// ⚡ Launch racer, the rules: paper trades on brand-new Solana coins, the same
// coins bought at once with a small and with the largest slippage, so the two
// can be compared (Eugenius, 2026-12-28: "make it with the largest slippage and
// see"). Pure: no page, no network, no wallet. launchdesk.js feeds it prices,
// tools/launch-replay.mjs feeds it recorded ones.

import { AGENT_DEFAULTS, decideExit } from "./agents.js?v=e363210a";
import { sandwichRisk } from "./mev.js?v=e363210a";
import { API } from "./config.js?v=e363210a";

export const RECENT_URL = `${API.jupiterPrice}/tokens/v2/recent`;

// The accounts, side by side. bps = how far the price may run between the click
// and the fill before the buy is refused.
export const LANES = [
  { id: "s1", bps: 100, label: "1% slippage" },
  { id: "s20", bps: 2000, label: "20% slippage (largest)" },
];

export const RACE = {
  startUsd: 1000,
  tradeUsd: 30,
  maxOpen: 5, // trades at once, per account
  maxAgeS: 30, // buys only in a coin's first 30 seconds
  minTraders: 5,
  minBuys: 6,
  buyRatio: 2, // this many buys for every sell
  maxDevMints: 0, // skip a maker with more earlier coins; 0 = any maker
  poolShare: 0.05, // at most 5% of the pool in one buy
  fillMs: 4000, // the price a fill gets is read at least this much later
  sameMs: 10_000, // Jupiter repeats a reading for seconds: an unchanged price only counts after this
  feePct: 1.25, // pump.fun's own fee, each way
  netUsd: 0.25, // priority fee and tip, each way
  sandwichChance: 0.15, // as in the simulator (sim.js COSTS)
  retries: 3,
  staleMs: 60_000, // no price for this long: closed at the last one
  exits: { ...AGENT_DEFAULTS },
};

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

// One coin of Jupiter's newest-coins list -> what the race needs, or null.
export function readLaunch(x) {
  const at = Date.parse(x?.firstPool?.createdAt || x?.createdAt || "");
  if (!x?.id || !Number.isFinite(at)) return null;
  const s = x.stats5m || {};
  return {
    mint: String(x.id),
    symbol: String(x.symbol || "?").slice(0, 16),
    name: String(x.name || "").slice(0, 40),
    at,
    px: num(x.usdPrice),
    liq: num(x.liquidity),
    mcap: num(x.mcap),
    pump: x.launchpad === "pump.fun",
    buys: num(s.numBuys),
    sells: num(s.numSells),
    traders: num(s.numTraders),
    devMints: num(x.audit?.devMints),
    freezable: x.audit?.freezeAuthorityDisabled === false,
    mintable: x.audit?.mintAuthorityDisabled === false,
  };
}

// Why a launch isn't bought yet, or "" when it is.
export function launchNo(c, now, cfg = RACE) {
  const age = (now - c.at) / 1000;
  if (age > cfg.maxAgeS) return `older than ${cfg.maxAgeS} s`;
  if (c.freezable) return "its maker can freeze your coins";
  if (c.mintable) return "its maker can print more coins";
  if (!(c.px > 0) || !(c.liq > 0)) return "no price yet";
  if (cfg.maxDevMints > 0 && c.devMints > cfg.maxDevMints)
    return `its maker already made ${c.devMints.toLocaleString("en-US")} coins`;
  if (c.traders < cfg.minTraders)
    return `${c.traders} of ${cfg.minTraders} traders so far`;
  if (c.buys < cfg.minBuys) return `${c.buys} of ${cfg.minBuys} buys so far`;
  if (c.buys < c.sells * cfg.buyRatio) return "too many sells";
  return "";
}

// Dollars on the side of the pool a trade meets. Listed liquidity counts both
// sides, except on pump.fun's own curve, where Jupiter lists about one (checked
// on new coins, 2026-12-28). A coin leaves the curve at about $20K.
const CURVE_CAP = 15_000;
const PUMP_SUPPLY = 1e9;
const depth = (c, px) =>
  Math.max(num(c?.liq), 1) / (c?.pump && px * PUMP_SUPPLY < CURVE_CAP ? 1 : 2);
// What a trade gives up to its own weight in the pool, 0-0.9.
const impact = (usd, side) => Math.min(0.9, usd / (usd + side));

export const newLane = (l, cfg = RACE) => ({
  id: l.id,
  cash: cfg.startUsd,
  open: [], // { mint, symbol, costUsd, qty, entry, openedAt, peakPct, px, ... }
  closed: [], // { mint, symbol, costUsd, backUsd, pnlUsd, why, heldS, ageS, at }
  missed: 0, // buys given up because the price ran past the slippage
  tries: 0,
});

export class LaunchRace {
  constructor({
    cfg = {},
    lanes = LANES,
    saved = null,
    rand = Math.random,
  } = {}) {
    this.cfg = { ...RACE, ...cfg };
    this.lanes = lanes;
    this.rand = rand;
    this.books = Object.fromEntries(
      lanes.map((l) => [l.id, { ...newLane(l, this.cfg), ...saved?.[l.id] }]),
    );
    this.coins = new Map(); // mint -> the last reading
    this.orders = []; // { lane, side, mint, at, ref, usd, tries, sandwich, why }
    this.done = new Set(); // coins already decided on
    this.log = []; // newest first
  }
  // Coins whose price still matters: open trades and orders on their way.
  mints() {
    const out = new Set(this.orders.map((o) => o.mint));
    for (const b of Object.values(this.books))
      for (const p of b.open) out.add(p.mint);
    return [...out];
  }
  // Keeps the last known price when a reading comes without one.
  see(c, now) {
    const old = this.coins.get(c.mint);
    if (!(c.px > 0) && old?.px > 0) return;
    const same = old && old.px === c.px && old.buys === c.buys;
    this.coins.set(c.mint, {
      ...c,
      liq: c.liq || old?.liq || 0,
      seen: now,
      moved: same ? old.moved : now,
    });
  }
  // Has a price come in that is newer than the order?
  arrived(o, c) {
    if (!(c?.px > 0)) return false;
    const { fillMs, sameMs } = this.cfg;
    return c.seen - o.at >= (c.moved > o.at ? fillMs : sameMs);
  }
  say(kind, text, now) {
    this.log.unshift({ at: now, kind, text });
    this.log.length = Math.min(this.log.length, 60);
  }
  // A fresh read of the newest coins.
  launches(list, now = Date.now(), buying = true) {
    for (const c of list) {
      this.see(c, now);
      if (!buying || this.done.has(c.mint) || launchNo(c, now, this.cfg))
        continue;
      this.done.add(c.mint);
      this.order(c, now);
    }
    if (this.coins.size > 600) {
      const keep = new Set(this.mints());
      for (const [m, c] of this.coins)
        if (!keep.has(m) && now - c.at > 300_000) this.coins.delete(m);
    }
    if (this.done.size > 5000) this.done = new Set([...this.done].slice(-2500));
    this.step(now);
  }
  // Fresh prices: { mint: { px, liq } }.
  prices(map, now = Date.now()) {
    for (const [m, v] of Object.entries(map)) {
      const c = this.coins.get(m) || { mint: m, symbol: "?", at: now };
      if (v.px > 0) this.see({ ...c, px: v.px, liq: v.liq || 0 }, now);
    }
    this.step(now);
  }
  order(c, now) {
    // The same luck for every account, so only the slippage differs.
    const sandwich = this.rand() < this.cfg.sandwichChance;
    for (const l of this.lanes) {
      const b = this.books[l.id];
      const usd = Math.min(this.cfg.tradeUsd, c.liq * this.cfg.poolShare);
      if (
        b.open.length +
          this.orders.filter((o) => o.lane === l.id && o.side === "buy")
            .length >=
        this.cfg.maxOpen
      )
        continue;
      if (b.cash < usd + this.cfg.netUsd) continue;
      b.tries++;
      this.orders.push({
        lane: l.id,
        side: "buy",
        mint: c.mint,
        at: now,
        ref: c.px,
        usd,
        tries: 0,
        sandwich,
      });
    }
  }
  step(now) {
    const keep = [];
    for (const o of this.orders) {
      const c = this.coins.get(o.mint);
      const lane = this.lanes.find((l) => l.id === o.lane);
      // A fill needs a price read after the order had time to arrive.
      if (!this.arrived(o, c)) {
        // No price ever came: a buy is dropped, a sale takes the last one.
        if (now - o.at < this.cfg.staleMs) keep.push(o);
        else if (o.side === "sell") this.sell(o, c, now);
        continue;
      }
      if (o.side === "sell") this.sell(o, c, now);
      else if ((c.px / o.ref - 1) * 10_000 <= lane.bps)
        this.buy(o, c, lane, now);
      else if (o.tries + 1 < this.cfg.retries)
        keep.push({ ...o, at: now, ref: c.px, tries: o.tries + 1 });
      else {
        this.books[o.lane].missed++;
        this.say(
          "miss",
          `${lane.label}: missed ${c.symbol}, the price ran away`,
          now,
        );
      }
    }
    this.orders = keep;
    for (const l of this.lanes)
      for (const p of this.books[l.id].open) this.watch(l, p, now);
  }
  buy(o, c, lane, now) {
    const b = this.books[lane.id];
    const { cfg } = this;
    const lost = o.sandwich
      ? sandwichRisk({
          usd: o.usd,
          liquidity: 2 * depth(c, c.px),
          slippageBps: lane.bps,
        })?.lossPct || 0
      : 0;
    const net =
      o.usd *
      (1 - cfg.feePct / 100) *
      (1 - impact(o.usd, depth(c, c.px))) *
      (1 - lost / 100);
    const costUsd = o.usd + cfg.netUsd;
    b.cash -= costUsd;
    b.open.push({
      mint: c.mint,
      symbol: c.symbol,
      costUsd,
      qty: net / c.px,
      entry: o.usd / (net / c.px), // the price really paid
      px: c.px,
      openedAt: now,
      peakPct: 0,
      ageS: Math.round((now - c.at) / 1000),
      ranPct: (c.px / o.ref - 1) * 100,
      sandwichPct: lost,
    });
    this.say(
      "buy",
      `${lane.label}: bought ${c.symbol} ${Math.round((now - c.at) / 1000)} s after launch`,
      now,
    );
  }
  watch(lane, p, now) {
    if (
      this.orders.some(
        (o) => o.side === "sell" && o.lane === lane.id && o.mint === p.mint,
      )
    )
      return;
    const c = this.coins.get(p.mint);
    if (c?.px > 0) p.px = c.px;
    const ex = decideExit(
      { costEth: p.entry, peakPct: p.peakPct, openedAt: p.openedAt / 1000 },
      p.px,
      now / 1000,
      this.cfg.exits,
    );
    p.peakPct = ex.peakPct;
    const stale = now - (c?.seen ?? p.openedAt) > this.cfg.staleMs;
    if (ex.exit || stale)
      this.orders.push({
        lane: lane.id,
        side: "sell",
        mint: p.mint,
        at: now,
        why: ex.exit ? ex.reason : "no more prices",
      });
  }
  // Sales always go through at the price that is there: getting out matters
  // more than the price, as in the terminal.
  sell(o, c, now) {
    const b = this.books[o.lane];
    const i = b.open.findIndex((p) => p.mint === o.mint);
    if (i < 0) return;
    const [p] = b.open.splice(i, 1);
    const { cfg } = this;
    const px = c?.px > 0 ? c.px : p.px;
    const gross = p.qty * px;
    const backUsd = Math.max(
      0,
      gross * (1 - impact(gross, depth(c, px))) * (1 - cfg.feePct / 100) -
        cfg.netUsd,
    );
    b.cash += backUsd;
    b.closed.push({
      mint: p.mint,
      symbol: p.symbol,
      costUsd: p.costUsd,
      backUsd,
      pnlUsd: backUsd - p.costUsd,
      why: o.why,
      heldS: Math.round((now - p.openedAt) / 1000),
      ageS: p.ageS,
      ranPct: p.ranPct,
      at: now,
    });
    this.say(
      backUsd >= p.costUsd ? "win" : "loss",
      `${this.lanes.find((l) => l.id === o.lane).label}: sold ${p.symbol}, ${backUsd >= p.costUsd ? "+" : "−"}$${Math.abs(backUsd - p.costUsd).toFixed(2)} (${o.why})`,
      now,
    );
  }
  // Results of one account so far, finished trades only.
  sum(id) {
    const b = this.books[id];
    const n = b.closed.length;
    const wins = b.closed.filter((t) => t.pnlUsd > 0).length;
    const pnl = b.closed.reduce((a, t) => a + t.pnlUsd, 0);
    const cost = b.closed.reduce((a, t) => a + t.costUsd, 0);
    const ages = [...b.closed, ...b.open]
      .map((t) => t.ageS)
      .sort((x, y) => x - y);
    return {
      n,
      wins,
      winPct: n ? (wins / n) * 100 : null,
      pnlUsd: pnl,
      perTradePct: cost ? (pnl / cost) * 100 : null,
      open: b.open.length,
      tries: b.tries,
      missed: b.missed,
      ageS: ages.length ? ages[Math.floor(ages.length / 2)] : null,
      cash: b.cash,
    };
  }
}
