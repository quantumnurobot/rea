// 📷 AI camera (Eugenius, 2026-12-28: "create a video camera to see it"): takes
// a clean flat picture of the chart, shows it to Claude and brings back a
// practice call: buy, wait or skip. Words only: nothing here can place, close
// or change a trade, practice or real, and Auto never reads it.
//
// The Anthropic key costs money when used, so it stays on your own small
// server (apps/pwe-ai-camera). This page knows only that server's address and
// an access code.

import { emaSeries } from "./scalpi.js?v=4d98d802";
import { cleanUrl } from "./xpulse.js?v=4d98d802";

const STORE = "pwe.aicam.server";
export const EMA_LEN = 34; // the EMA line the terminal's buys go by
export const SHOWN = 60; // candles in the picture
export const W = 960;
export const H = 600;
export const SCORE_MS = 60_000; // a call is judged by the price a minute later
const SCORE_LATE_MS = 30_000;

// ---- pure -----------------------------------------------------------------

// The candles in the picture, with the EMA worked out on the whole chart.
export function shotOf(rows) {
  if (rows.length < EMA_LEN) return null;
  const ema = emaSeries(
    rows.map((r) => r.close),
    EMA_LEN,
  );
  const from = Math.max(0, rows.length - SHOWN);
  // A 1s candle often holds one price: a dash with no color. Those are drawn
  // from the close before them, so the picture shows which way price went.
  const bars = rows.slice(from).map((r, i) => {
    const before = rows[from + i - 1]?.close;
    if (r.high !== r.low || before === undefined) return r;
    return {
      ...r,
      open: before,
      high: Math.max(r.high, before),
      low: Math.min(r.low, before),
    };
  });
  const line = ema.slice(from);
  const last = bars.at(-1);
  return {
    bars,
    line,
    price: last.close,
    ema: last.close > line.at(-1) ? "above" : "below",
    time: last.time,
  };
}

// Plain digits, four that count: 0.000002022, not 2.02e-6.
export const digits = (p) => {
  if (!(p > 0)) return "0";
  const d = Math.max(0, 3 - Math.floor(Math.log10(p)));
  return p.toFixed(Math.min(d, 16));
};

// Did the AI read the picture right? The page knows the real numbers.
export function checkRead(answer, shot) {
  const wrong = [];
  if (!(Math.abs(answer.price / shot.price - 1) <= 0.02)) wrong.push("price");
  if (answer.ema !== shot.ema) wrong.push("EMA side");
  return wrong;
}

// calls: [{ call, change }], change = % a minute later, or null.
export function scoreOf(calls) {
  const buys = calls.filter((c) => c.call === "buy" && c.change !== null);
  return { buys: buys.length, up: buys.filter((c) => c.change > 0).length };
}

// The price a minute after a look. Only while its coin is still on screen:
// after 30 more seconds the look is dropped unscored.
export function scoreCalls(calls, pool, price, now) {
  let changed = false;
  for (const c of calls) {
    const late = now - c.at - SCORE_MS;
    if (c.change !== null || c.pool !== pool || late < 0) continue;
    if (late > SCORE_LATE_MS || !(price > 0)) continue;
    c.change = (price / c.price - 1) * 100;
    changed = true;
  }
  return changed;
}

export const PROBLEMS = {
  code: "Wrong access code.",
  setup: "Your server has no API key or access code yet.",
  slow_down: "Too many wrong codes, wait a minute.",
  budget: "Today's AI budget is used up. Back at midnight UTC.",
  busy: "Another window is using the camera.",
  picture: "Your server refused the picture.",
  ai_key: "Anthropic refused the API key.",
  ai_credits: "The Anthropic account is out of credits.",
  ai_model: "Anthropic doesn't know the model set on your server.",
  ai_busy: "Claude is busy. Try again in a minute.",
  ai_refused: "Claude gave no usable answer for this picture.",
  ai_down: "Claude didn't answer in time.",
  offline: "Your server can't be reached.",
};
// Looking again on its own only makes sense after a passing problem.
export const PASSING = ["busy", "ai_busy", "ai_refused", "ai_down", "offline"];

