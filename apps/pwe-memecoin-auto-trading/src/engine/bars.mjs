// Candle helpers shared by strategies (and mirrored in the chart).

/** Group 1-second prices [{t, price}] into OHLC bars of `tf` seconds. Open = previous close. */
export function toBars(points, tf) {
  const out = [];
  let cur = null;
  let prevClose = null;
  for (const pt of points) {
    const p = pt.price ?? pt.p;
    const b = Math.floor(pt.t / tf) * tf;
    if (!cur || cur.t !== b) {
      if (cur) out.push(cur);
      const o = prevClose ?? p;
      cur = { t: b, o, h: Math.max(o, p), l: Math.min(o, p), c: p, v: 0 };
    } else {
      cur.h = Math.max(cur.h, p);
      cur.l = Math.min(cur.l, p);
      cur.c = p;
    }
    cur.v += pt.v ?? 0;
    prevClose = p;
  }
  if (cur) out.push(cur);
  return out;
}

export function ema(values, n) {
  const k = 2 / (n + 1);
  const out = [];
  let e = null;
  for (const v of values) {
    e = e == null ? v : v * k + e * (1 - k);
    out.push(e);
  }
  return out;
}

/** Average true range. */
export function atr(bars, n = 14) {
  const tr = bars.map((b, i) =>
    i === 0
      ? b.h - b.l
      : Math.max(
          b.h - b.l,
          Math.abs(b.h - bars[i - 1].c),
          Math.abs(b.l - bars[i - 1].c),
        ),
  );
  return ema(tr, n);
}

/** Supertrend direction per bar: 1 up, -1 down. */
export function supertrend(bars, period = 10, mult = 3) {
  const a = atr(bars, period);
  const dir = [];
  let upper = null;
  let lower = null;
  let d = 1;
  bars.forEach((b, i) => {
    const mid = (b.h + b.l) / 2;
    const bu = mid + mult * a[i];
    const bl = mid - mult * a[i];
    const prev = bars[i - 1];
    upper =
      upper == null || bu < upper || (prev && prev.c > upper) ? bu : upper;
    lower =
      lower == null || bl > lower || (prev && prev.c < lower) ? bl : lower;
    if (d === 1 && b.c < lower) d = -1;
    else if (d === -1 && b.c > upper) d = 1;
    dir.push(d);
  });
  return dir;
}
