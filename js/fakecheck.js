// 🚫 FAKE marks (Eugenius, 2026-12-29: 'show "FAKE" if it does not meet the
// criteria of my strategies. notify next to the candle with red large mark',
// then "check the wallets of who is buying and if it the developer say so next
// to Fake if sentiment and x, and social media thread says NO").
// A buy signal on the chart is FAKE when
//   - the strategy in use doesn't say BUY on that candle or the two before it,
//     read only from the candles there were at that moment, or
//   - the crowd says NO: sentiment, X or social media is against the coin and
//     none of them is for it. What couldn't be read never counts.
// Next to it: DEVELOPER BUYING when the coin's developer wallet is one of the
// buyers in those candles. A coin with too few candles gets no mark.
// Pure functions, unit tested. A check of rules, not a forecast.

import * as signals from "./signals.js?v=10b6c9e6";
import * as ct from "./charttypes.js?v=10b6c9e6";
import * as strategies from "./strategies.js?v=10b6c9e6";
import { hummingbird } from "./strategy.js?v=10b6c9e6";
import { smallPortStrategy } from "./smallport.js?v=10b6c9e6";
import { PRIME, primeSwingStrategy } from "./primeswing.js?v=10b6c9e6";
import { greenOnlyStrategy } from "./greenonly.js?v=10b6c9e6";
import { buyRule, EMA_WAVE } from "./emawave.js?v=10b6c9e6";
import { fmtUsd } from "./format.js?v=10b6c9e6";

export const BACK = 2; // candles before the signal that still count for it

// Candles a strategy needs before "no buy" means something.
const NEED = {
  ema: EMA_WAVE.minRows + BACK,
  elliott: 10,
  breakout: strategies.BREAKOUT.channel + 10,
  pattern: 20,
  hummingbird: 20,
  custom: 20,
  smallport: 20,
  greenonly: 7,
  micro: 1,
};

const bare = (s) => String(s || "").replace(/^[^\p{L}\p{N}]+/u, "");
const named = (key) =>
  key === "ema" ? "EMA waves" : bare(strategies.STRATEGIES[key]?.label) || "Custom";

// What the strategy says on the last of these candles.
// -> { buy, why } or null when this chart can't tell
function readAt(rows, key, ctx) {
  const run = {
    ema: () => buyRule(rows, ctx.emaCfg),
    elliott: () =>
      strategies.elliottWave({ rows, mode: ctx.elliottMode === "w3" ? "w3" : "w1" }),
    breakout: () => strategies.atrBreakout({ rows }),
    pattern: () => strategies.patternStrategy({ rows }),
    greenonly: () => greenOnlyStrategy({ rows }),
    primeswing: () => primeSwingStrategy({ rows, cfg: ctx.primeCfg || PRIME }),
    // The safety check is about the coin, not the candle: it has its own gate.
    smallport: () =>
      ctx.mc > 0
        ? smallPortStrategy({ rows, mc: ctx.mc, safety: { pass: true } })
        : null,
    custom: () => {
      const st = signals.detect(rows, ctx.sigOpts).at(-1);
      const buy = st?.signal?.time === rows.at(-1).time;
      return { buy, title: "no pullback into the buy zone" };
    },
    hummingbird: () =>
      hummingbird({
        rows,
        setups: signals.detect(rows, ctx.sigOpts),
        flashes: ct.quantumFlashes(rows, ctx.brickPct || 0),
        ha: ct.heikinAshi(rows.slice(-3)),
      }),
    micro: () => {
      const M = strategies.MICRO;
      const end = (rows.at(-1).time + (ctx.step || 1)) * 1000;
      const from = end - (M.burstSec + M.rangeSec) * 1000;
      const old = (ctx.trades || []).some((t) => Date.parse(t.time) <= from);
      const born = Date.parse(ctx.createdAt || "");
      if (!old || !Number.isFinite(born)) return null;
      return strategies.microStrategy({
        trades: ctx.trades.filter((t) => Date.parse(t.time) < end),
        now: end,
        ageMin: (end - born) / 60_000,
        safety: { pass: true },
      });
    },
  }[key];
  const r = run?.();
  return r ? { buy: !!r.buy, why: bare(r.title) } : null;
}

