// ▦ Split view (Eugenius, 2026-12-29: "create a split views up to 4 charts and
// each chart to pop up to single chart viewing option"): one to four coins'
// charts at once over the page. ⛶ makes one of them large, ▦ goes back.
// It only shows charts. The terminal underneath keeps running, and nothing
// here buys, sells or changes the coin Auto is on.
// 📊 Each chart carries the main chart's indicators too (Eugenius, 2026-12-31:
// "add that to the four charts instead of just single"): volume, EMA 34/89,
// VWAP, the 🔱 Prime Swing band and the 🐦 / ⚡ signal marks, following the
// main chart's own switches, plus one line of what the strategy reads on it.
import { esc, fmtPrice } from "./format.js?v=10b6c9e6";
import { emaSeries, scalpi } from "./scalpi.js?v=10b6c9e6";
import { detect } from "./signals.js?v=10b6c9e6";
import { primeRead } from "./primeswing.js?v=10b6c9e6";

export const MAX = 4;
export const SECONDS = {
  "1s": 1,
  "2s": 2,
  "3s": 3,
  "5s": 5,
  "15s": 15,
  "30s": 30,
  "1m": 60,
  "2m": 120,
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1h": 3600,
  "4h": 14400,
  "1d": 86400,
};
const KEY = "pwe.split.v1";
const SIM_MS = 1_000;
const PRICE_MS = 4_000;
// Real candles share GeckoTerminal's free limit with the main chart and Auto:
// one split chart is read at a time, this far apart.
const READ_MS = 8_000;

// Which coin each place shows. `pins` are the coins he chose ("" = automatic),
// `shown` what the places show now, `must` the coin on the main chart and the
// open trades, `rest` the other coins, best first. A coin keeps its place: only
// one that is gone, or that a `must` coin needs, is replaced.
export function fillPlaces({ n, pins = [], shown = [], must = [], rest = [] }) {
  const out = Array.from({ length: n }, (_, i) => pins[i] || "");
  const pinned = new Set(out.filter(Boolean));
  const known = new Set([...must, ...rest]);
  const free = (p) => p && !out.includes(p);
  for (let i = 0; i < n; i++)
    if (!out[i] && known.has(shown[i]) && free(shown[i])) out[i] = shown[i];
  const wanted = must.filter((p) => !pinned.has(p)).slice(0, n - pinned.size);
  for (const p of wanted.filter(free)) {
    let i = out.indexOf("");
    // No empty place: the last one that shows neither a pin nor a `must` coin.
    if (i < 0)
      i = out.findLastIndex((q) => !pinned.has(q) && !must.includes(q));
    if (i >= 0) out[i] = p;
  }
  for (const p of [...must, ...rest]) {
    const i = out.indexOf("");
    if (i < 0) break;
    if (free(p)) out[i] = p;
  }
  return out;
}

// Candles with the latest price in the newest one, or in a new one when its
// time is over. A price ten times off is another pool's or a broken one.
export function withPrice(rows, px, seconds, now = Date.now()) {
  if (!(px > 0)) return rows;
  const time = Math.floor(now / 1000 / seconds) * seconds;
  const last = rows.at(-1);
  // No candles read yet: the chart starts from the live price.
  if (!last)
    return [{ time, open: px, high: px, low: px, close: px, volume: 0 }];
  if (px > last.close * 10 || px < last.close / 10) return rows;
  if (time > last.time)
    return [
      ...rows,
      {
        time,
        open: last.close,
        high: Math.max(last.close, px),
        low: Math.min(last.close, px),
        close: px,
        volume: 0,
      },
    ];
  return [
    ...rows.slice(0, -1),
    {
      ...last,
      high: Math.max(last.high, px),
      low: Math.min(last.low, px),
      close: px,
    },
  ];
}

// A second with one trade has no height and is hardly seen. Drawn from the price
// before it, the candle shows the move it made.
export const joined = (rows) =>
  rows.map((r, i) =>
    i && r.high === r.low
      ? {
          ...r,
          open: rows[i - 1].close,
          high: Math.max(r.high, rows[i - 1].close),
          low: Math.min(r.low, rows[i - 1].close),
        }
      : r,
  );

