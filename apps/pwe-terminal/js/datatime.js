// 🕒 datatime (Eugenius, 2026-12-31: "add that dataset now to my PWE
// Terminal and name it datatime on the top of the app"): saved candle data
// to test a strategy on, opened from the datatime button at the top.
//
// The first dataset is 49 one-minute PEPE/USD candles from Crypto.com,
// 2026-12-31 12:42 to 13:30 UTC. The panel draws them and runs a strategy over
// them in practice: long only, buy on the strategy's buy, sell on its sell (or
// its stop and target), and an open trade is marked at the last close. It is
// a replay of past candles, not a forecast and not advice. No wallet, no order.
//
// Click-free: resting the mouse on any datatime button for about 1.5 s
// presses it (a small circle fills while you wait). Resting anywhere else
// does nothing. The chart fits all the candles itself, so it needs no drag.

import { scalpi } from "./scalpi.js";
import { detect } from "./signals.js";

export const DATASETS = [
  {
    id: "pepe-1m-2026-12-31",
    name: "PEPE/USD 1m",
    source: "Crypto.com",
    url: "./data/datatime/PEPE_USD_1m_2026-12-31.csv",
  },
];

export const STRATEGIES = [
  { id: "scalpi", name: "⚡ Scalpi Pro" },
  { id: "ema921", name: "〽️ EMA 9/21 cross" },
  { id: "pullback", name: "📐 Pullback signals" },
];

const DWELL_MS = 1500;

// CSV with a header row: timestamp_utc, open, high, low, close, volume, ...
// Returns candles oldest first, time in seconds.
export function parseCsv(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const head = lines[0].toLowerCase().split(",");
  const col = (name) => head.indexOf(name);
  const it = col("timestamp_utc") >= 0 ? col("timestamp_utc") : 0;
  const io = col("open");
  const ih = col("high");
  const il = col("low");
  const ic = col("close");
  const iv = col("volume");
  const rows = [];
  for (const line of lines.slice(1)) {
    const f = line.split(",");
    const raw = f[it];
    const time = /^\d+$/.test(raw)
      ? Number(raw)
      : Math.floor(Date.parse(raw) / 1000);
    const r = {
      time,
      open: Number(f[io]),
      high: Number(f[ih]),
      low: Number(f[il]),
      close: Number(f[ic]),
      volume: iv >= 0 ? Number(f[iv]) || 0 : 0,
    };
    if (Number.isFinite(r.time) && Number.isFinite(r.close)) rows.push(r);
  }
  rows.sort((a, b) => a.time - b.time);
  return rows.filter((r, i) => i === 0 || r.time !== rows[i - 1].time);
}

function ema(values, len) {
  const k = 2 / (len + 1);
  const out = [];
  let e = values[0];
  for (const v of values) {
    e = v * k + e * (1 - k);
    out.push(e);
  }
  return out;
}

const pctOf = (from, to) => (from > 0 ? ((to - from) / from) * 100 : 0);

// Long-only trades from buy/sell signals in time order.
function fromSignals(rows, sigs, why) {
  const trades = [];
  let open = null;
  for (const s of sigs) {
    if (s.side === "buy" && !open) open = { entryTime: s.time, entry: s.price };
    else if (s.side === "sell" && open) {
      trades.push({
        ...open,
        exitTime: s.time,
        exit: s.price,
        how: "sell signal",
      });
      open = null;
    }
  }
  if (open) {
    const last = rows[rows.length - 1];
    trades.push({
      ...open,
      exitTime: last.time,
      exit: last.close,
      how: "still open, marked at the last close",
    });
  }
  return trades.map((t) => ({ ...t, pct: pctOf(t.entry, t.exit), why }));
}

