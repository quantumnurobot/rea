// Sim Lab · run the whole platform on a simulated market for 2, 5 or 8 hours.
//
// A run builds its own Desk on its own seeded SimFeed (your real paper accounts are not
// touched), turns auto trading on and records a database of:
//   - every paper trade JEV made, by strategy (the Active Coin Detector included)
//   - shadow trades for 8 Active Coin Detector variants, with the same simple exits, so
//     the variants are compared fairly
//   - an equity curve every 5 minutes
// The best variant is chosen on the first 60% of the run (in-sample) and then checked on
// the last 40% it never saw (holdout). Everything is simulated; none of it is a
// prediction of real results.

import { Desk } from "../desk.mjs";
import { SimFeed } from "../market/simFeed.mjs";
import {
  activity,
  activeSignal,
  ACTIVE_VARIANTS,
} from "../engine/activeDetector.mjs";
import { narrativeOf } from "../engine/pakwoneCode.mjs";
import { round } from "../util.mjs";

export const SIM_HOURS = [2, 5, 8];
export const SHADOW_EXITS = {
  tpPct: 35,
  slPct: -15,
  trailArmPct: 15,
  trailGivebackPct: 12,
  maxHoldSec: 240,
  costPct: 2.5, // fees + slippage, round trip
};
const IN_SAMPLE = 0.6;
const MIN_N = 10;

function stats(trades, pnlKey = "pnlPct") {
  const n = trades.length;
  if (!n)
    return { n: 0, winRate: 0, avgPct: 0, totalPct: 0, profitFactor: null };
  const wins = trades.filter((t) => t[pnlKey] > 0);
  const gw = wins.reduce((a, t) => a + t[pnlKey], 0);
  const gl = trades
    .filter((t) => t[pnlKey] <= 0)
    .reduce((a, t) => a - t[pnlKey], 0);
  const total = trades.reduce((a, t) => a + t[pnlKey], 0);
  return {
    n,
    winRate: round((wins.length / n) * 100, 1),
    avgPct: round(total / n, 2),
    totalPct: round(total, 1),
    profitFactor: gl > 0 ? round(gw / gl, 2) : null,
  };
}

export class SimRun {
  /** `seconds` overrides the length (tests only). */
  constructor({ hours = 2, seed = 1, seconds = null } = {}) {
    if (!SIM_HOURS.includes(hours))
      throw new Error(`hours must be one of ${SIM_HOURS.join(", ")}`);
    this.hours = hours;
    this.seed = seed;
    this.totalSec = seconds ?? hours * 3600;
    this.desk = new Desk({
      feed: new SimFeed({ seed }),
      // the session loss halt would stop a long run early; drawdown is reported instead
      config: { auto: { enabled: true, dailyLossSol: 1e9 } },
    });
    this.t0 = this.desk.now();
    this.done = 0;
    this.shadowOpen = new Map(); // `${variant}:${tokenId}` -> position
    this.shadowSeen = new Set();
    this.shadow = []; // closed shadow trades
    this.curve = [];
    this.startEquity = this.desk.broker.equity();
  }

  get finished() {
    return this.done >= this.totalSec;
  }

  progress() {
    return {
      done: this.done,
      total: this.totalSec,
      pct: round((this.done / this.totalSec) * 100, 1),
    };
  }

  /** Advance up to `sec` simulated seconds. */
  step(sec = 300) {
    const d = this.desk;
    const n = Math.min(sec, this.totalSec - this.done);
    for (let i = 0; i < n; i++) {
      d.simTick(1);
      this.done++;
      const now = d.now();
      this.shadowStep(now);
      if (this.done % 300 === 0 || this.done === this.totalSec)
        this.curve.push({
          min: Math.round(this.done / 60),
          equity: round(d.broker.equity(), 4),
        });
    }
    return this.progress();
  }

  shadowStep(now) {
    const d = this.desk;
    const X = SHADOW_EXITS;
    // exits
    for (const [k, p] of this.shadowOpen) {
      const tok = d.feed.tokens.get(p.tokenId);
      const price = tok?.priceUsd ?? p.last;
      p.last = price;
      const pnl = (price / p.entry - 1) * 100 - X.costPct;
      p.peak = Math.max(p.peak, pnl);
      let why = null;
      if (!tok || tok.rugged) why = tok ? "rug" : "delisted";
      else if (pnl >= X.tpPct) why = "take profit";
      else if (pnl <= X.slPct) why = "stop loss";
      else if (p.peak >= X.trailArmPct && pnl <= p.peak - X.trailGivebackPct)
        why = "trail";
      else if (now - p.t >= X.maxHoldSec) why = "time";
      if (why) {
        this.shadowOpen.delete(k);
        this.shadow.push({
          variant: p.variant,
          symbol: p.symbol,
          narrative: p.narrative,
          entryT: p.t - this.t0,
          exitT: now - this.t0,
          holdSec: now - p.t,
          pnlPct: round(Math.max(-100, pnl), 2),
          reason: why,
        });
      }
    }
    // entries: activity is computed once per coin and shared by every variant
    const pre = {
      burstSec: ACTIVE_VARIANTS[0].burstSec,
      baseSec: ACTIVE_VARIANTS[0].baseSec,
    };
    for (const tok of d.feed.tokens.values()) {
      if (tok.rugged || tok.stage === "dead" || !tok.flow?.length) continue;
      pre.a = activity(tok, now, ACTIVE_VARIANTS[0]);
      if (pre.a.trades < 8) continue;
      const grade = d.scout(tok).grade;
      for (const v of ACTIVE_VARIANTS) {
        const key = `${v.id}:${tok.id}`;
        if (this.shadowSeen.has(key)) continue;
        const sig = activeSignal(tok, now, grade, v, pre);
        if (!sig) continue;
        this.shadowSeen.add(key);
        this.shadowOpen.set(key, {
          variant: v.id,
          tokenId: tok.id,
          symbol: tok.symbol,
          narrative: narrativeOf(tok),
          entry: tok.priceUsd,
          last: tok.priceUsd,
          t: now,
          peak: -X.costPct,
        });
      }
    }
  }

