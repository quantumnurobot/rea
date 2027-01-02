// 🌐 PWE Demo Auto Trading desk (demodesk.html): forex, crypto and futures on
// simulated prices (or a free real feed where one works), traded with
// practice money by a simple Auto rule; memecoins open PWE Terminal in demo
// mode. Shares the 4-hour / 1-day timer with the terminal (democore.js).
// Rest-to-click on every button (dwell.js).

import { initDwell } from "./dwell.js?v=c6790072";
import { keepRef } from "./ref.js?v=c6790072";
import { begin, beginTrial, canExtend, clock, extend, isTrial, left, read, trialDays } from "./democore.js?v=c6790072";
import * as sim from "./demosim.js?v=c6790072";
import { PROVIDERS, krakenCandles, nameOf, pick, picks } from "./demodata.js?v=c6790072";
import { candles as fxCandles } from "./forexfeed.js?v=c6790072";
import { pairOf } from "./forex.js?v=c6790072";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const dwellBtn = (text, onclick, extra = {}) => {
  const b = el("button", { type: "button", className: "dd-btn", textContent: text, onclick, ...extra });
  b.dataset.dwell = "";
  return b;
};
const money = (v) =>
  `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ---------- timer ----------
const trialAsked = trialDays(location.search);
let demo = trialAsked ? beginTrial(trialAsked) : begin();
if (isTrial(demo)) {
  document.title = "PWE free trial: forex, crypto, futures, memecoins";
  document.querySelector(".dd-home b").textContent = `${demo.days}-day free trial`;
  document.querySelector("#dd-end h2").textContent = "Your PWE free trial has ended";
}
function paintTimer() {
  demo = read() || demo;
  const ms = left(demo);
  $("dd-left").textContent = ms ? `${clock(ms)} left` : "Time is up";
  $("dd-extend").hidden = !ms || !canExtend(demo);
  if (!ms && $("dd-end").hidden) {
    $("dd-end").hidden = false;
    auto = false;
    paintAuto();
  }
}
$("dd-extend").addEventListener("click", () => {
  demo = extend(demo);
  paintTimer();
});

// ---------- state ----------
const ACCT_KEY = "pwe.demodesk.acct";
const PRICE_KEY = "pwe.demodesk.last";
const loadJson = (k, fb) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fb;
  } catch {
    return fb;
  }
};
const saveJson = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    // private browsing
  }
};
const acct = loadJson(ACCT_KEY, { balance: sim.START, open: [], closed: [] });
const lastPrice = loadJson(PRICE_KEY, {});
const MARKETS = ["forex", "crypto", "futures", "meme"];
let market = MARKETS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "forex";
let data = picks();
let auto = false;
let focus = null; // instrument on the chart
const books = new Map(); // id -> { inst, rows, trend, src, err }

function bookOf(inst) {
  let b = books.get(inst.id);
  const src = data[inst.market];
  if (!b || b.src !== src) {
    const start = lastPrice[inst.id] || inst.start;
    b = {
      inst,
      src,
      rows: src === "sim" ? sim.history(inst, start, Math.floor(Date.now() / 1000)) : [],
      trend: 0,
      err: "",
    };
    books.set(inst.id, b);
    if (src !== "sim") void pull(b);
  }
  return b;
}
async function pull(b) {
  try {
    const rows =
      b.inst.market === "forex"
        ? await fxCandles(pairOf(b.inst.id), "1m")
        : await krakenCandles(b.inst.id);
    if (books.get(b.inst.id) !== b) return;
    b.rows = rows.slice(-600);
    b.err = rows.length
      ? ""
      : b.inst.market === "forex"
        ? "no real prices right now (the forex market is closed on weekends)"
        : "no candles came back";
  } catch (e) {
    b.err = e.message || "the feed didn't answer";
  }
  if (focus?.id === b.inst.id) paintChart(true);
}

// ---------- chart ----------
let chart;
let series;
let fast;
let slow;
function ensureChart() {
  if (chart || !window.LightweightCharts) return;
  chart = window.LightweightCharts.createChart($("dd-chart"), {
    autoSize: true,
    layout: { attributionLogo: false, background: { color: "#0b1414" }, textColor: "#9fb8b4" },
    grid: { vertLines: { color: "#132322" }, horzLines: { color: "#132322" } },
    timeScale: { timeVisible: true, rightOffset: 6 },
    crosshair: { mode: 0 },
  });
  series = chart.addCandlestickSeries({
    upColor: "#2dd4bf",
    downColor: "#f2545b",
    borderVisible: false,
    wickUpColor: "#2dd4bf",
    wickDownColor: "#f2545b",
  });
  fast = chart.addLineSeries({ color: "#fbbf24", lineWidth: 1, priceLineVisible: false });
  slow = chart.addLineSeries({ color: "#60a5fa", lineWidth: 1, priceLineVisible: false });
}
function paintChart(full) {
  ensureChart();
  if (!series || !focus) return;
  const b = bookOf(focus);
  const rows = b.rows;
  if (full) {
    series.applyOptions({ priceFormat: { type: "price", precision: focus.digits, minMove: 10 ** -focus.digits } });
    series.setData(rows);
    const closes = rows.map((r) => r.close);
    const f = sim.ema(closes, 9);
    const s = sim.ema(closes, 21);
    fast.setData(rows.map((r, i) => ({ time: r.time, value: f[i] })));
    slow.setData(rows.map((r, i) => ({ time: r.time, value: s[i] })));
  } else if (rows.length) series.update(rows[rows.length - 1]);
  const p = rows[rows.length - 1]?.close;
  $("dd-price").textContent = b.err
    ? `${focus.name}: ${b.err}`
    : p
      ? `${focus.name} ${p.toFixed(focus.digits)}`
      : `${focus.name}: loading…`;
}

// ---------- painting ----------
function paintMarkets() {
  $("dd-markets").replaceChildren(
    ...MARKETS.map((m) => {
      const label = m === "meme" ? "🪙 Memecoins" : `${sim.MARKETS[m].mark} ${sim.MARKETS[m].name}`;
      const b = dwellBtn(label, () => {
        market = m;
        history.replaceState(null, "", `#${m}`);
        paintAll();
      });
      b.setAttribute("aria-pressed", String(m === market));
      return b;
    }),
  );
}
function paintProviders() {
  const list = PROVIDERS[market];
  $("dd-providers").replaceChildren(
    ...list.map(([id, name]) => {
      const b = dwellBtn(name, () => {
        data = pick(market, id);
        paintAll();
      });
      b.setAttribute("aria-pressed", String(data[market] === id));
      return b;
    }),
  );
  $("dd-data-note").textContent = list.find((p) => p[0] === data[market])?.[2] || "";
  const simOn = data[market] === "sim";
  $("dd-badge").textContent = simOn ? "🧪 Simulated data" : `📡 ${nameOf(market, data[market])}, practice money`;
  $("dd-badge").classList.toggle("real", !simOn);
}
function paintList() {
  const list = sim.instruments(market);
  if (!list.some((i) => i.id === focus?.id)) focus = list[0];
  $("dd-list").replaceChildren(
    ...list.map((inst) => {
      const b = dwellBtn(inst.name, () => {
        focus = inst;
        paintList();
        paintChart(true);
      });
      b.setAttribute("aria-pressed", String(inst.id === focus.id));
      return b;
    }),
  );
}
function paintAuto() {
  $("dd-auto").textContent = auto ? "🤖 Auto ON" : "🤖 Auto OFF";
  $("dd-auto").setAttribute("aria-pressed", String(auto));
}
function paintBook() {
  const priceOf = (id) => books.get(id)?.rows.at(-1)?.close;
  const openPnl = acct.open.reduce((a, t) => a + (priceOf(t.id) ? sim.pnlOf(t, priceOf(t.id)) : 0), 0);
  $("dd-bal").textContent = `${money(acct.balance)} · open ${money(openPnl)}`;
  $("dd-open").replaceChildren(
    ...(acct.open.length
      ? acct.open.map((t) =>
          el("div", {
            className: "dd-trade",
            textContent: `${t.side === "buy" ? "Long" : "Short"} ${t.name} at ${t.entry.toPrecision(6)} · ${priceOf(t.id) ? money(sim.pnlOf(t, priceOf(t.id))) : "…"}`,
          }),
        )
      : [el("p", { className: "dd-note", textContent: "No open trades." })]),
  );
  const won = acct.closed.filter((t) => t.pnl > 0).length;
  $("dd-stats").textContent = acct.closed.length ? `${won} of ${acct.closed.length} made money` : "";
  $("dd-closed").replaceChildren(
    ...acct.closed.slice(0, 30).map((t) =>
      el("div", {
        className: `dd-trade ${t.pnl >= 0 ? "up" : "down"}`,
        textContent: `${t.side === "buy" ? "Long" : "Short"} ${t.name} · ${money(t.pnl)} · ${t.why}`,
      }),
    ),
  );
}
function paintAll() {
  paintMarkets();
  paintProviders();
  const meme = market === "meme";
  $("dd-main").hidden = meme;
  $("dd-meme").hidden = !meme;
  $("dd-meme-go").href = data.meme === "sim" ? "./?demo=1&sim=1" : "./?demo=1";
  if (!meme) {
    paintList();
    paintChart(true);
  }
  paintAuto();
  paintBook();
}