let x = null; // what main.js hands over
let isOpen = false;
let big = -1; // the place shown large, or -1
let n = MAX;
let places = []; // { el, pin, tf, p, rows, chart, ... }
let priceAt = 0;
let readAt = 0;
let turn = 0;
const $ = (id) => document.getElementById(id);

const visible = () => places.filter((_, i) => (big < 0 ? i < n : i === big));
const save = () =>
  x.store.set(KEY, {
    n,
    source: x.source(),
    places: places.map((s) => ({ tf: s.tf, pin: s.pin })),
  });
// What a chosen coin needs to be found again after a reload.
const slim = (p) => ({
  pool: p.pool,
  side: p.side,
  sim: !!p.sim,
  token: { address: p.token.address, symbol: p.token.symbol },
});

function build() {
  $("sv-grid").innerHTML = Array.from(
    { length: MAX },
    (_, i) => `<article class="sv-pane" data-sv="${i}">
      <header>
        <select class="sv-coin" aria-label="Coin on chart ${i + 1}"></select>
        <b class="sv-px"></b><span class="sv-pnl"></span>
        <select class="sv-tf" aria-label="Timeframe of chart ${i + 1}">${Object.keys(
          SECONDS,
        )
          .map((t) => `<option>${t}</option>`)
          .join("")}</select>
        <button type="button" class="btn small-btn sv-terminal" title="Open this coin on the terminal's main chart, with the order box and trade cards. Auto then stays on it like on any coin you pick.">Open in terminal</button>
        <button type="button" class="btn small-btn sv-pop"></button>
      </header>
      <p class="sv-read"></p>
      <div class="sv-chart" title="Double-click to make this chart large"></div>
      <p class="sv-note" role="status"></p>
    </article>`,
  ).join("");
  places = [...$("sv-grid").children].map((el) => ({ el }));
}

function restore() {
  const saved = x.store.get(KEY, null);
  n = [1, 2, 3, 4].includes(saved?.n) ? saved.n : MAX;
  places.forEach((s, i) => {
    const had = saved?.places?.[i];
    s.tf = had?.tf in SECONDS ? had.tf : x.tf();
    s.pin = null;
    s.p = null;
    s.rows = [];
    // Coins chosen on another chain, or in a simulator run that is over.
    if (had?.pin?.pool && saved.source === x.source() && x.known(had.pin))
      s.pin = had.pin;
    s.el.querySelector(".sv-tf").value = s.tf;
  });
}

function makeChart(s) {
  const t = x.theme();
  s.chart = window.LightweightCharts.createChart(
    s.el.querySelector(".sv-chart"),
    {
      autoSize: true,
      layout: {
        attributionLogo: false, // the credit is in the page footer
        background: { color: t.bg },
        textColor: t.text,
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 12,
      },
      grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
      rightPriceScale: { borderColor: t.border },
      timeScale: { borderColor: t.border, timeVisible: true, rightOffset: 4 },
      crosshair: { mode: 0 },
    },
  );
  s.candles = s.chart.addCandlestickSeries({
    upColor: "#2dd4bf",
    downColor: "#f2545b",
    borderVisible: x.light(),
    wickUpColor: "#2dd4bf",
    wickDownColor: "#f2545b",
    // Your buy price stays on the chart, unless that would squash the candles.
    autoscaleInfoProvider: (orig) => {
      const o = orig();
      if (!o?.priceRange || !s.entry) return o;
      const { minValue: lo, maxValue: hi } = o.priceRange;
      const room = (hi - lo) * 1.5;
      if (s.entry < lo - room || s.entry > hi + room) return o;
      return {
        ...o,
        priceRange: {
          minValue: Math.min(lo, s.entry),
          maxValue: Math.max(hi, s.entry),
        },
      };
    },
    priceFormat: {
      type: "custom",
      minMove: 1e-12,
      formatter: (v) => (v < 0 ? "" : fmtPrice(v).replace("$", "")),
    },
  });
  s.line = null;
  const over = (color, lineWidth, lineStyle = 0) =>
    s.chart.addLineSeries({
      color,
      lineWidth,
      lineStyle,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      autoscaleInfoProvider: () => null,
      priceFormat: s.candles.options().priceFormat,
    });
  s.ind = {
    vol: s.chart.addHistogramSeries({
      priceScaleId: "vol",
      priceFormat: { type: "volume" },
      priceLineVisible: false,
      lastValueVisible: false,
    }),
    vwap: over("#f5c04a", 1),
    e34: over("#2dd4bf", 1),
    e89: over("#a78bfa", 1),
    up: over("#60a5fa", 1, 2),
    dn: over("#60a5fa", 1, 2),
  };
  s.chart
    .priceScale("vol")
    .applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
}