// Does candle i meet the strategy's rules? Later candles are never read.
// key: a strategy's key, "ema" for the EMA waves plan or "custom".
// -> { ok: true | false | null (can't tell), why }
export function meetsStrategy(rows, i, key, ctx = {}) {
  const need =
    key === "primeswing"
      ? (ctx.primeCfg || PRIME).minRows + 1
      : (NEED[key] ?? Infinity); // 🏔 High-Cap Dip reads candles of its own
  if (i + 1 < need) return { ok: null, why: "" };
  let why = null;
  for (let k = i; k >= Math.max(0, i - BACK); k--) {
    const r = readAt(rows.slice(0, k + 1), key, ctx);
    if (r?.buy) return { ok: true, why: "" };
    if (r && why === null) why = r.why;
  }
  return why === null
    ? { ok: null, why: "" }
    : {
        ok: false,
        why: `${named(key)}: ${why || "no buy"}`,
        short: `Fails ${named(key)} rules`,
      };
}

// The developer's buys among the buyers of candle i and the two before it.
// -> { n, usd } or null when none was seen or the wallet isn't known
export function devBuying(trades, dev, rows, i, step = 1) {
  if (!dev) return null;
  const low = String(dev).toLowerCase();
  const from = rows[Math.max(0, i - BACK)].time * 1000;
  const to = (rows[i].time + step) * 1000;
  const seen = new Set(); // the same trade can come from two feeds
  let usd = 0;
  for (const t of trades || []) {
    const at = typeof t.time === "number" ? t.time : Date.parse(t.time);
    if (t.kind !== "buy" || !(at >= from && at < to)) continue;
    if (String(t.wallet || "").toLowerCase() !== low) continue;
    const id = t.tx || t.id || `${at}:${t.usd}`;
    if (seen.has(id)) continue;
    seen.add(id);
    usd += Number(t.usd) || 0;
  }
  return seen.size ? { n: seen.size, usd } : null;
}

const CROWD = { sentiment: "SENTIMENT", x: "X", craze: "SOCIAL MEDIA" };
// list: crowdCheck().list. -> "SENTIMENT SAYS NO", or "" when it doesn't.
export function crowdNo(list = []) {
  const three = list.filter((q) => CROWD[q.key]);
  if (three.some((q) => q.state === "good")) return "";
  const no = three.filter((q) => q.state === "bad").map((q) => CROWD[q.key]);
  if (!no.length) return "";
  return `${no.join(" + ")} ${no.length > 1 ? "SAY" : "SAYS"} NO`;
}

// rows: the chart's candles. times: candles with a buy signal. own: candles
// with a buy of the strategy itself, which meet its rules by themselves.
// verdict(i) -> meetsStrategy(); crowd(time) -> crowdNo() at that candle.
// dev(i) -> devBuying(). -> [{ time, i, why, lines }] oldest first
export function fakeMarks(rows, { times, own = [], verdict, crowd, dev }) {
  const at = new Map(rows.map((r, i) => [r.time, i]));
  const owned = own.map((t) => at.get(t)).filter((i) => i !== undefined);
  const out = [];
  for (const time of [...new Set([...times, ...own])].sort((a, b) => a - b)) {
    const i = at.get(time);
    if (i === undefined) continue;
    const mine = owned.some((k) => k <= i && i - k <= BACK);
    const v = mine ? { ok: true } : verdict(i);
    const no = crowd?.(time) || "";
    if (v.ok !== false && !no) continue;
    const d = dev?.(i);
    out.push({
      time,
      i,
      why: [v.ok === false && v.why, no].filter(Boolean).join(" · "),
      short: v.ok === false ? v.short || "" : "",
      lines: [
        d && `DEVELOPER BUYING${d.usd > 0 ? ` ${fmtUsd(d.usd)}` : ""}`,
        no,
      ].filter(Boolean),
    });
  }
  return out;
}

