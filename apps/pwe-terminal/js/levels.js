// 📊 Levels & strength (Eugenius, 2026-12-19: "fix the right side of the
// chart ... similar to tradingview right side of the screen. to show previous
// day high and low to the weekly as well and strength of the coin").
// Pure helpers, unit tested. Readings of past prices, not advice.

const DAY = 86400;

// Monday 00:00 UTC of the week holding `t` (seconds).
export function weekStart(t) {
  const day = Math.floor(t / DAY);
  const dow = (day + 3) % 7; // 1970-01-01 was a Thursday; Monday = 0
  return (day - dow) * DAY;
}

const range = (rows) =>
  rows.length
    ? {
        high: Math.max(...rows.map((r) => r.high)),
        low: Math.min(...rows.map((r) => r.low)),
      }
    : null;

// daily: 1d candles oldest first. price: live price. now: seconds.
// Returns today's, the previous day's, this week's and last week's high/low
// (null where the coin is too young), and where the price sits.
export function computeLevels(daily, price, now = Date.now() / 1000) {
  const rows = (daily || []).filter(
    (r) => Number.isFinite(r?.high) && Number.isFinite(r?.low) && r.high > 0,
  );
  const today0 = Math.floor(now / DAY) * DAY;
  const todayRows = rows.filter((r) => r.time >= today0);
  const before = rows.filter((r) => r.time < today0);
  const px = Number(price) > 0 ? Number(price) : rows.at(-1)?.close;
  const today = range(todayRows) || (px ? { high: px, low: px } : null);
  if (today && px) {
    today.high = Math.max(today.high, px);
    today.low = Math.min(today.low, px);
  }
  const prevRow = before.at(-1);
  // The previous trading day is the last full day before today.
  const prevDay =
    prevRow && prevRow.time >= today0 - DAY
      ? { high: prevRow.high, low: prevRow.low }
      : prevRow
        ? { high: prevRow.high, low: prevRow.low, stale: true }
        : null;
  const w0 = weekStart(now);
  const thisWeekRows = rows.filter((r) => r.time >= w0);
  const week = range(thisWeekRows.length ? thisWeekRows : todayRows) || today;
  if (week && px) {
    week.high = Math.max(week.high, px);
    week.low = Math.min(week.low, px);
  }
  const lastWeekRows = rows.filter(
    (r) => r.time >= w0 - 7 * DAY && r.time < w0,
  );
  const prevWeek = range(lastWeekRows);
  const pos = (r) =>
    r && px && r.high > r.low ? (px - r.low) / (r.high - r.low) : null;
  const away = (v) => (px && v ? (v / px - 1) * 100 : null);
  const lines = [];
  const add = (key, label, v) => {
    if (Number.isFinite(v) && v > 0)
      lines.push({ key, label, price: v, away: away(v) });
  };
  if (prevWeek) {
    add("pwh", "Prev week high", prevWeek.high);
    add("pwl", "Prev week low", prevWeek.low);
  }
  if (week) {
    add("wh", "Week high", week.high);
    add("wl", "Week low", week.low);
  }
  if (prevDay) {
    add("pdh", "Prev day high", prevDay.high);
    add("pdl", "Prev day low", prevDay.low);
  }
  if (today) {
    add("dh", "Today high", today.high);
    add("dl", "Today low", today.low);
  }
  // Same price twice (week = today on a young coin): keep the shorter-term one.
  const seen = new Map();
  for (const l of lines) seen.set(l.price, l);
  lines.splice(0, lines.length, ...seen.values());
  lines.sort((a, b) => b.price - a.price);
  const ageDays = rows.length ? (now - rows[0].time) / DAY : 0;
  return {
    price: px || null,
    today,
    prevDay,
    week,
    prevWeek,
    dayPos: pos(today),
    weekPos: pos(week),
    abovePdh: prevDay && px ? px > prevDay.high : null,
    belowPdl: prevDay && px ? px < prevDay.low : null,
    lines,
    ageDays,
  };
}

// Wilder RSI of the closes (null with too few candles).
export function rsi(rows, n = 14) {
  const c = (rows || []).map((r) => r.close).filter(Number.isFinite);
  if (c.length <= n) return null;
  let up = 0;
  let dn = 0;
  for (let i = 1; i <= n; i++) {
    const d = c[i] - c[i - 1];
    if (d > 0) up += d;
    else dn -= d;
  }
  up /= n;
  dn /= n;
  for (let i = n + 1; i < c.length; i++) {
    const d = c[i] - c[i - 1];
    up = (up * (n - 1) + Math.max(d, 0)) / n;
    dn = (dn * (n - 1) + Math.max(-d, 0)) / n;
  }
  if (dn === 0) return up === 0 ? 50 : 100;
  return 100 - 100 / (1 + up / dn);
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Strength 0-100 from parts that are each 0-100 (missing parts left out):
// vs index (coin h1 % minus meme-index h1 %), RSI, momentum (-1..1),
// buyers' share of h1 trades, and where price sits in today's range.
export function strength({ vsIndex, rsi: r, momentum, buyShare, dayPos } = {}) {
  const parts = [];
  if (Number.isFinite(vsIndex))
    parts.push({
      k: "vs index",
      v: clamp(50 + vsIndex * 2.5, 0, 100),
      raw: vsIndex,
    });
  if (Number.isFinite(r)) parts.push({ k: "RSI", v: clamp(r, 0, 100), raw: r });
  if (Number.isFinite(momentum))
    parts.push({
      k: "momentum",
      v: clamp(50 + momentum * 50, 0, 100),
      raw: momentum,
    });
  if (Number.isFinite(buyShare))
    parts.push({
      k: "buyers",
      v: clamp(buyShare * 100, 0, 100),
      raw: buyShare,
    });
  if (Number.isFinite(dayPos))
    parts.push({ k: "day range", v: clamp(dayPos * 100, 0, 100), raw: dayPos });
  if (!parts.length) return null;
  const score = Math.round(parts.reduce((s, p) => s + p.v, 0) / parts.length);
  const label = score >= 65 ? "Strong" : score <= 35 ? "Weak" : "Neutral";
  return { score, label, parts };
}
