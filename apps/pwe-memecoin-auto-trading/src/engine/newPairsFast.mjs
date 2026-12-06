// New Pairs Fast Consensus · a long-only strategy for brand-new pairs.
//
// Only coins still on the bonding curve and 15 s to 3 minutes old. The coin must pass
// every trench check (risk LOW/MED, nothing fired), then at least 4 fast signals must
// agree at the same moment:
//   burst (trading 2x+ its normal pace) · buyers 65%+ · a smart-wallet buy in 30 s ·
//   +4% to +40% in 30 s (rising, not blown off) · a top-3 narrative · LT top 10
// When they do, JEV fires a STRONG BUY notification and buys. Exits: a -18% stop, and a
// trailing stop that arms at +20%, locks at least +8%, follows 12% under the high, and
// gives runners 18% room after +50%.

import { changePct } from "../util.mjs";
import { activity, ACTIVE_DEFAULTS } from "./activeDetector.mjs";
import { trenchChecks } from "./memeScout.mjs";

export const NP_FAST = {
  minAgeSec: 15,
  maxAgeSec: 180,
  minVotes: 4,
  burst: 2,
  minTrades: 8,
  buyShare: 0.65,
  smartSec: 30,
  move30Min: 4,
  move30Max: 40,
  topNarrative: 3,
  ltTop: 10,
  // New pairs move 10-20% a second and a round trip costs ~7% (fees + price impact), so
  // the exits are wide. Paper-tested on 7 simulated hours: tighter stops lost money.
  stopPct: -18,
  trailArmPct: 20, // trailing stop arms at +20%…
  lockPct: 8, // …and never lets the trade fall below +8% (costs covered, a win kept)
  trailTightPct: 12, // follows 12% under the high
  wideAfterPct: 50, // after +50%, gives a runner 18% room
  trailPct: 18,
  maxHoldSec: 240,
};

export function newPairsFastSignal(tok, ctx, p = NP_FAST) {
  if (tok.stage !== "new" || tok.rugged || tok.devSold) return null;
  const now = ctx.now;
  const age = now - tok.createdAt;
  if (age < p.minAgeSec || age > p.maxAgeSec) return null;
  const risk = ctx.scout(tok);
  if (risk.grade !== "LOW" && risk.grade !== "MED") return null;
  if (trenchChecks(tok, now).some((c) => c.flag)) return null; // clean is required
  const m30 = changePct(tok, now, 30);
  if (m30 > p.move30Max) return null; // already blown off: don't chase
  const a = activity(tok, now, ACTIVE_DEFAULTS);
  const votes = [];
  if (a.trades >= p.minTrades && a.burst >= p.burst)
    votes.push(`burst ${a.burst.toFixed(1)}x`);
  if (a.trades >= p.minTrades && a.buyShare >= p.buyShare)
    votes.push(`${Math.round(a.buyShare * 100)}% buyers`);
  const smart = (tok.smartBuys ?? []).filter(
    (b) => b.t >= now - p.smartSec,
  ).length;
  if (smart) votes.push(`${smart} smart wallet${smart > 1 ? "s" : ""}`);
  if (m30 >= p.move30Min) votes.push(`+${m30.toFixed(1)}% in 30 s`);
  const nr = ctx.narrativeRank?.(tok) ?? 0;
  if (nr > 0 && nr <= p.topNarrative) votes.push(`#${nr} narrative`);
  const lt = ctx.lt?.get(tok.id);
  if (lt && lt.rank <= p.ltTop) votes.push(`LT #${lt.rank}`);
  if (votes.length < p.minVotes) return null;
  return {
    score: 70 + votes.length * 4,
    strong: true,
    votes,
    why: `STRONG BUY · fast consensus ${votes.length}/6 on a new pair (${Math.round(age)} s old), trench checks clean: ${votes.join(", ")}`,
    plan: {
      kind: "T",
      stopPct: p.stopPct,
      trailArmPct: p.trailArmPct,
      lockPct: p.lockPct,
      trailTightPct: p.trailTightPct,
      wideAfterPct: p.wideAfterPct,
      trailPct: p.trailPct,
      maxHoldSec: p.maxHoldSec,
    },
  };
}