// 📊 The indicators of one chart and what they read on its newest candle.
// Pure: rows are { time, open, high, low, close, volume }, oldest first.
export function readings(rows, { show = {}, sigOpts = {}, primeCfg } = {}) {
  const n = rows.length;
  const at = (arr) => rows.map((r, i) => ({ time: r.time, value: arr[i] }));
  const out = { vol: [], vwap: [], e34: [], e89: [], up: [], dn: [], marks: [] };
  const read = [];
  if (!n) return { ...out, read };
  if (show.volume !== false)
    out.vol = rows.map((r) => ({
      time: r.time,
      value: Number(r.volume) || 0,
      color: r.close >= r.open ? "rgba(45,212,191,.35)" : "rgba(242,84,91,.35)",
    }));
  const S = scalpi(rows);
  const closes = rows.map((r) => r.close);
  if (show.ema !== false && n >= 2) {
    const e34 = S?.e34 || emaSeries(closes, 34);
    const e89 = S?.e89 || emaSeries(closes, 89);
    // Green while price is over a rising line, red otherwise, as on the main chart.
    const paint = (arr, up, down) =>
      rows.map((r, i) => ({
        time: r.time,
        value: arr[i],
        color: i > 0 && r.close > arr[i] && arr[i] >= arr[i - 1] ? up : down,
      }));
    out.e34 = paint(e34, "#22e39a", "#ff5470");
    out.e89 = paint(e89, "#16a34a", "#b91c1c");
    read.push(`〰 EMA ${e34[n - 1] >= e89[n - 1] ? "34>89" : "34<89"}`);
  }
  if (S && show.vwap) {
    out.vwap = at(S.vwap);
    read.push(
      `⚡ ${S.now.side === "wait" ? "wait" : S.now.side} ${Math.max(S.now.long, S.now.short)}/4`,
    );
    for (const g of S.signals.slice(-6))
      out.marks.push({
        time: g.time,
        position: g.side === "buy" ? "belowBar" : "aboveBar",
        shape: g.side === "buy" ? "arrowUp" : "arrowDown",
        color: g.side === "buy" ? "#16c784" : "#f2545b",
        text: "⚡",
      });
  }
  if (n >= 40) {
    const P = primeRead(rows, primeCfg);
    const last = P[n - 1];
    if (last?.up) {
      const band = P.map((q, i) => [rows[i].time, q]).filter(([, q]) => q.up);
      out.up = band.map(([time, q]) => ({ time, value: q.up }));
      out.dn = band.map(([time, q]) => ({ time, value: q.dn }));
      read.push(
        `🔱 ${last.out > 0 ? "over the band" : last.out < 0 ? "under the band" : "inside the band"}`,
      );
    }
  } else read.push(`🔱 band ${n}/40 candles`);
  const setups = detect(rows, sigOpts);
  for (const u of setups.slice(-6))
    if (u.signal)
      out.marks.push({
        time: u.signal.time,
        position: "belowBar",
        shape: "circle",
        color: "#2dd4bf",
        text: "🐦",
      });
  const u = setups.at(-1);
  read.push(
    !u
      ? "🐦 no push yet"
      : u.status === "building"
        ? "🐦 push building"
        : u.status === "waiting"
          ? "🐦 waiting for the pullback"
          : u.status === "signal"
            ? "🐦 dart in the zone"
            : "🐦 setup cancelled",
  );
  out.marks.sort((a, b) => a.time - b.time);
  return { ...out, read };
}

