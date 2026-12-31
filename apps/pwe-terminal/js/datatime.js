// 🕒 datatime (Eugenius, 2026-12-31: "add that dataset now to my PWE
// Terminal and name it datatime on the top of the app", then "increase the
// data to 4 hours and my memecoin goes down to 1s, 2s, 3s, 5s for fast
// trading and add certain rug pull signals as well"): saved real coin data to
// test a strategy on, opened from the datatime button at the top.
//
// Datasets (all real, nothing made up):
//   Max/SOL  4 h of every recorded Solana trade, 2026-12-30 03:02-07:01 UTC.
//            The coin was rug pulled in hour 4: liquidity went from about
//            $90K to $18K and then $1.7K, and the price fell about 99.9%.
//   MM/SOL   4 h of every recorded trade, 2026-12-30 14:05-18:03 UTC. A
//            busy pump and drop, with the liquidity still there at the end.
//   PEPE/USD 49 one-minute candles from Crypto.com, 2026-12-31.
// The trades come from PWE Terminal's own recorder (tools/record-trades.py,
// GeckoTerminal's public trade lists), kept on the repo's pwe-recordings
// branch. The recorder misses some trades while it reads other coins; those
// stretches are listed in each dataset's .json file as gaps.
//
// The trade datasets are built into 1s, 2s, 3s, 5s or 1m candles here. The
// panel replays a strategy over them with practice money: long only, buy on
// the strategy's buy and sell on its sell (or its stop and target), and with
// "Sell on rug warning" on, an open trade is sold at the first rug pull
// warning. A trade still open at the end is marked at the last close. It is a
// replay of past trades, not a forecast and not advice. No wallet, no order.
//
// Click-free: resting the mouse on any datatime button for about 1.5 s
// presses it (a small circle fills while you wait). Resting anywhere else
// does nothing. The view buttons move and zoom the chart, so it needs no drag.

import { scalpi } from "./scalpi.js";
import { detect } from "./signals.js";

const DIR = "./data/datatime/";

export const DATASETS = [
  {
    id: "max-4h",
    name: "Max/SOL 4h",
    tag: "rug pull",
    source: "Solana trades, PWE Terminal recorder",
    kind: "trades",
    url: `${DIR}MAX_SOL_2026-12-30_4h_trades.csv`,
    meta: `${DIR}MAX_SOL_2026-12-30_4h.json`,
    tfs: ["1s", "2s", "3s", "5s", "1m"],
    tf: "5s",
  },
  {
    id: "mm-4h",
    name: "MM/SOL 4h",
    tag: "pump and drop",
    source: "Solana trades, PWE Terminal recorder",
    kind: "trades",
    url: `${DIR}MM_SOL_2026-12-30_4h_trades.csv`,
    meta: `${DIR}MM_SOL_2026-12-30_4h.json`,
    tfs: ["1s", "2s", "3s", "5s", "1m"],
    tf: "5s",
  },
  {
    id: "pepe-1m",
    name: "PEPE/USD 49m",
    tag: "calm",
    source: "Crypto.com 1-minute candles",
    kind: "candles",
    url: `${DIR}PEPE_USD_1m_2026-12-31.csv`,
    tfs: ["1m"],
    tf: "1m",
  },
];

export const TF_SECONDS = { "1s": 1, "2s": 2, "3s": 3, "5s": 5, "1m": 60 };

export const STRATEGIES = [
  { id: "scalpi", name: "⚡ Scalpi Pro" },
  { id: "ema921", name: "〽️ EMA 9/21 cross" },
  { id: "pullback", name: "📐 Pullback signals" },
];

