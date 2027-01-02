// 🧭 Pakwone Code for memecoins: a meme index from the coin lists, and a G/R
// letter per timeframe for each coin, against USD or against that index.
// Timeframes run high to low (24h, 6h, 1h, 5m), the most the free screener
// data gives for new coins. It describes moves that already happened; it is a
// status, not a buy or sell call.

export const TFS = ["h24", "h6", "h1", "m5"];
export const TF_LABEL = { h24: "24h", h6: "6h", h1: "1h", m5: "5m" };
const TF_WEIGHT = { h24: 4, h6: 3, h1: 2, m5: 1 };

const median = (xs) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Meme index: the median % change of the coins on each timeframe, plus
// breadth (share of coins up). Median, so one +5000% launch can't swing it.
export function memeIndex(pools) {
  const ps = (pools || []).filter((p) => p && !p.placeholder && p.change);
  const out = { n: ps.length, tf: {} };
  for (const k of TFS) {
    const xs = ps.map((p) => Number(p.change?.[k])).filter(Number.isFinite);
    out.tf[k] = {
      change: median(xs),
      breadth: xs.length ? xs.filter((x) => x > 0).length / xs.length : null,
      n: xs.length,
    };
  }
  return out;
}

// One letter per timeframe: G when the coin rose against the quote (USD or
// the meme index), R when it fell, "–" with no data or a flat move.
export function letters(p, index, quote = "usd", flat = 0.5) {
  const out = {};
  for (const k of TFS) {
    const c = Number(p?.change?.[k]);
    const base = quote === "index" ? index?.tf?.[k]?.change : 0;
    if (!Number.isFinite(c) || !Number.isFinite(base)) {
      out[k] = "–";
      continue;
    }
    const d = c - base;
    out[k] = d > flat ? "G" : d < -flat ? "R" : "–";
  }
  return out;
}

// Trend direction: weighted vote of the letters, 24h counts most.
// Returns score −1 … +1 and ▲ / ▼ / 〰.
export function trend(L) {
  let s = 0;
  let w = 0;
  for (const k of TFS) {
    if (L[k] === "–") continue;
    s += (L[k] === "G" ? 1 : -1) * TF_WEIGHT[k];
    w += TF_WEIGHT[k];
  }
  const score = w ? s / w : 0;
  return {
    score,
    dir: score >= 0.34 ? "up" : score <= -0.34 ? "down" : "flat",
    arrow: score >= 0.34 ? "▲" : score <= -0.34 ? "▼" : "〰",
  };
}

// The two-letter code. mode "tf": higher timeframe letter, then lower (1h then
// 5m): GR = up on 1h with a red 5m pullback, RG = down on 1h with a green 5m
// bounce. mode "quote": letter vs USD, then vs the meme index (1h).
// mode "pair" (Eugenius, like forex EURUSD: front and back): the front
// letter is the coin's own strength (its 5m move against the meme index, the
// basket of coins), the back letter is the USD's strength against that same
// basket (USD is G when the meme index falls in USD, R when it rises).
// GR = coin strong, USD weak: long. RG = coin weak, USD strong: short.
// GG and RR are mixed: no trend, no trade.
export function usdLetter(index, k = "h1", flat = 0.5) {
  const c = Number(index?.tf?.[k]?.change);
  if (!Number.isFinite(c)) return "–";
  return c < -flat ? "G" : c > flat ? "R" : "–";
}
export function code(p, index, mode = "tf", quote = "usd") {
  // Fast (Eugenius, 2026-12-19: memecoins fire in seconds): read on 5m.
  // On 5m the meme basket often moves under 0.5%, which left the USD
  // letter "–" and no coin could ever read GR (Eugenius: "no firing").
  // Now: USD letter on 5m with a 0.3% dead zone; a flat USD lets the coin
  // side decide (coin G + flat USD = GR, coin R + flat USD = RG). A flat
  // coin on 5m falls back to its 1h letter.
  if (mode === "pair") {
    const L = letters(p, index, "index");
    const front = L.m5 !== "–" ? L.m5 : L.h1;
    let back = usdLetter(index, "m5", 0.3);
    if (back === "–") back = front === "G" ? "R" : front === "R" ? "G" : "–";
    return front + back;
  }
  if (mode === "quote") {
    const a = letters(p, index, "usd").h1;
    const b = letters(p, index, "index").h1;
    return a + b;
  }
  const L = letters(p, index, quote);
  return L.h1 + L.m5;
}

export const CODE_TEXT = {
  pair: {
    GR: "coin strong, USD weak: long trend",
    RG: "coin weak, USD strong: short trend",
    GG: "coin and USD both strong: no trade",
    RR: "coin and USD both weak: no trade",
  },
  tf: {
    GR: "uptrend, red pullback",
    RG: "downtrend, green bounce",
    GG: "up on both",
    RR: "down on both",
  },
  quote: {
    GR: "up in USD, weaker than the index",
    RG: "down in USD, stronger than the index",
    GG: "up in USD and beating the index",
    RR: "down in USD and lagging the index",
  },
};

// Market scan: every coin rated, strongest first, with code counts.
export function scan(pools, { quote = "usd", mode = "tf" } = {}) {
  const index = memeIndex(pools);
  const rows = (pools || [])
    .filter((p) => p && !p.placeholder && p.change)
    .map((p) => {
      const L = letters(p, index, quote);
      const t = trend(L);
      return { p, letters: L, trend: t, code: code(p, index, mode, quote) };
    })
    .sort((a, b) => b.trend.score - a.trend.score);
  const counts = {};
  for (const r of rows) counts[r.code] = (counts[r.code] || 0) + 1;
  const idxL = {};
  for (const k of TFS) {
    const c = index.tf[k].change;
    idxL[k] = !Number.isFinite(c) ? "–" : c > 0.5 ? "G" : c < -0.5 ? "R" : "–";
  }
  return { index, indexTrend: trend(idxL), indexLetters: idxL, rows, counts };
}

// Replay on a coin's own candles: at every candle, the higher-timeframe letter
// is the move over the last `hi` candles and the lower one the last `lo`
// candles. For each GR and RG, did price rise `ahead` candles later? Hit rate
// compared with a 50% coin flip. Past candles only; not a prediction.
export function replay(rows, { hi = 12, lo = 1, ahead = 6, flat = 0 } = {}) {
  const out = {
    GR: { n: 0, up: 0, avg: 0 },
    RG: { n: 0, up: 0, avg: 0 },
    all: { n: 0, up: 0 },
    hi,
    lo,
    ahead,
  };
  const c = (rows || []).map((r) => Number(r.close));
  for (let i = hi; i + ahead < c.length; i++) {
    if (!(c[i] > 0 && c[i - hi] > 0 && c[i - lo] > 0)) continue;
    const H = (c[i] / c[i - hi] - 1) * 100;
    const L = (c[i] / c[i - lo] - 1) * 100;
    const fwd = (c[i + ahead] / c[i] - 1) * 100;
    out.all.n += 1;
    if (fwd > 0) out.all.up += 1;
    const code =
      (H > flat ? "G" : H < -flat ? "R" : "–") +
      (L > flat ? "G" : L < -flat ? "R" : "–");
    const b = out[code];
    if (!b) continue;
    b.n += 1;
    if (fwd > 0) b.up += 1;
    b.avg += fwd;
  }
  for (const k of ["GR", "RG"]) {
    const b = out[k];
    b.avg = b.n ? b.avg / b.n : null;
    b.rate = b.n ? (b.up / b.n) * 100 : null;
  }
  out.all.rate = out.all.n ? (out.all.up / out.all.n) * 100 : null;
  return out;
}
