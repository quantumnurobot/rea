// ✏️ Chart drawings: trend lines, rays, horizontal lines, boxes and Fibonacci
// retracements, kept in price and time so they stay put when the chart moves.
// Pure helpers here; main.js wires the toolbar, canvas and storage.

export const TOOLS = {
  cursor: { icon: "➚", label: "Cursor (no drawing)" },
  trend: { icon: "╱", label: "Trend line: drag from point to point" },
  ray: { icon: "↗", label: "Ray: a line that runs on to the right" },
  hline: { icon: "━", label: "Horizontal line: click a price" },
  rect: { icon: "▭", label: "Box: drag corner to corner" },
  fib: {
    icon: "𝔽",
    label: "Fibonacci retracement: drag from low to high (or high to low)",
  },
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
