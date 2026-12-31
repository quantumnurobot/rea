// 🧯 Loss guards (Eugenius, 2026-12-31: "Look into the losses", then "Build
// them"). Green Only lost 26% and 28% on coins of $2K to $17K within seconds:
// it sold on the first red 1-2 second candle, and getting in and out of a coin
// that small costs 4 to 6% by itself. Three guards for Auto's practice buys on
// real coins:
//  1. leave coins alone whose pool is under minPoolUsd, or unknown;
//  2. Green Only waits graceS seconds before a red candle may sell (the
//     stop-loss and rug alarm still close at once);
//  3. skip a coin when buying and selling straight away would lose more than
//     maxRoundTripPct (live quotes both ways).
// 🏁 Begin keeps its own rules (pools of $3,000+). Pure functions, unit tested.

export const LOSS_GUARD = Object.freeze({
  minPoolUsd: 10_000,
  graceS: 30,
  maxRoundTripPct: 6,
});
// 0 = off.
export const POOL_CHOICES = [0, 5_000, 10_000, 20_000, 50_000];
export const GRACE_CHOICES = [0, 15, 30, 60, 120];
export const TRIP_CHOICES = [0, 3, 4, 6, 8, 10];

const pick = (v, list, d) => (list.includes(Number(v)) ? Number(v) : d);
export function guardCfg(saved = {}) {
  return {
    minPoolUsd: pick(saved?.minPoolUsd, POOL_CHOICES, LOSS_GUARD.minPoolUsd),
    graceS: pick(saved?.graceS, GRACE_CHOICES, LOSS_GUARD.graceS),
    maxRoundTripPct: pick(
      saved?.maxRoundTripPct,
      TRIP_CHOICES,
      LOSS_GUARD.maxRoundTripPct,
    ),
  };
}

const usd = (v) =>
  v >= 1000 ? `$${+(v / 1000).toFixed(1)}K` : `$${Math.round(v)}`;

// Why a coin's pool is too small for Auto, or "".
export function poolTooSmall(liqUsd, symbol = "the coin", cfg = LOSS_GUARD) {
  if (!(cfg.minPoolUsd > 0)) return "";
  if (!(Number(liqUsd) > 0))
    return `🧯 ${symbol}: pool size unknown, and Auto needs ${usd(cfg.minPoolUsd)}+`;
  if (liqUsd < cfg.minPoolUsd)
    return `🧯 ${symbol}: pool ${usd(liqUsd)}, under the ${usd(cfg.minPoolUsd)} Auto needs`;
  return "";
}

// Percent lost buying for `spent` and selling it all back for `back`.
export function roundTripPct(spent, back) {
  const s = Number(spent);
  const b = Number(back);
  if (!(s > 0) || !(b >= 0)) return null;
  return (1 - b / s) * 100;
}

// Why the round trip is too costly, or "".
export function tripTooCostly(pct, symbol = "the coin", cfg = LOSS_GUARD) {
  if (!(cfg.maxRoundTripPct > 0) || pct === null) return "";
  return pct > cfg.maxRoundTripPct
    ? `🧯 ${symbol}: buying and selling right away loses ${pct.toFixed(1)}%, over ${cfg.maxRoundTripPct}%`
    : "";
}

// Green Only: still in its first graceS seconds, when a red candle can't sell.
export const inGrace = (openedAt, now = Date.now(), cfg = LOSS_GUARD) =>
  cfg.graceS > 0 && openedAt > 0 && now - openedAt < cfg.graceS * 1000;