// Rug pull warnings. Each one is a reading of past trades, not proof of a rug.
export const RUG = {
  crashPct: 30, // price down this much ...
  crashSec: 60, // ... from its high of the last this many seconds
  dumpUsd: 1000, // one sell at least this big in USD ...
  dumpX: 20, // ... and at least this many times the typical trade
  pressureSec: 30, // over this many seconds ...
  pressureX: 3, // ... sells are this many times the buys ...
  pressureUsd: 1000, // ... and at least this much in USD
  noBuySec: 60, // no buy for this many seconds ...
  noBuySells: 3, // ... while at least this many sells go through
  liqDropPct: 50, // pool liquidity down this much between two readings
  quietSec: 300, // the same warning again only after this many seconds
};

export const RUG_KINDS = {
  liquidity: "💧 Liquidity pulled",
  crash: "📉 Price crash",
  dump: "🐋 Big sell",
  pressure: "🧱 Sell wall",
  nobuy: "🚫 Buyers gone",
};

const DWELL_MS = 1500;

// ---- Data (pure, no browser needed) ----

function splitCsv(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const head = (lines[0] || "").toLowerCase().split(",");
  return { head, body: lines.slice(1).map((l) => l.split(",")) };
}

const toSec = (raw) =>
  /^\d+$/.test(raw) ? Number(raw) : Math.floor(Date.parse(raw) / 1000);

