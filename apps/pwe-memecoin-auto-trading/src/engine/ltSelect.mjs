// LT · JEV's all-signals memecoin selection.
//
// LT ranks every live coin on five readings, each 0-100:
//   sentiment  the meme market's fear/greed blended with the coin's own buy/sell pressure
//   narrative  how strong the coin's narrative is right now (PAKWONE narrative rank + door)
//   news       newsbreaks in the last 5 minutes about the coin or its narrative
//   flow       momentum, volume, smart-wallet buys and holders
//   safety     Meme Scout risk (LOW is safest)
// The weighted total is the LT score. JEV's "LT Selector" strategy trades the top picks,
// and the same readings drive the launch plan for the Developer tab.

import { changePct } from "../util.mjs";
import { narrativeOf, NARRATIVES } from "./pakwoneCode.mjs";

export const LT_WEIGHTS = {
  sentiment: 0.15,
  narrative: 0.25,
  news: 0.2,
  flow: 0.2,
  safety: 0.2,
};
export const LT_ENTRY = { maxRank: 3, minScore: 66, minAgeSec: 20 };
export const NEWS_WINDOW_SEC = 300;

const ltClamp = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const SAFETY = { LOW: 92, MED: 68, HIGH: 30, EXTREME: 5 };

/** Sum of newsbreak impact (decayed by age) for a narrative and for one coin. */
export function newsScores(news, now) {
  const byNarr = {};
  const byCoin = {};
  for (const n of news) {
    const age = now - n.t;
    if (age > NEWS_WINDOW_SEC || age < 0) continue;
    const w = n.impact * (1 - age / NEWS_WINDOW_SEC);
    if (n.tokenId) byCoin[n.tokenId] = (byCoin[n.tokenId] ?? 0) + w;
    else byNarr[n.narrative] = (byNarr[n.narrative] ?? 0) + w;
  }
  return { byNarr, byCoin };
}

/**
 * Rank every live coin.
 * @param {{tokens: Map, now: number, sentiment: {score:number}, narratives: Array,
 *   news: Array, scout: (t)=>{grade:string}}} p
 */
