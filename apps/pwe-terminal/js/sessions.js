// Forex market sessions: Sydney, Tokyo, London and New York, by each city's
// own clock (so daylight saving is handled), plus their overlaps. The forex
// week runs from Sunday 17:00 to Friday 17:00 New York time.

export const SESSIONS = [
  {
    key: "sydney",
    name: "Sydney",
    flag: "🇦🇺",
    tz: "Australia/Sydney",
    open: 7,
    close: 16,
  },
  {
    key: "tokyo",
    name: "Tokyo",
    flag: "🇯🇵",
    tz: "Asia/Tokyo",
    open: 9,
    close: 18,
  },
  {
    key: "london",
    name: "London",
    flag: "🇬🇧",
    tz: "Europe/London",
    open: 8,
    close: 17,
  },
  {
    key: "newyork",
    name: "New York",
    flag: "🇺🇸",
    tz: "America/New_York",
    open: 8,
    close: 17,
  },
];

const DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const fmts = new Map();
// Weekday (0 = Sunday) and minutes since midnight in a time zone.
export function localTime(ms, tz) {
  let f = fmts.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    fmts.set(tz, f);
  }
  const p = Object.fromEntries(
    f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]),
  );
  return { day: DAYS[p.weekday], min: Number(p.hour) * 60 + Number(p.minute) };
}

// Forex week: open from Sunday 17:00 to Friday 17:00 in New York.
export function marketOpen(ms) {
  const { day, min } = localTime(ms, "America/New_York");
  if (day === 6) return false;
  if (day === 0) return min >= 17 * 60;
  if (day === 5) return min < 17 * 60;
  return true;
}

export function sessionOpen(s, ms) {
  if (!marketOpen(ms)) return false;
  const { day, min } = localTime(ms, s.tz);
  if (day === 0 || day === 6) return false;
  return min >= s.open * 60 && min < s.close * 60;
}

const STEP = 15 * 60_000; // session edges fall on whole or half hours
// Milliseconds until the session's state flips (opens if closed, closes if open).
export function untilChange(s, ms) {
  const now = sessionOpen(s, ms);
  let t = Math.ceil(ms / STEP) * STEP;
  if (t === ms) t += STEP;
  for (let i = 0; i < 4 * 24 * 8; i++, t += STEP)
    if (sessionOpen(s, t) !== now) return t - ms;
  return null;
}

// Everything for the strip: each session's state and countdown, and overlaps.
export function status(ms = Date.now()) {
  const list = SESSIONS.map((s) => ({
    ...s,
    isOpen: sessionOpen(s, ms),
    inMs: untilChange(s, ms),
  }));
  const open = list.filter((s) => s.isOpen);
  const overlaps = [];
  for (let i = 0; i < open.length; i++)
    for (let j = i + 1; j < open.length; j++)
      overlaps.push(`${open[i].name}–${open[j].name}`);
  return { list, overlaps, marketOpen: marketOpen(ms) };
}

export function fmtIn(msLeft) {
  if (msLeft === null) return "";
  const m = Math.round(msLeft / 60_000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${mm}m` : `${mm}m`;
}

// PWE Hub: the terminal's home clock is Los Angeles (Pacific time, with
// daylight saving handled by the browser's time zone data).
export const HUB = {
  name: "PWE Hub · Los Angeles",
  short: "LA",
  tz: "America/Los_Angeles",
};

const clockFmts = new Map();
function clockFmt(tz, opts) {
  const key = tz + JSON.stringify(opts);
  let f = clockFmts.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts });
    clockFmts.set(key, f);
  }
  return f;
}

// "06:05:09 PST" style clock in a time zone (24-hour, with the zone's
// abbreviation, which flips between PST and PDT on its own).
export function clockIn(ms, tz = HUB.tz) {
  const p = Object.fromEntries(
    clockFmt(tz, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short",
    })
      .formatToParts(new Date(ms))
      .map((x) => [x.type, x.value]),
  );
  return `${p.hour}:${p.minute}:${p.second} ${p.timeZoneName}`;
}

// "Mon 6:00 PM" in a time zone, for session open and close times.
export function timeIn(ms, tz = HUB.tz) {
  return clockFmt(tz, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

// The next time the session opens and the next time it closes, as instants.
export function nextEdges(s, ms) {
  const first = untilChange(s, ms);
  if (first === null) return { openAt: null, closeAt: null };
  const a = ms + first;
  const second = untilChange(s, a);
  const b = second === null ? null : a + second;
  return sessionOpen(s, ms)
    ? { closeAt: a, openAt: b }
    : { openAt: a, closeAt: b };
}
