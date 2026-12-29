// 🔱 Prime Swing Pro (Eugenius, 2026-12-23: "name the strategy we are adding
// from it Prime Swing Pro"), from the Prime Trader Academy video "I Deleted All
// My Old Indicators After Building THIS One!" (youtu.be/w1XvCtbIAWo). That
// indicator is invite-only and its settings aren't given, so this is our own
// build of the rules the video describes; every number below is ours:
//   1. A baseline that follows price fast in a strong move and slowly in a
//      sideways one, with a band around it as wide as price normally moves.
//   2. BUY when a closed candle is outside the band, the baseline is steeper
//      than usual and price is further from it than usual. BUY and SELL take
//      turns.
//   3. Half now, half on a pullback to a line below.
//   4. Three targets by distance, each sells 25% of what is left; after the
//      third, another 25% whenever the move overheats (RSI, Bollinger).
//   5. Out on the opposite signal, or under the entry after the third target.
// The video tests it on Bitcoin 4h and gold 1h only and says it has no
// evidence for other timeframes. Pure functions, unit tested. For study and
// practice, not advice.

import { atr } from "./signals.js?v=437513d5";
import { rsi } from "./levels.js?v=437513d5";

export const PRIME = {
  eff: 10, // candles for the baseline's efficiency reading
  fast: 2,
  slow: 30,
  atrPeriod: 14,
  bandAtr: 1,
  minBandPct: 1, // of price: smaller moves on a memecoin are trading costs
  usual: 20, // candles that say what "usual" is
  steepX: 1.2,
  farX: 1.2,
  minRows: 40,
  freshBars: 3, // a signal can be bought for this many closed candles
  maxChasePct: 8,
  tpAtr: [2, 4, 6],
  tpMinPct: [4, 8, 12], // a target has to clear the trading costs
  tpShare: 25, // % of what is still held
  firstPct: 50, // % of the trade bought at the signal, the rest on a pullback
  addAtr: 1, // the second half waits this far under the first
  addMinPct: 2,
  stopMinPct: 4,
  stopMaxPct: 20,
  rsiHot: 70,
  bb: 20,
  bbDev: 2,
};

// ⚙️ The numbers he can edit (Eugenius, 2026-12-23: "create a setting for the
// Prime Swing Pro strategy so I can edit it"). A list means one box for each
// of the three targets.
export const PRIME_FIELDS = [
  {
    group: "Buy signal",
    fields: [
      {
        key: "bandAtr",
        label: "Band width",
        unit: "candle moves",
        min: 0.25,
        max: 10,
        step: 0.25,
        tip: "Wider = fewer, stronger signals. 1 = as wide as a usual candle move.",
      },
      {
        key: "minBandPct",
        label: "Band at least",
        unit: "%",
        min: 0.1,
        max: 30,
        step: 0.1,
        tip: "The band is never narrower than this share of the price.",
      },
      {
        key: "steepX",
        label: "Average steeper than usual",
        unit: "×",
        min: 0,
        max: 10,
        step: 0.1,
        tip: "Higher = the move has to be stronger. 0 = off.",
      },
      {
        key: "farX",
        label: "Price further than usual",
        unit: "×",
        min: 0,
        max: 10,
        step: 0.1,
        tip: "How far price must be from the average. 0 = off.",
      },
      {
        key: "freshBars",
        label: "Signal stays valid",
        unit: "candles",
        min: 1,
        max: 20,
        step: 1,
        tip: "A signal can be bought for this many closed candles.",
      },
      {
        key: "maxChasePct",
        label: "Don't chase past",
        unit: "%",
        min: 0.5,
        max: 100,
        step: 0.5,
        tip: "No buy when price already ran this far past the signal.",
      },
    ],
  },
  {
    group: "Entry split",
    fields: [
      {
        key: "firstPct",
        label: "Buy at the signal",
        unit: "% of the trade",
        min: 10,
        max: 100,
        step: 5,
        tip: "The rest is bought on a pullback. 100 = all at once.",
      },
      {
        key: "addAtr",
        label: "Second buy lower by",
        unit: "candle moves",
        min: 0,
        max: 20,
        step: 0.25,
        tip: "The larger of this and the next number is used.",
      },
      {
        key: "addMinPct",
        label: "Second buy at least",
        unit: "% lower",
        min: 0.5,
        max: 50,
        step: 0.5,
        tip: "It only fills while price is above the stop.",
      },
    ],
  },
  {
    group: "Take profit",
    fields: [
      {
        key: "tpMinPct",
        label: "Targets at least",
        unit: "% up",
        min: 0.5,
        max: 1000,
        step: 0.5,
        list: true,
        tip: "Your three targets. The larger of this and the next row is used.",
      },
      {
        key: "tpAtr",
        label: "Targets by movement",
        unit: "candle moves",
        min: 0,
        max: 200,
        step: 0.5,
        list: true,
        tip: "Moves the targets out on wild coins. 0 = only the % above.",
      },
      {
        key: "tpShare",
        label: "Sell at each target",
        unit: "% of what's left",
        min: 5,
        max: 90,
        step: 5,
        tip: "Also sold each time the move overheats after the third target.",
      },
      {
        key: "rsiHot",
        label: "Overheated above RSI",
        unit: "",
        min: 50,
        max: 95,
        step: 1,
        tip: "After the third target, a slice is sold when RSI falls back under this.",
      },
    ],
  },
  {
    group: "Stop",
    fields: [
      {
        key: "stopMinPct",
        label: "Stop at least",
        unit: "% down",
        min: 0.5,
        max: 90,
        step: 0.5,
        tip: "The stop is under the band, never closer than this.",
      },
      {
        key: "stopMaxPct",
        label: "Stop at most",
        unit: "% down",
        min: 0.5,
        max: 90,
        step: 0.5,
        tip: "And never further away than this.",
      },
    ],
  },
];
const FIELDS = PRIME_FIELDS.flatMap((g) => g.fields);

