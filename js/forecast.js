// 🔮 Forecast: the chance that a coin is up, flat, down, or has crashed ten
// minutes from now, with how far to trust it. The weights were fitted on
// recorded coins (tools/forecast-fit.mjs, js/forecast-model.js) and tested on
// coins the fit never saw. It is a statement about how coins that looked like
// this one did, not a promise about this one: most of what moves a meme coin
// (one big seller, one post) is not in these numbers.

import { isPrelaunch } from "./early.js?v=a73d31c7";

export const HORIZON_MS = 10 * 60_000;
export const MOVE = 0.05; // up / down = 5% or more from the price now
export const CRASH = 0.5; // rug = lost half at any moment in the window …
export const PULLED = 0.3; // … or liquidity down to 30% of what it was
export const CLASSES = ["up", "flat", "down", "rug"];

const n = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : null);
const clip = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lg = (v) => Math.log1p(Math.max(0, v ?? 0));
// A % change as a log return, so +100% and −50% are the same size.
const ret = (pct) =>
  clip(Math.log(Math.max(0.02, 1 + (pct ?? 0) / 100)), -3, 3);

export const FEATURES = [
  "m5",
  "m5Up",
  "h1",
  "h1Up",
  "last60",
  "offPeak",
  "trades",
  "share",
  "accel",
  "liq",
  "cap",
  "vol",
  "turnover",
  "size",
  "age",
  "pre",
  "young",
  "m5xShare",
  "m5xAge",
  "offXpre",
];

// p: a coin as the lists have it. track: { last60, offPeak } from PriceTrack.
export function features(p, track = null, now = Date.now()) {
  const buys = n(p?.txns?.m5?.buys) ?? 0;
  const sells = n(p?.txns?.m5?.sells) ?? 0;
  const t5 = buys + sells;
  const t60 = Math.max(
    t5,
    (n(p?.txns?.h1?.buys) ?? 0) + (n(p?.txns?.h1?.sells) ?? 0),
  );
  const m5 = ret(n(p?.change?.m5));
  const h1 = ret(n(p?.change?.h1));
  const share = (buys + 2) / (t5 + 4) - 0.5; // pulled to half when few trades
  const pre = isPrelaunch(p) ? 1 : 0;
  const liq = n(p?.liquidity);
  const vol = n(p?.volume?.m5) ?? 0;
  const born = p?.createdAt ? Date.parse(p.createdAt) : NaN;
  const ageMin = Number.isFinite(born)
    ? Math.max(0, (now - born) / 60_000)
    : 60;
  const age = Math.log1p(ageMin);
  const off = clip((n(track?.offPeak) ?? 0) / 100, 0, 1);
  return [
    m5,
    Math.max(0, m5),
    h1,
    Math.max(0, h1),
    ret(n(track?.last60)),
    off,
    lg(t5),
    share,
    Math.log((t5 * 12 + 1) / (t60 + 1)),
    liq == null ? 0 : lg(liq),
    lg(n(p?.marketCap)),
    lg(vol),
    liq > 0 ? Math.log1p(vol / liq) : 0,
    lg(t5 ? vol / t5 : 0),
    age,
    pre,
    ageMin < 5 ? 1 : 0,
    m5 * share,
    m5 * age,
    off * pre,
  ];
}

// Inputs a forecast leans on that this coin's source didn't give.
function missing(p) {
  return [
    n(p?.change?.m5),
    n(p?.txns?.m5?.buys),
    n(p?.marketCap),
    p?.createdAt || null,
  ].filter((v) => v === null).length;
}

export const LIVE_MIN = 40; // forecasts scored here before they count

// -> { up, flat, down, rug, confidence, why } or null when there is nothing to
// go on (nobody traded it in the last 5 minutes).
export function forecast(
  p,
  { model, track = null, now = Date.now(), live = null, foreign = false },
) {
  const t = p?.txns?.m5;
  if (!model || !((t?.buys || 0) + (t?.sells || 0))) return null;
  const f = features(p, track, now);
  const z = model.w.map((w, k) =>
    w.reduce(
      (s, v, i) => s + v * clip((f[i] - model.mean[i]) / model.sd[i], -4, 4),
      model.b[k],
    ),
  );
  const top = Math.max(...z);
  const e = z.map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  const out = Object.fromEntries(CLASSES.map((c, i) => [c, e[i] / sum]));
  const odd = f.filter((v, i) => v < model.lo[i] || v > model.hi[i]).length;
  const seen = live && live.n >= LIVE_MIN;
  let confidence = "medium";
  let why = "tested on recorded coins it had not seen";
  if (!(model.skill > 0)) [confidence, why] = ["low", "not proven in testing"];
  else if (foreign)
    [confidence, why] = ["low", "it learned from Solana coins only"];
  else if (missing(p))
    [confidence, why] = ["low", "some of its numbers are missing"];
  else if (odd > 2)
    [confidence, why] = ["low", "unlike the coins it learned from"];
  else if (seen && live.skill <= 0)
    [confidence, why] = [
      "low",
      `its last ${live.n} forecasts here did no better than the averages`,
    ];
  else if (seen && live.skill >= 0.03)
    [confidence, why] = [
      "high",
      `its last ${live.n} forecasts here beat the averages`,
    ];
  return { ...out, confidence, why };
}

