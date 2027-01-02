// 💱 Forex practice screen: a second desk over the memecoin terminal, which
// keeps running underneath. You pick long or short; nothing here signals,
// trades by itself or touches a wallet. Maths in forex.js, prices in
// forexfeed.js.
import * as fx from "./forex.js?v=e363210a";
import * as feed from "./forexfeed.js?v=e363210a";
import { marketOpen, status } from "./sessions.js?v=e363210a";

const KEY = "pwe.forex.account";
const VIEW = "pwe.forex.view";
const POLL_MS = 4_000;
const IDLE_MS = 15_000; // closed screen with open trades: stops still checked
const DAYS_MS = 10 * 60_000;
const $ = (id) => document.getElementById(id);
let x = null; // ctx from main.js
let isOpen = false;
let acct = fx.newAccount();
let pair = fx.pairOf("EURUSD");
let tf = "15m";
let usd = { USD: 1 };
let before = { USD: 1 };
let beforeAt = 0;
let chart = null;
let series = null;
let lines = [];
let rows = [];
let loading = 0; // newest chart request, so an older answer is dropped
let pollAt = 0;
let polling = false;

const money = (v) =>
  `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
const signed = (v) => (v > 0 ? "+" : "") + money(v);
const tone = (v) => (v > 0 ? "up" : v < 0 ? "down" : "flat");
const px = (p, v) => (v > 0 ? v.toFixed(p.digits) : "–");
const pips = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}`;
const slashed = (p) => `${p.base}/${p.quote}`;
const input = (name) => $("fxd-ticket").elements[name];
const live = () => marketOpen(Date.now());

function load() {
  acct = fx.readAccount(x.store.get(KEY, null));
}
function save(next) {
  acct = next;
  x.store.set(KEY, acct);
}

// ---------- chart ----------
function ensureChart() {
  if (chart) return;
  chart = window.LightweightCharts.createChart($("fxd-chart"), {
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
    timeScale: { borderColor: "#1d3331", timeVisible: true, rightOffset: 8 },
    crosshair: { mode: 0 },
  });
  series = chart.addCandlestickSeries({
    upColor: "#2dd4bf",
    downColor: "#f2545b",
    borderVisible: false,
    wickUpColor: "#2dd4bf",
    wickDownColor: "#f2545b",
  });
}
async function loadChart() {
  const mine = ++loading;
  const [p, t] = [pair, tf];
  rows = [];
  series.setData([]);
  series.applyOptions({
    priceFormat: {
      type: "price",
      precision: p.digits,
      minMove: 10 ** -p.digits,
    },
  });
  drawLines();
  $("fxd-note").textContent = "Loading candles…";
  $("fxd-check").textContent = "";
  try {
    const list = await feed.candles(p, t);
    if (mine !== loading) return;
    if (!list.length) throw new Error("no candles came back");
    rows = list;
    series.setData(rows);
    chart.timeScale().setVisibleLogicalRange({
      from: rows.length - 120,
      to: rows.length + 8,
    });
    $("fxd-note").textContent = `${noteFor(p)} Chart times are UTC.`;
  } catch (e) {
    if (mine === loading)
      $("fxd-note").textContent =
        `Couldn't load the candles (${e.message}). Pick the pair again to retry.`;
  }
}
function noteFor(p) {
  const yen = [p.base, p.quote].includes("JPY");
  const venue = yen
    ? "Yen prices come from Hyperliquid's yen contract and can sit a few pips from your broker's."
    : "Kraken exchange prices, close to but not the same as your broker's.";
  if (p.slow)
    return `NZD has no free intraday candles: this chart is the European Central Bank's one price a day, and the live price can lag by minutes.${yen ? ` ${venue}` : ""}`;
  return p.major
    ? venue
    : `Combined from two dollar pairs, so wicks are close, not exact. ${venue}`;
}
function drawLines() {
  for (const l of lines) series.removePriceLine(l);
  lines = [];
  const add = (price, color, title, lineStyle) => {
    if (price)
      lines.push(
        series.createPriceLine({
          price,
          color,
          title,
          lineWidth: 1,
          lineStyle,
        }),
      );
  };
  for (const t of acct.open.filter((o) => o.pair === pair.id)) {
    add(t.entry, "#f5c04a", `#${t.id} ${t.side.toUpperCase()} ${t.lots}`, 0);
    add(t.stop, "#f2545b", `#${t.id} stop`, 2);
    add(t.target, "#2dd4bf", `#${t.id} target`, 2);
  }
}