// A new coin or timeframe starts empty, so no candle of the last one stays.
function clear(s) {
  s.rows = [];
  s.trades = new Map();
  s.err = "";
  s.asked = 0;
  s.loaded = false; // its past candles were read, not only live prices
  s.sec = SECONDS[s.tf];
  s.fit = true;
  s.seq = (s.seq || 0) + 1;
  s.indKey = "";
}

const NAME = (p) => p.token.symbol || "?";
function paintCoins() {
  const got = x.coins();
  // 🏆 Ranked coins: only the top ones a chart can show have to be there.
  const must = got.top ? got.must.slice(0, n) : got.must;
  const rest = got.top ? [...got.must.slice(n), ...got.rest] : got.rest;
  const all = [...must, ...rest];
  // The live lists change every few seconds. A coin on a chart stays there
  // until its place is needed, also when it drops off its list.
  for (const s of places)
    if (s.p && x.known(s.p) && !all.some((p) => p.pool === s.p.pool))
      all.push(s.p);
  const by = new Map(all.map((p) => [p.pool, p]));
  for (const s of places)
    if (s.pin) by.set(s.pin.pool, by.get(s.pin.pool) || s.pin);
  const next = fillPlaces({
    n,
    pins: places.slice(0, n).map((s) => s.pin?.pool || ""),
    shown: places.map((s) => s.p?.pool || ""),
    must: must.map((p) => p.pool),
    rest: all.slice(must.length).map((p) => p.pool),
  });
  places.forEach((s, i) => {
    if (i >= n) return;
    // The large chart keeps its coin until he goes back.
    const p = i === big && s.p ? s.p : by.get(next[i]) || null;
    if (s.p?.pool !== p?.pool) {
      s.p = p;
      clear(s);
    }
    const sel = s.el.querySelector(".sv-coin");
    if (document.activeElement === sel) return; // its list may be open
    const auto = s.pin
      ? "↺ Automatic"
      : `${p ? NAME(p) : "No coin"} · automatic`;
    const opts = [...by.values()].slice(0, 60);
    const html =
      `<option value="">${esc(auto)}</option>` +
      opts
        .map((q) => `<option value="${esc(q.pool)}">${esc(NAME(q))}</option>`)
        .join("");
    if (s.html !== html) sel.innerHTML = s.html = html;
    sel.value = s.pin?.pool || "";
  });
}

// The indicators are worked out again only when the candles change.
function paintInd(s, rows) {
  const key = `${rows.length}|${rows.at(-1)?.time}|${rows.at(-1)?.close}|${x.showKey?.() || ""}`;
  if (s.indKey === key) return;
  s.indKey = key;
  const R = readings(joined(rows), {
    show: x.show?.() || {},
    sigOpts: x.sigOpts?.() || {},
    primeCfg: x.primeCfg?.(),
  });
  for (const k of ["vol", "vwap", "e34", "e89", "up", "dn"])
    s.ind[k].setData(R[k]);
  s.candles.setMarkers(R.marks);
  const pick = s.p && x.pick?.(s.p);
  const head = pick
    ? [`🏆 #${pick.rank} · ${pick.score.toFixed(1)}`, pick.code ? `🧭 ${pick.code}` : ""]
    : [];
  s.el.querySelector(".sv-read").textContent = s.p
    ? [...head, ...R.read].filter(Boolean).join(" · ")
    : "";
}

