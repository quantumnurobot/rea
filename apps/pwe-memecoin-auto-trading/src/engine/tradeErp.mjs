// Trade ERP (Event-Related Potential), adapted from PWE Auto Trading for memecoins.
// Each open trade's path is compared with the average winning and losing paths
// learned from closed trades; the exit rules act on that comparison.

const DEFAULT_WIN = [3, 6, 12, 20, 25, 30];
const DEFAULT_LOSS = [-3, -6, -10, -14, -16, -18];

function valueAt(path, sec) {
  let v = null;
  for (const p of path) {
    if (p.sec <= sec) v = p.pnlPct;
    else break;
  }
  return v;
}

function interp(checkpoints, curve, sec) {
  if (sec <= checkpoints[0]) return (curve[0] * sec) / checkpoints[0];
  for (let i = 1; i < checkpoints.length; i++) {
    if (sec <= checkpoints[i]) {
      const f =
        (sec - checkpoints[i - 1]) / (checkpoints[i] - checkpoints[i - 1]);
      return curve[i - 1] + f * (curve[i] - curve[i - 1]);
    }
  }
  return curve[curve.length - 1];
}

/** ERP switches shown on the panel. Hard Stop is always on and cannot be switched off. */
export const ERP_RULES = [
  ["peakExit", "Peak Exit"],
  ["earlyCut", "Early Cut"],
  ["erpStop", "ERP Stop"],
  ["trail", "Trail"],
  ["timeExit", "Time Exit"],
  ["fastEntry", "Fast Entry"],
  ["gate", "ERP Gate"],
];

const SIG_STEP = 5; // seconds between points of the win signature
const SIG_MAX = 330;

function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;
  let ma = 0,
    mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let num = 0,
    da = 0,
    db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

/** Mean path (pnl % every SIG_STEP s) of trades still open at each step; needs ≥ minN. */
function meanPath(trades, minN = 3) {
  const out = [];
  for (let sec = 0; sec <= SIG_MAX; sec += SIG_STEP) {
    let sum = 0,
      n = 0;
    for (const t of trades) {
      if (sec > t.holdSec) continue;
      const v = sec === 0 ? 0 : valueAt(t.path, sec);
      if (v == null) continue;
      sum += v;
      n++;
    }
    if (n < minN) break;
    out.push(Math.round((sum / n) * 100) / 100);
  }
  return out;
}

export class TradeErp {
  constructor(cfg) {
    this.cfg = cfg;
    this.win = DEFAULT_WIN.slice();
    this.loss = DEFAULT_LOSS.slice();
    this.samples = { win: 0, loss: 0 };
    this.fired = {}; // rule -> count
    this.rules = {
      peakExit: true,
      earlyCut: true,
      erpStop: true,
      trail: true,
      timeExit: true,
      fastEntry: true,
      gate: false,
    };
    this.sig = null; // win signature, rebuilt in learn()
  }

  toggle(rule) {
    if (rule in this.rules) this.rules[rule] = !this.rules[rule];
    return this.rules[rule];
  }

  /**
   * Win signature: the average winning and losing paths second by second, where the
   * winners peak (the best exit), where the losers bottom out, the edge between them,
   * and each strategy's own average path scored against the two (r from -1 to +1).
   */
  signature(closed, names = {}) {
    const trades = closed.filter((t) => t.managed && t.path?.length);
    const winners = trades.filter((t) => t.pnlSol > 0);
    const losers = trades.filter((t) => t.pnlSol <= 0);
    const win = meanPath(winners);
    const loss = meanPath(losers);
    const all = meanPath(trades);
    let peak = null,
      trough = null;
    win.forEach((v, i) => {
      if (!peak || v > peak.pct) peak = { sec: i * SIG_STEP, pct: v };
    });
    loss.forEach((v, i) => {
      if (!trough || v < trough.pct) trough = { sec: i * SIG_STEP, pct: v };
    });
    const at = peak ? peak.sec / SIG_STEP : -1;
    const edge =
      peak && loss[at] != null
        ? Math.round((peak.pct - loss[at]) * 100) / 100
        : null;
    const byStrat = {};
    for (const t of trades) (byStrat[t.strategyId] ??= []).push(t);
    const strategies = Object.entries(byStrat)
      .map(([id, ts]) => {
        const path = meanPath(ts, 1);
        const r =
          win.length > 2 && loss.length > 2
            ? (pearson(path, win) - pearson(path, loss)) / 2
            : 0;
        const wins = ts.filter((t) => t.pnlSol > 0).length;
        return {
          id,
          name: names[id] ?? id,
          r: Math.round(r * 100) / 100,
          winRate: Math.round((wins / ts.length) * 100),
          trades: ts.length,
          state:
            ts.length < 10
              ? "LEARNING"
              : r >= 0.1
                ? "PROVEN"
                : r <= -0.1
                  ? "FADING"
                  : "NEUTRAL",
          path,
        };
      })
      .sort((a, b) => b.r - a.r || b.winRate - a.winRate);
    this.sig = {
      step: SIG_STEP,
      maxSec: SIG_MAX,
      win,
      loss,
      all,
      peak,
      trough,
      edge,
      traced: trades.length,
      wins: winners.length,
      losses: losers.length,
      winRate: trades.length
        ? Math.round((winners.length / trades.length) * 100)
        : 0,
      strategies,
      best: strategies.find((x) => x.trades >= 3) ?? null,
    };
    return this.sig;
  }

