// The current price in the middle of the chart, with everything that was in
// view still in view (Eugenius, 2026-12-28: "when new chart shows up i want
// you to put current cross rate of the con in the middle of the chart").

// The same space above and below, so the middle price is the middle pixel.
export const CENTER_MARGINS = { top: 0.12, bottom: 0.12 };

// info: what lightweight-charts' autoscaleInfoProvider returns.
export function centerOnPrice(info, price) {
  const r = info?.priceRange;
  if (!r || !(price > 0)) return info;
  const half = Math.max(r.maxValue - price, price - r.minValue) || price * 0.01;
  // Marks ask for pixels on one side only: give both sides the larger one.
  const m = info.margins;
  const px = m ? Math.max(m.above, m.below) : 0;
  return {
    ...info,
    priceRange: { minValue: price - half, maxValue: price + half },
    ...(m ? { margins: { above: px, below: px } } : {}),
  };
}

// Where the newest trade on a coin started and ended, in seconds: the first
// buy since the sell before it, and its last sell. trades: { side, time },
// any order. Null when there is no buy.
export function newestTrade(trades) {
  let trade = null;
  let side = "sell";
  const t = trades
    .map((x) => ({ side: x.side, at: Date.parse(x.time) / 1000 }))
    .sort((a, b) => a.at - b.at);
  for (const x of t) {
    if (x.side === "buy" && side !== "buy") trade = { from: x.at, to: null };
    else if (x.side === "sell" && trade) trade.to = x.at;
    side = x.side;
  }
  return trade;
}

// For tests and the console: where the highest and lowest price in view sit,
// in pixels from the top of the chart.
export function fitSpan(series, chart, n) {
  const v = chart?.timeScale().getVisibleLogicalRange();
  if (!v || !n) return { top: null, bottom: null };
  const rows = series
    .data()
    .slice(Math.max(0, Math.ceil(v.from)), Math.max(0, Math.floor(v.to) + 1));
  return {
    top: series.priceToCoordinate(Math.max(...rows.map((r) => r.high))),
    bottom: series.priceToCoordinate(Math.min(...rows.map((r) => r.low))),
  };
}
