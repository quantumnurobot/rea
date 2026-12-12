// JEV Sophonics: the geometry of price, time and volume.
//
// Geometric analysis of the candles, not a prediction. It finds:
//   - swings (pivot highs and lows that reverse by at least a set %),
//   - harmonic XABCD patterns (Gartley, Bat, Butterfly, Crab) and, while a
//     pattern is still forming, the price zone where D would complete,
//   - Fibonacci retracements of the last swing, extensions (127.2%, 161.8%,
//     261.8%) and Fibonacci time zones (1, 2, 3, 5, 8, 13, 21, 34 bars),
//   - AB=CD symmetry: the next leg if it repeats the last one in size and time,
//   - the Gann 1x1 angle of the last leg (price per bar),
//   - a volume profile (point of control and 70% value area) and an expected
//     volume range for the next candle, plus the traded volume near each level,
//   - a confluence score: how many of these levels cluster near a price.
//
// Pure functions, unit tested. For study and practice, not advice.

export const FIB_RETRACE = [0.236, 0.382, 0.5, 0.618, 0.786];
export const FIB_EXT = [1.272, 1.618, 2.618];
export const FIB_TIME = [1, 2, 3, 5, 8, 13, 21, 34, 55];

// Ratio windows: AB/XA, BC/AB, CD/BC (loose), AD/XA (the completion point).
export const HARMONICS = {
  Gartley: { ab: [0.56, 0.67], bc: [0.382, 0.886], ad: 0.786 },
  Bat: { ab: [0.35, 0.52], bc: [0.382, 0.886], ad: 0.886 },
  Butterfly: { ab: [0.74, 0.83], bc: [0.382, 0.886], ad: 1.272 },
  Crab: { ab: [0.35, 0.65], bc: [0.382, 0.886], ad: 1.618 },
};

// Swing pivots: alternating highs and lows, each reversing by at least pct %.
export function swings(rows, pct = 8) {
  const out = [];
  if (rows.length < 3) return out;
  const pivot = (e, kind) => ({
    i: e.i,
    time: rows[e.i].time,
    price: e.price,
    kind,
  });
  let dir = 0; // 1: tracking a high, -1: tracking a low, 0: undecided
  let hi = { i: 0, price: rows[0].high };
  let lo = { i: 0, price: rows[0].low };
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (dir === 0) {
      if (r.high > hi.price) hi = { i, price: r.high };
      if (r.low < lo.price) lo = { i, price: r.low };
      if (
        hi.i > lo.i &&
        lo.price > 0 &&
        ((hi.price - lo.price) / lo.price) * 100 >= pct
      ) {
        out.push(pivot(lo, "low"));
        dir = 1;
        lo = { i, price: r.low };
      } else if (
        lo.i > hi.i &&
        hi.price > 0 &&
        ((hi.price - lo.price) / hi.price) * 100 >= pct
      ) {
        out.push(pivot(hi, "high"));
        dir = -1;
        hi = { i, price: r.high };
      }
    } else if (dir === 1) {
      if (r.high >= hi.price) hi = { i, price: r.high };
      else if (((hi.price - r.low) / hi.price) * 100 >= pct) {
        out.push(pivot(hi, "high"));
        dir = -1;
        lo = { i, price: r.low };
      }
    } else {
      if (r.low <= lo.price) lo = { i, price: r.low };
      else if (lo.price > 0 && ((r.high - lo.price) / lo.price) * 100 >= pct) {
        out.push(pivot(lo, "low"));
        dir = 1;
        hi = { i, price: r.high };
      }
    }
  }
  // The running extreme is the last, still unconfirmed, pivot.
  if (dir === 1) out.push({ ...pivot(hi, "high"), open: true });
  if (dir === -1) out.push({ ...pivot(lo, "low"), open: true });
  return out;
}

// Auto swing size: about three times the median candle range, 3% to 25%.
export function autoSwingPct(rows) {
  const r = rows
    .map((x) => (x.low > 0 ? ((x.high - x.low) / x.low) * 100 : 0))
    .filter((x) => x > 0)
    .sort((a, b) => a - b);
  if (!r.length) return 8;
  return Math.min(25, Math.max(3, r[Math.floor(r.length / 2)] * 3));
}

