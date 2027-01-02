// 📦 Session Boxes: opening-range boxes. Each session (Tokyo, London,
// New York, by their own clocks) and a young coin's launch gets a box over its
// first 30 or 60 minutes: the box top is the high and the bottom the low of
// that window. A candle that closes above the top after the window is an
// upside break, below the bottom a downside break. A reading of past candles,
// not a forecast.

import { SESSIONS, localTime } from "./sessions.js?v=4d98d802";

export const BOX_LENS = [30, 60]; // minutes
export const BOX_SESSIONS = SESSIONS.filter((s) =>
  ["tokyo", "london", "newyork"].includes(s.key),
);
const LAUNCH_HOURS = 6; // how long a launch box stays drawn
const MAX_AGE = 24 * 3600; // boxes started in the last day

// Rows: candles oldest first ({time (s), high, low, close}); 5m candles cover
// a day in 300 rows. Returns boxes sorted by start.
export function sessionBoxes(rows, opts = {}) {
  const {
    lenMin = 30,
    now = Math.floor(Date.now() / 1000),
    launchAt = null,
    sessions = BOX_SESSIONS,
  } = opts;
  const out = [];
  if (!rows?.length) return out;
  const len = lenMin * 60;
  const step = medianStep(rows);
  for (const s of sessions) {
    const openMin = s.open * 60;
    let prev = null;
    for (const r of rows) {
      const lt = localTime(r.time * 1000, s.tz);
      const into = lt.min - openMin; // minutes after the open
      const fresh =
        into >= 0 &&
        into * 60 < Math.max(step, 60) &&
        (!prev || prev.day !== lt.day || prev.min < openMin);
      prev = lt;
      if (!fresh) continue;
      const start = r.time - into * 60;
      if (start < now - MAX_AGE) continue;
      const box = build(rows, {
        key: `${s.key}:${start}`,
        kind: s.key,
        name: s.name,
        flag: s.flag,
        start,
        len,
        until: start + (s.close - s.open) * 3600,
        now,
        step,
      });
      if (box) out.push(box);
    }
  }
  if (launchAt && now - launchAt < 24 * 3600) {
    const box = build(rows, {
      key: `launch:${launchAt}`,
      kind: "launch",
      name: "Launch",
      flag: "🚀",
      start: launchAt,
      len,
      until: launchAt + LAUNCH_HOURS * 3600,
      now,
      step,
    });
    if (box) out.push(box);
  }
  return out.sort((a, b) => a.start - b.start);
}

function build(
  rows,
  { key, kind, name, flag, start, len, until, now, step = 0 },
) {
  const end = start + len;
  let high = -Infinity;
  let low = Infinity;
  let n = 0;
  // A candle that started up to one step before the window (a launch
  // mid-candle) still counts.
  for (const r of rows) {
    if (r.time + step <= start || r.time >= end) continue;
    if (r.high > high) high = r.high;
    if (r.low > 0 && r.low < low) low = r.low;
    n++;
  }
  if (!n || !(high > 0) || !(low > 0)) return null;
  const box = {
    key,
    kind,
    name,
    flag,
    start,
    end,
    until: Math.max(until, end),
    high,
    low,
    forming: now < end,
    brk: null,
  };
  box.brk = findBreak(box, rows);
  return box;
}

// First closed candle after the window that closes outside the box.
export function findBreak(box, rows, { closedOnly = true } = {}) {
  const last = closedOnly ? rows.length - 1 : rows.length;
  for (let i = 0; i < last; i++) {
    const r = rows[i];
    if (r.time < box.end || r.time > box.until) continue;
    if (r.close > box.high) return { dir: "up", time: r.time, price: r.close };
    if (r.close < box.low) return { dir: "down", time: r.time, price: r.close };
  }
  return null;
}

// Widens a box with finer candles (the chart's) inside its window, so a box
// still forming follows the live high and low.
export function widen(box, rows) {
  let { high, low } = box;
  for (const r of rows) {
    if (r.time < box.start || r.time >= box.end) continue;
    if (r.high > high) high = r.high;
    if (r.low > 0 && r.low < low) low = r.low;
  }
  return high === box.high && low === box.low ? box : { ...box, high, low };
}

// Session boxes are read on the seconds, 1m, 2m and 5m charts only.
export function boxTf(tf) {
  return /^\d+s$/.test(tf) || ["1m", "2m", "5m"].includes(tf);
}

function medianStep(rows) {
  const d = [];
  for (let i = 1; i < rows.length && d.length < 50; i++)
    d.push(rows[i].time - rows[i - 1].time);
  if (!d.length) return 300;
  d.sort((a, b) => a - b);
  return d[d.length >> 1] || 300;
}
