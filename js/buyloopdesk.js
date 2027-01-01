// 🟢 Buy practice: the screen. Opens over the terminal like the forex
// desk does, with its own made-up coins and its own practice money. It never touches
// the practice books, Auto or a wallet. When a round ends the next one starts,
// until Stop. The engine is buyloop.js, the round timer looptimer.js.
import {
  ACCOUNTS,
  BOT_FEE,
  COINS,
  LEAD,
  NETWORK_USD,
  POOL_FEE,
  RULES,
  SYMBOLS,
  Round,
  EMA_LENS,
  ingredients,
  replay,
} from "./buyloop.js?v=a617e5d9";
import { fmtPrice, fmtUsdFull } from "./format.js?v=a617e5d9";
import { LENGTHS_MIN, LoopTimer, clock } from "./looptimer.js?v=a617e5d9";
import {
  CENTER_MARGINS,
  centerOnPrice,
  fitSpan,
  viewWithRoom,
} from "./pricecenter.js?v=a617e5d9";
import {
  GREEN,
  RED,
  momentumSeries,
  shadeColors,
  shadeLevel,
} from "./shades.js?v=a617e5d9";
import { emaSeries } from "./scalpi.js?v=a617e5d9";
import { sounds } from "./sound.js?v=a617e5d9";
import { countWaves } from "./wavecount.js?v=a617e5d9";

