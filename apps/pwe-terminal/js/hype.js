// 🔥 Hype score, 1 to 10: how much attention a coin is getting right now,
// from what the terminal can read for free. X (Twitter) posts, likes and
// follower counts need X's paid API and a server (X blocks browser calls),
// so the X part here is only "has an X account linked"; the popup links to
// the coin's X profile and an X search so you can read the posts yourself.
// A read of activity, not a forecast or advice.

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// pool: { txns, volume, change, liquidity }; facts: research facts (optional)
// -> { score 1-10, parts: [{ key, label, pts, max }], x, symbol }
export function hypeScore({ pool = null, facts = null, flow = null } = {}) {
  const parts = [];
  // 1) Buyers vs sellers (0-2): last minute if busy, else last hour.
  let b = flow?.buys || 0;
  let s = flow?.sells || 0;
  let win = "last minute";
  if (b + s < 5) {
    b = num(pool?.txns?.h1?.buys) || 0;
    s = num(pool?.txns?.h1?.sells) || 0;
    win = "last hour";
  }
  const share = b + s > 0 ? b / (b + s) : null;
  parts.push({
    key: "buyers",
    label:
      share == null
        ? "No trades yet"
        : `${Math.round(share * 100)}% buys (${b}/${b + s}, ${win})`,
    pts: share == null ? 0 : clamp((share - 0.45) / 0.15, 0, 2),
    max: 2,
  });
  // 2) Volume surge (0-2): last hour vs the day's hourly average.
  const h1 = num(pool?.volume?.h1);
  const h24 = num(pool?.volume?.h24);
  const surge = h1 != null && h24 > 0 ? h1 / (h24 / 24) : null;
  parts.push({
    key: "volume",
    label:
      surge == null
        ? "No volume history"
        : `Volume ${surge.toFixed(1)}× the day's hourly average`,
    pts: surge == null ? 0 : clamp(Math.log2(Math.max(surge, 0.01)), 0, 2),
    max: 2,
  });
  // 3) Crowd size (0-2): trades in the last hour and holders.
  const n1 =
    (num(pool?.txns?.h1?.buys) || 0) + (num(pool?.txns?.h1?.sells) || 0);
  const holders = num(facts?.market?.holders);
  const crowd =
    clamp(Math.log10(Math.max(n1, 1)) / 1.5, 0, 1) +
    (holders != null ? clamp(Math.log10(Math.max(holders, 1)) / 3.5, 0, 1) : 0);
  parts.push({
    key: "crowd",
    label: `${n1} trades last hour${holders != null ? ` · ${holders.toLocaleString()} holders` : ""}`,
    pts: clamp(crowd, 0, 2),
    max: 2,
  });
  // 4) Price momentum (0-2).
  const m5 = num(pool?.change?.m5);
  const c1 = num(pool?.change?.h1);
  const mom = ((m5 ?? 0) / 20 + (c1 ?? 0) / 60) / 2;
  parts.push({
    key: "momentum",
    label: `${m5 == null ? "–" : `${m5 > 0 ? "+" : ""}${m5.toFixed(1)}%`} 5m · ${c1 == null ? "–" : `${c1 > 0 ? "+" : ""}${c1.toFixed(1)}%`} 1h`,
    pts: clamp(mom * 2, 0, 2),
    max: 2,
  });
  // 5) Social presence (0-2): X linked 1, own website 0.5, Telegram/Discord 0.5.
  const p = facts?.project || null;
  const x = p?.x || null;
  const soc = p?.socials || [];
  const social =
    (x ? 1 : 0) +
    (p?.ownSite ? 0.5 : 0) +
    (soc.includes("telegram") || soc.includes("discord") ? 0.5 : 0);
  parts.push({
    key: "social",
    label: p
      ? `${x ? "X linked" : "No X account"} · ${p.ownSite ? "own website" : "no website"}${soc.includes("telegram") ? " · Telegram" : ""}${soc.includes("discord") ? " · Discord" : ""}`
      : "Socials not checked yet (open Research)",
    pts: social,
    max: 2,
  });
  const total = parts.reduce((a, q) => a + q.pts, 0); // 0-10
  return {
    score: clamp(Math.round(total), 1, 10),
    raw: total,
    parts,
    x: xHandle(x),
  };
}

// "https://x.com/foo", "@foo", "foo" -> "foo"; anything else -> null
export function xHandle(v) {
  if (!v || typeof v !== "string") return null;
  const m = v.match(/(?:x\.com|twitter\.com)\/(@?[A-Za-z0-9_]{1,15})/i);
  const h = (m ? m[1] : v).replace(/^@/, "");
  return /^[A-Za-z0-9_]{1,15}$/.test(h) ? h : null;
}

export const HYPE_WORD = (s) =>
  s >= 8
    ? "red hot"
    : s >= 6
      ? "hot"
      : s >= 4
        ? "warming"
        : s >= 2
          ? "quiet"
          : "cold";

// 🧭 Narrative level, 1 to 5: how easy the coin's story is to get and
// whether that story is in fashion right now. +1 a known meme category
// (dogs, cats, frogs, AI…), +1 that category beats the meme index over 1h,
// +1 the coin leads its category, +1 it explains itself (website or a
// description). Starts at 1. A read of the story, not a forecast.
// cat: { key, label }, stats: { n, h1 } for that category, indexH1: number
export function narrativeLevel({
  cat = null,
  stats = null,
  indexH1 = null,
  coinH1 = null,
  facts = null,
} = {}) {
  const why = [];
  let level = 1;
  const known = cat && cat.key !== "other";
  if (known) {
    level++;
    why.push(cat.label);
  } else why.push("No clear meme category");
  const ok = (v) => Number.isFinite(v);
  if (known && stats?.n >= 2 && ok(stats.h1) && ok(indexH1)) {
    if (stats.h1 > indexH1) {
      level++;
      why.push("category beats the meme index");
    } else why.push("category lags the meme index");
    if (ok(coinH1) && coinH1 > stats.h1) {
      level++;
      why.push("leads its category");
    }
  }
  const p = facts?.project;
  if (p?.ownSite || p?.description) {
    level++;
    why.push(p.ownSite ? "own website" : "has a description");
  }
  return { level: Math.min(5, level), why };
}
