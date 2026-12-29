// 🏆 Top picks: every listed coin scored on what is already known about it.
//  - Safety first: gibberish research or thin liquidity drops a coin out.
//  - 🧭 Pakwone code and trend (JEV scan) against USD or the meme index.
//  - Its category (dogs, cats, frogs, AI…): is the category beating the
//    meme index, and is the coin beating its own category?
//  - Chart patterns on its 5m candles (forex-style pattern lens), counted
//    only with their past hit rate on those candles against a 50% coin flip.
// A ranking of past moves and setups. Not a forecast, not advice, and it
// can't say which coin will make money fastest.

import * as pak from "./pakwone.js?v=437513d5";
import { PATTERNS, detect, replay } from "./patterns.js?v=437513d5";
import { hypeScore, narrativeLevel } from "./hype.js?v=437513d5";

export const CATEGORIES = [
  ["dogs", "🐶 Dogs", /dog|doge|inu|pup|shib|wif|bonk|corgi|husky/i],
  ["cats", "🐱 Cats", /cat|kitty|kitten|meow|neko|popcat|mew/i],
  ["frogs", "🐸 Frogs", /frog|pepe|toad|ribbit/i],
  ["ai", "🤖 AI & agents", /\bai\b|ai$|^ai|gpt|agent|bot|neural|robo/i],
  ["politics", "🏛 Politics", /trump|maga|biden|elon|vote|potus/i],
  ["sea", "🐋 Sea", /whale|shark|fish|crab|octo|dolphin/i],
  [
    "animals",
    "🦙 Other animals",
    /llama|goat|duck|yeti|otter|koala|hummer|bear|bull|ape|monkey|panda|tiger|lion|bird|owl|hamster|penguin|bean/i,
  ],
  ["food", "🍔 Food", /burger|pizza|taco|sushi|donut|cake|bread|cheese/i],
];

export function category(p) {
  const text = `${p?.token?.symbol || ""} ${p?.token?.name || ""}`;
  for (const [key, label, re] of CATEGORIES)
    if (re.test(text)) return { key, label };
  return { key: "other", label: "🎲 Other" };
}

const median = (xs) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Median 1h and 5m change per category, and how many coins it has.
export function categoryStats(pools) {
  const by = {};
  for (const p of pools || []) {
    if (!p?.change || p.placeholder) continue;
    const c = category(p);
    (by[c.key] ||= { key: c.key, label: c.label, ps: [] }).ps.push(p);
  }
  for (const c of Object.values(by)) {
    c.n = c.ps.length;
    c.h1 = median(c.ps.map((p) => Number(p.change.h1)));
    c.m5 = median(c.ps.map((p) => Number(p.change.m5)));
    delete c.ps;
  }
  return by;
}