// ---------- painting ----------
function paintPairs() {
  const row = (p) => {
    const mid = fx.midOf(p, usd);
    const was = fx.midOf(p, before);
    const ch = mid && was ? (mid / was - 1) * 100 : null;
    return `<button type="button" class="fxd-pair${p === pair ? " active" : ""}" data-fxpair="${p.id}" title="${p.name}" aria-pressed="${p === pair}"><b>${slashed(p)}</b><span>${px(p, mid)}</span><span class="${tone(ch)}">${ch === null ? "–" : `${ch < 0 ? "−" : "+"}${Math.abs(ch).toFixed(2)}%`}</span></button>`;
  };
  $("fxd-major").innerHTML = fx.PAIRS.filter((p) => p.major)
    .map(row)
    .join("");
  $("fxd-minor").innerHTML = fx.PAIRS.filter((p) => !p.major)
    .map(row)
    .join("");
}
function paintHead() {
  $("fxd-name").textContent = slashed(pair);
  $("fxd-full").textContent =
    `${pair.name} · ${pair.major ? "major" : "minor"}`;
  $("fxd-tfs").innerHTML = fx
    .tfsFor(pair)
    .map(
      (t) =>
        `<button type="button" class="btn small-btn${t === tf ? " active" : ""}" data-fxtf="${t}" aria-pressed="${t === tf}">${t}</button>`,
    )
    .join("");
}
function paintMarket() {
  const s = status();
  const open = s.list.filter((v) => v.isOpen).map((v) => v.name);
  $("fxd-market").textContent = !s.marketOpen
    ? "Market closed for the weekend: opens Sunday 5 PM New York"
    : `Market open${open.length ? ` · ${open.join(" + ")}` : ""}`;
  $("fxd-market").classList.toggle("shut", !s.marketOpen);
}
const order = (side) => ({
  pair,
  side,
  lots: Number(input("lots").value),
  stopPips: Number(input("stop").value) || 0,
  targetPips: Number(input("target").value) || 0,
});
function paintTicket() {
  const q = fx.quoteOf(pair, usd);
  $("fxd-ask").textContent = q ? px(pair, q.ask) : "–";
  $("fxd-bid").textContent = q ? px(pair, q.bid) : "–";
  for (const b of $("fxd-ticket").querySelectorAll("[data-fxside]"))
    b.disabled = !q || !live();
  const p = fx.plan(order("long"), usd);
  $("fxd-plan").innerHTML =
    p && p.units > 0
      ? [
          ["Size", `${p.units.toLocaleString("en-US")} ${pair.base}`],
          ["1 pip", money(p.pipUsd)],
          [
            "Spread",
            `${pair.spread} pip${pair.spread === 1 ? "" : "s"}, ${money(p.spreadUsd)}`,
          ],
          ["Margin", `${money(p.margin)} at ${pair.leverage}:1`],
          ["At the stop", p.riskUsd === null ? "no stop" : money(-p.riskUsd)],
          [
            "At the target",
            p.gainUsd === null ? "no target" : signed(p.gainUsd),
          ],
        ]
          .map(([k, v]) => `<span>${k}</span><b>${v}</b>`)
          .join("")
      : `<span>${q ? "Enter a size in lots" : "Waiting for a fresh price"}</span>`;
}
function paintAccount() {
  const w = fx.worth(acct, usd);
  const s = fx.stats(acct);
  $("fxd-account").innerHTML = [
    ["Balance", money(acct.balance)],
    ["Open P&amp;L", `<i class="${tone(w.profit)}">${signed(w.profit)}</i>`],
    ["Equity", money(w.equity)],
    ["Free margin", money(w.free)],
    [
      "Closed trades",
      s.n
        ? `${s.n}, ${s.winPct.toFixed(0)}% won, <i class="${tone(s.profit)}">${signed(s.profit)}</i>`
        : "none yet",
    ],
  ]
    .map(([k, v]) => `<span>${k}</span><b>${v}</b>`)
    .join("");
}
const side = (t) =>
  `<b class="${t.side === "long" ? "up" : "down"}">${t.side === "long" ? "▲ LONG" : "▼ SHORT"}</b>`;