  /** Run to the end synchronously (CLI and tests). */
  runAll(onProgress) {
    while (!this.finished) {
      const p = this.step(600);
      onProgress?.(p);
    }
    return this.result();
  }

  result() {
    const d = this.desk;
    const b = d.broker;
    const paper = b.closed
      .filter((c) => c.managed)
      .map((c) => ({
        strategy: c.strategy,
        strategyId: c.strategyId,
        symbol: c.symbol,
        entryT: c.entryT - this.t0,
        exitT: c.exitT - this.t0,
        holdSec: c.holdSec,
        entryPrice: c.entryPrice,
        exitPrice: c.exitPrice,
        pnlSol: round(c.pnlSol, 5),
        pnlPct: c.pnlPct,
        reason: c.reason,
      }));
    let peak = this.startEquity;
    let maxDD = 0;
    for (const p of this.curve) {
      peak = Math.max(peak, p.equity);
      maxDD = Math.max(maxDD, peak - p.equity);
    }
    const byId = {};
    for (const t of paper) (byId[t.strategyId] ??= []).push(t);
    const byStrategy = Object.entries(byId)
      .map(([id, ts]) => {
        const s = stats(ts);
        const pnlSol = ts.reduce((a, t) => a + t.pnlSol, 0);
        return {
          id,
          name: ts[0].strategy,
          ...s,
          pnlSol: round(pnlSol, 4),
          expectancySol: round(pnlSol / ts.length, 5),
        };
      })
      .sort((a, z) => z.pnlSol - a.pnlSol);
    const cut = this.totalSec * IN_SAMPLE;
    const variants = ACTIVE_VARIANTS.map((v) => {
      const ts = this.shadow.filter((t) => t.variant === v.id);
      const inS = stats(ts.filter((t) => t.entryT < cut));
      const out = stats(ts.filter((t) => t.entryT >= cut));
      const { id, ...params } = v;
      return { id, params, all: stats(ts), inSample: inS, holdout: out };
    });
    // choose on in-sample only; reward edge and sample size
    const fit = (s) => (s.n >= MIN_N ? s.avgPct * Math.sqrt(s.n) : -Infinity);
    const ranked = variants
      .slice()
      .sort((a, z) => fit(z.inSample) - fit(a.inSample));
    const best = fit(ranked[0].inSample) > -Infinity ? ranked[0] : null;
    const bestStrategy =
      byStrategy
        .filter((s) => s.n >= MIN_N)
        .sort((a, z) => z.expectancySol - a.expectancySol)[0] ?? null;
    const endEquity = b.equity();
    return {
      meta: {
        kind: "pwe-meme-sim-run",
        simulated: true,
        hours: this.hours,
        seed: this.seed,
        simSeconds: this.done,
        coinsLaunched: d.feed.seq,
        newsbreaks: d.news.length,
        shadowExits: SHADOW_EXITS,
        note: "Simulated market. Results describe this simulation only and are not a forecast of real trading.",
      },
      paper: {
        startSol: round(this.startEquity, 4),
        endEquity: round(endEquity, 4),
        pnlSol: round(endEquity - this.startEquity, 4),
        maxDrawdownSol: round(maxDD, 4),
        ...stats(paper),
      },
      byStrategy,
      bestStrategy,
      variants,
      bestVariant: best
        ? {
            id: best.id,
            params: best.params,
            inSample: best.inSample,
            holdout: best.holdout,
            holdsUp: best.holdout.n >= 5 && best.holdout.avgPct > 0,
          }
        : null,
      curve: this.curve,
      trades: paper,
      shadowTrades: this.shadow,
    };
  }
}

/** CSV of a run's paper trades and shadow trades. */
export function simCsv(r) {
  const rows = [
    "source,strategy_or_variant,symbol,entry_sec,exit_sec,hold_sec,pnl_pct,pnl_sol,reason",
    ...r.trades.map((t) =>
      [
        "paper",
        t.strategy,
        t.symbol,
        t.entryT,
        t.exitT,
        t.holdSec,
        t.pnlPct,
        t.pnlSol,
        t.reason,
      ]
        .map(csvCell)
        .join(","),
    ),
    ...r.shadowTrades.map((t) =>
      [
        "shadow",
        `Active ${t.variant}`,
        t.symbol,
        t.entryT,
        t.exitT,
        t.holdSec,
        t.pnlPct,
        "",
        t.reason,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  return rows.join("\n");
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