  /** ERP Gate: once a strategy is proven to trade like the losers, stop its entries. */
  gateBlocks(strategyId) {
    if (!this.rules.gate || !this.sig) return false;
    const s = this.sig.strategies.find((x) => x.id === strategyId);
    return Boolean(s && s.trades >= 10 && s.r <= -0.1);
  }

  /** Re-learn the winner / loser curves from closed trades. */
  learn(closed, names) {
    const cps = this.cfg.checkpoints;
    const acc = { win: cps.map(() => []), loss: cps.map(() => []) };
    for (const t of closed) {
      const side = t.pnlSol > 0 ? "win" : "loss";
      cps.forEach((c, i) => {
        const v = valueAt(t.path, c);
        if (v != null) acc[side][i].push(v);
      });
    }
    for (const side of ["win", "loss"]) {
      const n = acc[side][0].length;
      this.samples[side] = n;
      if (n >= 5) {
        this[side] = acc[side].map((arr, i) =>
          arr.length
            ? arr.reduce((a, b) => a + b, 0) / arr.length
            : this[side][i],
        );
      }
    }
    this.signature(closed, names);
  }

  winnerAt(sec) {
    return interp(this.cfg.checkpoints, this.win, sec);
  }

  loserAt(sec) {
    return interp(this.cfg.checkpoints, this.loss, sec);
  }

  /** WINNER-LIKE / LOSER-LIKE / NEUTRAL for an open position. */
  classify(pos, now) {
    const sec = now - pos.entryT;
    if (sec < 5) return "NEUTRAL";
    const w = this.winnerAt(sec);
    const l = this.loserAt(sec);
    const dw = Math.abs(pos.pnlPct - w);
    const dl = Math.abs(pos.pnlPct - l);
    if (dw < dl * 0.8) return "WINNER-LIKE";
    if (dl < dw * 0.8) return "LOSER-LIKE";
    return "NEUTRAL";
  }

  /** Fast Entry gate: a token must already show 60% of the winner curve's 15-second gain. */
  fastEntryMinPct() {
    if (!this.rules.fastEntry) return 0;
    return Math.max(2, 0.6 * this.winnerAt(15));
  }

  /** Returns the exit rule that fires, or null. `managed` = full ERP; else hard stop only. */
  exitFor(pos, token, now, managed = true) {
    const c = this.cfg;
    const sec = now - pos.entryT;
    const pnl = pos.pnlPct;
    let rule = null;
    if (token.rugged || pnl <= c.hardStopPct) rule = "Hard Stop";
    else if (managed) {
      const on = this.rules;
      pos.erp = this.classify(pos, now);
      if (
        on.earlyCut &&
        sec >= c.earlyCut.fromSec &&
        sec < c.earlyCut.toSec &&
        pnl <= c.earlyCut.pnlPct &&
        pos.erp === "LOSER-LIKE"
      )
        rule = "Early Cut";
      else if (
        on.erpStop &&
        sec >= c.erpStop.afterSec &&
        pnl <= c.erpStop.pnlPct
      )
        rule = "ERP Stop";
      else if (on.peakExit && pnl >= c.peakExit.pnlPct) rule = "Peak Exit";
      else if (
        on.trail &&
        pos.peakPct >= c.trail.armPct &&
        pnl <= pos.peakPct * (1 - c.trail.givebackFrac)
      )
        rule = "Trail";
      else if (on.timeExit && sec >= c.peakExit.maxHoldSec) rule = "Time Exit";
    }
    if (rule) this.fired[rule] = (this.fired[rule] ?? 0) + 1;
    return rule;
  }
}