const KEY = "pwe.buyLoop"; // the $300 account; the others add their name
const ACCOUNT = "pwe.buyLoop.account"; // the account on screen
const WAVES = "pwe.buyLoop.waves"; // 🌊 Elliott numbers shown on the chart
const WM = "pwe.buyLoop.wm"; // where the coin name was dragged to
const RULE = "pwe.buyLoop.rule"; // the buy and sell rule picked
// 📈 the EMA cross is his newest (2026-12-29) and the default; the two before it
// can still be picked. `wait`: what a buy waits for.
const RULE_NAMES = {
  ema: { name: "📈 EMA 34 + 89 cross", wait: "EMA cross" },
  white: { name: "🟢⚪ Buy green, sell white", wait: "green candle" },
  turn: { name: "↗ Buy the turn up from a dip", wait: "turn up" },
};
const EMA_COLORS = ["#2dd4bf", "#f5c04a"]; // the 34 and the 89
const TF = "pwe.buyLoop.tf"; // candle size on the chart
// The main chart's timeframes (Eugenius, 2026-12-28: "add seconds of time
// also", "the main chart is sample"). One is offered when a round has room for
// three of its candles, so the longest hour ends at 15m.
const TFS = {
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
const HASH = "#buy-practice"; // opens this screen
const CHECK_MS = 3 * 60_000; // how often to look for a new version
const KEEP = 30; // finished rounds listed
const AFTER_CLOSE = 30; // candles a closed trade stays in full view
const DWELL_MS = 10_000; // the chart stays this long before it follows a buy
const $ = (id) => document.getElementById(id);
let x = null; // ctx from main.js
let isOpen = false;
let account = "small";
let timer = new LoopTimer();
let past = []; // finished rounds, newest first
let round = null;
let fresh = false; // never started on this browser
let sel = SYMBOLS[0];
let pinned = false;
let movedAt = 0;
let savedAt = 0; // the second of the round last saved
let chart = null;
let series = null;
let waveLine = null;
let emaLines = [];
let stopLine = null; // 📈 its stop loss or trailing stop
let buyLine = null; // 🟢 YOUR BUY, as on the main chart
let waves = true;
let rule = "ema";
let tf = "5s";
let wmSpot = null; // share of the chart, { x, y }; null = the middle
let drawn = ""; // the chart that was fitted when it opened
let currentPx = null; // the newest candle's price, the middle of the chart
let tradeBuy = -1; // the candle that trade was bought on
let tradeView = false; // the chart shows a trade, from its buy to now
let moved = 0; // when you last zoomed or dragged this chart
let fitKey = "";

const newSeed = () => (Math.random() * 2 ** 31) | 0;
const signed = (v) => `${v < 0 ? "−" : "+"}${fmtUsdFull(Math.abs(v))}`;
const tone = (v) => (v > 0 ? "up" : v < 0 ? "down" : "flat");
const winPct = (r) => (r.closed ? Math.round((r.wins / r.closed) * 100) : 0);

// ---------- saving and running ----------
const keyOf = (id) => (id === "small" ? KEY : `${KEY}.${id}`);
const money = () => ACCOUNTS[account];
function save() {
  savedAt = round.t;
  x.store.set(keyOf(account), {
    timer,
    seed: round.seed,
    offers: round.offers,
    colorLog: round.colorLog,
    past,
  });
}
function load() {
  const s = x.store.get(keyOf(account), null);
  if (!s || !Number.isFinite(s.seed) || !s.offers?.[0]?.[1]?.length) {
    fresh = true;
    past = [];
    timer = new LoopTimer();
    round = new Round(newSeed(), timer.lengthS, SYMBOLS, money());
    syncColors();
    return;
  }
  past = Array.isArray(s.past) ? s.past.slice(0, KEEP) : [];
  timer = new LoopTimer(s.timer);
  round = replay(
    s.seed,
    timer.elapsed,
    timer.lengthS,
    s.offers,
    money(),
    s.colorLog,
  );
  syncColors();
}
// 💼 One account is practised at a time. The other one's round waits where it
// is and goes on when it is picked again.
function setAccount(id) {
  if (!ACCOUNTS[id] || id === account) return;
  save();
  account = id;
  x.store.set(ACCOUNT, id);
  fresh = false;
  load();
  if (!round.offered.includes(sel)) pick(round.offered[0]);
  pinned = false;
  drawn = "";
  paintMoney();
  // Its first time it starts by itself, like the screen does.
  if (fresh) setOn(true);
  fresh = false;
  save();
  paint();
}
function paintMoney() {
  const { start, trade } = money();
  $("bl-trade").textContent = `$${trade}`;
  $("bl-money").textContent = `$${start.toLocaleString("en-US")}`;
  $("bl-fits").textContent =
    `The money covers about ${start / trade} buys at once; a coin it can't cover waits until one is sold.`;
  // Fees both ways, and the buy's own push on a pool of about $70,000.
  const pair = (BOT_FEE + POOL_FEE) * 200 + (trade / 35_000) * 100;
  $("bl-pair").textContent = `${Math.round(pair)}%`;
  for (const b of $("bl-account").children)
    b.setAttribute("aria-pressed", String(b.dataset.blaccount === account));
}
// The EMA cross and green and white read the candles on the chart.
function syncColors() {
  const want = rule === "turn" ? 0 : barS();
  const how = rule === "ema" ? "ema" : "white";
  if (round.colors !== want || round.rule !== how) round.setColors(want, how);
}
function tick() {
  if (!timer.on) return;
  let bought = null;
  let news = false;
  timer.tick({
    second() {
      for (const e of round.step()) {
        news = true;
        if (e.type === "buy") bought = e.trade;
      }
    },
    end(n) {
      // Cut short by a shorter length: sell what is still open.
      if (round.open.size) {
        round.lengthS = round.t + 1;
        round.step();
      }
      const s = round.summary();
      const coins = round.offered.length;
      past = [{ n, minutes: timer.minutes, coins, ...s }, ...past].slice(
        0,
        KEEP,
      );
      x.toast(
        `🟢 Buy practice round ${n} done: ${s.buys} buys, ${signed(s.pnl)} made-up money, ${fmtUsdFull(s.equity)} at the end. Round ${n + 1} starts now.`,
        "soft",
      );
    },
    begin() {
      round = new Round(newSeed(), timer.lengthS, round.offered, money());
      syncColors();
      news = true;
    },
  });
  if (bought && isOpen) {
    sounds.fire();
    if (!pinned && Date.now() - movedAt > DWELL_MS) pick(bought.symbol);
  }
  // Also every 5 seconds, counted from the last save: a slow tab skips some.
  if (news || round.t - savedAt >= 5) save();
  paint();
}
function setOn(v) {
  if (v) timer.start();
  else timer.stop();
  save();
  paint();
}
// 🧹 Reset (Eugenius, 2026-12-29: "Reset button. On the buy practice screen"):
// the account on screen starts over at round 1 with its full money; length and
// coins stay. Its old rounds are kept once in this browser as a backup.
function reset() {
  save();
  x.store.set(`${keyOf(account)}.backup`, {
    at: new Date().toISOString(),
    ...x.store.get(keyOf(account), null),
  });
  const n = past.length;
  const { on, minutes } = timer;
  past = [];
  timer = new LoopTimer({ on, minutes });
  round = new Round(newSeed(), timer.lengthS, round.offered, money());
  syncColors();
  drawn = "";
  save();
  paint();
  x.toast(
    `🧹 Buy practice reset: round 1, ${fmtUsdFull(money().start)}. ${n} finished rounds cleared, a backup stays in this browser.`,
    "soft",
  );
}
// Two presses, so a stray one doesn't wipe the rounds.
function bindReset() {
  const b = $("bl-reset");
  const label = b.textContent;
  let armed = 0;
  const calm = () => {
    clearTimeout(armed);
    armed = 0;
    b.textContent = label;
    b.classList.remove("confirm");
  };
  b.addEventListener("click", () => {
    if (armed) {
      calm();
      return reset();
    }
    b.textContent = "Press again to reset";
    b.classList.add("confirm");
    armed = setTimeout(calm, 4000);
  });
  // Another account on screen: the second press must not clear that one.
  $("bl-account").addEventListener("click", calm);
}
function setMinutes(m) {
  timer.setMinutes(m);
  round.lengthS = timer.lengthS;
  syncColors();
  save();
  paint();
}
function setOffered(symbols) {
  if (!symbols.length) return x.toast("🟢 Offer at least one coin", "soft");
  round.offer(symbols);
  if (!round.offered.includes(sel)) pick(round.offered[0]);
  save();
  paint();
}
// Another number of coins: keeps the ones picked, then adds from the top of
// the list or drops from the bottom.
function setCount(k) {
  const have = round.offered.slice(0, k);
  const more = SYMBOLS.filter((q) => !have.includes(q));
  setOffered([...have, ...more.slice(0, k - have.length)]);
}

// ---------- chart ----------
function ensureChart() {
  if (chart) return;
  chart = window.LightweightCharts.createChart($("bl-chart"), {
    autoSize: true,
    layout: {
      // No logo on the chart: the footer in index.html carries the library's
      // required credit and link instead. Keep one or the other.
      attributionLogo: false,
      background: { color: "#0b1414" },
      textColor: "#9fb8b4",
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 13,
    },
    grid: { vertLines: { color: "#132322" }, horzLines: { color: "#132322" } },
    rightPriceScale: { borderColor: "#1d3331" },
    localization: { timeFormatter: (t) => clock(t - 3600) },
    timeScale: {
      borderColor: "#1d3331",
      rightOffset: 10,
      tickMarkFormatter: (t) => (t < 3600 ? "" : clock(t - 3600)),
    },
    crosshair: { mode: 0 },
  });
  series = chart.addCandlestickSeries({
    upColor: "#2dd4bf",
    downColor: "#f2545b",
    borderVisible: false,
    wickUpColor: "#2dd4bf",
    wickDownColor: "#f2545b",
    priceFormat: {
      type: "custom",
      minMove: 1e-9,
      formatter: (v) => (v < 0 ? "" : fmtPrice(v)),
    },
    autoscaleInfoProvider: (orig) =>
      tradeView ? orig() : centerOnPrice(orig(), currentPx),
  });
  const el = $("bl-chart");
  el.addEventListener("dblclick", () => {
    moved = 0;
    fitKey = "";
    paintChart();
  });
  el.addEventListener("wheel", () => (moved = Date.now()), { passive: true });
  el.addEventListener("pointermove", (e) => {
    if (e.buttons & 1) moved = Date.now();
  });
  emaLines = EMA_COLORS.map((color, k) =>
    chart.addLineSeries({
      color,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      autoscaleInfoProvider: () => null,
    }),
  );
  // Same blue as the wave numbers on the terminal's main chart.
  waveLine = chart.addLineSeries({
    color: "#60a5fa",
    lineWidth: 2,
    lineStyle: 2,
    priceLineVisible: false,
    lastValueVisible: false,
    crosshairMarkerVisible: false,
    autoscaleInfoProvider: () => null,
  });
}
// The chart library wants times above zero, so round time is shifted an hour.
const at = (s) => Math.floor(s / barS()) * barS() + 3600;
const fits = (k) => TFS[k] * 3 <= timer.lengthS;
// The size picked, or the longest that fits a shorter round.
const shownTf = () => (fits(tf) ? tf : Object.keys(TFS).filter(fits).at(-1));
const barS = () => TFS[shownTf()];
function paintChart() {
  const id = `${timer.round}:${sel}:${shownTf()}`;
  const rows = round
    .bars(sel, barS())
    .map((r) => ({ ...r, time: r.time + 3600 }));
  // The main chart's shades: an up candle starts white and turns green.
  const shades = shadeColors(rows);
  currentPx = rows.at(-1)?.close ?? null;
  series.setData(rows.map((r, i) => ({ ...r, ...shades[i] })));
  const closes = rows.map((r) => r.close);
  emaLines.forEach((line, k) => {
    const ema = rule === "ema" ? emaSeries(closes, EMA_LENS[k]) : [];
    line.setData(ema.map((value, i) => ({ time: rows[i].time, value })));
  });
  paintBuyLine(round.open.get(sel), rows.at(-1)?.close);
  paintName(rows, round.open.has(sel));
  const marks = [];
  const bought = round.buys.filter((q) => q.symbol === sel);
  // The EMA cross says BUY AGAIN when it is back in a coin after a pullback.
  const again = new Set(
    bought.filter((b) => rule === "ema" && b.again).map((b) => at(b.at)),
  );
  // One arrow a candle, however often a long candle was traded.
  const buyAt = new Set(bought.map((b) => at(b.at)));
  const said = spaced([...buyAt], again.size ? AGAIN_PX : BUY_PX);
  for (const time of buyAt)
    marks.push({
      time,
      position: "belowBar",
      shape: "arrowUp",
      color: "#22c55e",
      text: !said.has(time) ? "" : again.has(time) ? "BUY AGAIN" : "BUY",
    });
  // Eugenius, 2026-12-29: "when closing on the buy show closed signal", then
  // "add buy and close text".
  const closedAt = new Map();
  for (const b of bought.filter((q) => q.exit))
    closedAt.set(at(b.exitAt), (closedAt.get(at(b.exitAt)) || 0) + b.pnl);
  const shut = spaced([...closedAt.keys()], CLOSE_PX);
  for (const [time, pnl] of closedAt)
    marks.push({
      time,
      position: "aboveBar",
      shape: "arrowDown",
      color: pnl > 0 ? "#2dd4bf" : "#f5c04a",
      text: shut.has(time) ? `CLOSE ${signed(pnl)}` : "",
    });
  const count = waves ? countWaves(rows) : [];
  waveLine.setData(count.map((w) => ({ time: w.time, value: w.price })));
  for (const w of count.filter((q) => q.n !== null)) {
    // Beside a BUY, an unseen mark above it moves the wave number one row down.
    if (
      w.low &&
      !said.has(w.time) &&
      [...said].some((t) => near(t, w.time, BUY_PX))
    )
      marks.push({
        time: w.time,
        position: "belowBar",
        shape: "arrowUp",
        color: "transparent",
        text: " ",
      });
    marks.push({
      time: w.time,
      position: w.low ? "belowBar" : "aboveBar",
      shape: "circle",
      color: "#60a5fa",
      text: `(${w.n})`,
    });
  }
  series.setMarkers(marks.sort((a, b) => a.time - b.time));
  if (id !== drawn && rows.length) {
    drawn = id;
    moved = 0;
    fitKey = "";
  }
  if (moved && Date.now() - moved > 10_000) {
    moved = 0;
    fitKey = "";
  }
  if (rows.length && !moved) fitChart(rows);
}
// Both axes scaled on every candle movement. A zoom or drag pauses it for 10
// seconds; a double-click or the next coin starts it again at once. From the buy to now while a trade is open and for a while
// after it closes, so its whole move shows (Eugenius, 2026-12-29: "show the
// coin candles from buy to current"). Otherwise the last 60 candles, with the
// current price in the middle.
function fitChart(rows) {
  const last = rows.length - 1;
  const b = round.buys.findLast((q) => q.symbol === sel);
  const shown =
    b && (!b.exit || (round.t - b.exitAt) / barS() < AFTER_CLOSE)
      ? rows.findIndex((r) => r.time >= at(b.at))
      : -1;
  tradeView = shown >= 0;
  tradeBuy = shown;
  const { from, to } = tradeView
    ? viewWithRoom(
        Math.min(shown, Math.max(0, last - 19)),
        last,
        chart.timeScale().width(),
        70,
        150, // the YOUR BUY label
      )
    : { from: last - 59, to: last + 11 };
  const key = `${from}|${last}|${tradeView}`;
  if (key === fitKey) return;
  fitKey = key;
  chart.priceScale("right").applyOptions({
    autoScale: true,
    // The BUY and CLOSE marks already keep room above and below.
    scaleMargins: tradeView ? { top: 0.05, bottom: 0.05 } : CENTER_MARGINS,
  });
  chart.timeScale().setVisibleLogicalRange({ from, to });
  series.applyOptions({}); // scale again for the new view
}

// Room a word needs on the chart, so two of them don't overlap.
const BUY_PX = 32;
const AGAIN_PX = 84;
const CLOSE_PX = 110;
const near = (a, b, px) =>
  (Math.abs(a - b) / barS()) * chart.timeScale().options().barSpacing < px;
// Which arrows say BUY (Eugenius, 2026-12-28) or CLOSE: all of them, but where
// they are too close to read, the newest of them speaks for the others.
function spaced(times, px) {
  const said = new Set();
  for (const t of [...times].reverse())
    if (![...said].some((q) => near(q, t, px))) said.add(t);
  return said;
}

function paintBuyLine(held, px) {
  for (const line of [buyLine, stopLine])
    if (line) series.removePriceLine(line);
  buyLine = stopLine = null;
  if (!held) return;
  const pct = (px / held.entry - 1) * 100;
  buyLine = series.createPriceLine({
    price: held.entry,
    color: "#22e39a",
    lineWidth: 3,
    lineStyle: 0,
    axisLabelVisible: true,
    // Short, so it fits beside the newest candles and their BUY.
    title: `YOUR BUY ${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
  });
  if (rule !== "ema") return;
  const stop = round.stopOf(sel);
  stopLine = series.createPriceLine({
    price: stop.price,
    color: "#f2545b",
    lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: stop.name,
  });
}

// The coin's name over the candles, as on the main chart: ▲ while it is held,
// the candles' momentum shade, the same opacity setting, and it can be dragged
// (Eugenius, 2026-12-28: "watermark the coin same as main chart").
function paintName(rows, held) {
  const el = $("bl-wm");
  const a = Math.min(100, Math.max(0, x.store.get("pwe.wmOpacity", 50))) / 100;
  el.hidden = !a;
  if (!a) return;
  const m = momentumSeries(rows.slice(-40)).at(-1) || 0;
  const long = held || m >= 0;
  const hex = (long ? GREEN : RED)[shadeLevel(long, m)];
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  el.style.color = `rgba(${rgb.join(", ")}, ${a})`;
  $("bl-wm-name").textContent = `${sel}${held ? " ▲" : ""}`;
  $("bl-wm-on").textContent = timer.on
    ? "● Practice running"
    : "○ Practice off";
  $("bl-wm-on").classList.toggle("on", timer.on);
  placeName();
}
function placeName() {
  const el = $("bl-wm");
  const { clientWidth: w, clientHeight: h } = $("bl-chart-box");
  el.style.fontSize = `${Math.round(0.4875 * Math.min(160, Math.max(48, w / 7)))}px`;
  const left = wmSpot ? wmSpot.x * w : (w - el.offsetWidth) / 2;
  const top = wmSpot ? wmSpot.y * h : (h - el.offsetHeight) / 2;
  // Some of it always stays on the chart to take hold of.
  el.style.left = `${Math.max(0, Math.min(w - 60, left))}px`;
  el.style.top = `${Math.max(0, Math.min(h - 30, top))}px`;
}
function bindName() {
  const el = $("bl-wm");
  const spot = x.store.get(WM, null);
  if (Number.isFinite(spot?.x) && Number.isFinite(spot?.y)) wmSpot = spot;
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const box = $("bl-chart-box").getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const from = { x: e.clientX, y: e.clientY };
    let moved = false;
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 4)
        return;
      moved = true;
      wmSpot = {
        x: (r.left - box.left + ev.clientX - from.x) / box.width,
        y: (r.top - box.top + ev.clientY - from.y) / box.height,
      };
      placeName();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (moved) x.store.set(WM, wmSpot);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  });
  el.addEventListener("dblclick", () => {
    wmSpot = null;
    x.store.set(WM, null);
    placeName();
  });
}

// ---------- painting ----------
function paint() {
  const { on, left, round: n } = timer;
  $("bl-btn-text").textContent = isOpen
    ? "🪙 Memecoins"
    : on
      ? `🟢 Practice ${clock(left)}`
      : "🟢 Buy practice";
  if (!isOpen) return;
  const s = round.summary();
  const { t } = round;
  const reads = COINS.map(([symbol], k) => ({
    symbol,
    coin: round.coins[k],
    now: ingredients(round.coins[k], t, round.colors, round.rule),
    held: round.open.get(symbol),
    offered: round.offered.includes(symbol),
  }));

  $("bl-coins").innerHTML = reads
    .map(({ symbol, now, held, offered }) => {
      const all = now.list.every((q) => q.ok);
      const word = held
        ? `held ${signed(round.worth(held, now.price) - held.usd)}`
        : !offered
          ? "not offered"
          : !round.canPay(symbol)
            ? "needs free money"
            : all
              ? "BUY"
              : "waiting";
      return `<div class="bl-row${offered ? "" : " off"}"><button type="button" class="bl-tick" data-bloffer="${symbol}" aria-pressed="${offered}" aria-label="Offer $${symbol}" title="${offered ? "Offered: click to leave it out" : "Left out: click to offer it"}">${offered ? "✓" : "+"}</button><button type="button" class="bl-coin${symbol === sel ? " active" : ""}${held ? " held" : ""}" data-blcoin="${symbol}" aria-pressed="${symbol === sel}"><b>${symbol === LEAD ? "★ " : ""}$${symbol}</b><span>${fmtPrice(now.price)}</span><i>${now.list.map((q) => `<u class="${q.ok ? "ok" : ""}"></u>`).join("")}</i><em class="${held || (offered && all && round.canPay(symbol)) ? "up" : "muted"}">${word}</em></button></div>`;
    })
    .join("");

  const cur = reads.find((r) => r.symbol === sel);
  $("bl-name").textContent = `$${sel}`;
  $("bl-full").textContent =
    `${cur.coin.name} · market cap $${Math.round(cur.now.cap).toLocaleString("en-US")}`;
  const { list } = cur.now;
  const good = list.filter((q) => q.ok).length;
  const go = good === list.length;
  $("bl-verdict").textContent = !cur.offered
    ? "Not offered in this practice"
    : go && !cur.held && !round.canPay(sel)
      ? `${good} of ${good} positive: waiting for $${round.trade} of free money`
      : go
        ? `✅ ${good} of ${good} positive: BUY`
        : `${good} of ${list.length} positive: waiting for the ${RULE_NAMES[rule].wait}`;
  $("bl-verdict").className =
    `bl-verdict${go && cur.offered && (cur.held || round.canPay(sel)) ? " go" : ""}`;
  $("bl-list").innerHTML = list
    .map(
      (q) =>
        `<div class="${q.ok ? "ok" : ""}"><span>${q.icon} ${q.name}</span><b>${q.ok ? "✅" : "⏳"}</b><small>${x.esc(q.value)}</small></div>`,
    )
    .join("");
  $("bl-waves").textContent = waves
    ? "🌊 Hide Elliott waves"
    : "🌊 Show Elliott waves";
  $("bl-waves").setAttribute("aria-pressed", String(waves));
  $("bl-rule").value = rule;
  $("bl-emas").hidden = $("bl-how-ema").hidden = rule !== "ema";
  $("bl-how-colors").hidden = rule !== "white";
  $("bl-how-turn").hidden = rule !== "turn";
  for (const b of $("bl-tfs").children) {
    b.disabled = !fits(b.dataset.bltf);
    b.title = b.disabled
      ? `A ${timer.minutes} minute round is too short for ${b.dataset.bltf} candles`
      : `${b.dataset.bltf} candles`;
    b.setAttribute("aria-pressed", String(b.dataset.bltf === shownTf()));
  }
  $("bl-count").value = String(round.offered.length);
  for (const b of $("bl-len").children)
    b.setAttribute("aria-pressed", String(+b.dataset.blmin === timer.minutes));
  paintChart();

  $("bl-log").innerHTML =
    [...round.buys]
      .reverse()
      .slice(0, 60)
      .map((b) => {
        const px = b.exit || round.priceOf(b.symbol);
        const pnl = b.exit ? b.pnl : round.worth(b, px) - b.usd;
        return `<tr><td>${clock(b.at)}</td><td><button type="button" class="fxd-link" data-blcoin="${b.symbol}">$${b.symbol}</button></td><td>$${b.usd}</td><td>${fmtPrice(b.entry)}</td><td>${fmtPrice(px)}</td><td class="${tone(pnl)}">${signed(pnl)}</td><td>${b.exit ? `${b.why}, ${clock(b.exitAt)}` : "open"}</td></tr>`;
      })
      .join("") ||
    `<tr><td colspan="7" class="muted">${on ? `Watching for the first ${RULE_NAMES[rule].wait}…` : "Press Start to begin"}</td></tr>`;

  $("bl-log-sum").innerHTML = s.buys
    ? `<tr><td>Total</td><td>${s.buys} buys</td><td>${fmtUsdFull(s.buys * round.trade)}</td><td></td><td></td><td class="${tone(s.pnl)}">${signed(s.pnl)}</td><td>${s.closed} sold, ${s.buys - s.closed} open</td></tr>`
    : "";

  $("bl-clock").textContent = clock(left);
  $("bl-round").textContent = on
    ? `left in round ${n}, then it starts again`
    : `left in round ${n}, stopped`;
  $("bl-bar").style.width = `${(t / timer.lengthS) * 100}%`;
  $("bl-start").textContent = on ? "⏸ Stop" : "▶ Start";
  $("bl-start").setAttribute("aria-pressed", String(on));
  $("bl-follow").textContent = pinned
    ? "Follow the newest buy"
    : "Following the newest buy";
  $("bl-follow").setAttribute("aria-pressed", String(!pinned));
  $("bl-stats").innerHTML = [
    ["Practice money", fmtUsdFull(s.equity)],
    [
      "Free to spend",
      `${fmtUsdFull(round.cash)}${round.canPay(LEAD) ? "" : ", waiting for a sale"}`,
    ],
    ["After fees", `<i class="${tone(s.pnl)}">${signed(s.pnl)}</i>`],
    [
      "Fees paid",
      `$${s.fees.toFixed(2)}, ${((s.fees / money().start) * 100).toFixed(1)}% of the start`,
    ],
    ["Buys", String(s.buys)],
    ["Open now", String(s.buys - s.closed)],
    ["Closed", s.closed ? `${s.closed}, ${winPct(s)}% won` : "none yet"],
  ]
    .map(([k, v]) => `<span>${k}</span><b>${v}</b>`)
    .join("");
  paintTotals();
  $("bl-past").innerHTML =
    past
      .map(
        (r) =>
          `<tr><td>${Number(r.n)}</td><td>${Number(r.minutes)}m</td><td>${Number(r.coins)}</td><td>${Number(r.buys)}</td><td>${winPct(r)}%</td><td class="${tone(r.pnl)}">${signed(Number(r.pnl))}</td></tr>`,
      )
      .join("") || `<tr><td colspan="6" class="muted">None yet</td></tr>`;
}
// 🧾 Eugenius, 2026-12-28: "add totals of trading at the end". The round that
// just ended, until the next one ends, and one line for all of them.
function paintTotals() {
  const r = past[0];
  $("bl-totals").hidden = !r;
  $("bl-sum").innerHTML = "";
  if (!r) return;
  const add = (k) => past.reduce((a, q) => a + (Number(q[k]) || 0), 0);
  const fees = Number(r.fees);
  $("bl-totals-name").textContent = `🧾 Round ${Number(r.n)} totals`;
  $("bl-totals-list").innerHTML = [
    ["Trades", String(Number(r.closed))],
    ["Won", `${Number(r.wins)} (${winPct(r)}%)`],
    ["Lost", String(r.closed - r.wins)],
    // Rounds saved before fees were counted have none to show.
    ["Fees paid", Number.isFinite(fees) ? `$${fees.toFixed(2)}` : "not saved"],
    [
      "Profit or loss after fees",
      `<i class="${tone(r.pnl)}">${signed(Number(r.pnl))}</i>`,
    ],
    ["Ending balance", fmtUsdFull(r.equity)],
  ]
    .map(([k, v]) => `<span>${k}</span><b>${v}</b>`)
    .join("");
  const all = { closed: add("closed"), wins: add("wins"), pnl: add("pnl") };
  $("bl-sum").innerHTML =
    `<tr><td>Total</td><td>${add("minutes")}m</td><td></td><td>${add("buys")}</td><td>${winPct(all)}%</td><td class="${tone(all.pnl)}">${signed(all.pnl)}</td></tr>`;
}
function pick(symbol) {
  sel = symbol;
  movedAt = Date.now();
}

// ---------- 🔄 refresh ----------
// The version of this page, from the ?v= tag the live site puts on main.js.
const versionIn = (html) => html.match(/js\/main\.js\?v=(\w+)/)?.[1] || "";
const mine = versionIn(
  document.querySelector('script[src*="js/main.js"]')?.outerHTML || "",
);
let checkedAt = 0;
async function checkVersion() {
  if (!mine || !isOpen || Date.now() - checkedAt < CHECK_MS) return;
  checkedAt = Date.now();
  try {
    const r = await fetch("./index.html", { cache: "no-store" });
    const live = r.ok ? versionIn(await r.text()) : "";
    if (live) paintRefresh(live !== mine);
  } catch {
    /* offline: asked again later */
  }
}
function paintRefresh(ready) {
  $("bl-refresh").textContent = ready
    ? "🔄 Refresh: new version ready"
    : "🔄 Refresh";
  $("bl-refresh").classList.toggle("ready", ready);
}
// Loads the newest page and comes back here; the round, coins, length and
// results are saved.
function refresh() {
  save();
  history.replaceState(null, "", HASH);
  location.reload();
}

// ---------- open and close ----------
function place() {
  const under = $("fx-bar").getBoundingClientRect();
  const top = document.querySelector(".topbar").getBoundingClientRect();
  $("bl").style.top = `${Math.max(under.bottom, top.bottom)}px`;
}
function show(v) {
  if (v === isOpen) return;
  // One desk at a time.
  if (v && !$("fxd").hidden) $("fxd-btn").click();
  isOpen = v;
  document.body.classList.toggle("bl-on", v);
  $("bl").hidden = !v;
  $("bl-btn").setAttribute("aria-pressed", String(v));
  if (v) {
    window.scrollTo(0, 0);
    ensureChart();
    // The first visit starts by itself; after a Stop it stays stopped.
    if (fresh) setOn(true);
    fresh = false;
  }
  // Closed: a later reload opens the terminal, not this screen.
  if (!v && location.hash === HASH)
    history.replaceState(null, "", location.pathname + location.search);
  paint();
  if (v) place();
}

export function init(ctx) {
  x = ctx;
  const saved = x.store.get(ACCOUNT, "small");
  if (Object.hasOwn(ACCOUNTS, saved)) account = saved;
  const savedRule = x.store.get(RULE, "ema");
  if (Object.hasOwn(RULE_NAMES, savedRule)) rule = savedRule;
  load();
  waves = x.store.get(WAVES, true) !== false;
  $("bl-waves").addEventListener("click", () => {
    waves = !waves;
    x.store.set(WAVES, waves);
    paint();
  });
  const savedTf = x.store.get(TF, "5s");
  if (Object.hasOwn(TFS, savedTf)) tf = savedTf;
  syncColors();
  $("bl-rule").innerHTML = Object.entries(RULE_NAMES)
    .map(([id, r]) => `<option value="${id}">${r.name}</option>`)
    .join("");
  $("bl-rule").addEventListener("change", (e) => {
    rule = e.target.value;
    x.store.set(RULE, rule);
    syncColors();
    save();
    paint();
  });
  $("bl-tfs").innerHTML = Object.keys(TFS)
    .map(
      (k) =>
        `<button type="button" class="btn small-btn" data-bltf="${k}">${k}</button>`,
    )
    .join("");
  $("bl-tfs").addEventListener("click", (e) => {
    const k = e.target.closest("[data-bltf]")?.dataset.bltf;
    if (!k) return;
    tf = k;
    x.store.set(TF, tf);
    syncColors();
    save();
    paint();
  });
  bindName();
  bindReset();
  $("bl-trail").textContent = `${RULES.trailPct}%`;
  $("bl-stop").textContent = `${RULES.stopPct}%`;
  $("bl-fees").textContent =
    `${BOT_FEE * 100}% to the trading bot, ${POOL_FEE * 100}% to the pool and $${NETWORK_USD.toFixed(2)} to the network`;
  $("bl-account").innerHTML = Object.entries(ACCOUNTS)
    .map(
      ([id, a]) =>
        `<button type="button" class="btn small-btn" data-blaccount="${id}">${a.name}</button>`,
    )
    .join("");
  $("bl-account").addEventListener("click", (e) =>
    setAccount(e.target.closest("[data-blaccount]")?.dataset.blaccount),
  );
  paintMoney();
  $("bl-btn").addEventListener("click", () => show(!isOpen));
  $("fxd-btn").addEventListener("click", () => show(false), { capture: true });
  $("bl-len").innerHTML = LENGTHS_MIN.map(
    (m) =>
      `<button type="button" class="btn small-btn" data-blmin="${m}">${m === 60 ? "1 hour" : `${m} min`}</button>`,
  ).join("");
  $("bl-len").addEventListener("click", (e) => {
    const m = e.target.closest("[data-blmin]")?.dataset.blmin;
    if (m) setMinutes(Number(m));
  });
  $("bl-count").innerHTML = SYMBOLS.map(
    (_, i) => `<option>${i + 1}</option>`,
  ).join("");
  $("bl-count").addEventListener("change", (e) =>
    setCount(Number(e.target.value)),
  );
  $("bl-start").addEventListener("click", () => setOn(!timer.on));
  $("bl-follow").addEventListener("click", () => {
    pinned = !pinned;
    const last = round.buys[round.buys.length - 1];
    if (!pinned && last) pick(last.symbol);
    paint();
  });
  // On the press, because the lists are drawn anew every second and a click
  // that straddles a redraw would be lost. Enter and Space still click.
  const choose = (e) => {
    const b = e.target.closest("[data-blcoin], [data-bloffer]");
    if (!b || (e.type === "click" && e.detail)) return;
    const flip = b.dataset.bloffer;
    if (flip) {
      const now = round.offered;
      return setOffered(
        now.includes(flip) ? now.filter((q) => q !== flip) : [...now, flip],
      );
    }
    pinned = true;
    pick(b.dataset.blcoin);
    paint();
  };
  $("bl").addEventListener("pointerdown", choose);
  $("bl").addEventListener("click", choose);
  window.addEventListener("resize", () => isOpen && place());
  // The memecoin shortcuts (Shift+S sells) must not fire from this screen.
  window.addEventListener(
    "keydown",
    (e) => {
      if (!isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") show(false);
      e.stopImmediatePropagation();
    },
    { capture: true },
  );
  paint();
  paintRefresh(false);
  $("bl-refresh").addEventListener("click", refresh);
  setInterval(() => {
    tick();
    void checkVersion();
  }, 1_000);
  if (/[#&]buy-practice\b/.test(location.hash)) show(true);
}
export const view = () => ({
  isOpen,
  account,
  timer,
  round,
  past,
  sel,
  pinned,
  waves,
  // For tests and the console: where the current price sits on the chart.
  fit: () => ({
    vis: chart?.timeScale().getVisibleLogicalRange(),
    trade: tradeView,
    buy: tradeBuy,
    n: series?.data().length || 0,
    ...fitSpan(series, chart, series?.data().length || 0),
    y: currentPx ? series?.priceToCoordinate(currentPx) : null,
    h: chart ? $("bl-chart").clientHeight - chart.timeScale().height() : 0,
  }),
  rule,
  series,
  emaLines,
});