const within = (x, [lo, hi]) => x >= lo && x <= hi;

// Harmonic patterns on the last pivots: complete (XABCD) or forming (XABC + zone for D).
export function harmonics(piv) {
  const found = [];
  const ratios = (X, A, B, C, D) => {
    const xa = Math.abs(A.price - X.price);
    const ab = Math.abs(B.price - A.price);
    const bc = Math.abs(C.price - B.price);
    return {
      ab: ab / xa,
      bc: bc / ab,
      ad: D ? Math.abs(A.price - D.price) / xa : null,
      xa,
    };
  };
  const n = piv.length;
  if (n >= 5) {
    const [X, A, B, C, D] = piv.slice(-5);
    const r = ratios(X, A, B, C, D);
    for (const [name, h] of Object.entries(HARMONICS)) {
      if (
        within(r.ab, h.ab) &&
        within(r.bc, h.bc) &&
        Math.abs(r.ad - h.ad) <= h.ad * 0.08
      )
        found.push({
          name,
          bullish: X.kind === "low",
          complete: true,
          points: [X, A, B, C, D],
          ratios: r,
          prz: D.price,
        });
    }
  }
  if (n >= 4 && !found.length) {
    const [X, A, B, C] = piv.slice(-4);
    const r = ratios(X, A, B, C, null);
    for (const [name, h] of Object.entries(HARMONICS)) {
      if (within(r.ab, h.ab) && within(r.bc, h.bc)) {
        const sign = X.kind === "low" ? -1 : 1; // bullish D lies below A
        found.push({
          name,
          bullish: X.kind === "low",
          complete: false,
          points: [X, A, B, C],
          ratios: r,
          prz: A.price + sign * r.xa * h.ad,
        });
      }
    }
  }
  return found;
}

// Volume profile: volume per price bucket, point of control and 70% value area.
export function volumeProfile(rows, buckets = 24) {
  if (!rows.length) return null;
  const lo = Math.min(...rows.map((r) => r.low));
  const hi = Math.max(...rows.map((r) => r.high));
  if (!(hi > lo)) return null;
  const step = (hi - lo) / buckets;
  const vol = new Array(buckets).fill(0);
  for (const r of rows) {
    const a = Math.max(0, Math.floor((r.low - lo) / step));
    const b = Math.min(buckets - 1, Math.floor((r.high - lo) / step));
    const share = (r.volume || 0) / (b - a + 1);
    for (let k = a; k <= b; k++) vol[k] += share;
  }
  const total = vol.reduce((s, v) => s + v, 0);
  let poc = 0;
  for (let k = 1; k < buckets; k++) if (vol[k] > vol[poc]) poc = k;
  let inVa = vol[poc];
  let l = poc;
  let h = poc;
  while (total > 0 && inVa < total * 0.7 && (l > 0 || h < buckets - 1)) {
    const down = l > 0 ? vol[l - 1] : -1;
    const up = h < buckets - 1 ? vol[h + 1] : -1;
    if (up >= down) inVa += vol[++h];
    else inVa += vol[--l];
  }
  const mid = (k) => lo + step * (k + 0.5);
  return {
    lo,
    hi,
    step,
    vol,
    total,
    poc: mid(poc),
    vaLow: lo + step * l,
    vaHigh: lo + step * (h + 1),
    // Share of all traded volume within one bucket of a price.
    near(price) {
      if (!(total > 0)) return 0;
      const k = Math.floor((price - lo) / step);
      let v = 0;
      for (let j = k - 1; j <= k + 1; j++)
        if (j >= 0 && j < buckets) v += vol[j];
      return v / total;
    },
  };
}

