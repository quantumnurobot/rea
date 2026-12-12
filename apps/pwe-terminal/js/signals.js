// Momentum pullback signals. Pure functions so they can be unit tested.
//
// 1. Impulse: price rises at least `impulsePct` from the lowest low of the
//    previous `impulseWindow` candles.
// 2. Top: ATR (average true range) keeps rising during the burst. The impulse
//    top is fixed once ATR stops rising (it has "maxed out"), at the highest
//    high up to that candle.
// 3. Zone: the pullback zone runs from `retraceMin` to `retraceMax` of the
//    move, measured down from the top (default 32.8% to 62.6%).
// 4. Buy signal: the first later candle that trades into the zone and closes
//    inside or above it. A close below the zone cancels the setup; a new high
//    above the top restarts the search.
//
// These are chart signals for study and practice, not advice.

export const DEFAULTS = {
  impulsePct: 50, // minimum rise, percent
  impulseWindow: 12, // candles to look back for the swing low
  atrPeriod: 3, // candles in the ATR average
  retraceMin: 32.8, // percent of the move
  retraceMax: 62.6,
};

export function trueRanges(rows) {
  return rows.map((r, i) => {
    const prevClose = i > 0 ? rows[i - 1].close : r.open;
    return Math.max(
      r.high - r.low,
      Math.abs(r.high - prevClose),
      Math.abs(r.low - prevClose),
    );
  });
}

// Wilder's ATR; values before the first full period are null.
export function atr(rows, period) {
  const tr = trueRanges(rows);
  const out = new Array(rows.length).fill(null);
  if (rows.length < period) return out;
  let avg = tr.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = avg;
  for (let i = period; i < rows.length; i++) {
    avg = (avg * (period - 1) + tr[i]) / period;
    out[i] = avg;
  }
  return out;
}

export function zoneFor(low, high, retraceMin, retraceMax) {
  const range = high - low;
  return {
    top: high - (range * retraceMin) / 100,
    bottom: high - (range * retraceMax) / 100,
  };
}

export function detect(rows, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const a = atr(rows, o.atrPeriod);
  const setups = [];
  let i = 1;
  let minLow = 0; // a finished setup's move can't start a new one
  while (i < rows.length) {
    // 1. Find an impulse ending at candle i.
    const from = Math.max(minLow, i - o.impulseWindow);
    if (from >= i) {
      i++;
      continue;
    }
    let lowIdx = from;
    for (let k = from; k <= i; k++)
      if (rows[k].low < rows[lowIdx].low) lowIdx = k;
    const low = rows[lowIdx].low;
    if (
      !(low > 0) ||
      lowIdx === i ||
      ((rows[i].high - low) / low) * 100 < o.impulsePct
    ) {
      i++;
      continue;
    }
    // 2. Walk forward while ATR keeps rising; the top is fixed when it stops.
    let peak = i;
    while (
      peak + 1 < rows.length &&
      a[peak + 1] !== null &&
      a[peak] !== null &&
      a[peak + 1] > a[peak]
    )
      peak++;
    let highIdx = lowIdx;
    for (let k = lowIdx; k <= peak; k++)
      if (rows[k].high > rows[highIdx].high) highIdx = k;
    const high = rows[highIdx].high;
    const confirmed = peak + 1 < rows.length; // ATR has shown a lower value after the peak
    const zone = zoneFor(low, high, o.retraceMin, o.retraceMax);
    const setup = {
      lowTime: rows[lowIdx].time,
      low,
      highTime: rows[highIdx].time,
      high,
      movePct: ((high - low) / low) * 100,
      atrPeakTime: rows[peak].time,
      zoneTop: zone.top,
      zoneBottom: zone.bottom,
      status: confirmed ? "waiting" : "building",
      signal: null,
    };
    let next = peak + 1;
    // 3-4. Watch for the pullback into the zone.
    for (let k = peak + 1; confirmed && k < rows.length; k++) {
      const r = rows[k];
      if (r.high > high) {
        setup.status = "new-high";
        next = k; // restart the search from the new leg
        break;
      }
      if (r.close < zone.bottom) {
        setup.status = "cancelled";
        setup.cancelTime = r.time;
        next = k + 1;
        break;
      }
      if (r.low <= zone.top) {
        setup.status = "signal";
        setup.signal = {
          time: r.time,
          price: Math.min(Math.max(r.close, zone.bottom), zone.top),
        };
        next = k + 1;
        break;
      }
      next = k + 1;
    }
    if (setup.status !== "new-high") {
      setups.push(setup);
      minLow = Math.max(minLow, peak + 1);
    }
    i = Math.max(next, i + 1);
  }
  return setups;
}

// Builds candles of `seconds` length from trades ({time ISO, priceUsd, usd}).
export function candlesFromTrades(trades, seconds = 5) {
  const buckets = new Map();
  const sorted = [...trades]
    .filter(
      (t) =>
        Number.isFinite(t.priceUsd) &&
        t.priceUsd > 0 &&
        Number.isFinite(Date.parse(t.time)),
    )
    .sort((x, y) => Date.parse(x.time) - Date.parse(y.time));
  for (const t of sorted) {
    const ts = Math.floor(Date.parse(t.time) / 1000 / seconds) * seconds;
    const c = buckets.get(ts);
    if (!c)
      buckets.set(ts, {
        time: ts,
        open: t.priceUsd,
        high: t.priceUsd,
        low: t.priceUsd,
        close: t.priceUsd,
        volume: t.usd || 0,
      });
    else {
      c.high = Math.max(c.high, t.priceUsd);
      c.low = Math.min(c.low, t.priceUsd);
      c.close = t.priceUsd;
      c.volume += t.usd || 0;
    }
  }
  return [...buckets.values()];
}