// Runs one strategy over the candles.
// Returns { markers, trades, note } with markers for the chart.
export function runStrategy(id, rows) {
  if (!rows?.length) return { markers: [], trades: [], note: "No candles." };
  let sigs = [];
  let trades = [];
  let note = "";
  if (id === "scalpi") {
    const s = scalpi(rows);
    if (!s) note = "Scalpi Pro needs at least 20 candles.";
    else {
      sigs = s.signals;
      trades = fromSignals(rows, sigs, "⚡ Scalpi Pro");
      note = `Now: ${s.now.side.toUpperCase()} (${s.now.text})`;
    }
  } else if (id === "ema921") {
    const close = rows.map((r) => r.close);
    const fast = ema(close, 9);
    const slow = ema(close, 21);
    for (let i = 1; i < rows.length; i++) {
      const was = fast[i - 1] - slow[i - 1];
      const now = fast[i] - slow[i];
      if (was <= 0 && now > 0)
        sigs.push({ time: rows[i].time, side: "buy", price: close[i] });
      else if (was >= 0 && now < 0)
        sigs.push({ time: rows[i].time, side: "sell", price: close[i] });
    }
    trades = fromSignals(rows, sigs, "〽️ EMA 9/21 cross");
    note = `EMA 9 is ${fast.at(-1) >= slow.at(-1) ? "above" : "below"} EMA 21 on the last candle.`;
  } else if (id === "pullback") {
    const setups = detect(rows);
    for (const st of setups) {
      if (!st.signal) continue;
      const stop = st.high - 0.786 * (st.high - st.low);
      const i0 = rows.findIndex((r) => r.time === st.signal.time);
      let exit = null;
      for (let k = i0 + 1; k < rows.length && !exit; k++) {
        const r = rows[k];
        if (r.low <= stop) exit = { time: r.time, price: stop, how: "stop" };
        else if (r.high >= st.high)
          exit = { time: r.time, price: st.high, how: "target (the top)" };
      }
      const last = rows[rows.length - 1];
      exit ||= {
        time: last.time,
        price: last.close,
        how: "still open, marked at the last close",
      };
      sigs.push({ time: st.signal.time, side: "buy", price: st.signal.price });
      sigs.push({ time: exit.time, side: "sell", price: exit.price });
      trades.push({
        entryTime: st.signal.time,
        entry: st.signal.price,
        exitTime: exit.time,
        exit: exit.price,
        how: exit.how,
        pct: pctOf(st.signal.price, exit.price),
        why: "📐 Pullback signals",
      });
    }
    if (!trades.length) {
      const lo = Math.min(...rows.map((r) => r.low));
      const hi = Math.max(...rows.map((r) => r.high));
      note = `No pullback setup: it needs a +50% push first, and these candles moved ${pctOf(lo, hi).toFixed(2)}% from low to high.`;
    }
  }
  const markers = sigs
    .map((s) => ({
      time: s.time,
      position: s.side === "buy" ? "belowBar" : "aboveBar",
      color: s.side === "buy" ? "#2dd4bf" : "#f2545b",
      shape: s.side === "buy" ? "arrowUp" : "arrowDown",
      text: s.side === "buy" ? "BUY" : "SELL",
    }))
    .sort((a, b) => a.time - b.time);
  return { markers, trades, note };
}

export function summary(trades) {
  const wins = trades.filter((t) => t.pct > 0).length;
  const total = trades.reduce((s, t) => s + t.pct, 0);
  return { count: trades.length, wins, losses: trades.length - wins, total };
}

// Small prices like 0.000003909 keep 4 significant digits.
export function fmtPrice(n) {
  if (!Number.isFinite(n)) return "–";
  if (n === 0) return "0";
  const d = Math.max(2, Math.ceil(-Math.log10(Math.abs(n))) + 3);
  return n.toFixed(Math.min(d, 14));
}

const fmtPct = (p) => `${p >= 0 ? "+" : ""}${p.toFixed(3)}%`;
const utc = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const pacific = (t) =>
  new Date(t * 1000).toLocaleTimeString("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "2-digit",
  });

// ---- Panel (browser only) ----

const $ = (id) => document.getElementById(id);
let rows = [];
let chart = null;
let series = null;
let strategyId = STRATEGIES[0].id;
let loaded = null;

// Rest-the-mouse press: a ring fills over the button, then it is pressed.
function dwell(el) {
  let timer = null;
  let ring = null;
  const stop = () => {
    clearTimeout(timer);
    timer = null;
    ring?.remove();
    ring = null;
  };
  el.addEventListener("pointerenter", (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    stop();
    ring = document.createElement("span");
    ring.className = "dt-ring";
    ring.style.setProperty("--dt-ms", `${DWELL_MS}ms`);
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
    document.body.append(ring);
    timer = setTimeout(() => {
      stop();
      if (!el.disabled) el.click();
    }, DWELL_MS);
  });
  el.addEventListener("pointermove", (e) => {
    if (!ring) return;
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
  });
  el.addEventListener("pointerleave", stop);
  el.addEventListener("click", stop);
}

