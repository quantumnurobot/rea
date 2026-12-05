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

export class TradeErp {
  constructor(cfg) {
    this.cfg = cfg;
    this.win = DEFAULT_WIN.slice();
    this.loss = DEFAULT_LOSS.slice();
    this.samples = { win: 0, loss: 0 };
    this.fired = {}; // rule -> count
  }

  /** Re-learn the winner / loser curves from closed trades. */
  learn(closed) {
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
      pos.erp = this.classify(pos, now);
      if (
        sec >= c.earlyCut.fromSec &&
        sec < c.earlyCut.toSec &&
        pnl <= c.earlyCut.pnlPct &&
        pos.erp === "LOSER-LIKE"
      )
        rule = "Early Cut";
      else if (sec >= c.erpStop.afterSec && pnl <= c.erpStop.pnlPct)
        rule = "ERP Stop";
      else if (pnl >= c.peakExit.pnlPct) rule = "Peak Exit";
      else if (
        pos.peakPct >= c.trail.armPct &&
        pnl <= pos.peakPct * (1 - c.trail.givebackFrac)
      )
        rule = "Trail";
      else if (sec >= c.peakExit.maxHoldSec) rule = "Time Exit";
    }
    if (rule) this.fired[rule] = (this.fired[rule] ?? 0) + 1;
    return rule;
  }
}