const share = (v) => (v < 0.01 ? "<1%" : `${Math.round(v * 100)}%`);
export const forecastLine = (f) =>
  f
    ? `▲ ${share(f.up)} · ▼ ${share(f.down)} · 💥 ${share(f.rug)} · ${f.confidence}`
    : "";

// One number for Auto's order among coins at the same stage. Down is left out:
// ordering by it as well picked coins that hardly moved at all.
export const edgeOf = (f) => f.up - f.rug;
// A crash chance clear enough, and trusted enough, for Auto to stay away.
export const avoid = (f, model) =>
  !!f && f.confidence !== "low" && f.rug >= (model?.rugCut ?? 1);

// What happened. start, end and each step of the path: { px, liq }.
export function outcomeOf(start, path, end) {
  for (const s of [...path, end]) {
    if (s.px <= start.px * (1 - CRASH)) return "rug";
    if (start.liq > 0 && s.liq != null && s.liq <= start.liq * PULLED)
      return "rug";
  }
  const move = end.px / start.px - 1;
  return move >= MOVE ? "up" : move <= -MOVE ? "down" : "flat";
}

// Brier score: squared distance between the chances and what happened.
export const brier = (f, got) =>
  CLASSES.reduce((s, c) => s + (f[c] - (c === got ? 1 : 0)) ** 2, 0);

// Every forecast is checked against what the coin did, so the confidence can
// fall when the market stops behaving like the recorded one.
export class ForecastLog {
  constructor(saved = null, { keep = 200, max = 150 } = {}) {
    this.keep = keep;
    this.max = max;
    this.open = new Map(); // pool -> { at, px, liq, low, dry, f, base }
    this.done = Array.isArray(saved?.done) ? saved.done.slice(-keep) : [];
    this.lost = Number(saved?.lost) || 0;
  }
  toJSON() {
    return { done: this.done, lost: this.lost };
  }
  note(p, f, base, now = Date.now()) {
    if (!f || !(p.priceUsd > 0) || this.open.has(p.pool)) return;
    if (this.open.size >= this.max) return;
    const { up, flat, down, rug } = f;
    this.open.set(p.pool, {
      at: now,
      px: p.priceUsd,
      liq: n(p.liquidity),
      path: [],
      f: { up, flat, down, rug },
      base,
    });
  }
  // A newer reading of a coin.
  see(p, now = Date.now()) {
    const o = this.open.get(p?.pool);
    if (!o || !(p.priceUsd > 0)) return;
    const step = { px: p.priceUsd, liq: n(p.liquidity) };
    const late = now - o.at - HORIZON_MS;
    if (late < 0) {
      if (outcomeOf(o, [], step) === "rug") o.path = [step];
      return;
    }
    this.open.delete(p.pool);
    // Too late to say what the price was at ten minutes, unless it had crashed.
    if (late > 3 * 60_000 && !o.path.length) return void this.lost++;
    const got = outcomeOf(o, o.path, step);
    this.done.push([
      got,
      +brier(o.f, got).toFixed(4),
      +brier(o.base, got).toFixed(4),
    ]);
    if (this.done.length > this.keep) this.done.shift();
  }
  waiting() {
    return [...this.open.keys()];
  }
  due(now = Date.now()) {
    return [...this.open]
      .filter(([, o]) => now - o.at >= HORIZON_MS)
      .map(([k]) => k);
  }
  // skill: how much closer than the plain averages (0 = no better).
  stats() {
    const hits = Object.fromEntries(CLASSES.map((c) => [c, 0]));
    let a = 0;
    let b = 0;
    for (const [got, mine, base] of this.done) {
      hits[got]++;
      a += mine;
      b += base;
    }
    return {
      n: this.done.length,
      lost: this.lost,
      hits,
      skill: b ? 1 - a / b : 0,
    };
  }
}
