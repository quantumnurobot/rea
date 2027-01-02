// ⌨️ Type-to-jump: type a timeframe ("1m", "15s", "4h") or the first letters of
// a coin ("NE" for NETACO) anywhere outside a text box. "F" alone still
// toggles the full-page chart. Pure resolver here; main.js owns the keys.

export const TF_RE = /^\d+[smhd]$/;

// What a typed buffer means. coins: [{ pool, symbol, name, liquidity }].
export function resolveTyped(buf, { tfs = [], coins = [] } = {}) {
  const q = String(buf || "").toLowerCase();
  if (!q) return { kind: "none" };
  if (TF_RE.test(q))
    return tfs.includes(q)
      ? { kind: "tf", tf: q }
      : { kind: "none", why: `no ${q} chart` };
  if (q === "f") return { kind: "full" };
  if (/^\d+$/.test(q)) return { kind: "partial" }; // still typing a timeframe
  const sym = (c) => String(c.symbol || "").toLowerCase();
  const name = (c) => String(c.name || "").toLowerCase();
  const hits = coins
    .filter((c) => sym(c).startsWith(q) || name(c).startsWith(q))
    .sort(
      (a, b) =>
        (sym(b) === q) - (sym(a) === q) ||
        sym(b).startsWith(q) - sym(a).startsWith(q) ||
        (b.liquidity ?? 0) - (a.liquidity ?? 0),
    );
  if (!hits.length)
    return { kind: "none", why: `no coin starts with ${q.toUpperCase()}` };
  return {
    kind: "coin",
    pool: hits[0].pool,
    symbol: hits[0].symbol,
    more: hits.length - 1,
  };
}