export function ltRank({ tokens, now, sentiment, narratives, news, scout }) {
  const nIdx = new Map(
    (narratives ?? []).map((n, i) => [n.name, { ...n, rank: i + 1 }]),
  );
  const nCount = Math.max(1, nIdx.size);
  const { byNarr, byCoin } = newsScores(news ?? [], now);
  const mkt = sentiment?.score ?? 50;
  const rows = [];
  for (const t of tokens.values()) {
    if (t.rugged || t.stage === "dead") continue;
    const age = now - t.createdAt;
    if (age < LT_ENTRY.minAgeSec) continue;
    const narrative = narrativeOf(t);
    const n = nIdx.get(narrative);
    const total = t.buys5m + t.sells5m;
    const coinSent = total ? (100 * t.buys5m) / total : 50;
    const sSent = ltClamp(0.5 * mkt + 0.5 * coinSent);
    const sNarr = n
      ? ltClamp(100 * (1 - (n.rank - 1) / nCount) + (n.door === "G" ? 8 : -8))
      : 30;
    const nNarr = byNarr[narrative] ?? 0;
    const nCoin = byCoin[t.id] ?? 0;
    const sNews = ltClamp(50 + 22 * nNarr + 35 * nCoin);
    const ch1 = changePct(t, now, 60);
    const smart = t.smartBuys.filter((b) => b.t >= now - 120).length;
    const sFlow = ltClamp(
      35 +
        ltClamp(ch1, -30, 40) * 0.6 +
        smart * 6 +
        Math.min(10, (t.volume5mUsd ?? 0) / 4000) +
        Math.min(6, (t.holders ?? 0) / 50),
    );
    const risk = scout(t);
    const sSafe = SAFETY[risk.grade] ?? 50;
    const parts = {
      sentiment: Math.round(sSent),
      narrative: Math.round(sNarr),
      news: Math.round(sNews),
      flow: Math.round(sFlow),
      safety: sSafe,
    };
    const score = Object.entries(LT_WEIGHTS).reduce(
      (a, [k, w]) => a + w * parts[k],
      0,
    );
    const why = [];
    if (parts.narrative >= 70) why.push(`${narrative} is a top narrative`);
    if (parts.news >= 62)
      why.push(
        nCoin > 0
          ? "fresh newsbreak on the coin"
          : "newsbreak lifting its narrative",
      );
    if (parts.news <= 38) why.push("bad news in the narrative");
    if (smart) why.push(`${smart} smart-wallet buy${smart > 1 ? "s" : ""}`);
    if (ch1 >= 8) why.push(`+${ch1.toFixed(0)}% in 1m`);
    if (coinSent >= 65) why.push("buyers in control");
    if (risk.grade === "HIGH" || risk.grade === "EXTREME")
      why.push(`risk ${risk.grade}`);
    rows.push({
      id: t.id,
      symbol: t.symbol,
      narrative,
      stage: t.stage,
      grade: risk.grade,
      ageSec: age,
      mcapUsd: t.mcapUsd,
      change1m: Math.round(ch1 * 10) / 10,
      score: Math.round(score),
      parts,
      why: why.join(" · ") || "no standout signal",
    });
  }
  rows.sort((a, b) => b.score - a.score);
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

/** Can LT auto-trade this row? */
export function ltEntryOk(row) {
  return (
    row &&
    row.rank <= LT_ENTRY.maxRank &&
    row.score >= LT_ENTRY.minScore &&
    (row.grade === "LOW" || row.grade === "MED") &&
    row.parts.news >= 45
  );
}

const SYMBOL_ROOTS = {
  Dogs: ["PUP", "INU", "WIF"],
  Cats: ["CAT", "KAT"],
  Frogs: ["FROG", "PEPE"],
  "AI & Quant": ["QUANT", "AI"],
  Space: ["MOON", "ROCKET"],
  "Kings & Chads": ["KING", "CHAD", "GIGA"],
  "Hummingbird & Birds": ["HUM", "BIRD"],
  "Solana-native": ["SOL"],
  Apes: ["APE"],
  "Luck & Speed": ["TURBO", "ZAP", "LUCKY"],
};
const SYMBOL_TAILS = ["PWE", "WON", "PAK", "Q", "X", "3D"];

/**
 * LT launch plan: which narrative to launch into, when, and a starting design.
 * Readings only; nothing here creates a real token.
 */
export function ltLaunchPlan({
  rows,
  narratives,
  news,
  sentiment,
  now,
  taken,
}) {
  const { byNarr } = newsScores(news ?? [], now);
  const names = NARRATIVES.map(([n]) => n);
  const cand = names.map((name) => {
    const idx = (narratives ?? []).findIndex((x) => x.name === name);
    const n = idx >= 0 ? { ...narratives[idx], rank: idx + 1 } : null;
    const coins = rows.filter((r) => r.narrative === name);
    const avg = coins.length
      ? coins.reduce((a, r) => a + r.score, 0) / coins.length
      : 0;
    const crowd = coins.length;
    const newsW = byNarr[name] ?? 0;
    // strong narrative and news, room to stand out (not too crowded)
    const fit =
      (n ? 100 - (100 * (n.rank - 1)) / Math.max(1, narratives.length) : 20) *
        0.45 +
      ltClamp(50 + 25 * newsW) * 0.3 +
      avg * 0.15 +
      ltClamp(100 - crowd * 6) * 0.1;
    return {
      name,
      fit: Math.round(fit),
      rank: n?.rank ?? null,
      door: n?.door ?? "—",
      crowd,
      newsW,
      avg: Math.round(avg),
    };
  });
  cand.sort((a, b) => b.fit - a.fit);
  const best = cand[0];
  const mood = sentiment?.score ?? 50;
  let timing;
  let timingCls;
  if (mood >= 60 && best.newsW >= 0) {
    timing =
      "Launch window open: the crowd is buying and the narrative has news behind it.";
    timingCls = "go";
  } else if (mood >= 40) {
    timing =
      "OK to launch: keep the dev buy small and have socials ready before you go live.";
    timingCls = "ok";
  } else {
    timing =
      "Wait: the meme market is fearful and launches fade more often. Watch for the mood to turn.";
    timingCls = "wait";
  }
  const roots = SYMBOL_ROOTS[best.name] ?? ["PWE"];
  const symbols = [];
  for (const r of roots)
    for (const t of SYMBOL_TAILS) {
      const s = `${r}${t}`.slice(0, 10);
      if (!taken.has(s) && !symbols.includes(s)) symbols.push(s);
      if (symbols.length >= 4) break;
    }
  const symbol = symbols[0] ?? "PWELT";
  const topNews = (news ?? [])
    .filter((n) => n.narrative === best.name && now - n.t <= NEWS_WINDOW_SEC)
    .slice(-3)
    .reverse()
    .map((n) => n.headline);
  symbols.length = Math.min(symbols.length, 4);
  return {
    narrative: best.name,
    fit: best.fit,
    timing,
    timingCls,
    mood: Math.round(mood),
    symbols,
    design: {
      name: `Pak Won E ${best.name.split(" ")[0]}`,
      symbol,
      narrative: best.name,
      description: `A ${best.name.toLowerCase()} memecoin from the Pak Won E community. Fair launch, public dev buy, no bundled wallets.`,
      x: true,
      telegram: true,
      website: true,
      devBuySol: 0.25,
    },
    evidence: [
      best.rank
        ? `#${best.rank} narrative right now (door ${best.door})`
        : "narrative not ranked yet",
      `${best.crowd} live coins in it · average LT ${best.avg}`,
      best.newsW > 0.2
        ? "positive newsbreaks in the last 5 minutes"
        : best.newsW < -0.2
          ? "negative newsbreaks lately"
          : "no strong news either way",
      ...topNews.map((h) => `📰 ${h}`),
    ],
    alternatives: cand.slice(1, 4).map((c) => ({ name: c.name, fit: c.fit })),
  };
}
