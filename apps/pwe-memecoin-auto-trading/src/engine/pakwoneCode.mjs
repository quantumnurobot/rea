// PAKWONE Code method for memecoins.
// Every market is read as a front door against a back door: G (green, strong) or
// R (red, weak). GR = long. The method stacks four doors to pick the best memecoin:
//   1. Coin door     — the coin (front) against the US dollar (back).
//   2. Narrative door — the coin's narrative against the whole meme market.
//   3. Market doors   — the US dollar (DXY), forex (EUR/USD), indices (S&P, Nasdaq) and
//                       crypto (BTC, SOL): where memecoins stand in the wider market.
//   4. Risk           — Meme Scout grade and liquidity.
import { MACRO_ASSETS } from "../market/macro.mjs";
import { pakwoneDoor } from "./pweStrategies.mjs";
import { changePct } from "../util.mjs";
import { scoreToken } from "./memeScout.mjs";

export const NARRATIVES = [
  ["Dogs", /DOGE|INU|SHIB|WIF|PUP|BONK/],
  ["Cats", /CAT/],
  ["Frogs", /PEPE|FROG/],
  ["AI & Quant", /AI$|^AI|QUANT|NEON/],
  ["Space", /MOON|ROCKET/],
  ["Kings & Chads", /KING|LORD|GOD|CHAD|GIGA|BASED|BRO/],
  ["Hummingbird & Birds", /HUM|BIRD/],
  ["Solana-native", /SOL/],
  ["Apes", /APE/],
  ["Luck & Speed", /LUCKY|TURBO|ZAP/],
];

export function narrativeOf(tok) {
  if (tok.narrative) return tok.narrative; // a coin you launched carries the one you chose
  const s = `${tok.symbol} ${tok.name ?? ""}`.toUpperCase();
  for (const [name, re] of NARRATIVES)
    if (re.test(tok.symbol.toUpperCase()) || re.test(s)) return name;
  return "Other";
}

function seriesChange(series, now, sec) {
  if (!series?.length) return null;
  const last = series[series.length - 1].p;
  let past = series[0].p;
  for (const x of series) {
    if (x.t <= now - sec) past = x.p;
    else break;
  }
  return (last / past - 1) * 100;
}

const doorOf = (short, long) =>
  short == null
    ? "—"
    : short > 0 && long > 0
      ? "G"
      : short < 0 && long < 0
        ? "R"
        : short >= 0
          ? "g"
          : "r";

