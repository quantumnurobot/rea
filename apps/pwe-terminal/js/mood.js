// 🌡 JEV × Hermes: the meme market's mood for the day.
// JEV reads the screener every minute and turns it into five plain features,
// each scaled to -1 … +1:
//   breadth5   share of coins up over 5 minutes
//   breadth1h  share of coins up over the hour
//   buyPress   buys vs sells in the last hour
//   volMom     last hour's volume vs the day's hourly average (accelerating?)
//   survival   new launches (under 6 h) still up since they opened
// Hermes learns how much each feature matters for YOUR practice trades: each
// closed trade nudges the weights toward the features that were present when
// it was opened and won (and away from those present when it lost).
// mood = weighted average × 100 → Hot / Warm / Cool / Cold.
// It describes the market now; it is not a forecast.

export const FEATURES = [
  ["breadth5", "Breadth 5m"],
  ["breadth1h", "Breadth 1h"],
  ["buyPress", "Buy pressure 1h"],
  ["volMom", "Volume momentum"],
  ["survival", "Launch survival"],
];
export const START_WEIGHTS = Object.fromEntries(FEATURES.map(([k]) => [k, 1]));

const clamp = (v, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));
const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// pools: screener pools (any mix of lists). Returns features or null if empty.
export function features(pools, now = Date.now()) {
  const ps = pools.filter((p) => p && !p.placeholder && p.change);
  if (ps.length < 3) return null;
  const share = (pred, list) => {
    const l = list.filter((p) => pred(p) !== null);
    if (!l.length) return null;
    return l.filter((p) => pred(p)).length / l.length;
  };
  const up = (k) => (p) =>
    Number.isFinite(p.change?.[k]) ? p.change[k] > 0 : null;
  const b5 = share(up("m5"), ps);
  const b1 = share(up("h1"), ps);
  let buys = 0;
  let sells = 0;
  for (const p of ps) {
    buys += Number(p.txns?.h1?.buys) || 0;
    sells += Number(p.txns?.h1?.sells) || 0;
  }
  const ratios = ps
    .map((p) =>
      p.volume?.h1 > 0 && p.volume?.h24 > 0
        ? p.volume.h1 / (p.volume.h24 / 24)
        : null,
    )
    .filter((x) => x !== null);
  const fresh = ps.filter(
    (p) => p.createdAt && now - Date.parse(p.createdAt) < 6 * 3600_000,
  );
  const surv = share((p) => {
    const v = p.change?.h6 ?? p.change?.h1;
    return Number.isFinite(v) ? v > 0 : null;
  }, fresh);
  const f = {
    breadth5: b5 === null ? null : clamp(b5 * 2 - 1),
    breadth1h: b1 === null ? null : clamp(b1 * 2 - 1),
    buyPress:
      buys + sells > 0 ? clamp(((buys - sells) / (buys + sells)) * 3) : null,
    volMom: ratios.length ? clamp(Math.log2(median(ratios))) : null,
    survival: surv === null ? null : clamp(surv * 2 - 1),
  };
  return { f, n: ps.length, fresh: fresh.length };
}

export function moodScore(f, w = START_WEIGHTS) {
  let s = 0;
  let tot = 0;
  for (const [k] of FEATURES) {
    if (f?.[k] == null) continue;
    const wk = Math.max(0, w[k] ?? 1);
    s += wk * f[k];
    tot += wk;
  }
  return tot ? Math.round((s / tot) * 100) : null;
}

export function regime(score) {
  if (score == null) return { key: "none", label: "No read yet", emoji: "⏳" };
  if (score >= 35) return { key: "hot", label: "Hot", emoji: "🔥" };
  if (score >= 5) return { key: "warm", label: "Warm", emoji: "🌤" };
  if (score > -30) return { key: "cool", label: "Cool", emoji: "🌥" };
  return { key: "cold", label: "Cold", emoji: "🧊" };
}

// Hermes: one learning step from a closed practice trade.
// fAtEntry: the features when it was opened; pnlPct: its result in %.
export function hermesLearn(w, fAtEntry, pnlPct, lr = 0.15) {
  const out = { ...w };
  const y = Math.tanh(pnlPct / 20); // +1 big win … −1 big loss
  for (const [k] of FEATURES) {
    const x = fAtEntry?.[k];
    if (x == null) continue;
    out[k] = Math.max(0.1, Math.min(3, (out[k] ?? 1) + lr * y * x));
  }
  return out;
}

// How Auto should use the mood. mode: "off" | "size" | "gate"
export function moodAdvice(score, mode) {
  const r = regime(score);
  if (mode === "off" || score == null) return { factor: 1, pause: false, r };
  // Never more than your own size: cooler markets only scale it down.
  const factor = { hot: 1, warm: 1, cool: 0.6, cold: 0.3, none: 1 }[r.key];
  return { factor, pause: mode === "gate" && r.key === "cold", r };
}

// Los Angeles calendar day, the PWE Hub's day.
export function hubDay(ms = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
  }).format(new Date(ms));
}

export function drawMoodDay(canvas, points) {
  const dpr = globalThis.devicePixelRatio || 1;
  const w = canvas.clientWidth || 300;
  const h = canvas.clientHeight || 70;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#061010";
  g.fillRect(0, 0, w, h);
  const Y = (v) => h / 2 - (v / 100) * (h / 2 - 4);
  g.strokeStyle = "#1d3532";
  for (const v of [35, 0, -30]) {
    g.beginPath();
    g.moveTo(0, Y(v));
    g.lineTo(w, Y(v));
    g.stroke();
  }
  if (points.length < 2) return;
  const t0 = points[0].t;
  const t1 = Math.max(points[points.length - 1].t, t0 + 1);
  const X = (t) => ((t - t0) / (t1 - t0)) * (w - 4) + 2;
  g.lineWidth = 2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    g.strokeStyle = b.s >= 5 ? "#22e39a" : b.s > -30 ? "#f5c542" : "#f2545b";
    g.beginPath();
    g.moveTo(X(a.t), Y(a.s));
    g.lineTo(X(b.t), Y(b.s));
    g.stroke();
  }
}
