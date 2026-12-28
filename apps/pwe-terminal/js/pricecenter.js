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