/** Full PAKWONE analysis: market doors, meme index, narratives and the ranked picks. */
export function analyze(tokens, now, macro) {
  const live = [...tokens.values()].filter(
    (t) => t.stage !== "dead" && !t.rugged && t.mcapUsd > 0,
  );
  // meme index: the median coin's move (robust to a few huge runners)
  const idx = (sec) => {
    const xs = live
      .filter((t) => now - t.createdAt >= Math.min(sec, 60))
      .map((t) => changePct(t, now, Math.min(sec, now - t.createdAt)))
      .sort((a, b) => a - b);
    return xs.length ? xs[Math.floor(xs.length / 2)] : 0;
  };
  const meme = { ch60: idx(60), ch300: idx(300) };
  meme.door = doorOf(meme.ch60, meme.ch300);

  const markets = MACRO_ASSETS.map((a) => {
    const s = macro?.[a.id];
    const ch60 = seriesChange(s, now, 60),
      ch300 = seriesChange(s, now, 300);
    return {
      id: a.id,
      name: a.name,
      kind: a.kind,
      price: s?.length ? s[s.length - 1].p : null,
      ch60,
      ch300,
      door: doorOf(ch60, ch300),
      memeVs: ch300 == null ? null : meme.ch300 - ch300,
      connected: Boolean(s?.length),
    };
  });
  const by = Object.fromEntries(markets.map((m) => [m.id, m]));
  const up = (d) => d === "G" || d === "g";
  let regime = "NOT CONNECTED";
  let regimeScore = 0;
  if (by.DXY?.connected) {
    regimeScore =
      (up(by.DXY.door) ? -1 : 1) +
      (up(by.NDX.door) ? 1 : -1) +
      (up(by.SPX.door) ? 1 : -1) +
      (up(by.BTC.door) ? 1 : -1) +
      (up(by.SOL.door) ? 1 : -1);
    regime =
      regimeScore >= 3 ? "RISK-ON" : regimeScore <= -3 ? "RISK-OFF" : "MIXED";
  }
  // memecoins against the US dollar: front door = meme index, back door = DXY
  const usdDoor = by.DXY?.connected ? (up(by.DXY.door) ? "G" : "R") : "—";
  const memeDoor = up(meme.door) ? "G" : "R";
  const memeVsUsd = usdDoor === "—" ? `${memeDoor}?` : `${memeDoor}${usdDoor}`;

  // narratives
  const groups = {};
  for (const t of live) (groups[narrativeOf(t)] ??= []).push(t);
  const totalVol = live.reduce((a, t) => a + t.volume5mUsd, 0) || 1;
  const narratives = Object.entries(groups)
    .map(([name, ts]) => {
      const mc = ts.reduce((a, t) => a + t.mcapUsd, 0) || 1;
      const ch300 =
        ts.reduce(
          (a, t) =>
            a + t.mcapUsd * changePct(t, now, Math.min(300, now - t.createdAt)),
          0,
        ) / mc;
      const vol = ts.reduce((a, t) => a + t.volume5mUsd, 0);
      const share = (vol / totalVol) * 100;
      const migrated = ts.filter((t) => t.stage === "migrated").length;
      const top = ts.slice().sort((a, b) => b.mcapUsd - a.mcapUsd)[0];
      return {
        name,
        coins: ts.length,
        mcapUsd: mc,
        share: Math.round(share * 10) / 10,
        ch300: Math.round(ch300 * 10) / 10,
        migrated,
        door: ch300 > meme.ch300 ? "G" : "R",
        importance:
          Math.round(share * (1 + Math.max(-0.9, ch300 / 100)) * 10) / 10,
        top: top?.symbol,
      };
    })
    .sort((a, b) => b.importance - a.importance);
  const nRank = Object.fromEntries(
    narratives.map((n, i) => [n.name, { ...n, rank: i + 1 }]),
  );

  // the picks
  const scored = live
    .map((t) => {
      const risk = scoreToken(t, now);
      const coinDoor = pakwoneDoor(t, now);
      const n = nRank[narrativeOf(t)];
      let score = 0;
      const why = [];
      if (coinDoor === "GR") {
        score += 30;
        why.push("coin GR vs USD");
      }
      if (n?.door === "G") {
        score += 20;
        why.push(`${n.name} outperforming memes`);
      }
      if (n && n.rank <= 2) score += 10 - (n.rank - 1) * 5;
      if (regime === "RISK-ON") {
        score += 15;
        why.push("market risk-on");
      } else if (regime === "MIXED") score += 5;
      else if (regime === "RISK-OFF") score -= 15;
      score += { LOW: 15, MED: 5, HIGH: -20, EXTREME: -50 }[risk.grade];
      if (t.liquidityUsd >= 15000) score += 10;
      const m1 = changePct(t, now, 60);
      score += Math.max(0, Math.min(20, m1)) / 2;
      return {
        id: t.id,
        symbol: t.symbol,
        narrative: n?.name ?? "Other",
        coinDoor,
        narrativeDoor: n?.door ?? "—",
        grade: risk.grade,
        stage: t.stage,
        mcapUsd: t.mcapUsd,
        liquidityUsd: t.liquidityUsd,
        change1m: Math.round(m1 * 10) / 10,
        score: Math.round(score),
        why: why.join(" · ") || "doors not aligned",
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ ...p, rank: i + 1 }));
  const picks = scored.slice(0, 10);
  // kept off the snapshot (large); the desk uses it for Narrative Watch
  Object.defineProperty(picks, "all", { value: scored, enumerable: false });

  return { meme, markets, regime, regimeScore, memeVsUsd, narratives, picks };
}
