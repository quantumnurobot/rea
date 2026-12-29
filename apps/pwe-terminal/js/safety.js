// 🛡 Safety limits for practice Auto on real prices (Eugenius, 2026-12-29).
//   1. A day has a loss limit: once it is reached, Auto buys nothing more
//      until tomorrow. Open trades keep their own exits.
//   2. No buy moves the coin's pool more than a little. In a small pool a
//      $1,000 buy pays several percent on the way in and again on the way out,
//      and no signal earns that back.
// Your own buys are never held back. Real money has its own, tighter limits
// (livecap.js) and 🌱 Starter its own (onboard.js). Pure rules, unit tested.

export const DAY_PCTS = [5, 10, 20];
export const IMPACT_PCTS = [1, 2, 5];
export const DEFAULTS = { on: true, dayPct: 10, impactPct: 2 };
export const MIN_BUY_USD = 5; // smaller than this isn't worth a practice trade

export function readSafety(saved) {
  const pick = (v, list, def) => (list.includes(Number(v)) ? Number(v) : def);
  return {
    on: saved?.on !== false,
    dayPct: pick(saved?.dayPct, DAY_PCTS, DEFAULTS.dayPct),
    impactPct: pick(saved?.impactPct, IMPACT_PCTS, DEFAULTS.impactPct),
  };
}

export const dayOf = (now) => new Date(now).toDateString();

// Today's result: what closed today, minus what open trades are down now.
// Open gains don't count, since they aren't money yet.
export function dayState({ rows = [], open = [], startUsd, cfg, now }) {
  const today = dayOf(now);
  const closed = rows
    .filter((t) => t.closedAt && dayOf(t.closedAt) === today)
    .reduce((s, t) => s + (Number.isFinite(t.pnlUsd) ? t.pnlUsd : 0), 0);
  const down = open.reduce((s, v) => s + Math.min(0, v || 0), 0);
  const lost = Math.max(0, -(closed + down));
  const limit = startUsd > 0 ? (startUsd * cfg.dayPct) / 100 : null;
  return { lost, limit, over: limit !== null && lost >= limit };
}

// How much of the price a buy gives up in a plain x*y=k pool. `depth` is the
// pool's dollars on both sides together; the buy only meets one of them.
export const impactOf = (usd, depth) =>
  depth > 0 ? (usd / (usd + depth / 2)) * 100 : null;

// The largest buy that stays inside the limit, in dollars. Null: unknown pool.
export const maxBuyUsd = (depth, impactPct) =>
  depth > 0 ? ((depth / 2) * impactPct) / (100 - impactPct) : null;
