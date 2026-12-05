// Small shared helpers.

/** Seeded PRNG (mulberry32) so a seed always replays the same market. */
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    normal: () => {
      const u = Math.max(next(), 1e-12);
      const v = next();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
  };
}

export const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;

export function fmtUsd(x) {
  if (x == null || Number.isNaN(x)) return "—";
  const a = Math.abs(x);
  if (a >= 1e9) return `$${(x / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(x / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(x / 1e3).toFixed(1)}K`;
  return `$${x.toFixed(0)}`;
}

export function fmtAge(sec) {
  if (sec == null) return "—";
  if (sec < 60) return `${Math.floor(sec)}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

export const fmtPct = (x) =>
  x == null ? "—" : `${x >= 0 ? "+" : ""}${x.toFixed(1)}%`;
export const fmtSol = (x) =>
  `${x >= 0 ? "" : "-"}${Math.abs(x).toFixed(3)} SOL`;

/** Price `sec` seconds ago from a token's history ([{t, price}], oldest first). */
export function priceAgo(token, now, sec) {
  const h = token.history;
  if (!h || h.length === 0) return token.priceUsd;
  const target = now - sec;
  for (let i = h.length - 1; i >= 0; i--)
    if (h[i].t <= target) return h[i].price;
  return h[0].price;
}

export function changePct(token, now, sec) {
  const p0 = priceAgo(token, now, sec);
  return p0 > 0 ? ((token.priceUsd - p0) / p0) * 100 : 0;
}
