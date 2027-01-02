// ✏️ Chart drawings: trend lines, rays, horizontal lines, boxes and Fibonacci
// retracements, kept in price and time so they stay put when the chart moves.
// Pure helpers here; main.js wires the toolbar, canvas and storage.

// pts: how many points a drawing needs (1 = click, 2 = drag, 3 = drag and
// then click a third point).
export const TOOLS = {
  cursor: { icon: "➚", label: "Cursor (no drawing)", pts: 0 },
  trend: { icon: "╱", label: "Trend line: drag from point to point", pts: 2 },
  ray: { icon: "↗", label: "Ray: runs on to the right", pts: 2 },
  extended: { icon: "⟷", label: "Extended line: runs both ways", pts: 2 },
  arrow: { icon: "➝", label: "Arrow: drag to point at something", pts: 2 },
  hline: { icon: "━", label: "Horizontal line: click a price", pts: 1 },
  hray: {
    icon: "⟶",
    label: "Horizontal ray: from a point to the right",
    pts: 1,
  },
  vline: { icon: "┃", label: "Vertical line: click a time", pts: 1 },
  channel: {
    icon: "▱",
    label: "Parallel channel: drag the first line, then click the width",
    pts: 3,
  },
  fib: {
    icon: "𝔽",
    label: "Fib retracement: drag from low to high (or high to low)",
    pts: 2,
  },
  fibext: {
    icon: "𝔼",
    label: "Fib extension: drag the move, then click where the pullback ended",
    pts: 3,
  },
  rect: { icon: "▭", label: "Rectangle: drag corner to corner", pts: 2 },
  ellipse: { icon: "◯", label: "Ellipse: drag across it", pts: 2 },
  text: { icon: "T", label: "Text: click, type, press Enter", pts: 1 },
  pricelabel: { icon: "🏷", label: "Price label: click a price", pts: 1 },
  e_rocket: { icon: "🚀", label: "Sticker 🚀", pts: 1, emoji: "🚀" },
  e_warn: { icon: "⚠️", label: "Sticker ⚠️", pts: 1, emoji: "⚠️" },
  e_check: { icon: "✅", label: "Sticker ✅", pts: 1, emoji: "✅" },
  e_cross: { icon: "❌", label: "Sticker ❌", pts: 1, emoji: "❌" },
  ruler: {
    icon: "📏",
    label: "Measure: drag to see price change, % and time",
    pts: 2,
  },
  long: {
    icon: "📈",
    label:
      "Long position: drag from entry up to the target (stop at half the distance, 2:1). Drawing only.",
    pts: 2,
  },
  short: {
    icon: "📉",
    label:
      "Short position: drag from entry down to the target (stop at half the distance, 2:1). Drawing only.",
    pts: 2,
  },
};

// The toolbox: each group is one button; its other tools open in a fly-out.
export const GROUPS = [
  { key: "cursor", label: "Cursor", tools: ["cursor"] },
  {
    key: "lines",
    label: "Lines",
    tools: ["trend", "ray", "extended", "arrow", "hline", "hray", "vline"],
  },
  { key: "channels", label: "Channels", tools: ["channel"] },
  { key: "fib", label: "Fibonacci", tools: ["fib", "fibext"] },
  { key: "shapes", label: "Shapes", tools: ["rect", "ellipse"] },
  {
    key: "notes",
    label: "Text and stickers",
    tools: ["text", "pricelabel", "e_rocket", "e_warn", "e_check", "e_cross"],
  },
  {
    key: "measure",
    label: "Measure and positions",
    tools: ["ruler", "long", "short"],
  },
];

export const FIB_EXT = [0, 0.618, 1, 1.272, 1.618, 2.618];

// Fib extension: the move a→b projected from the pullback end c.
export function fibExtLevels(a, b, c) {
  return FIB_EXT.map((f) => ({ f, price: c + (b - a) * f }));
}

// Price on the line through a and b ({t, p}) at time t.
export function lineAt(a, b, t) {
  if (b.t === a.t) return a.p;
  return a.p + ((b.p - a.p) * (t - a.t)) / (b.t - a.t);
}