const clip = (x, a) => Math.max(-a, Math.min(a, x));
const pct = (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;

// Bullish patterns on the coin's candles with a past hit rate on the same
// candles. Returns { key, label, n, rate } for the best-evidenced one.
export function patternEvidence(rows) {
  if (!rows || rows.length < 30) return null;
  const now = detect(rows).filter((p) => PATTERNS[p.key]?.bias === "bull");
  if (!now.length) return null;
  const hist = replay(rows);
  let best = null;
  for (const p of now) {
    const h = hist[p.key];
    if (!h || h.n < 3) continue;
    if (!best || h.rate > best.rate)
      best = {
        key: p.key,
        label: PATTERNS[p.key]?.name || p.key,
        n: h.n,
        rate: h.rate,
      };
  }
  return best;
}

// Only GR (long) and RG (short) follow the trend; GG and RR count for nothing.
const CODE_PTS = { GR: 2, GG: 0, RG: -2, RR: 0 };
// GG/RR follow mode (his switch): GG long, RR short; GR and RG count nothing.
const CODE_PTS_GGRR = { GG: 2, GR: 0, RR: -2, RG: 0 };

// One coin's score. ctx: { index, cats, quote, verdict, rows, minLiq }.
// Returns null when the coin is left out (safety), else { score, reasons }.
export function scoreCoin(p, ctx) {
  if (!p?.change || p.placeholder || p.pweWatch) return null;
  if ((p.liquidity ?? 0) < (ctx.minLiq ?? 5_000)) return null;
  if (ctx.verdict === "gibberish") return null;
  const reasons = [];
  let score = 0;
  const L = pak.letters(p, ctx.index, ctx.quote || "usd");
  const t = pak.trend(L);
  const code = pak.code(p, ctx.index, "tf", ctx.quote || "usd");
  score +=
    ((ctx.follow === "ggrr" ? CODE_PTS_GGRR : CODE_PTS)[code] ?? 0) +
    t.score * 2;
  reasons.push(`🧭 ${code} ${t.arrow}`);
  const cat = category(p);
  const cs = ctx.cats?.[cat.key];
  const ix = ctx.index?.tf?.h1?.change;
  const h1 = Number(p.change.h1);
  if (cs && cs.n >= 2 && Number.isFinite(cs.h1) && Number.isFinite(ix)) {
    const hot = clip((cs.h1 - ix) / 20, 1.5);
    score += hot;
    reasons.push(`${cat.label} ${pct(cs.h1)} vs index ${pct(ix)}`);
    if (Number.isFinite(h1)) {
      const rel = clip((h1 - cs.h1) / 25, 1.5);
      score += rel;
      if (Math.abs(h1 - cs.h1) >= 5)
        reasons.push(`${h1 > cs.h1 ? "leads" : "lags"} its category`);
    }
  } else reasons.push(cat.label);
  // 🔥 Hype (buyers, volume surge, crowd, momentum, linked X/socials) and
  // 🧭 narrative level: does the crowd want in, and is the story easy to get?
  const hy = hypeScore({ pool: p, facts: ctx.facts || null });
  const nv = narrativeLevel({
    cat,
    stats: cs || null,
    indexH1: Number.isFinite(ix) ? ix : null,
    coinH1: Number.isFinite(h1) ? h1 : null,
    facts: ctx.facts || null,
  });
  score += clip((hy.score - 5) / 2.5, 2) + (nv.level - 3) * 0.5;
  reasons.push(`🔥 hype ${hy.score}/10 · 🧭 narrative ${nv.level}/5`);
  const m5 = Number(p.change.m5);
  if (Number.isFinite(m5)) score += clip(m5 / 20, 1);
  if (ctx.verdict === "real") {
    score += 1;
    reasons.push("🔎 research real");
  }
  const pe = patternEvidence(ctx.rows);
  if (pe) {
    score += clip((pe.rate - 0.5) * 6, 2);
    reasons.push(
      `📐 ${pe.label}: ${Math.round(pe.rate * 100)}% of ${pe.n} past cases vs 50% coin flip`,
    );
  }
  const tx =
    (p.txns?.m5?.buys ?? 0) + (p.txns?.m5?.sells ?? 0) >= 10
      ? p.txns.m5
      : p.txns?.h1;
  const n = (tx?.buys ?? 0) + (tx?.sells ?? 0);
  const sellShare = n >= 10 ? tx.sells / n : null;
  const catVsIndex =
    cs && Number.isFinite(cs.h1) && Number.isFinite(ix) ? cs.h1 - ix : null;
  return {
    score: +score.toFixed(2),
    code,
    category: cat,
    pattern: pe,
    reasons,
    sellShare,
    catVsIndex,
    catH1: cs?.h1 ?? null,
    hype: hy.score,
    narrative: nv.level,
  };
}

// 📉 Weakest side, for practice paper shorts: sellers make up most trades,
// the Pakwone code is RG (the short trend; RR doesn't count), and the coin's category is
// below the meme index or falling. Lowest score first.
export function weakest(
  list,
  { minSellShare = 0.55, n = 5, shortCode = "RG" } = {},
) {
  const sign = (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  return (list || [])
    .filter(
      (x) =>
        x.sellShare >= minSellShare &&
        x.code === shortCode &&
        ((x.catVsIndex ?? 0) < 0 || (x.catH1 ?? 0) < 0),
    )
    .sort((a, b) => a.score - b.score)
    .slice(0, n)
    .map((x) => ({
      ...x,
      why: [
        `sellers ${Math.round(x.sellShare * 100)}% of trades`,
        `🧭 ${x.code}`,
        x.catH1 != null
          ? `${x.category.label} ${sign(x.catH1)}`
          : x.category.label,
      ],
    }));
}

// All coins ranked, best first.
export function rank(pools, ctx = {}) {
  const index = ctx.index || pak.memeIndex(pools);
  const cats = categoryStats(pools);
  const out = [];
  for (const p of pools || []) {
    const r = scoreCoin(p, {
      ...ctx,
      index,
      cats,
      verdict: ctx.verdictOf?.(p) ?? null,
      facts: ctx.factsOf?.(p) ?? null,
      rows: ctx.rowsOf?.(p) ?? null,
    });
    if (r) out.push({ p, ...r });
  }
  return {
    list: out.sort((a, b) => b.score - a.score),
    cats: Object.values(cats).sort((a, b) => (b.h1 ?? -1e9) - (a.h1 ?? -1e9)),
    index,
  };
}