function draw(s) {
  if (!s.chart) makeChart(s);
  const { p, rows } = s;
  const trade = p && x.trade(p);
  const entry = trade?.entry > 0 ? trade.entry : null;
  const colors = rows.length ? x.colors(rows) : null;
  s.candles.setData(
    joined(rows).map(({ time, open, high, low, close }, i) => ({
      time,
      open,
      high,
      low,
      close,
      ...(colors ? colors[i] : {}),
    })),
  );
  paintInd(s, rows);
  s.chart.timeScale().applyOptions({ secondsVisible: s.sec < 60 });
  if (s.fit && rows.length) {
    s.fit = false;
    // The newest 90 candles, or every one since your buy if that is more.
    const buy = trade ? rows.findIndex((r) => r.time >= trade.since) : -1;
    const from = Math.min(rows.length - 90, buy < 0 ? Infinity : buy - 5);
    s.chart.priceScale("right").applyOptions({ autoScale: true });
    s.chart.timeScale().setVisibleLogicalRange({
      from: Math.max(0, from) - 2,
      to: rows.length + 4,
    });
  }
  const px = rows.at(-1)?.close;
  if (s.line && s.entry !== entry) {
    s.candles.removePriceLine(s.line);
    s.line = null;
  }
  if (entry && !s.line)
    s.line = s.candles.createPriceLine({
      price: entry,
      color: "#f5c04a",
      lineWidth: 1,
      lineStyle: 2,
      title: "YOU BUY",
    });
  s.entry = entry;
  s.el.classList.toggle("held", !!trade);
  s.el.querySelector(".sv-px").textContent = px ? fmtPrice(px) : "";
  const pnl = s.el.querySelector(".sv-pnl");
  const pct = entry && px ? (px / entry - 1) * 100 : null;
  pnl.textContent =
    pct === null
      ? trade
        ? "In trade"
        : ""
      : `In trade ${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`;
  pnl.title =
    pct === null ? "" : "Price now against your buy price, before fees";
  pnl.className = `sv-pnl ${pct === null ? "" : pct >= 0 ? "up" : "down"}`;
  s.el.querySelector(".sv-note").textContent = !p
    ? "No coin for this chart yet. Coins from the open list show here."
    : s.loaded
      ? s.sec !== SECONDS[s.tf]
        ? `Few live trades so far: ${s.sec / 60}m candles until the ${s.tf} chart fills`
        : ""
      : [
          rows.length ? "Live price only so far." : "",
          s.err || "Loading past candles…",
        ].join(" ");
}

// Reads one place's candles. A late answer for a coin or timeframe that is no
// longer there is dropped.
async function read(s, first = false) {
  const { p, tf, seq } = s;
  if (!p) return;
  const same = () => isOpen && s.seq === seq;
  s.asked = Date.now();
  try {
    const got = await x.rows(p, tf, { first, keep: same, trades: s.trades });
    if (!same()) return;
    s.err = "";
    if (got.rows.length) {
      if (!s.loaded) s.fit = true;
      s.loaded = true;
      s.rows = got.rows;
      s.sec = got.seconds;
    }
  } catch (err) {
    if (!same()) return;
    s.err = `${err.message}. Trying again…`;
  }
  draw(s);
}

async function prices(now) {
  priceAt = now;
  const list = visible().filter((s) => s.p);
  if (!list.length) return;
  const got = await x
    .prices([...new Set(list.map((s) => s.p.token.address))])
    .catch(() => null);
  if (!got || !isOpen) return;
  for (const s of list) {
    const px = s.p && got[s.p.token.address];
    if (!(px > 0)) continue;
    s.rows = withPrice(s.rows, px, s.sec);
    draw(s);
  }
}

function tick() {
  if (!isOpen || document.hidden) return;
  paintCoins();
  paintHead();
  const now = Date.now();
  const list = visible();
  if (x.isSim()) {
    for (const s of list) read(s);
    return;
  }
  const waiting = list.find((s) => s.p && !s.asked);
  if (waiting) {
    readAt = now;
    read(waiting, true);
  } else if (now - readAt >= READ_MS) {
    readAt = now;
    // The one read longest ago; every second turn is for charts still
    // waiting for their first candles.
    const live = list.filter((s) => s.p).sort((a, b) => a.asked - b.asked);
    const s = (turn++ % 2 && live.find((q) => !q.loaded)) || live[0];
    if (s) read(s, !s.loaded);
  }
  if (now - priceAt >= PRICE_MS) prices(now);
  for (const s of list) if (!s.p || !s.rows.length) draw(s);
}