// ---- the picture ----------------------------------------------------------

export function drawShot(canvas, shot, tf) {
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const right = W - 130;
  const top = 34;
  const bottom = H - 16;
  g.fillStyle = "#061012";
  g.fillRect(0, 0, W, H);
  const hi = Math.max(...shot.bars.map((b) => b.high), ...shot.line);
  const lo = Math.min(...shot.bars.map((b) => b.low), ...shot.line);
  const pad = (hi - lo || hi * 0.01) * 0.06;
  const y = (p) =>
    bottom - ((p - lo + pad) / (hi - lo + 2 * pad)) * (bottom - top);
  const step = right / shot.bars.length;
  const x = (i) => (i + 0.5) * step;

  g.font = "14px system-ui, sans-serif";
  g.textBaseline = "middle";
  g.strokeStyle = "#12302c";
  g.fillStyle = "#cbd5e1";
  for (let k = 0; k <= 8; k++) {
    const p = lo + ((hi - lo) * k) / 8;
    g.beginPath();
    g.moveTo(0, y(p));
    g.lineTo(right, y(p));
    g.stroke();
    g.fillText(digits(p), right + 10, y(p));
  }
  g.fillText(`${tf} candles`, 10, 17);
  g.fillStyle = "#f5c04a";
  g.fillText(`EMA ${EMA_LEN}`, 110, 17);

  shot.bars.forEach((b, i) => {
    g.fillStyle = b.close >= b.open ? "#26a69a" : "#ef5350";
    g.fillRect(x(i) - 0.5, y(b.high), 1, y(b.low) - y(b.high));
    const t = y(Math.max(b.open, b.close));
    const h = Math.max(1, y(Math.min(b.open, b.close)) - t);
    g.fillRect(x(i) - step * 0.36, t, step * 0.72, h);
  });
  g.strokeStyle = "#f5c04a";
  g.lineWidth = 2;
  g.beginPath();
  shot.line.forEach((v, i) => g.lineTo(x(i), y(v)));
  g.stroke();

  const last = shot.bars.at(-1);
  const color = last.close >= last.open ? "#26a69a" : "#ef5350";
  g.strokeStyle = color;
  g.lineWidth = 1;
  g.setLineDash([2, 3]);
  g.beginPath();
  g.moveTo(0, y(shot.price));
  g.lineTo(right, y(shot.price));
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = color;
  g.fillRect(right, y(shot.price) - 11, W - right, 22);
  g.fillStyle = "#fff";
  g.font = "bold 14px system-ui, sans-serif";
  g.fillText(digits(shot.price), right + 10, y(shot.price));
}

// ---- the server -----------------------------------------------------------

let server = null;
try {
  const s = JSON.parse(localStorage.getItem(STORE));
  server = s && cleanUrl(s.url) && s.code ? s : null;
} catch {
  // no saved server, or no browser storage (tests)
}

export const camServer = () => server?.url || "";
export function connect(url, code) {
  const clean = cleanUrl(url);
  if (!clean || !code) return false;
  server = { url: clean, code };
  localStorage.setItem(STORE, JSON.stringify(server));
  return true;
}
export function disconnect() {
  localStorage.removeItem(STORE);
  server = null;
}

// -> the reading, or { error }
export async function askAi(jpeg, tf) {
  // A bare buffer sends no Content-Type, which the server's gate would refuse.
  const res = await fetch(`${server.url}/v1/look?tf=${tf}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${server.code}` },
    body: await jpeg.arrayBuffer(),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (res?.ok && body?.call) return body;
  return {
    error: PROBLEMS[body?.error] ? body.error : "offline",
    left: body?.left,
  };
}
