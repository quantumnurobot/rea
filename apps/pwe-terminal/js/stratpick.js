// 🧠 Strategy auto-pick for practice Auto, from the practice journal.
// Each strategy first gets `minTrades` closed practice trades (testing, fewest
// trades first). After that, the one with the best average R is used.
// Past practice results only: not a forecast and not advice.

export const PICK_MIN_TRADES = 5;

const fmtR = (r) => `${r >= 0 ? "+" : ""}${r.toFixed(2)}R`;

// stats: paper.presetStats() rows; keys: candidate strategy keys in order.
// Returns { key, mode: "testing" | "best", why }.
export function pickStrategy(
  stats,
  keys,
  { minTrades = PICK_MIN_TRADES, current = null } = {},
) {
  const by = new Map((stats || []).map((s) => [s.preset, s]));
  const rows = keys.map((k, i) => {
    const s = by.get(k);
    return {
      key: k,
      i,
      n: s?.count || 0,
      avgR: Number.isFinite(s?.avgR) ? s.avgR : null,
      winRate: s?.winRate ?? null,
      label: s?.label || k,
    };
  });
  if (!rows.length) return null;
  const untested = rows.filter((r) => r.n < minTrades);
  if (untested.length) {
    // Finish testing the one in use before moving to the next.
    const r =
      untested.find((x) => x.key === current) ||
      untested.sort((a, b) => a.n - b.n || a.i - b.i)[0];
    return {
      key: r.key,
      mode: "testing",
      why: `testing: ${r.n}/${minTrades} practice trades so far`,
    };
  }
  const ranked = [...rows].sort(
    (a, b) => (b.avgR ?? -Infinity) - (a.avgR ?? -Infinity) || a.i - b.i,
  );
  const best = ranked[0];
  const next = ranked[1];
  return {
    key: best.key,
    mode: "best",
    why:
      best.avgR === null
        ? `most trades, no R recorded yet (${best.n} trades)`
        : `best average ${fmtR(best.avgR)} over ${best.n} practice trades` +
          (next?.avgR != null ? ` (next: ${fmtR(next.avgR)})` : ""),
  };
}