// Expected volume for the next candle: recent median, scaled by the volume
// trend (last 5 vs previous 15), with the middle half of recent candles as a range.
export function volumeExpectation(rows) {
  const v = rows.slice(-20).map((r) => r.volume || 0);
  if (v.length < 5) return null;
  const sorted = [...v].sort((a, b) => a - b);
  const q = (p) =>
    sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const avg = (xs) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
  const recent = avg(v.slice(-5));
  const before = avg(v.slice(0, -5)) || recent;
  const trend = before > 0 ? recent / before : 1;
  const k = Math.min(3, Math.max(0.33, trend));
  return {
    expected: q(0.5) * k,
    low: q(0.25) * k,
    high: q(0.75) * k,
    trend,
    rising: trend > 1.15,
    falling: trend < 0.85,
  };
}

// Everything at once for a set of candles.
export function analyze(rows, { swingPct = 0, price = null } = {}) {
  const pct = swingPct > 0 ? swingPct : autoSwingPct(rows);
  const piv = swings(rows, pct);
  const last = rows[rows.length - 1];
  const now = price ?? last?.close ?? null;
  const out = {
    swingPct: pct,
    pivots: piv,
    patterns: harmonics(piv),
    fib: null,
    timeZones: null,
    abcd: null,
    gann: null,
    profile: volumeProfile(rows),
    volume: volumeExpectation(rows),
    levels: [],
  };
  // The last completed leg: from the pivot before the last to the last pivot.
  const legs = piv.filter((p) => !p.open);
  const lastPiv = piv[piv.length - 1];
  if (legs.length >= 2 || (legs.length >= 1 && lastPiv?.open)) {
    const a =
      legs.length >= 2 && !lastPiv?.open
        ? legs[legs.length - 2]
        : legs[legs.length - 1];
    const b =
      legs.length >= 2 && !lastPiv?.open ? legs[legs.length - 1] : lastPiv;
    const up = b.price > a.price;
    const range = Math.abs(b.price - a.price);
    out.fib = {
      from: a,
      to: b,
      up,
      retrace: FIB_RETRACE.map((r) => ({
        r,
        price: up ? b.price - range * r : b.price + range * r,
      })),
      ext: FIB_EXT.map((r) => ({
        r,
        price: up ? a.price + range * r : a.price - range * r,
      })),
    };
    const bars = Math.max(1, b.i - a.i);
    out.gann = {
      perBar: range / bars,
      bars,
      // Where the 1x1 line from the leg's start sits now, and whether price is above it.
      lineNow: last
        ? up
          ? a.price + (range / bars) * (rows.length - 1 - a.i)
          : a.price - (range / bars) * (rows.length - 1 - a.i)
        : null,
    };
    if (last)
      out.gann.above = up
        ? last.close >= out.gann.lineNow
        : last.close <= out.gann.lineNow;
    // Fibonacci time zones counted from the leg's start.
    const since = rows.length - 1 - a.i;
    const next = FIB_TIME.find((z) => z > since) ?? null;
    out.timeZones = {
      from: a,
      barsSince: since,
      next,
      inBars: next === null ? null : next - since,
      onZone: FIB_TIME.includes(since),
    };
  }
  // AB=CD: if the last three pivots are A, B, C, project D with the same size and time as AB.
  if (piv.length >= 3) {
    const [A, B, C] = piv.slice(-3);
    const size = B.price - A.price;
    out.abcd = {
      A,
      B,
      C,
      target: C.price + size,
      bars: B.i - A.i,
      inBars: Math.max(0, B.i - A.i - (rows.length - 1 - C.i)),
    };
  }
  // Levels for the confluence score.
  const add = (price, label) =>
    Number.isFinite(price) && price > 0 && out.levels.push({ price, label });
  for (const p of out.patterns)
    add(p.prz, `${p.name} ${p.complete ? "D" : "PRZ"}`);
  if (out.fib)
    for (const f of out.fib.retrace)
      if (f.r === 0.5 || f.r === 0.618)
        add(f.price, `Fib ${(f.r * 100).toFixed(1)}%`);
  if (out.profile) add(out.profile.poc, "Volume POC");
  if (out.abcd) add(out.abcd.target, "AB=CD");
  if (out.gann?.lineNow) add(out.gann.lineNow, "Gann 1x1");
  out.confluence = (at = now, tolPct = 2) => confluence(out, at, tolPct);
  return out;
}