function paintTrades() {
  $("fxd-count").textContent = String(acct.open.length);
  $("fxd-top-count").hidden = !acct.open.length;
  $("fxd-top-count").textContent = String(acct.open.length);
  $("fxd-open").innerHTML =
    acct.open
      .map((t) => {
        const p = fx.pairOf(t.pair);
        const now = fx.closeTrade(acct, t.id, usd, 0).trade;
        return `<tr><td><button type="button" class="fxd-link" data-fxpair="${p.id}">${slashed(p)}</button> #${t.id}</td><td>${side(t)}</td><td>${t.lots}</td><td>${px(p, t.entry)}</td><td>${now ? px(p, now.exit) : "–"}</td><td class="stop">${px(p, t.stop)}</td><td class="tp">${px(p, t.target)}</td><td class="${tone(now?.pips)}">${now ? pips(now.pips) : "–"}</td><td class="${tone(now?.profit)}">${now ? signed(now.profit) : "–"}</td><td><button type="button" class="btn small-btn" data-fxclose="${t.id}"${now && live() ? "" : " disabled"}>Close</button></td></tr>`;
      })
      .join("") ||
    `<tr><td colspan="10" class="muted">No open forex trades</td></tr>`;
  $("fxd-closed").innerHTML =
    acct.closed
      .slice(0, 50)
      .map((t) => {
        const p = fx.pairOf(t.pair);
        if (!p) return "";
        const at = new Date(t.closedAt).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });
        return `<tr><td>${slashed(p)} #${x.esc(t.id)}</td><td>${side(t)}</td><td>${x.esc(t.lots)}</td><td>${px(p, t.entry)}</td><td>${px(p, t.exit)}</td><td class="${tone(t.pips)}">${pips(t.pips)}</td><td class="${tone(t.profit)}">${signed(t.profit)}</td><td>${x.esc(t.why)}</td><td>${x.esc(at)}</td></tr>`;
      })
      .join("") ||
    `<tr><td colspan="9" class="muted">Closed trades show here</td></tr>`;
}
function paint() {
  if (isOpen) {
    paintPairs();
    paintMarket();
    paintTicket();
    paintAccount();
  }
  paintTrades();
}

// ---------- prices and stops ----------
async function tick() {
  if (polling || (!isOpen && !acct.open.length)) return;
  if (Date.now() - pollAt < (isOpen ? POLL_MS : IDLE_MS)) return;
  polling = true;
  try {
    usd = await feed.refresh();
    if (live()) {
      load(); // another tab may have changed the account
      const r = fx.settle(acct, usd, Date.now());
      if (r.done.length) {
        save(r.acct);
        drawLinesIfReady();
        for (const t of r.done)
          x.toast(
            `💱 ${slashed(fx.pairOf(t.pair))} ${t.side} closed at its ${t.why}: ${signed(t.profit)} practice`,
            "soft",
          );
      }
      const p = rows.length ? fx.midOf(pair, usd) : null;
      const bar = p && fx.pushPrice(rows, p, Date.now() / 1000, fx.TF_SEC[tf]);
      if (bar) series.update(bar);
    }
    paint();
  } finally {
    pollAt = Date.now();
    polling = false;
  }
  if (isOpen && Date.now() - beforeAt > DAYS_MS) {
    beforeAt = Date.now();
    before = await feed.dayBefore();
    paint();
  }
}
const drawLinesIfReady = () => series && drawLines();