// What stands behind the coin (legit.js), on the marks: a legit cause belongs
// to the coin, so every mark says it; anything else only the newest one.
export function withCause(marks, cause) {
  return marks.map((m, k) =>
    cause?.text && (cause.ok || k === marks.length - 1) ? { ...m, cause } : m,
  );
}

const RED = "#e11d2e";
const GREEN = "#0b7a43";
const GREY = "#3a4448";
// Where each mark goes, newest first, so a busy chart keeps the latest.
// spots: [{ x, y (the candle's low), up (its high), w, h }] oldest first. Under
// the candle, else over it; the newest one always gets a place.
// keep: boxes { left, top, w, h } no mark may cover, such as ENTRY BUY.
// -> per spot { left, top }, or null when there is no room.
export function placeFakes(spots, { width, height, keep = [] }) {
  const taken = [...keep];
  const out = spots.map(() => null);
  for (let k = spots.length - 1; k >= 0; k--) {
    const s = spots[k];
    const left = Math.max(2, Math.min(s.x - s.w / 2, width - s.w - 2));
    const over = (s.up ?? s.y) - s.h;
    const tops = [s.y + 26, s.y + 64, s.y + 102, over - 26, over - 64];
    if (k === spots.length - 1) tops.push(Math.max(0, height - s.h));
    for (const top of tops) {
      if (top < 0 || (top + s.h > height && height > s.h)) continue;
      const hit = taken.some(
        (t) =>
          left < t.left + t.w + 3 &&
          t.left < left + s.w + 3 &&
          top < t.top + t.h + 3 &&
          t.top < top + s.h + 3,
      );
      if (hit) continue;
      out[k] = { left, top };
      taken.push({ left, top, w: s.w, h: s.h });
      break;
    }
  }
  return out;
}

const BIG = "900 28px system-ui, sans-serif";
const SMALL = "800 11px system-ui, sans-serif";
// Draws the marks on a chart canvas. -> the boxes drawn. at(mark) -> { x, y, up } or null when off it.
export function drawFakes(ctx, marks, at, { width, height, keep = [] }) {
  const list = [];
  marks.forEach((m, k) => {
    const p = at(m);
    if (!p || p.x < 0 || p.x > width || p.y < 0 || p.y > height) return;
    // The strategy's reason only on the newest one: it is long.
    const lines = [...m.lines];
    if (k === marks.length - 1 && m.short) lines.push(m.short);
    ctx.font = SMALL;
    const wide = [...lines, m.cause?.text || ""].map(
      (t) => ctx.measureText(t).width,
    );
    ctx.font = BIG;
    const w = Math.ceil(Math.max(ctx.measureText("FAKE").width, ...wide)) + 14;
    const strip = m.cause ? 18 : 0;
    list.push({
      ...p,
      lines,
      cause: m.cause,
      w,
      h: 34 + lines.length * 14 + strip,
    });
  });
  const spots = placeFakes(list, { width, height, keep });
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const drawn = [];
  list.forEach((s, k) => {
    const p = spots[k];
    if (!p) return;
    drawn.push({ ...p, width: s.w, height: s.h });
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const over = p.top < s.y;
    ctx.moveTo(s.x, over ? (s.up ?? s.y) - 3 : s.y + 3);
    ctx.lineTo(s.x, over ? p.top + s.h : p.top);
    ctx.stroke();
    ctx.fillStyle = RED;
    ctx.fillRect(p.left, p.top, s.w, s.h);
    if (s.cause) {
      ctx.fillStyle = s.cause.ok ? GREEN : GREY;
      ctx.fillRect(p.left, p.top + s.h - 18, s.w, 18);
    }
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.left, p.top, s.w, s.h);
    ctx.fillStyle = "#fff";
    const mid = p.left + s.w / 2;
    ctx.font = BIG;
    ctx.fillText("FAKE", mid, p.top + 18);
    ctx.font = SMALL;
    s.lines.forEach((t, j) => ctx.fillText(t, mid, p.top + 39 + j * 14));
    if (s.cause) ctx.fillText(s.cause.text, mid, p.top + s.h - 9);
  });
  ctx.restore();
  return drawn;
}