function paintHead() {
  $("sv-auto").textContent = x.status();
  for (const b of document.querySelectorAll("[data-svn]")) {
    const on = Number(b.dataset.svn) === n;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
}

function layout() {
  const grid = $("sv-grid");
  grid.dataset.n = big < 0 ? n : 1;
  grid.classList.toggle("one", big >= 0);
  places.forEach((s, i) => {
    s.el.hidden = big < 0 ? i >= n : i !== big;
    const pop = s.el.querySelector(".sv-pop");
    pop.hidden = big < 0 && n === 1;
    pop.textContent = big < 0 ? "⛶ Pop up" : `▦ Back to ${n} charts`;
    pop.title =
      big < 0
        ? "Show only this chart, large"
        : "Back to the split view (Esc does the same)";
    s.fit = true;
  });
  paintHead();
  // The charts size themselves first.
  requestAnimationFrame(() => isOpen && visible().forEach(draw));
}

function pop(i) {
  if (n === 1 && big < 0) return;
  big = big < 0 ? i : -1;
  layout();
  tick();
}

export function show(on) {
  if (on === isOpen) return;
  isOpen = on;
  big = -1;
  $("sv").hidden = !on;
  document.documentElement.classList.toggle("sv-on", on);
  for (const b of document.querySelectorAll("[data-split]"))
    b.setAttribute("aria-pressed", String(on));
  if (on) {
    restore();
    places.forEach(clear);
    paintCoins();
    layout();
    tick();
    $("sv-close").focus();
  } else
    for (const s of places) {
      s.chart?.remove();
      s.chart = s.candles = s.line = s.ind = null;
      s.seq++;
    }
}

export function init(ctx) {
  x = ctx;
  build();
  for (const b of document.querySelectorAll("[data-split]"))
    b.addEventListener("click", () => show(!isOpen));
  $("sv-close").addEventListener("click", () => show(false));
  $("sv-n").addEventListener("click", (e) => {
    const k = Number(e.target.closest("[data-svn]")?.dataset.svn);
    if (!k) return;
    n = k;
    big = -1;
    save();
    paintCoins();
    layout();
    tick();
  });
  const at = (e) => Number(e.target.closest("[data-sv]")?.dataset.sv ?? -1);
  const grid = $("sv-grid");
  grid.addEventListener("click", (e) => {
    const i = at(e);
    if (i < 0) return;
    if (e.target.closest(".sv-pop")) return pop(i);
    if (e.target.closest(".sv-terminal") && places[i].p) {
      const { p } = places[i];
      show(false);
      x.openCoin(p);
    }
  });
  grid.addEventListener("dblclick", (e) => {
    if (e.target.closest(".sv-chart")) pop(at(e));
  });
  grid.addEventListener("change", (e) => {
    const s = places[at(e)];
    if (!s) return;
    if (e.target.matches(".sv-tf")) {
      s.tf = e.target.value;
      clear(s);
    } else {
      const { must, rest } = x.coins();
      const p = [...must, ...rest].find((q) => q.pool === e.target.value);
      if (e.target.value && !p) return;
      s.pin = p ? slim(p) : null;
      if (p && s.p?.pool !== p.pool) {
        s.p = p;
        clear(s);
      }
      s.html = "";
    }
    e.target.blur();
    save();
    draw(s);
    tick();
  });
  // While the split view is open the page underneath gets no letter keys: they
  // would act on a chart that can't be seen. ⛔ Shift+K, ❄️ Shift+F and
  // 🔕 Shift+N still work.
  window.addEventListener(
    "keydown",
    (e) => {
      if (!isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) return;
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        return big >= 0 ? pop(big) : show(false);
      }
      if (e.key.length === 1 && !(e.shiftKey && /[kfn]/i.test(e.key)))
        e.stopImmediatePropagation();
    },
    true,
  );
  setInterval(tick, SIM_MS);
}

export const view = () => ({
  open: isOpen,
  n,
  big,
  places: places.slice(0, n).map((s) => ({
    pool: s.p?.pool || "",
    symbol: s.p ? NAME(s.p) : "",
    pinned: !!s.pin,
    tf: s.tf,
    rows: s.rows?.length || 0,
    last: s.rows?.at(-1)?.close ?? null,
    err: s.err || "",
  })),
});