// Parallel channel: how far (in price) the second line sits from the first,
// so that it passes through c.
export function channelOffset(a, b, c) {
  return c.p - lineAt(a, b, c.t);
}

// Extended line: the line through a and b ({x, y}) across 0..maxX.
export function extendBoth(a, b, maxX) {
  if (b.x === a.x)
    return [
      { x: a.x, y: -1e5 },
      { x: a.x, y: 1e5 },
    ];
  const k = (b.y - a.y) / (b.x - a.x);
  return [
    { x: 0, y: a.y - k * a.x },
    { x: maxX, y: a.y + k * (maxX - a.x) },
  ];
}

// Measure: change between two points.
export function ruler(a, b, times = []) {
  const dp = b.p - a.p;
  const bars =
    times.length > 1
      ? Math.round(logicalOf(times, b.t) - logicalOf(times, a.t))
      : null;
  return { dp, pct: a.p ? (dp / a.p) * 100 : null, bars, secs: b.t - a.t };
}

// Long/short position box: entry at a, target at b's price, stop at half the
// target distance on the other side (2:1 reward to risk).
export function positionBox(side, a, b) {
  const entry = a.p;
  let target = b.p;
  if (side === "long" && target <= entry)
    target = entry + Math.abs(entry - target);
  if (side === "short" && target >= entry)
    target = entry - Math.abs(entry - target);
  const stop = entry - (target - entry) / 2;
  const reward = Math.abs(target - entry);
  const risk = Math.abs(entry - stop);
  return {
    entry,
    target,
    stop,
    rr: risk ? reward / risk : null,
    tpPct: entry ? ((target - entry) / entry) * 100 : null,
    slPct: entry ? ((stop - entry) / entry) * 100 : null,
  };
}

// Magnet: the candle's open, high, low or close nearest to price p.
export function snapToCandle(row, p) {
  if (!row) return p;
  let best = row.close;
  for (const v of [row.open, row.high, row.low, row.close])
    if (Math.abs(v - p) < Math.abs(best - p)) best = v;
  return best;
}

export const fmtDuration = (secs) => {
  const s = Math.abs(Math.round(secs));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  if (s < 86400)
    return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
};

export const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

// Price of each Fibonacci level between the two dragged points. Level 0 sits
// on the second point (where the move ended), 1 on the first.
export function fibLevels(p1, p2) {
  return FIB.map((f) => ({ f, price: p2 + (p1 - p2) * f }));
}

// Bar index (may be fractional or past the last bar) -> time, using the bar
// times on screen and their spacing to go before the first or after the last.
export function timeAt(times, logical) {
  const n = times.length;
  if (!n) return null;
  if (n === 1) return times[0];
  const step = times[n - 1] - times[n - 2] || 60;
  if (logical <= 0) return times[0] + logical * (times[1] - times[0] || step);
  if (logical >= n - 1) return times[n - 1] + (logical - (n - 1)) * step;
  const i = Math.floor(logical);
  return times[i] + (logical - i) * (times[i + 1] - times[i]);
}

// time -> bar index, the inverse of timeAt.
export function logicalOf(times, t) {
  const n = times.length;
  if (!n) return null;
  if (n === 1) return 0;
  const step = times[n - 1] - times[n - 2] || 60;
  if (t <= times[0]) return (t - times[0]) / (times[1] - times[0] || step);
  if (t >= times[n - 1]) return n - 1 + (t - times[n - 1]) / step;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  return lo + (t - times[lo]) / (times[hi] - times[lo] || 1);
}

// Ray end: extend the line through a and b to x = maxX.
export function extendTo(a, b, maxX) {
  if (b.x === a.x) return b;
  const k = (b.y - a.y) / (b.x - a.x);
  const x = b.x >= a.x ? maxX : 0;
  return { x, y: a.y + k * (x - a.x) };
}

// Distance from point p to segment ab, for picking a drawing to delete.
export function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len
    ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