// ---------- actions ----------
function trade(dir) {
  if (!live()) return x.toast("💱 The forex market is closed", "soft");
  load();
  try {
    const r = fx.openTrade(acct, order(dir), feed.fresh(), Date.now());
    save(r.acct);
    x.toast(
      `💱 Practice ${dir} ${r.trade.lots} lots ${slashed(pair)} at ${px(pair, r.trade.entry)}`,
      "soft",
    );
  } catch (e) {
    x.toast(`💱 ${e.message}`, "soft");
  }
  drawLines();
  paint();
}
function closeOne(id) {
  load();
  const r = fx.closeTrade(acct, id, feed.fresh(), Date.now());
  if (!r.trade) return x.toast("💱 No fresh price to close at yet", "soft");
  save(r.acct);
  x.toast(
    `💱 ${slashed(fx.pairOf(r.trade.pair))} closed: ${pips(r.trade.pips)} pips, ${signed(r.trade.profit)} practice`,
    "soft",
  );
  drawLines();
  paint();
}
function sizeToRisk() {
  const o = order("long");
  if (!(o.stopPips > 0)) return x.toast("💱 Enter a stop first", "soft");
  const lots = fx.lotsForRisk(
    { pair, balance: acct.balance, riskPct: 1, stopPips: o.stopPips },
    usd,
  );
  if (lots === null) return x.toast("💱 No price yet", "soft");
  input("lots").value = String(Math.max(0.01, lots));
  paintTicket();
}
function reset() {
  const b = $("fxd-reset");
  if (!b.classList.toggle("sure")) {
    save(fx.newAccount());
    drawLines();
    paint();
  }
  b.textContent = b.classList.contains("sure")
    ? "Click again: erases every forex trade"
    : "Reset to $10,000";
}
function runCheck() {
  // One price a day has no highs or lows, so stops would be missed.
  if (pair.slow) {
    $("fxd-check").textContent =
      "Not possible for NZD pairs: their free history has no highs and lows.";
    return;
  }
  const id = $("fxd-rule").value;
  const r = fx.checkRule(id, rows.slice(0, -1), pair);
  const say = (s) =>
    `${s.winPct.toFixed(0)}% won, ${s.avgR < 0 ? "−" : "+"}${Math.abs(s.avgR).toFixed(2)}R average`;
  $("fxd-check").textContent = !r.n
    ? "No finished trades of this rule on these candles."
    : `${r.n} past trades on ${r.candles} candles: ${say(r)}. Entering on any candle, long and short alike: ${say(r.any)}.${r.n < 100 ? " Under 100 trades is too few to tell luck from skill." : ""}`;
}
function pick(p) {
  pair = p;
  if (!fx.tfsFor(p).includes(tf)) tf = "1d";
  $("fxd-check").textContent = "";
  x.store.set(VIEW, { pair: p.id, tf });
  paintHead();
  paint();
  void loadChart();
}

// ---------- open and close ----------
function place() {
  const under = $("fx-bar").getBoundingClientRect();
  const top = document.querySelector(".topbar").getBoundingClientRect();
  $("fxd").style.top = `${Math.max(under.bottom, top.bottom)}px`;
}
function show(on) {
  if (on === isOpen) return;
  isOpen = on;
  document.body.classList.toggle("fxd-on", on);
  $("fxd").hidden = !on;
  $("fxd-btn").setAttribute("aria-pressed", String(on));
  $("fxd-btn-text").textContent = on ? "🪙 Memecoins" : "💱 Forex";
  if (!on) return;
  window.scrollTo(0, 0);
  place();
  load();
  ensureChart();
  pick(pair);
  pollAt = 0;
  void tick();
}

export function init(ctx) {
  x = ctx;
  load();
  const view = x.store.get(VIEW, {});
  pair = fx.pairOf(view?.pair) || pair;
  if (fx.TFS.includes(view?.tf)) tf = view.tf;
  $("fxd-rule").innerHTML = Object.entries(fx.RULES)
    .map(([id, r]) => `<option value="${id}">${r.name}</option>`)
    .join("");
  $("fxd-exits").textContent = fx.EXITS;
  $("fxd-btn").addEventListener("click", () => show(!isOpen));
  // ?forex or #forex opens the forex desk (the bundle sign-up links here).
  if (/[?&#]forex\b/.test(location.search + location.hash))
    setTimeout(() => show(true), 0);
  $("fxd").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.fxpair) pick(fx.pairOf(b.dataset.fxpair));
    if (b.dataset.fxtf) {
      tf = b.dataset.fxtf;
      pick(pair);
    }
    if (b.dataset.fxside) trade(b.dataset.fxside);
    if (b.dataset.fxclose) closeOne(Number(b.dataset.fxclose));
  });
  $("fxd-ticket").addEventListener("input", paintTicket);
  $("fxd-ticket").addEventListener("submit", (e) => e.preventDefault());
  $("fxd-risk").addEventListener("click", sizeToRisk);
  $("fxd-reset").addEventListener("click", reset);
  $("fxd-run").addEventListener("click", runCheck);
  window.addEventListener("resize", () => isOpen && place());
  // The memecoin shortcuts (Shift+S sells) must not fire from this screen.
  window.addEventListener(
    "keydown",
    (e) => {
      if (!isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") show(false);
      else if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || ""))
        return;
      e.stopImmediatePropagation();
    },
    { capture: true },
  );
  paintTrades();
  setInterval(() => void tick(), 1_000);
}
export const view = () => ({ isOpen, pair: pair.id, tf, usd, acct, rows });
