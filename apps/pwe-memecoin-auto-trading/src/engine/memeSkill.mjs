// JEV's Memecoin Skill: memecoin trading habits applied on top of every strategy.
// Entry rules can veto a trade or size it; the exit rule "take initials" banks the cost.
import { changePct } from "../util.mjs";

export const SKILL_RULES = [
  [
    "noChase",
    "No chasing",
    "Skip coins already up more than 150% in the last minute.",
  ],
  [
    "poolDepth",
    "Pool depth",
    "Liquidity must be at least 8% of market cap, so an exit is possible.",
  ],
  [
    "orderFlow",
    "Order flow",
    "Skip coins where sellers outnumber buyers over 5 minutes.",
  ],
  [
    "tooNew",
    "Not too new",
    "No buys in a coin's first 30 seconds (Migration Sniper excepted).",
  ],
  [
    "rugWave",
    "Rug-wave caution",
    "Stand aside while rugs run at twice their normal rate (and at least 4 in 2 minutes).",
  ],
  [
    "sizing",
    "Risk sizing",
    "Full size for LOW risk, half for MED; +50% for a top-3 narrative leader or 2+ smart wallets.",
  ],
  [
    "initials",
    "Take initials",
    "At +100%, sell half to take the cost out; the rest rides free.",
  ],
];

/**
 * Review one candidate entry. Returns { ok, sizeMult, veto, notes }.
 * ctx: { now, rugsRecent, narrativeRank(tok) }
 */
export function reviewEntry(tok, pick, ctx, on) {
  const notes = [];
  const veto = (rule, why) => ({
    ok: false,
    veto: rule,
    why,
    sizeMult: 0,
    notes,
  });
  const normal = ctx.rugsBaseline ?? 0;
  if (on.rugWave && ctx.rugsRecent >= Math.max(4, 2 * normal))
    return veto(
      "rugWave",
      `${ctx.rugsRecent} rugs in 2 min (normal ${normal.toFixed(1)})`,
    );
  if (
    on.tooNew &&
    pick.strategy.id !== "sniper" &&
    ctx.now - tok.createdAt < 30
  )
    return veto("tooNew", "under 30 s old");
  const ch60 = changePct(tok, ctx.now, 60);
  if (on.noChase && ch60 > 150)
    return veto("noChase", `+${ch60.toFixed(0)}% in 1 min`);
  if (on.poolDepth && tok.mcapUsd > 0 && tok.liquidityUsd / tok.mcapUsd < 0.08)
    return veto("poolDepth", "liquidity under 8% of mcap");
  if (on.orderFlow && tok.sells5m > tok.buys5m * 1.05)
    return veto("orderFlow", `${tok.sells5m} sells vs ${tok.buys5m} buys`);
  let size = 1;
  if (on.sizing) {
    if (pick.risk.grade === "MED") {
      size = 0.5;
      notes.push("half size (MED risk)");
    }
    const nr = ctx.narrativeRank(tok);
    const smart = new Set(
      tok.smartBuys.filter((b) => b.t >= ctx.now - 300).map((b) => b.wallet),
    ).size;
    if ((nr >= 1 && nr <= 3) || smart >= 2) {
      size *= 1.5;
      notes.push(
        nr >= 1 && nr <= 3
          ? `narrative #${nr} leader +50%`
          : `${smart} smart wallets +50%`,
      );
    }
  }
  return { ok: true, sizeMult: size, notes };
}
