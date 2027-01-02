// ⚡ Launch racer on screen: reads the newest Solana coins every 2.5 s and lets
// launchrace.js paper trade them, the same coins with a small and with the
// largest slippage. Paper only: it holds no wallet and can't place an order.

import { API } from "./config.js?v=c2509e49";
import {
  LANES,
  LaunchRace,
  RACE,
  RECENT_URL,
  launchNo,
  readLaunch,
} from "./launchrace.js?v=c2509e49";
import { MAX_COINS } from "./pricewatch.js?v=c2509e49";
import { esc, fmtSignedUsd, fmtUsdFull } from "./format.js?v=c2509e49";

const KEY = "pwe.launchRace";
const LIST_MS = 2500; // Jupiter keeps the list for up to 5 s
const PRICE_MS = 3000;
const WAIT_MS = 15_000; // after a refusal
export const SIZES = [10, 30, 100];
const KEEP = 500; // finished trades kept per account

const pct = (v) => (v === null ? "–" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`);

// store: { get, set }. frozen: ❄️ Freeze holds new buys back, sales go on.
export function initLaunchDesk(
  root,
  {
    store,
    button,
    frozen = () => false,
    get = (u) => fetch(u),
    now = Date.now,
  },
) {
  const $ = (id) => root.querySelector(`#lr-${id}`);
  const saved = store.get(KEY, null) || {};
  let on = false;
  let usd = SIZES.includes(saved.usd) ? saved.usd : RACE.tradeUsd;
  let race = make(saved.books);
  let net = {
    list: 0,
    price: 0,
    busyList: false,
    busyPrice: false,
    said: "",
    at: 0,
  };
  let list = [];
  let reads = []; // seconds between a launch and its first reading here
  const known = new Set();

  function make(books = null) {
    return new LaunchRace({ cfg: { tradeUsd: usd }, saved: books });
  }
  function save() {
    for (const b of Object.values(race.books))
      if (b.closed.length > KEEP) b.closed.splice(0, b.closed.length - KEEP);
    store.set(KEY, { usd, books: race.books });
  }
  async function read(url) {
    const res = await get(url);
    if (!res.ok)
      throw new Error(res.status === 429 ? "busy" : `error ${res.status}`);
    return res.json();
  }
  // Nothing to buy and nothing to sell: no requests at all.
  const holding = () => race.mints().length > 0;

  async function readList() {
    if (!on || net.busyList || now() < net.list) return;
    net.busyList = true;
    net.list = now() + LIST_MS;
    try {
      const rows = (await read(RECENT_URL)).map(readLaunch).filter(Boolean);
      if (!on) return;
      const t = now();
      for (const c of rows)
        if (!known.has(c.mint)) {
          // The first list also holds coins from before the start.
          if (net.at) reads.push((t - c.at) / 1000);
          known.add(c.mint);
        }
      reads = reads.slice(-200);
      if (known.size > 5000) known.clear();
      net.at = t;
      net.said = "";
      list = rows;
      race.launches(rows, t, !frozen());
      save();
    } catch (err) {
      net.said =
        err.message === "busy"
          ? "Jupiter asked for a short pause"
          : "Jupiter can't be reached right now";
      net.list = now() + WAIT_MS;
    } finally {
      net.busyList = false;
      paint();
    }
  }
  async function readPrices() {
    if (net.busyPrice || now() < net.price || !holding()) return;
    net.busyPrice = true;
    net.price = now() + PRICE_MS;
    try {
      const ids = race.mints().slice(0, MAX_COINS);
      const j = await read(`${API.jupiter}/price/v3?ids=${ids.join(",")}`);
      const map = {};
      for (const [m, v] of Object.entries(j))
        if (v?.usdPrice > 0) map[m] = { px: v.usdPrice, liq: v.liquidity || 0 };
      race.prices(map, now());
      save();
    } catch {
      net.price = now() + WAIT_MS;
    } finally {
      net.busyPrice = false;
      paint();
    }
  }
  function tick() {
    readList();
    readPrices();
  }

  // ---------- screen ----------
  const median = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
  function card(l) {
    const s = race.sum(l.id);
    return `<section class="lr-card" data-lane="${l.id}">
      <h4>${esc(l.label)}</h4>
      <b class="lr-pnl ${s.pnlUsd > 0 ? "up" : s.pnlUsd < 0 ? "down" : ""}">${fmtSignedUsd(s.pnlUsd)}</b>
      <dl>
        <dt>Finished trades</dt><dd>${s.n}</dd>
        <dt>Won</dt><dd>${s.winPct === null ? "–" : `${s.winPct.toFixed(0)}% (${s.wins} of ${s.n})`}</dd>
        <dt>Average a trade</dt><dd>${pct(s.perTradePct)}</dd>
        <dt>Missed, price ran away</dt><dd>${s.missed} of ${s.tries}</dd>
        <dt>Bought after launch</dt><dd>${s.ageS === null ? "–" : `${s.ageS} s`}</dd>
        <dt>Open now</dt><dd>${s.open}</dd>
        <dt>Cash</dt><dd>${fmtUsdFull(s.cash)}</dd>
      </dl></section>`;
  }
  function paint() {
    const open = holding();
    button.classList.toggle("on", on);
    button.textContent = on ? "⚡ Launch racer ●" : "⚡ Launch racer";
    if (root.hidden) return;
    const t = now();
    $("go").textContent = on ? "■ Stop" : "▶ Start";
    for (const b of root.querySelectorAll("[data-lrusd]")) {
      const is = Number(b.dataset.lrusd) === usd;
      b.classList.toggle("active", is);
      b.setAttribute("aria-pressed", String(is));
    }
    $("state").textContent = net.said
      ? net.said
      : on && frozen()
        ? "❄️ Frozen: no new buys, open trades still close"
        : on
          ? `Scanning live${reads.length ? `: sees a new coin ${median(reads).toFixed(0)} s after it starts` : "…"}`
          : open
            ? "Stopped: no new buys, open trades still close"
            : "Stopped";
    $("cards").innerHTML = LANES.map(card).join("");
    $("coins").innerHTML =
      on && list.length
        ? list
            .slice(0, 12)
            .map((c) => {
              const taken = race.done.has(c.mint);
              const why = taken
                ? "bought or tried"
                : launchNo(c, t, race.cfg) || "buying";
              return `<li class="${taken ? "hit" : ""}"><b>${esc(c.symbol)}</b><span>${Math.max(0, Math.round((t - c.at) / 1000))} s old</span><span>${c.buys} buys / ${c.sells} sells</span><small>${esc(why)}</small></li>`;
            })
            .join("")
        : `<li class="muted">Press Start to scan new launches</li>`;
    $("log").innerHTML =
      race.log
        .slice(0, 14)
        .map(
          (e) =>
            `<li class="${e.kind}"><small>${new Date(e.at).toLocaleTimeString()}</small> ${esc(e.text)}</li>`,
        )
        .join("") || `<li class="muted">No trades yet</li>`;
  }

  // ---------- controls ----------
  $("go").addEventListener("click", () => {
    on = !on;
    net.at = 0; // the next list may hold coins from before
    known.clear();
    tick();
    paint();
  });
  root.addEventListener("click", (e) => {
    if (e.target === root) return close();
    const b = e.target.closest("[data-lrusd]");
    if (!b) return;
    usd = Number(b.dataset.lrusd);
    race.cfg.tradeUsd = usd;
    save();
    paint();
  });
  // Two clicks, so a slip can't delete the record.
  let armed = 0;
  const calm = () => {
    clearTimeout(armed);
    armed = 0;
    $("reset").textContent = "Start over";
  };
  $("reset").addEventListener("click", () => {
    if (!armed) {
      $("reset").textContent = "Click again to delete the results";
      armed = setTimeout(calm, 4000);
      return;
    }
    calm();
    race = make();
    save();
    paint();
  });
  $("close").addEventListener("click", () => close());
  // While it is open the page's trading hotkeys rest.
  window.addEventListener(
    "keydown",
    (e) => {
      if (root.hidden) return;
      if (e.key === "Escape") close();
      e.stopPropagation();
    },
    true,
  );
  button.addEventListener("click", () => open());
  let opener = null;
  function open() {
    opener = document.activeElement;
    root.hidden = false;
    paint();
    $("close").focus();
  }
  function close() {
    root.hidden = true;
    opener?.focus?.();
  }
  setInterval(tick, 500);
  setInterval(paint, 1000);
  paint();
  return { open, close, race: () => race, on: () => on };
}
