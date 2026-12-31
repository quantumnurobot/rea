// 📉 Trailing stop, the fourth way Auto closes (Eugenius, 2026-12-31: "we
// need to add a trailing stop to that"). Once a trade is up armPct, the stop
// follows its best price since the buy, trailPct under it, and sells all of
// what is left when the price falls back to it. Targets 1 to 3 still sell
// their parts on the way up; the stop-loss and the rug alarm stay on. Live
// trades follow their practice twin, so they close with it.
// Pure rules, unit tested; main.js runs them in checkStops.

export const TRAIL_CLOSE = { armPct: 30, trailPct: 20 };
export const ARM_CHOICES = [10, 20, 30, 50, 100];
export const TRAIL_CHOICES = [10, 15, 20, 25, 30];
export const TRAIL_LABEL = "📉 Trailing stop";

const pick = (v, list, otherwise) =>
  list.includes(Number(v)) ? Number(v) : otherwise;
// Saved settings, kept to the choices offered.
export const trailCfg = (saved = {}) => ({
  armPct: pick(saved?.armPct, ARM_CHOICES, TRAIL_CLOSE.armPct),
  trailPct: pick(saved?.trailPct, TRAIL_CHOICES, TRAIL_CLOSE.trailPct),
});

// The stop's price, or 0 while the trade hasn't been up armPct yet.
export function trailLevel({ entry, peak }, cfg = TRAIL_CLOSE) {
  if (!(entry > 0 && peak > 0)) return 0;
  // Compared as a gain, so +10% on 100 -> 110 counts (110.00000000000001).
  if (peak / entry - 1 < cfg.armPct / 100 - 1e-12) return 0;
  return peak * (1 - cfg.trailPct / 100);
}

// Why the trade closes now, or "".
export function trailExit({ entry, peak, px }, cfg = TRAIL_CLOSE) {
  const level = trailLevel({ entry, peak }, cfg);
  if (!level || !(px > 0) || px > level) return "";
  const best = ((peak / entry - 1) * 100).toFixed(0);
  const now = ((px / entry - 1) * 100).toFixed(0);
  return `${TRAIL_LABEL}: ${cfg.trailPct}% under the +${best}% high, sold the rest at ${now >= 0 ? "+" : ""}${now}%`;
}