// ---------- trading ----------
function keep() {
  saveJson(ACCT_KEY, acct);
}
function trade(inst, side, why) {
  const b = bookOf(inst);
  const p = b.rows.at(-1)?.close;
  if (!p) return;
  if (sim.open(acct, inst, side, p, sim.atr(b.rows), Date.now())) keep();
  void why;
}
$("dd-buy").addEventListener("click", () => focus && trade(focus, "buy"));
$("dd-sell").addEventListener("click", () => focus && trade(focus, "sell"));
$("dd-close").addEventListener("click", () => {
  const p = focus && books.get(focus.id)?.rows.at(-1)?.close;
  if (p && sim.close(acct, focus.id, p, "closed by you", Date.now())) keep();
  paintBook();
});
$("dd-auto").addEventListener("click", () => {
  if (!left(demo)) return;
  auto = !auto;
  paintAuto();
});

// Every second: simulated prices move, stops and targets are checked, and on
// each new minute Auto reads the signal of the candle that just closed.
let minute = Math.floor(Date.now() / 60000);
function tick() {
  const now = Math.floor(Date.now() / 1000);
  const newMinute = Math.floor(now / 60) !== minute;
  if (newMinute) minute = Math.floor(now / 60);
  for (const inst of sim.allInstruments()) {
    const b = bookOf(inst);
    if (b.src === "sim") {
      const last = b.rows.at(-1)?.close || inst.start;
      const s = sim.step(last, inst.vol, b.trend);
      b.trend = s.trend;
      sim.push(b.rows, s.price, now);
      lastPrice[inst.id] = s.price;
    } else if (inst.market === market && (newMinute || (!b.rows.length && !b.err))) void pull(b);
    const p = b.rows.at(-1)?.close;
    if (!p) continue;
    const hit = sim.hits(acct, inst.id, p);
    if (hit) {
      sim.close(acct, inst.id, p, hit === "stop" ? "stop hit" : "target hit", Date.now());
      keep();
    }
    if (auto && newMinute && inst.market === market && left(demo)) {
      const sig = sim.signal(b.rows);
      const have = acct.open.find((t) => t.id === inst.id);
      if (sig && have && have.side !== sig) {
        sim.close(acct, inst.id, p, "signal turned", Date.now());
        keep();
      }
      if (sig && !acct.open.some((t) => t.id === inst.id)) trade(inst, sig);
    }
  }
  if (newMinute) saveJson(PRICE_KEY, lastPrice);
  if (market !== "meme") paintChart(false);
  paintBook();
}

addEventListener("hashchange", () => {
  const m = location.hash.slice(1);
  if (MARKETS.includes(m) && m !== market) {
    market = m;
    paintAll();
  }
});
paintTimer();
paintAll();
setInterval(tick, 1000);
setInterval(paintTimer, 15_000);
keepRef();
initDwell(document);
