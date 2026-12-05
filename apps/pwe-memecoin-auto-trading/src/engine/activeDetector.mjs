// Active Coin Detector · finds memecoins that just became active and buys the burst.
//
// "Active" = trading suddenly picks up. For each coin it compares the last `burstSec`
// seconds of trades with the coin's normal pace over the previous `baseSec` seconds, and
// asks that the burst is mostly buyers, the price is rising but not already blown off,
// there is enough liquidity to get out, and the coin is young (or just migrated).
// Exits are Trade ERP's (managed positions), or the simple shadow exits in the sim lab.

import { changePct } from "../util.mjs";

export const ACTIVE_DEFAULTS = {
  burstSec: 20, // the "now" window
  baseSec: 120, // the "normal pace" window before it
  minBurst: 2.5, // trades per second now ÷ normal pace
  minTrades: 12, // trades in the burst window
  minBuyShare: 0.62, // buyers' share of burst trades
  minMove: 3, // % price change over the burst window
  maxChase: 45, // skip if already up more than this % in 1 minute
  minLiqUsd: 1500,
  maxAgeSec: 900, // young coins…
  migratedWithinSec: 300, // …or ones that just migrated
};

/** Shadow-test variants the simulation lab compares (the defaults are variant A). */
export const ACTIVE_VARIANTS = [
  { id: "A", ...ACTIVE_DEFAULTS },
  { id: "B", ...ACTIVE_DEFAULTS, minBurst: 3.5, minTrades: 16 },
  { id: "C", ...ACTIVE_DEFAULTS, minBurst: 2, minBuyShare: 0.58 },
  { id: "D", ...ACTIVE_DEFAULTS, minBuyShare: 0.7, minMove: 5 },
  { id: "E", ...ACTIVE_DEFAULTS, maxChase: 25 },
  { id: "F", ...ACTIVE_DEFAULTS, maxChase: 80, minMove: 8 },
  { id: "G", ...ACTIVE_DEFAULTS, minBurst: 3, minTrades: 24 },
  { id: "H", ...ACTIVE_DEFAULTS, burstSec: 10, baseSec: 60, minTrades: 8 },
];

/** Activity readings for one coin (also shown on the Sim Lab tab). */
export function activity(tok, now, p = ACTIVE_DEFAULTS) {
  let bTr = 0;
  let bBuys = 0;
  let baseTr = 0;
  for (const f of tok.flow ?? []) {
    const age = now - f.t;
    if (age < p.burstSec) {
      bTr += f.buys + f.sells;
      bBuys += f.buys;
    } else if (age < p.burstSec + p.baseSec) baseTr += f.buys + f.sells;
  }
  const paceNow = bTr / p.burstSec;
  const paceBase = baseTr / p.baseSec;
  return {
    trades: bTr,
    buyShare: bTr ? bBuys / bTr : 0,
    burst: paceNow / Math.max(paceBase, 0.05),
    move: changePct(tok, now, p.burstSec),
    move1m: changePct(tok, now, 60),
  };
}

/** Entry signal or null. `grade` is the Meme Scout grade. */
export function activeSignal(tok, now, grade, p = ACTIVE_DEFAULTS, pre = null) {
  if (tok.rugged || tok.devSold || tok.stage === "dead") return null;
  if (grade !== "LOW" && grade !== "MED") return null;
  const age = now - tok.createdAt;
  const young = age <= p.maxAgeSec;
  const fresh =
    tok.stage === "migrated" &&
    tok.migratedAt != null &&
    now - tok.migratedAt <= p.migratedWithinSec;
  if (!young && !fresh) return null;
  if ((tok.liquidityUsd ?? 0) < p.minLiqUsd) return null;
  const a =
    pre && pre.burstSec === p.burstSec && pre.baseSec === p.baseSec
      ? pre.a
      : activity(tok, now, p);
  if (a.trades < p.minTrades || a.burst < p.minBurst) return null;
  if (a.buyShare < p.minBuyShare || a.move < p.minMove || a.move1m > p.maxChase)
    return null;
  const score = Math.min(
    95,
    50 +
      Math.min(20, a.burst * 4) +
      (a.buyShare - 0.5) * 60 +
      Math.min(10, a.move / 2),
  );
  return {
    score,
    activity: a,
    why: `active burst ${a.burst.toFixed(1)}x normal pace · ${a.trades} trades in ${p.burstSec}s · ${Math.round(a.buyShare * 100)}% buys · +${a.move.toFixed(1)}%${fresh ? " · just migrated" : ""}`,
  };
}