// Saved or typed values -> the full settings. Anything unreadable gets the
// default, out-of-range numbers go to the nearest allowed one, a target
// is never under the one before it and the furthest stop can't be closer than the nearest.
export function primeConfig(saved) {
  const from = saved && typeof saved === "object" ? saved : {};
  const out = { ...PRIME };
  const read = (f, v, or) => {
    const n = v === "" || v === null || v === undefined ? NaN : Number(v);
    if (!Number.isFinite(n)) return or;
    const k = Math.min(f.max, Math.max(f.min, n));
    return f.step === 1 ? Math.round(k) : +k.toFixed(2);
  };
  for (const f of FIELDS)
    out[f.key] = f.list
      ? PRIME[f.key]
          .map((d, i) => read(f, from[f.key]?.[i], d))
          // Each target at least the one before: sorting would move his
          // numbers to other boxes while he types.
          .map((v, i, a) => Math.max(...a.slice(0, i + 1)))
      : read(f, from[f.key], PRIME[f.key]);
  out.stopMaxPct = Math.max(out.stopMinPct, out.stopMaxPct);
  return out;
}
// Only what differs from the defaults, for saving.
export function primeEdits(cfg) {
  const out = {};
  for (const f of FIELDS)
    if (String(cfg[f.key]) !== String(PRIME[f.key])) out[f.key] = cfg[f.key];
  return out;
}

// Kaufman's adaptive average: quick when price moves one way, slow when it
// goes back and forth.
export function baseline(rows, cfg = PRIME) {
  const out = [];
  const f = 2 / (cfg.fast + 1);
  const s = 2 / (cfg.slow + 1);
  for (let i = 0; i < rows.length; i++) {
    if (!i) {
      out.push(rows[0].close);
      continue;
    }
    const from = Math.max(0, i - cfg.eff);
    let path = 0;
    for (let k = from + 1; k <= i; k++)
      path += Math.abs(rows[k].close - rows[k - 1].close);
    const er = path > 0 ? Math.abs(rows[i].close - rows[from].close) / path : 0;
    const a = (er * (f - s) + s) ** 2;
    out.push(out[i - 1] + a * (rows[i].close - out[i - 1]));
  }
  return out;
}

const mean = (a) => a.reduce((t, x) => t + x, 0) / (a.length || 1);

// One reading per candle: { base, up, dn, atr, out, steep, far, signal, dir }.
// Each uses only that candle and the ones before it.
export function primeRead(rows, cfg = PRIME) {
  const base = baseline(rows, cfg);
  const a = atr(rows, cfg.atrPeriod);
  const slope = base.map((b, i) => (i ? Math.abs(b - base[i - 1]) : 0));
  const dist = rows.map((r, i) => Math.abs(r.close - base[i]));
  let dir = 0;
  return rows.map((r, i) => {
    if (a[i] === null || i < cfg.atrPeriod + cfg.usual)
      return { base: base[i], signal: 0, dir };
    const width = Math.max(
      cfg.bandAtr * a[i],
      (base[i] * cfg.minBandPct) / 100,
    );
    const up = base[i] + width;
    const dn = base[i] - width;
    const out = r.close > up ? 1 : r.close < dn ? -1 : 0;
    const way = Math.sign(base[i] - (base[i - 1] ?? base[i]));
    const steep =
      slope[i] > cfg.steepX * mean(slope.slice(i - cfg.usual, i)) &&
      (!out || way === out);
    const far = dist[i] > cfg.farX * mean(dist.slice(i - cfg.usual, i));
    const signal = out && steep && far && out !== dir ? out : 0;
    if (signal) dir = signal;
    return { base: base[i], up, dn, atr: a[i], out, steep, far, signal, dir };
  });
}

// Overheated on the last closed candle: RSI came back out of overbought, or
// price closed back inside the upper Bollinger band.
export function overheated(rows, cfg = PRIME) {
  if (rows.length < cfg.bb + 2) return null;
  const prevRows = rows.slice(0, -1);
  const now = rsi(rows);
  const was = rsi(prevRows);
  if (was !== null && now !== null && was >= cfg.rsiHot && now < cfg.rsiHot)
    return "RSI came back from overbought";
  const over = (list) => {
    const c = list.slice(-cfg.bb).map((r) => r.close);
    const m = mean(c);
    const dev = Math.sqrt(mean(c.map((x) => (x - m) ** 2)));
    return dev > 0 && c.at(-1) > m + cfg.bbDev * dev;
  };
  return over(prevRows) && !over(rows)
    ? "price fell back inside the Bollinger band"
    : null;
}

