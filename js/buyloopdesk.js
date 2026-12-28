// 🟢 Buy practice: the screen. Opens over the terminal like the forex
// desk does, with its own made-up coins and its own $1,000. It never touches
// the practice books, Auto or a wallet. When a round ends the next one starts,
// until Stop. The engine is buyloop.js, the round timer looptimer.js.
import {
  BAR_S,
  BOT_FEE,
  COINS,
  LEAD,
  NETWORK_USD,
  POOL_FEE,
  RULES,
  START_USD,
  SYMBOLS,
  TRADE_USD,
  Round,
  ingredients,
  replay,
} from "./buyloop.js?v=a6ce3b90";
import { fmtPrice } from "./format.js?v=a6ce3b90";
import { LENGTHS_MIN, LoopTimer, clock } from "./looptimer.js?v=a6ce3b90";
import { sounds } from "./sound.js?v=a6ce3b90";
import { countWaves } from "./wavecount.js?v=a6ce3b90";

const KEY = "pwe.buyLoop";
const WAVES = "pwe.buyLoop.waves"; // 🌊 Elliott numbers shown on the chart
const HASH = "#buy-practice"; // opens this screen
const CHECK_MS = 3 * 60_000; // how often to look for a new version
const KEEP = 30; // finished rounds listed
const DWELL_MS = 10_000; // the chart stays this long before it follows a buy
const $ = (id) => document.getElementById(id);
let x = null; // ctx from main.js
let isOpen = false;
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
let waves = true;
let drawn = "";

const newSeed = () => (Math.random() * 2 ** 31) | 0;
const signed = (v) => `${v < 0 ? "−" : "+"}$${Math.abs(v).toFixed(2)}`;
const tone = (v) => (v > 0 ? "up" : v < 0 ? "down" : "flat");
const winPct = (r) => (r.closed ? Math.round((r.wins / r.closed) * 100) : 0);

// ---------- saving and running ----------
function save() {
  savedAt = round.t;
  x.store.set(KEY, { timer, seed: round.seed, offers: round.offers, past });
}
function load() {
  const s = x.store.get(KEY, null);
  if (!s || !Number.isFinite(s.seed) || !s.offers?.[0]?.[1]?.length) {
    fresh = true;
    round = new Round(newSeed(), timer.lengthS);
    return;
  }
  past = Array.isArray(s.past) ? s.past.slice(0, KEEP) : [];
  timer = new LoopTimer(s.timer);
  round = replay(s.seed, timer.elapsed, timer.lengthS, s.offers);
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
        `🟢 Buy practice round ${n} done: ${s.buys} buys, ${signed(s.pnl)} made-up money. Round ${n + 1} starts now.`,
        "soft",
      );
    },
    begin() {
      round = new Round(newSeed(), timer.lengthS, round.offered);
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
function setMinutes(m) {
  timer.setMinutes(m);
  round.lengthS = timer.lengthS;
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
      rightOffset: 6,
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
    priceFormat: { type: "custom", minMove: 1e-9, formatter: fmtPrice },
  });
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
const at = (s) => Math.floor(s / BAR_S) * BAR_S + 3600;
function paintChart() {
  const id = `${timer.round}:${sel}`;
  const rows = round.bars(sel).map((r) => ({ ...r, time: r.time + 3600 }));
  series.setData(rows);
  const marks = [];
  for (const b of round.buys.filter((q) => q.symbol === sel)) {
    marks.push({
      time: at(b.at),
      position: "belowBar",
      shape: "arrowUp",
      color: "#22c55e",
      // The wave number sits right beside it: the arrow alone leaves room.
      text: waves ? "" : "BUY",
    });
    if (b.exit)
      marks.push({
        time: at(b.exitAt),
        position: "aboveBar",
        shape: "circle",
        color: b.pnl > 0 ? "#2dd4bf" : "#f5c04a",
        text: signed(b.pnl),
      });
  }
  const count = waves ? countWaves(rows) : [];
  waveLine.setData(count.map((w) => ({ time: w.time, value: w.price })));
  for (const w of count.filter((q) => q.n !== null))
    marks.push({
      time: w.time,
      position: w.low ? "belowBar" : "aboveBar",
      shape: "circle",
      color: "#60a5fa",
      text: `(${w.n})`,
    });
  series.setMarkers(marks.sort((a, b) => a.time - b.time));
  if (id !== drawn && rows.length) {
    drawn = id;
    chart
      .timeScale()
      .setVisibleLogicalRange({ from: rows.length - 60, to: rows.length + 6 });
  }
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
    now: ingredients(round.coins[k], t),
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
      ? `${good} of ${good} positive: waiting for $${TRADE_USD} of free money`
      : go
        ? `✅ ${good} of ${good} positive: BUY`
        : `${good} of ${list.length} positive: waiting for the turn up`;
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
    `<tr><td colspan="7" class="muted">${on ? "Watching for the first turn up…" : "Press Start to begin"}</td></tr>`;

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
    ["Practice money", `$${s.equity.toFixed(2)}`],
    [
      "Free to spend",
      `$${round.cash.toFixed(2)}${round.canPay(LEAD) ? "" : ", waiting for a sale"}`,
    ],
    ["After fees", `<i class="${tone(s.pnl)}">${signed(s.pnl)}</i>`],
    [
      "Fees paid",
      `$${s.fees.toFixed(2)}, ${((s.fees / START_USD) * 100).toFixed(1)}% of the start`,
    ],
    ["Buys", String(s.buys)],
    ["Open now", String(s.buys - s.closed)],
    ["Closed", s.closed ? `${s.closed}, ${winPct(s)}% won` : "none yet"],
  ]
    .map(([k, v]) => `<span>${k}</span><b>${v}</b>`)
    .join("");
  $("bl-past").innerHTML =
    past
      .map(
        (r) =>
          `<tr><td>${Number(r.n)}</td><td>${Number(r.minutes)}m</td><td>${Number(r.coins)}</td><td>${Number(r.buys)}</td><td>${winPct(r)}%</td><td class="${tone(r.pnl)}">${signed(Number(r.pnl))}</td></tr>`,
      )
      .join("") || `<tr><td colspan="6" class="muted">None yet</td></tr>`;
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
  load();
  waves = x.store.get(WAVES, true) !== false;
  $("bl-waves").addEventListener("click", () => {
    waves = !waves;
    x.store.set(WAVES, waves);
    paint();
  });
  $("bl-trail").textContent = `${RULES.trailPct}%`;
  $("bl-stop").textContent = `${RULES.stopPct}%`;
  $("bl-fees").textContent =
    `${BOT_FEE * 100}% to the trading bot, ${POOL_FEE * 100}% to the pool and $${NETWORK_USD.toFixed(2)} to the network`;
  $("bl-trade").textContent = `$${TRADE_USD}`;
  $("bl-money").textContent = `$${START_USD.toLocaleString("en-US")}`;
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
export const view = () => ({ isOpen, timer, round, past, sel, pinned, waves });