async function load(ds) {
  if (loaded === ds.id) return;
  const res = await fetch(ds.url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Could not read ${ds.url} (${res.status})`);
  rows = parseCsv(await res.text());
  loaded = ds.id;
}

function drawChart() {
  const LC = window.LightweightCharts;
  const box = $("dt-chart");
  if (!LC || !box) return;
  if (!chart) {
    chart = LC.createChart(box, {
      autoSize: true,
      layout: {
        attributionLogo: false,
        background: { color: "#0b1414" },
        textColor: "#9fb8b4",
        fontFamily: "Inter, system-ui, sans-serif",
      },
      grid: {
        vertLines: { color: "#132322" },
        horzLines: { color: "#132322" },
      },
      rightPriceScale: { borderColor: "#1d3331" },
      timeScale: {
        borderColor: "#1d3331",
        timeVisible: true,
        secondsVisible: false,
      },
      // All the candles fit on screen, so no drag or scroll is needed.
      handleScroll: false,
      handleScale: false,
      crosshair: { mode: 0 },
    });
    series = chart.addCandlestickSeries({
      upColor: "#2dd4bf",
      downColor: "#f2545b",
      borderVisible: false,
      wickUpColor: "#2dd4bf",
      wickDownColor: "#f2545b",
      priceFormat: { type: "custom", minMove: 1e-12, formatter: fmtPrice },
    });
  }
  series.setData(rows.map(({ volume, ...r }) => r));
  chart.timeScale().fitContent();
}

function info(ds) {
  const first = rows[0];
  const last = rows.at(-1);
  const lo = Math.min(...rows.map((r) => r.low));
  const hi = Math.max(...rows.map((r) => r.high));
  $("dt-info").textContent =
    `${ds.name} · ${ds.source} · ${rows.length} candles · ` +
    `${new Date(first.time * 1000).toISOString().slice(0, 10)} ` +
    `${utc(first.time)}–${utc(last.time)} UTC ` +
    `(${pacific(first.time)}–${pacific(last.time)} Pacific) · ` +
    `open ${fmtPrice(first.open)} → close ${fmtPrice(last.close)} ` +
    `(${fmtPct(pctOf(first.open, last.close))}) · low ${fmtPrice(lo)} · high ${fmtPrice(hi)}`;
}

function run() {
  const { markers, trades, note } = runStrategy(strategyId, rows);
  series?.setMarkers(markers);
  const s = summary(trades);
  const name = STRATEGIES.find((x) => x.id === strategyId)?.name || "";
  const list = trades
    .map(
      (t) =>
        `<li>Buy ${utc(t.entryTime)} at ${fmtPrice(t.entry)} → sell ${utc(t.exitTime)} at ${fmtPrice(t.exit)} ` +
        `<b class="${t.pct >= 0 ? "up" : "down"}">${fmtPct(t.pct)}</b> <span class="muted">(${t.how})</span></li>`,
    )
    .join("");
  $("dt-result").innerHTML =
    `<b>${name}</b>: ${s.count} trade${s.count === 1 ? "" : "s"}` +
    (s.count
      ? `, ${s.wins} won, ${s.losses} lost, total <b class="${s.total >= 0 ? "up" : "down"}">${fmtPct(s.total)}</b>`
      : "") +
    (note ? `<div class="small muted">${note}</div>` : "") +
    (list ? `<ul class="dt-trades">${list}</ul>` : "");
  for (const b of document.querySelectorAll("[data-dt-strategy]"))
    b.setAttribute("aria-pressed", String(b.dataset.dtStrategy === strategyId));
}

async function open() {
  const modal = $("dt-modal");
  if (!modal) return;
  modal.hidden = false;
  const ds = DATASETS[0];
  try {
    $("dt-result").textContent = "Loading the candles…";
    await load(ds);
    info(ds);
    drawChart();
    run();
  } catch (e) {
    $("dt-result").textContent = String(e.message || e);
  }
}

function close() {
  const modal = $("dt-modal");
  if (modal) modal.hidden = true;
}

export function initDatatime() {
  const btn = $("dt-btn");
  const modal = $("dt-modal");
  if (!btn || !modal) return;
  const bar = $("dt-strategies");
  bar.innerHTML = STRATEGIES.map(
    (s) =>
      `<button type="button" class="btn small-btn" data-dt-strategy="${s.id}" aria-pressed="false">${s.name}</button>`,
  ).join("");
  btn.addEventListener("click", open);
  $("dt-close").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
  for (const b of bar.querySelectorAll("[data-dt-strategy]"))
    b.addEventListener("click", () => {
      strategyId = b.dataset.dtStrategy;
      run();
    });
  for (const el of [btn, $("dt-close"), $("dt-csv"), ...bar.children])
    if (el) dwell(el);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initDatatime);
  else initDatatime();
}