export const primeTargets = (entry, a, cfg = PRIME) =>
  cfg.tpAtr.map((k, i) =>
    Math.max(entry + k * a, entry * (1 + cfg.tpMinPct[i] / 100)),
  );
export const primeAddPrice = (entry, a, cfg = PRIME) =>
  entry - Math.max(cfg.addAtr * a, (entry * cfg.addMinPct) / 100);
export const primeBps = (cfg = PRIME) => BigInt(cfg.tpShare * 100);
// Share of the trade still held after n sells: 75, 56, 42 …
export const holdPct = (n, cfg = PRIME) =>
  Math.round(100 * (1 - cfg.tpShare / 100) ** n);

// rows: chart candles, the last one still forming.
export function primeSwingStrategy({
  rows = [],
  name = "🔱 Prime Swing Pro",
  cfg = PRIME,
} = {}) {
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const all = rows.filter((r) => r.close > 0);
  const closed = all.slice(0, -1);
  const out = (x) => ({
    name,
    steps,
    plan: null,
    buy: false,
    sell: null,
    heat: null,
    ...x,
  });
  if (closed.length < cfg.minRows) {
    step(
      `${cfg.minRows} closed candles`,
      "wait",
      `${closed.length}/${cfg.minRows}`,
    );
    return out({
      phase: "scout",
      title: "🔭 Building the band",
      note: "Waiting for more candles.",
    });
  }
  const px = all.at(-1).close;
  const read = primeRead(closed, cfg);
  const now = read.at(-1);
  let at = read.length - 1; // the last label, BUY or SELL
  while (at >= 0 && !read[at].signal) at--;
  const age = read.length - 1 - at;
  const fresh = at >= 0 && age < cfg.freshBars;
  const buying = fresh && read[at].signal > 0;
  const long = now.dir > 0;
  // While the label is fresh the checks show the candle that made it.
  const c = buying ? read[at] : now;
  const mark = (ok) => (ok ? "done" : "wait");
  step("Closed above the band", mark(c.out > 0));
  step("Baseline rising, steeper than usual", mark(c.out > 0 && c.steep));
  step("Price further from the baseline than usual", mark(c.out > 0 && c.far));
  const heatWhy = overheated(closed, cfg);
  const heat = heatWhy ? { time: closed.at(-1).time, why: heatWhy } : null;
  const sell =
    fresh && read[at].signal < 0
      ? {
          time: closed[at].time,
          price: closed[at].close,
          label: "🔱 OPPOSITE SIGNAL · SELL?",
        }
      : null;
  if (buying) {
    // The signal candle's close, so a setup is announced once.
    const entry = closed[at].close;
    const a = read[at].atr;
    const run = (px / entry - 1) * 100;
    // The band's lower edge: past it the opposite signal is close.
    const stop = Math.min(
      Math.max(read[at].dn, entry * (1 - cfg.stopMaxPct / 100)),
      entry * (1 - cfg.stopMinPct / 100),
    );
    const chased = run > cfg.maxChasePct;
    const broken = px <= stop;
    const ok = !chased && !broken;
    step(
      `Not chasing: within ${cfg.maxChasePct}% of the signal`,
      ok ? "done" : "fail",
      broken
        ? "fell under the stop"
        : `${run >= 0 ? "+" : ""}${run.toFixed(1)}%`,
    );
    const tps = primeTargets(entry, a, cfg);
    const plan = {
      entry,
      entryTime: ok ? closed[at].time : null,
      stop,
      tp1: tps[0],
      tp2: tps[1],
      tp3: tps[2],
      low: read[at].dn,
      high: read[at].up,
      atr: a,
    };
    step(
      `Plan: ${cfg.firstPct >= 100 ? "buy all now" : `${cfg.firstPct}% now, the rest ${(100 - (primeAddPrice(entry, a, cfg) / entry) * 100).toFixed(1)}% lower`}, sell ${cfg.tpShare}% of the rest at each target`,
      ok ? "done" : "todo",
    );
    return ok
      ? out({
          phase: "dart",
          title: "🔱 Band break: BUY",
          note: "A strong close outside the band, on a closed candle.",
          plan,
          buy: true,
          heat,
        })
      : out({
          phase: "hover",
          title: "🔱 Signal, no buy",
          note: chased
            ? "Price already ran away from the signal."
            : "Price fell under the stop.",
          plan,
          heat,
        });
  }
  const [phase, title, note] =
    !long && now.out > 0
      ? [
          "hover-zone",
          "🔱 Over the band, no strength yet",
          "Waiting for a steeper baseline or more distance.",
        ]
      : long
        ? [
            "push",
            "🔱 Uptrend running",
            "The BUY is behind us; the next one comes after a SELL.",
          ]
        : [
            "hover",
            now.out < 0 ? "🔱 Under the band" : "🔱 Inside the band",
            "No label, no trade.",
          ];
  return out({ phase, title, note, sell, heat });
}