// Candle CSV with a header: timestamp_utc (or time_utc / unix), open, high,
// low, close, volume. Returns candles oldest first, time in seconds.
export function parseCsv(text) {
  const { head, body } = splitCsv(text);
  const col = (...names) => {
    for (const n of names) if (head.includes(n)) return head.indexOf(n);
    return -1;
  };
  const it = Math.max(0, col("unix", "timestamp_utc", "time_utc", "time"));
  const [io, ih, il, ic] = ["open", "high", "low", "close"].map((n) => col(n));
  const iv = col("volume_usd", "volume");
  const rows = [];
  for (const f of body) {
    const r = {
      time: toSec(f[it]),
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

// Trades CSV: unix, price_usd, size_usd, side (buy or sell), oldest first.
export function parseTrades(text) {
  const { head, body } = splitCsv(text);
  const it = Math.max(0, head.indexOf("unix"));
  const ip = head.indexOf("price_usd");
  const iu = head.indexOf("size_usd");
  const is = head.indexOf("side");
  const out = [];
  for (const f of body) {
    const t = {
      time: toSec(f[it]),
      price: Number(f[ip]),
      usd: Number(f[iu]) || 0,
      buy: String(f[is]).trim().toLowerCase() === "buy",
    };
    if (Number.isFinite(t.time) && t.price > 0) out.push(t);
  }
  return out.sort((a, b) => a.time - b.time);
}

// Candles of `seconds` from trades. A stretch with no trade has no candle.
export function candlesFrom(trades, seconds) {
  const out = [];
  for (const t of trades) {
    const time = Math.floor(t.time / seconds) * seconds;
    let c = out[out.length - 1];
    if (!c || c.time !== time) {
      c = {
        time,
        open: t.price,
        high: t.price,
        low: t.price,
        close: t.price,
        volume: 0,
        buyUsd: 0,
        sellUsd: 0,
        buys: 0,
        sells: 0,
      };
      out.push(c);
    }
    c.high = Math.max(c.high, t.price);
    c.low = Math.min(c.low, t.price);
    c.close = t.price;
    c.volume += t.usd;
    if (t.buy) {
      c.buyUsd += t.usd;
      c.buys++;
    } else {
      c.sellUsd += t.usd;
      c.sells++;
    }
  }
  return out;
}

const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
};
const pctOf = (from, to) => (from > 0 ? ((to - from) / from) * 100 : 0);
const inGap = (gaps, a, b) => gaps.some(([g0, g1]) => g0 < b && g1 > a);

// Rug pull warnings from trades (or candles alone when there are no trades),
// plus the pool's liquidity readings. Returns [{ time, kind, text, price }].
export function rugSignals({ trades = [], rows = [], meta = {} }, cfg = RUG) {
  const out = [];
  const lastAt = {};
  const add = (kind, time, price, text) => {
    if (lastAt[kind] != null && time - lastAt[kind] < cfg.quietSec) return;
    lastAt[kind] = time;
    out.push({ time, kind, price, text: `${RUG_KINDS[kind]}: ${text}` });
  };
  const gaps = meta.gaps || [];

  // 💧 Liquidity pulled, from the readings taken about once an hour.
  const liq = (meta.liquidity || []).filter(([, v]) => v > 0);
  for (let i = 1; i < liq.length; i++) {
    const [t0, v0] = liq[i - 1];
    const [t1, v1] = liq[i];
    const drop = -pctOf(v0, v1);
    if (drop >= cfg.liqDropPct)
      add(
        "liquidity",
        t1,
        null,
        `pool liquidity $${Math.round(v0).toLocaleString("en-US")} → $${Math.round(v1).toLocaleString("en-US")} (−${drop.toFixed(0)}%) between ${hhmm(t0)} and ${hhmm(t1)} UTC`,
      );
  }

  if (!trades.length) {
    // Candles only: the crash check alone.
    for (let i = 0; i < rows.length; i++) {
      let hi = 0;
      for (let k = i; k >= 0 && rows[i].time - rows[k].time <= cfg.crashSec; k--)
        hi = Math.max(hi, rows[k].high);
      const drop = -pctOf(hi, rows[i].low);
      if (drop >= cfg.crashPct)
        add("crash", rows[i].time, rows[i].low, `−${drop.toFixed(0)}% within ${cfg.crashSec} s`);
    }
    return out.sort((a, b) => a.time - b.time);
  }

  const typical = median(trades.map((t) => t.usd).filter((u) => u > 0));
  let hiStart = 0; // window for the crash check
  let pStart = 0; // window for the sell wall
  let pBuy = 0;
  let pSell = 0;
  let lastBuy = null;
  let sellsSince = 0;
  for (let i = 0; i < trades.length; i++) {
    const t = trades[i];
    // 📉 Price crash: down crashPct from the high of the last crashSec.
    while (trades[hiStart].time < t.time - cfg.crashSec) hiStart++;
    let hi = 0;
    for (let k = hiStart; k <= i; k++) hi = Math.max(hi, trades[k].price);
    const drop = -pctOf(hi, t.price);
    if (drop >= cfg.crashPct && !inGap(gaps, t.time - cfg.crashSec, t.time))
      add("crash", t.time, t.price, `−${drop.toFixed(0)}% within ${cfg.crashSec} s`);
    // 🐋 Big sell: one sell far bigger than the usual trade.
    if (!t.buy && t.usd >= cfg.dumpUsd && t.usd >= cfg.dumpX * typical)
      add(
        "dump",
        t.time,
        t.price,
        `one sell of $${Math.round(t.usd).toLocaleString("en-US")} (${Math.round(t.usd / (typical || 1))}× the usual trade)`,
      );
    // 🧱 Sell wall: sells swamp buys over pressureSec.
    if (t.buy) pBuy += t.usd;
    else pSell += t.usd;
    while (trades[pStart].time < t.time - cfg.pressureSec) {
      const o = trades[pStart++];
      if (o.buy) pBuy -= o.usd;
      else pSell -= o.usd;
    }
    if (
      pSell >= cfg.pressureUsd &&
      pSell >= cfg.pressureX * Math.max(pBuy, 1) &&
      !inGap(gaps, t.time - cfg.pressureSec, t.time)
    )
      add(
        "pressure",
        t.time,
        t.price,
        `$${Math.round(pSell).toLocaleString("en-US")} sold vs $${Math.round(pBuy).toLocaleString("en-US")} bought in ${cfg.pressureSec} s`,
      );
    // 🚫 Buyers gone: sells keep coming and nobody buys.
    if (t.buy) {
      lastBuy = t.time;
      sellsSince = 0;
    } else if (lastBuy != null) {
      sellsSince++;
      if (
        t.time - lastBuy >= cfg.noBuySec &&
        sellsSince >= cfg.noBuySells &&
        !inGap(gaps, lastBuy, t.time)
      )
        add(
          "nobuy",
          t.time,
          t.price,
          `no buy for ${t.time - lastBuy} s while ${sellsSince} sells went through`,
        );
    }
  }
  return out.sort((a, b) => a.time - b.time);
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

// Index of the candle that holds `time` (the last one at or before it).
export function candleAt(rows, time) {
  let lo = 0;
  let hi = rows.length - 1;
  if (!rows.length || time < rows[0].time) return 0;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (rows[mid].time <= time) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// Long-only trades from buy/sell signals in time order.
function fromSignals(rows, sigs) {
  const trades = [];
  let open = null;
  for (const s of sigs) {
    if (s.side === "buy" && !open) open = { entryTime: s.time, entry: s.price };
    else if (s.side === "sell" && open) {
      trades.push({ ...open, exitTime: s.time, exit: s.price, how: "sell signal" });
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
  return trades;
}

// A trade open when a rug warning fires is sold at that candle's close, and
// no new trade starts until the strategy's next buy after it.
function sellOnRug(rows, trades, warnings) {
  const out = [];
  let freeAt = -Infinity;
  for (const t of trades) {
    if (t.entryTime <= freeAt) continue;
    const w = warnings.find((x) => x.time > t.entryTime && x.time < t.exitTime);
    if (w) {
      const c = rows[candleAt(rows, w.time)];
      out.push({
        ...t,
        exitTime: c.time,
        exit: c.close,
        how: `sold on ${RUG_KINDS[w.kind]}`,
      });
      freeAt = c.time;
    } else out.push(t);
  }
  return out;
}

// Runs one strategy over the candles. Returns { signals, trades, note }.
export function runStrategy(id, rows, { warnings = [], rugExit = false } = {}) {
  if (!rows?.length) return { signals: [], trades: [], note: "No candles." };
  let sigs = [];
  let trades = [];
  let note = "";
  if (id === "scalpi") {
    const s = scalpi(rows);
    if (!s) note = "Scalpi Pro needs at least 20 candles.";
    else {
      sigs = s.signals;
      trades = fromSignals(rows, sigs);
      note = `Last candle: ${s.now.side.toUpperCase()} (${s.now.text})`;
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
    trades = fromSignals(rows, sigs);
    note = `EMA 9 is ${fast.at(-1) >= slow.at(-1) ? "above" : "below"} EMA 21 on the last candle.`;
  } else if (id === "pullback") {
    for (const st of detect(rows)) {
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
      if (trades.length && st.signal.time <= trades.at(-1).exitTime) continue;
      trades.push({
        entryTime: st.signal.time,
        entry: st.signal.price,
        exitTime: exit.time,
        exit: exit.price,
        how: exit.how,
      });
    }
    if (!trades.length) {
      const lo = Math.min(...rows.map((r) => r.low));
      const hi = Math.max(...rows.map((r) => r.high));
      note = `No pullback setup: it needs a +50% push first (these candles went ${pctOf(lo, hi).toFixed(1)}% from low to high).`;
    }
  }
  if (rugExit && warnings.length) trades = sellOnRug(rows, trades, warnings);
  trades = trades.map((t) => ({ ...t, pct: pctOf(t.entry, t.exit) }));
  const signals = trades.flatMap((t) => [
    { time: t.entryTime, side: "buy", price: t.entry },
    { time: t.exitTime, side: "sell", price: t.exit },
  ]);
  return { signals, trades, note };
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

const fmtPct = (p) => `${p >= 0 ? "+" : ""}${p.toFixed(2)}%`;
const hhmm = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const hms = (t) => new Date(t * 1000).toISOString().slice(11, 19);
const pacific = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    timeZone: "America/Los_Angeles",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// ---- Panel (browser only) ----

const $ = (id) => document.getElementById(id);
const cache = new Map(); // dataset id -> { trades, rows, meta }
const view = {
  ds: DATASETS[0],
  tf: DATASETS[0].tf,
  strategy: STRATEGIES[0].id,
  rugExit: true,
  rows: [],
  warnings: [],
  warnAt: -1,
};
let chart = null;
let series = null;
let volume = null;

// Rest-the-mouse press for every button in the panel and the top button: a
// ring fills at the pointer, then the button is pressed once. Moving off the
// button cancels it; resting anywhere that isn't a button does nothing.
function setupDwell() {
  let el = null;
  let timer = null;
  let ring = null;
  let fired = null;
  const stop = () => {
    clearTimeout(timer);
    timer = null;
    ring?.remove();
    ring = null;
    el = null;
  };
  const target = (node) =>
    node?.closest?.("#dt-btn, #dt-modal button, #dt-modal a.btn") || null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const t = target(e.target);
    if (t !== fired) fired = null;
    if (t !== el) {
      stop();
      if (!t || t === fired || t.disabled) return;
      el = t;
      ring = document.createElement("span");
      ring.className = "dt-ring";
      ring.style.setProperty("--dt-ms", `${DWELL_MS}ms`);
      document.body.append(ring);
      timer = setTimeout(() => {
        const btn = el;
        stop();
        fired = btn;
        if (btn?.isConnected && !btn.disabled) btn.click();
      }, DWELL_MS);
    }
    if (ring) {
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
    }
  });
  document.addEventListener("click", (e) => {
    if (e.isTrusted && target(e.target)) {
      fired = target(e.target);
      stop();
    }
  });
}

async function loadDataset(ds) {
  if (cache.has(ds.id)) return cache.get(ds.id);
  const get = async (url) => {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Could not read ${url} (${res.status})`);
    return res;
  };
  let entry;
  if (ds.kind === "trades") {
    const [text, meta] = await Promise.all([
      get(ds.url).then((r) => r.text()),
      ds.meta ? get(ds.meta).then((r) => r.json()) : {},
    ]);
    entry = { trades: parseTrades(text), rows: null, meta };
  } else {
    entry = { trades: [], rows: parseCsv(await (await get(ds.url)).text()), meta: {} };
  }
  cache.set(ds.id, entry);
  return entry;
}

function ensureChart() {
  const LC = window.LightweightCharts;
  const box = $("dt-chart");
  if (chart || !LC || !box) return;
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
    timeScale: { borderColor: "#1d3331", timeVisible: true, secondsVisible: true },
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
  volume = chart.addHistogramSeries({
    priceScaleId: "vol",
    priceFormat: { type: "volume" },
    lastValueVisible: false,
    priceLineVisible: false,
  });
  chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
}

function buttons(boxId, items, attr, current) {
  const box = $(boxId);
  if (!box) return;
  box.innerHTML = items
    .map(
      (it) =>
        `<button type="button" class="btn small-btn" ${attr}="${it.id}" aria-pressed="${it.id === current}">${it.name}</button>`,
    )
    .join("");
}

function renderPickers() {
  buttons(
    "dt-datasets",
    DATASETS.map((d) => ({ id: d.id, name: `${d.name} <span class="muted">(${d.tag})</span>` })),
    "data-dt-dataset",
    view.ds.id,
  );
  buttons(
    "dt-tfs",
    view.ds.tfs.map((t) => ({ id: t, name: t })),
    "data-dt-tf",
    view.tf,
  );
  buttons("dt-strategies", STRATEGIES, "data-dt-strategy", view.strategy);
  const rug = $("dt-rugexit");
  if (rug) {
    rug.setAttribute("aria-pressed", String(view.rugExit));
    rug.innerHTML = `🛑 Sell on rug warning <b>${view.rugExit ? "ON" : "OFF"}</b>`;
  }
  const csv = $("dt-csv");
  if (csv) csv.href = view.ds.url;
}

function renderInfo(entry) {
  const rows = view.rows;
  const first = rows[0];
  const last = rows.at(-1);
  const lo = Math.min(...rows.map((r) => r.low));
  const hi = Math.max(...rows.map((r) => r.high));
  const n = entry.trades.length;
  const gaps = entry.meta.gaps || [];
  const missed = gaps.reduce((s, [a, b]) => s + (b - a), 0);
  $("dt-info").textContent =
    `${view.ds.name} · ${view.ds.source} · ${first ? new Date(first.time * 1000).toISOString().slice(0, 10) : ""} ` +
    `${hhmm(first.time)}–${hhmm(last.time)} UTC (${pacific(first.time)} to ${pacific(last.time)} Pacific) · ` +
    (n ? `${n.toLocaleString("en-US")} trades · ` : "") +
    `${rows.length.toLocaleString("en-US")} ${view.tf} candles · ` +
    `open ${fmtPrice(first.open)} → close ${fmtPrice(last.close)} (${fmtPct(pctOf(first.open, last.close))}) · ` +
    `low ${fmtPrice(lo)} · high ${fmtPrice(hi)}` +
    (missed ? ` · recorder missed ${Math.round(missed / 60)} min in ${gaps.length} short gaps` : "");
}

function markersFor(signals, warnings) {
  const rows = view.rows;
  const snap = (t) => rows[candleAt(rows, t)]?.time ?? t;
  const m = [
    ...signals.map((s) => ({
      time: snap(s.time),
      position: s.side === "buy" ? "belowBar" : "aboveBar",
      color: s.side === "buy" ? "#2dd4bf" : "#f2545b",
      shape: s.side === "buy" ? "arrowUp" : "arrowDown",
      text: s.side === "buy" ? "BUY" : "SELL",
    })),
    ...warnings.map((w) => ({
      time: snap(w.time),
      position: "aboveBar",
      color: "#f5c04a",
      shape: "circle",
      text: `⚠ ${RUG_KINDS[w.kind].split(" ").slice(1).join(" ")}`,
    })),
  ];
  return m.sort((a, b) => a.time - b.time);
}

function renderRun() {
  const { signals, trades, note } = runStrategy(view.strategy, view.rows, {
    warnings: view.warnings,
    rugExit: view.rugExit,
  });
  series?.setMarkers(markersFor(signals, view.warnings));
  const s = summary(trades);
  const name = STRATEGIES.find((x) => x.id === view.strategy)?.name || "";
  const shown = trades.slice(0, 12);
  const list = shown
    .map(
      (t) =>
        `<li>Buy ${hms(t.entryTime)} at ${fmtPrice(t.entry)} → sell ${hms(t.exitTime)} at ${fmtPrice(t.exit)} ` +
        `<b class="${t.pct >= 0 ? "up" : "down"}">${fmtPct(t.pct)}</b> <span class="muted">(${t.how})</span></li>`,
    )
    .join("");
  $("dt-result").innerHTML =
    `<b>${name}</b> on ${view.tf}: ${s.count} trade${s.count === 1 ? "" : "s"}` +
    (s.count
      ? `, ${s.wins} won, ${s.losses} lost, total <b class="${s.total >= 0 ? "up" : "down"}">${fmtPct(s.total)}</b>`
      : "") +
    (note ? `<div class="small muted">${note}</div>` : "") +
    (list ? `<ul class="dt-trades">${list}</ul>` : "") +
    (trades.length > shown.length
      ? `<div class="small muted">and ${trades.length - shown.length} more trades</div>`
      : "");
  const w = view.warnings;
  const firstW = w.slice(0, 10);
  $("dt-rug").innerHTML = w.length
    ? `<b>⚠ Rug pull warnings: ${w.length}</b>` +
      `<ul class="dt-trades">${firstW.map((x) => `<li>${hms(x.time)} UTC · ${x.text}</li>`).join("")}</ul>` +
      (w.length > firstW.length
        ? `<div class="small muted">and ${w.length - firstW.length} more (⚠ Next warning steps through them on the chart)</div>`
        : "")
    : `<b>⚠ Rug pull warnings: none</b> <span class="muted">in this data.</span>`;
}

async function refresh({ refit = true } = {}) {
  renderPickers();
  $("dt-result").textContent = "Loading the data…";
  try {
    const entry = await loadDataset(view.ds);
    view.rows =
      view.ds.kind === "trades"
        ? candlesFrom(entry.trades, TF_SECONDS[view.tf])
        : entry.rows;
    view.warnings = rugSignals({
      trades: entry.trades,
      rows: view.rows,
      meta: entry.meta,
    });
    view.warnAt = -1;
    ensureChart();
    series?.setData(view.rows.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })));
    volume?.setData(
      view.rows.map((r) => ({
        time: r.time,
        value: r.volume,
        color: (r.sellUsd ?? 0) > (r.buyUsd ?? 0) ? "#f2545b55" : "#2dd4bf55",
      })),
    );
    if (refit) chart?.timeScale().fitContent();
    renderInfo(entry);
    renderRun();
  } catch (e) {
    $("dt-result").textContent = String(e.message || e);
  }
}

// View buttons: move and zoom without dragging.
function move(kind) {
  const ts = chart?.timeScale();
  const r = ts?.getVisibleLogicalRange();
  if (!ts || !r) return;
  const span = r.to - r.from;
  const mid = (r.from + r.to) / 2;
  if (kind === "all") return ts.fitContent();
  if (kind === "left") return ts.setVisibleLogicalRange({ from: r.from - span / 2, to: r.to - span / 2 });
  if (kind === "right") return ts.setVisibleLogicalRange({ from: r.from + span / 2, to: r.to + span / 2 });
  if (kind === "in") return ts.setVisibleLogicalRange({ from: mid - span / 4, to: mid + span / 4 });
  if (kind === "out") return ts.setVisibleLogicalRange({ from: mid - span, to: mid + span });
  if (kind === "warn" && view.warnings.length) {
    view.warnAt = (view.warnAt + 1) % view.warnings.length;
    const w = view.warnings[view.warnAt];
    const i = candleAt(view.rows, w.time);
    const half = Math.max(30, Math.min(span / 2, 150));
    ts.setVisibleLogicalRange({ from: i - half, to: i + half });
    const note = $("dt-warn-now");
    if (note) note.textContent = `${view.warnAt + 1}/${view.warnings.length}: ${hms(w.time)} UTC · ${w.text}`;
  }
}

function open() {
  const modal = $("dt-modal");
  if (!modal) return;
  modal.hidden = false;
  refresh();
}

function close() {
  const modal = $("dt-modal");
  if (modal) modal.hidden = true;
}

export function initDatatime() {
  const btn = $("dt-btn");
  const modal = $("dt-modal");
  if (!btn || !modal) return;
  btn.addEventListener("click", open);
  $("dt-close").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) return close();
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.dtDataset) {
      view.ds = DATASETS.find((d) => d.id === b.dataset.dtDataset) || view.ds;
      view.tf = view.ds.tf;
      refresh();
    } else if (b.dataset.dtTf) {
      view.tf = b.dataset.dtTf;
      refresh();
    } else if (b.dataset.dtStrategy) {
      view.strategy = b.dataset.dtStrategy;
      renderPickers();
      renderRun();
    } else if (b.id === "dt-rugexit") {
      view.rugExit = !view.rugExit;
      renderPickers();
      renderRun();
    } else if (b.dataset.dtView) move(b.dataset.dtView);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
  setupDwell();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initDatatime);
  else initDatatime();
}