// 0-100: how many geometric levels sit within tolPct of a price, plus a time
// zone hit and heavy traded volume there.
export function confluence(a, price, tolPct = 2) {
  if (!(price > 0)) return { score: 0, hits: [] };
  const hits = a.levels
    .filter((l) => (Math.abs(l.price - price) / price) * 100 <= tolPct)
    .map((l) => l.label);
  if (a.timeZones?.onZone || a.timeZones?.inBars === 1)
    hits.push("Fibonacci time zone");
  if (a.profile && a.profile.near(price) >= 0.2)
    hits.push("Heavy traded volume");
  return { score: Math.min(100, hits.length * 25), hits };
}

// ---------- Multi-level: the same geometry on longer timeframes ----------
// Each timeframe's levels count more the longer it is (×1 to ×4). A level that
// two or more timeframes find at the same price is a "double solution".
export const MTF_LADDER = [
  { tf: "5m", w: 1 },
  { tf: "15m", w: 2 },
  { tf: "30m", w: 3 },
  { tf: "1h", w: 4 },
];

// Trend of one timeframe: the last close against the average of the last 10
// closes, confirmed by the last candle's direction. "up", "down" or "flat".
export function trendOf(rows) {
  if (rows.length < 3) return null;
  const last = rows[rows.length - 1];
  const tail = rows.slice(-10);
  const avg = tail.reduce((s, r) => s + r.close, 0) / tail.length;
  const above = last.close > avg * 1.002;
  const below = last.close < avg * 0.998;
  const green = last.close >= last.open;
  if (above && green) return "up";
  if (below && !green) return "down";
  return "flat";
}

// frames: [{ tf, w, rows }]. price: where to measure (entry or last price).
export function multiLevel(frames, price, tolPct = 2) {
  const out = {
    frames: [],
    hits: [],
    doubles: [],
    score: 0,
    up: 0,
    down: 0,
    total: 0,
    agree: "none",
  };
  if (!(price > 0)) return out;
  const all = [];
  for (const { tf, w, rows } of frames) {
    const trend = trendOf(rows || []);
    const a = rows && rows.length >= 10 ? analyze(rows, { price }) : null;
    const levels = a ? a.levels : [];
    out.frames.push({
      tf,
      w,
      trend,
      candles: rows?.length || 0,
      levels: levels.length,
    });
    if (trend) {
      out.total++;
      if (trend === "up") out.up++;
      if (trend === "down") out.down++;
    }
    for (const l of levels) {
      all.push({ ...l, tf, w });
      if ((Math.abs(l.price - price) / price) * 100 <= tolPct)
        out.hits.push({ label: l.label, tf, w, price: l.price });
    }
  }
  // Double solutions: levels from different timeframes within tolPct of each other.
  const used = new Set();
  for (let i = 0; i < all.length; i++) {
    if (used.has(i)) continue;
    const group = [all[i]];
    for (let j = i + 1; j < all.length; j++) {
      if (used.has(j)) continue;
      if (
        (Math.abs(all[j].price - all[i].price) / all[i].price) * 100 <=
        tolPct
      ) {
        group.push(all[j]);
        used.add(j);
      }
    }
    const tfs = [...new Set(group.map((g) => g.tf))];
    if (tfs.length >= 2) {
      const p =
        group.reduce((s, g) => s + g.price * g.w, 0) /
        group.reduce((s, g) => s + g.w, 0);
      out.doubles.push({
        price: p,
        tfs,
        weight: group.reduce((s, g) => s + g.w, 0),
        label: [...new Set(group.map((g) => g.label))].slice(0, 2).join(" + "),
        near: (Math.abs(p - price) / price) * 100 <= tolPct,
      });
    }
  }
  out.doubles.sort((x, y) => y.weight - x.weight);
  const hitPts = out.hits.reduce((s, h) => s + 8 * h.w, 0);
  const dblPts = out.doubles.filter((d) => d.near).length * 20;
  out.score = Math.min(100, Math.round(hitPts + dblPts));
  if (out.total >= 2) {
    const need = Math.ceil(out.total * 0.75);
    out.agree = out.up >= need ? "up" : out.down >= need ? "down" : "mixed";
  }
  return out;
}
