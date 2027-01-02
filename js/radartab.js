// 📡 Wallet Radar tab: pick coins, scan them for shared holders and wallets
// that are ahead (radar.js), filter the list and track wallets. Tracking reads
// a wallet's balances and copies its buys on paper. Nothing here trades, not
// even with the practice wallet.

import * as radar from "./radar.js?v=52bb0a10";
import * as copy from "./copylead.js?v=52bb0a10";
import { thumb } from "./holders.js?v=52bb0a10";

const SHOWN = 30;
const GAP = { confirm: 4_000, track: 12_000, marks: 30_000 };
const TRADES_MS = 5 * 60_000; // the longest a scan waits for trades
const COPIES_KEPT = 200;
const $ = (id) => document.getElementById(id);
let x = null; // ctx from main.js
let open = false;
let coins = []; // picked: { address, symbol }
let last = null; // { at, coins, rows } of the newest scan
let scan = null; // its raw readings, for this visit only
let job = null; // { stop } while a scan runs
let progress = "";
let toCheck = []; // wallets whose balances are still to be read
let filters = radar.FILTERS;
let tracked = []; // { wallet, name, at }
let copies = [];
let feed = []; // newest first: { at, wallet, text }
const snaps = new Map(); // wallet -> snapshot
const problems = new Map(); // wallet -> why it can't be read
let turn = 0;
let nextAt = 0;
let trackedAt = 0; // newest reading of a tracked wallet
let marksAt = 0;
let busy = false;

const running = () => x.isSol() && !x.isSim();
const short = (w) => `${w.slice(0, 4)}…${w.slice(-4)}`;
const amt = (v) =>
  `$${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const signed = (v) => `${v < 0 ? "−" : "+"}${amt(v)}`;
const pct = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(0)}%`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// A source that never answers must not hold up everything after it.
const inTime = (promise, ms = 25_000) =>
  Promise.race([
    promise,
    wait(ms).then(() => {
      throw new Error("no answer in time");
    }),
  ]);
function ago(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60_000));
  return m < 60
    ? `${m}m`
    : m < 2880
      ? `${Math.round(m / 60)}h`
      : `${Math.round(m / 1440)}d`;
}

// ---------- picking coins ----------
function addCoins(list) {
  const had = new Set(coins.map((c) => c.address));
  const fresh = list.filter((c) => !had.has(c.address));
  const room = radar.RADAR.maxCoins - coins.length;
  coins = [...coins, ...fresh.slice(0, room)];
  x.store.set("pwe.radar.coins", coins);
  render();
  if (fresh.length > room)
    x.toast(
      `📡 ${radar.RADAR.maxCoins} coins is the most for one scan`,
      "soft",
    );
  return fresh.length;
}
const pickers = {
  open: async () => {
    const p = x.selected();
    if (!p) return x.toast("📡 Open a coin first", "soft");
    addCoins([p.token]);
  },
  trending: async () => {
    const list = await x.trending();
    if (!list.length) x.toast("📡 No trending coin passes the checks", "soft");
    addCoins(list.slice(0, 8).map((p) => p.token));
  },
  watch: async () => {
    const list = x.watchlist();
    if (!list.length) return x.toast("📡 Your watchlist is empty", "soft");
    addCoins(list);
  },
  clear: async () => {
    coins = [];
    addCoins([]);
  },
};

// ---------- scanning ----------
// A free source that is busy gets two more tries before the coin is skipped.
async function patient(mine, read, pause) {
  for (let i = 0; ; i++) {
    try {
      return await read();
    } catch (e) {
      if (mine.stop || i === 2) throw e;
      await wait(pause);
    }
    if (mine.stop) throw new Error("stopped");
  }
}
function saveLast() {
  try {
    x.store.set("pwe.radar.last", last);
  } catch {
    x.toast("📡 This browser's storage is full: the scan isn't saved", "soft");
  }
}
function publish() {
  last = { at: scan.at, coins: scan.coins, rows: radar.trim(radar.rows(scan)) };
}
async function runScan() {
  if (job || !running()) return;
  const mine = (job = { stop: false });
  toCheck = [];
  const say = (t) => {
    progress = t;
    render();
  };
  try {
    say("finding the coins' pools");
    const pairs = (await x.pairs(coins.map((c) => c.address))).filter(
      (p) => !p.flipped,
    );
    if (mine.stop || !running()) return;
    if (pairs.length < radar.RADAR.minCoins)
      return x.toast("📡 Two or more coins need a live pool", "soft");
    scan = radar.newScan(pairs);
    for (const [i, p] of pairs.entries()) {
      say(`holders of ${p.token.symbol}, coin ${i + 1} of ${pairs.length}`);
      try {
        const list = await patient(
          mine,
          () => inTime(x.holders(p.token.address)),
          5_000,
        );
        if (list) radar.addHolders(scan, p.token.address, list);
      } catch {} // shown as "not read" on the coin
      if (mine.stop || !running()) return;
    }
    publish();
    // Balances come from another source: they are read beside the trades.
    toCheck = radar.toConfirm(scan);
    // GeckoTerminal refuses many calls when it is busy: a coin it refuses goes
    // to the back of the line, and the list below fills up as answers come in.
    const line = [...pairs];
    const until = Date.now() + TRADES_MS;
    while (line.length && Date.now() < until) {
      const p = line.shift();
      const n = pairs.length - line.length;
      say(`trades of ${p.token.symbol}, ${n} of ${pairs.length} coins`);
      try {
        const list = await x.trades(
          p,
          radar.RADAR.minTradeUsd,
          () => !mine.stop && Date.now() < until,
        );
        if (mine.stop || !running()) return;
        radar.addCoinTrades(scan, p.token.address, list);
        publish();
      } catch (e) {
        if (mine.stop || !running()) return;
        if (e.status === 429) line.push(p);
        await wait(1_000);
      }
    }
    // Now also the wallets whose trades say they may hold several coins.
    const read =
      Object.keys(scan.checked).length + Object.keys(scan.unread).length;
    toCheck = radar.toConfirm(scan, Math.max(0, radar.RADAR.confirm - read));
  } catch (e) {
    x.toast(`📡 The scan stopped: ${e.message}`, "soft");
  } finally {
    if (last) saveLast();
    job = null;
    progress = "";
    render();
  }
}

// ---------- tracking, on paper ----------
const nameOf = (w) => tracked.find((t) => t.wallet === w)?.name || short(w);
function note(wallet, text) {
  feed = [{ at: Date.now(), wallet, text }, ...feed].slice(0, 30);
  x.store.set("pwe.radar.feed", feed);
}
function setCopies(list) {
  const done = list.filter((c) => c.closedAt);
  const drop = new Set(done.slice(0, Math.max(0, done.length - COPIES_KEPT)));
  copies = list.filter((c) => !drop.has(c));
  x.store.set("pwe.radar.copies", copies);
}
function track(wallet) {
  if (tracked.some((t) => t.wallet === wallet)) return;
  if (tracked.length >= radar.RADAR.maxTracked)
    return x.toast(
      `📡 ${radar.RADAR.maxTracked} wallets is the most that can be read in time, untrack one first`,
      "soft",
    );
  tracked.push({
    wallet,
    name: x.nameOf(wallet) || short(wallet),
    at: Date.now(),
  });
  x.store.set("pwe.radar.tracked", tracked);
  x.toast(
    `📡 Tracking ${nameOf(wallet)} on paper. No real money moves.`,
    "soft",
  );
}
function untrack(wallet) {
  tracked = tracked.filter((t) => t.wallet !== wallet);
  snaps.delete(wallet);
  problems.delete(wallet);
  // Its open paper copies can't be followed any more.
  setCopies(copies.filter((c) => c.closedAt || c.wallet !== wallet));
  x.store.set("pwe.radar.tracked", tracked);
}

async function readTracked(wallet) {
  const next = copy.snapshot(await inTime(x.walletHoldings(wallet)));
  const prev = snaps.get(wallet);
  problems.delete(wallet);
  if (copy.badRead(prev, next) || !tracked.some((t) => t.wallet === wallet))
    return;
  snaps.set(wallet, next);
  setCopies(
    copies.map((c) => {
      if (c.closedAt || c.wallet !== wallet || !copy.leaderOut(c, next))
        return c;
      const r = copy.closeForLeader(c);
      note(wallet, `sold ${c.symbol}: paper copy closed ${pct(r.pct)}`);
      return r;
    }),
  );
  const d = copy.diff(prev, next);
  if (!d.bought.length && !d.sold.length) return;
  const ask = [...d.bought.slice(0, 20), ...d.sold.slice(0, 10)];
  const pairs = new Map(
    (await x.pairs(ask.map((c) => c.address))).map((p) => [p.token.address, p]),
  );
  if (!running() || !tracked.some((t) => t.wallet === wallet)) return;
  const px = new Map([...pairs].map(([a, p]) => [a, p.priceUsd]));
  const how = copy.paidFor(prev, next, d, px, await x.nativeUsd());
  for (const s of d.sold) {
    const usd = s.amount * (px.get(s.address) || 0);
    if (usd >= radar.RADAR.copyMinUsd)
      note(
        wallet,
        `sold or moved ${amt(usd)} of ${pairs.get(s.address).token.symbol}`,
      );
  }
  for (const b of d.bought) {
    const pair = pairs.get(b.address);
    const why = x.isPweCoin(b.address)
      ? "a PWE coin, never copied"
      : radar.copyProblem({
          pair,
          amount: b.amount,
          paid: how.paid,
          open: copies.filter((c) => !c.closedAt && c.wallet === wallet),
        });
    if (why === "too small") continue;
    const text = `got ${amt(b.amount * pair.priceUsd)} of ${pair.token.symbol}`;
    if (why) note(wallet, `${text}, not copied: ${why}`);
    else {
      setCopies([
        ...copies,
        copy.openCopy({ leader: { wallet }, pair, leaderAmount: b.amount }),
      ]);
      note(wallet, `${text}: paper copy of $${copy.COPY.usd} opened`);
      x.toast(`📡 ${nameOf(wallet)} ${text}. Copied on paper.`, "soft");
    }
  }
}
async function markCopies() {
  const want = [
    ...new Set(copies.filter((c) => !c.closedAt).map((c) => c.token)),
  ];
  if (!want.length) return;
  const by = new Map((await x.pairs(want)).map((p) => [p.token.address, p]));
  setCopies(
    copies.map((c) => {
      const n = copy.stepCopy(c, by.get(c.token));
      if (n.closedAt && !c.closedAt)
        note(
          c.wallet,
          `paper copy of ${c.symbol} closed ${pct(n.pct)}: ${n.why}`,
        );
      return n;
    }),
  );
}

// Every second: at most one reading, and only when the shared source is free.
async function tick() {
  if (busy || !running()) return;
  const now = Date.now();
  busy = true;
  try {
    if (now - marksAt > GAP.marks) {
      marksAt = now;
      await markCopies().catch(() => {}); // the price source is down
    }
    // Tracked wallets keep their turn while a scan's balances are read.
    const due = tracked.length > 0 && now - trackedAt >= GAP.track;
    const check = !due && scan && toCheck[0];
    if (now < nextAt || (!check && !due) || !x.walletSlot()) return;
    const w = check || tracked[turn++ % tracked.length].wallet;
    nextAt = now + GAP.confirm;
    if (!check) trackedAt = now;
    try {
      if (check) {
        radar.addBalances(scan, w, await inTime(x.walletHoldings(w)));
        toCheck = toCheck.filter((t) => t !== w);
        publish();
        saveLast();
      } else await readTracked(w);
    } catch (e) {
      const limited = /rate limit/i.test(e.message);
      if (limited) x.walletBusy();
      else if (check) {
        scan.unread[w] = true;
        toCheck = toCheck.filter((t) => t !== w);
        publish();
        saveLast();
      }
      // Jupiter answers 5xx for wallets with thousands of old coins.
      if (!check)
        problems.set(
          w,
          limited
            ? "waiting for the wallet source"
            : /HTTP 5|in time/.test(e.message)
              ? "can't be read now, often because it holds too many coins"
              : e.message,
        );
    }
  } finally {
    busy = false;
    render();
  }
}

// ---------- painting ----------
const painted = {};
// Repaint only on a change, so clicks and hover titles aren't cut off.
function paint(id, html) {
  if (painted[id] === html) return;
  painted[id] = html;
  $(id).innerHTML = html;
}
const link = (w, name) =>
  `<img src="${thumb(w)}" alt="" /> <a href="https://solscan.io/account/${x.esc(w)}" target="_blank" rel="noopener" title="${x.esc(w)}">${x.esc(name || short(w))}</a>`;

function coinTag(c) {
  const e = x.esc;
  const did = c.holds
    ? `holds ${amt(c.usd)}${c.pct ? ` (${c.pct.toFixed(2)}% of the coin)` : ""}`
    : c.maybe
      ? "bought it, no sale seen, balance not read"
      : "traded it";
  const pnl = c.pnl ? `, ${signed(c.pnl)} seen on it` : "";
  return `<span class="wr-coin ${c.holds ? "in" : ""}" title="${e(`${c.symbol}: ${did}${pnl}`)}">${c.holds ? "● " : c.maybe ? "◐ " : "○ "}${e(c.symbol)}</span>`;
}
function rowHtml(r) {
  const e = x.esc;
  const warn = radar.warnings(r);
  const name = x.nameOf(r.wallet) || r.label;
  const on = tracked.some((t) => t.wallet === r.wallet);
  return (
    `<tr><td>${link(r.wallet, name)}${warn.length ? `<small>⚠ ${e(warn.join(" · "))}</small>` : ""}</td>` +
    `<td><b>${r.held}</b> held${r.n > r.held ? `, ${r.n - r.held} traded` : ""}<div class="wr-coins">${r.coins.map(coinTag).join("")}</div></td>` +
    `<td>${r.heldUsd >= 1 ? amt(r.heldUsd) : "–"}</td>` +
    `<td class="${r.closed ? (r.pnl < 0 ? "stop" : "tp") : ""}">${r.closed ? signed(r.pnl) : "–"}${Math.abs(r.open) >= 1 ? `<small>open ${signed(r.open)}</small>` : ""}</td>` +
    `<td>${r.closed ? `${r.wins} of ${r.closed}` : "–"}</td>` +
    `<td><button type="button" class="btn small-btn${on ? " on" : ""}" data-wrtrack="${e(r.wallet)}">${on ? "Tracking ✓" : "Track"}</button></td></tr>`
  );
}
function render() {
  $("wr-count").textContent = tracked.length;
  if (!open) return;
  const e = x.esc;
  const read = new Map((last?.coins || []).map((c) => [c.address, c]));
  paint(
    "wr-picked",
    coins
      .map((c) => {
        const r = read.get(c.address);
        const bad =
          r &&
          !job &&
          [r.holders == null && "holders", r.trades == null && "trades"].filter(
            Boolean,
          );
        const tip = !r
          ? "not scanned yet"
          : bad.length
            ? `${bad.join(" and ")} could not be read`
            : `${r.holders ?? "…"} big holders${r.trades == null ? "" : `, ${r.trades} trades of $${radar.RADAR.minTradeUsd}+${r.since ? ` from the last ${ago(r.since)}` : ""}`}`;
        return `<span class="wr-pick" title="${e(tip)}">${bad?.length ? "⚠ " : ""}<b>${e(c.symbol)}</b>${r?.since ? `<small>${ago(r.since)}</small>` : ""}<button type="button" data-wrdrop="${e(c.address)}" aria-label="Remove ${e(c.symbol)}">✕</button></span>`;
      })
      .join("") || `<span class="muted">No coins picked yet</span>`,
  );
  const go = $("wr-scan");
  go.textContent = job ? "■ Stop" : `📡 Scan ${coins.length} coins`;
  go.disabled = !job && (!running() || coins.length < radar.RADAR.minCoins);
  const all = last?.rows || [];
  const list = radar.applyFilters(all, filters);
  const missing = (last?.coins || []).filter(
    (c) => c.holders == null || c.trades == null,
  ).length;
  $("wr-state").textContent = !running()
    ? x.isSim()
      ? "Paused in the simulator: real wallets only"
      : "Paused: the radar reads Solana wallets"
    : job
      ? `Reading ${progress}${toCheck.length ? ` · checking the balances of ${toCheck.length} wallets` : ""}`
      : last
        ? `Scanned ${last.coins.length} coins ${ago(last.at)} ago · ${list.length} of ${all.length} wallets pass your filters${missing ? ` · ⚠ ${missing} coins only partly read, scan again to fill them in` : ""}${toCheck.length ? ` · checking the balances of ${toCheck.length} more wallets` : ""}`
        : "Pick two or more coins, then scan";
  const count = (view) => radar.applyFilters(all, { ...filters, view }).length;
  for (const b of $("wr-views").children) {
    const v = b.dataset.wrview;
    b.classList.toggle("active", v === filters.view);
    b.setAttribute("aria-pressed", String(v === filters.view));
    b.querySelector("i").textContent = count(v);
  }
  paint(
    "wr-list",
    list.slice(0, SHOWN).map(rowHtml).join("") ||
      `<tr><td colspan="6">${all.length ? "No wallet passes these filters. Loosen them to see more." : job ? "Reading…" : "Nothing scanned yet"}</td></tr>`,
  );
  $("wr-more").textContent =
    list.length > SHOWN
      ? `The first ${SHOWN} of ${list.length} are shown.`
      : "";
  paint(
    "wr-tracked",
    tracked
      .map((t) => {
        const s = copy.score(copies, t.wallet);
        const at = snaps.get(t.wallet)?.at;
        const state =
          problems.get(t.wallet) ||
          (at ? `read ${ago(at)} ago` : "first reading soon");
        return (
          `<tr><td>${link(t.wallet, t.name)}<small>${e(state)}</small></td>` +
          `<td>${s.open}</td><td>${s.n}</td><td>${s.n ? `${s.wins} of ${s.n}` : "–"}</td>` +
          `<td class="${s.n ? (s.net < 0 ? "stop" : "tp") : ""}">${s.n ? `${s.net < 0 ? "−" : "+"}$${Math.abs(s.net).toFixed(2)}` : "–"}</td>` +
          `<td><button type="button" class="btn small-btn" data-wrtrack="${e(t.wallet)}">Untrack</button></td></tr>`
        );
      })
      .join("") ||
      `<tr><td colspan="6">Press Track on a wallet above to follow it here.</td></tr>`,
  );
  paint(
    "wr-feed",
    feed
      .slice(0, 10)
      .map(
        (f) =>
          `<li><time>${ago(f.at)} ago</time> <b>${e(nameOf(f.wallet))}</b> ${e(f.text)}</li>`,
      )
      .join("") ||
      `<li class="muted">Nothing yet. A wallet's first reading only sets the starting point.</li>`,
  );
}

function setOpen(v) {
  open = v;
  $("wr-panel").hidden = !v;
  $("wr-tab").classList.toggle("open", v);
  $("wr-tab").setAttribute("aria-expanded", String(v));
  if (v) x.closeOthers();
  render();
}
export const hide = () => open && setOpen(false);

export function init(ctx) {
  x = ctx;
  const get = (k, d) => x.store.get(`pwe.radar.${k}`, d) || d;
  coins = get("coins", []);
  last = get("last", null);
  tracked = get("tracked", []);
  copies = get("copies", []);
  feed = get("feed", []);
  filters = radar.cleanFilters(get("filters", {}));
  const form = $("wr-filters").elements;
  for (const k of ["minCoins", "minProfit", "minWin"])
    form[k].value = String(filters[k]);
  for (const k of ["hideBots", "hideQuiet"]) form[k].checked = filters[k];
  const setFilters = (f) => {
    filters = radar.cleanFilters({ ...filters, ...f });
    x.store.set("pwe.radar.filters", filters);
    render();
  };
  $("wr-filters").addEventListener("submit", (e) => e.preventDefault());
  $("wr-filters").addEventListener("change", (e) =>
    setFilters({
      [e.target.name]:
        e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }),
  );
  $("wr-tab").addEventListener("click", () => setOpen(!open));
  $("wr-hide").addEventListener("click", () => setOpen(false));
  $("wr-scan").addEventListener("click", () => {
    if (job) {
      job.stop = true;
      toCheck = [];
    } else runScan();
  });
  $("wr-paste").addEventListener("submit", async (e) => {
    e.preventDefault();
    const box = e.target.elements.list;
    const got = radar.parseTokens(box.value).slice(0, 30);
    if (!got.length)
      return x.toast("📡 No Solana coin address found in that text", "soft");
    try {
      const pairs = (await x.pairs(got)).filter((p) => !p.flipped);
      addCoins(pairs.map((p) => p.token));
      box.value = "";
      if (pairs.length < got.length)
        x.toast(
          `📡 ${got.length - pairs.length} of ${got.length} addresses have no live pool on Solana`,
          "soft",
        );
    } catch (err) {
      x.toast(`📡 The coins could not be looked up: ${err.message}`, "soft");
    }
  });
  $("wr-panel").addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { wradd, wrdrop, wrtrack, wrview } = b.dataset;
    if (wrview) return setFilters({ view: wrview });
    if (wrdrop) {
      coins = coins.filter((c) => c.address !== wrdrop);
      return void addCoins([]);
    }
    if (wrtrack) {
      if (tracked.some((t) => t.wallet === wrtrack)) untrack(wrtrack);
      else track(wrtrack);
      return render();
    }
    if (!wradd) return;
    b.disabled = true;
    try {
      if (!running()) x.toast("📡 The radar reads live Solana coins", "soft");
      else await pickers[wradd]();
    } catch (err) {
      x.toast(
        err.status === 429
          ? "📡 The coin list is busy, try again in a moment"
          : `📡 ${err.message}`,
        "soft",
      );
    } finally {
      b.disabled = false;
    }
  });
  render();
  x.every(1_000, tick);
  x.every(10_000, render);
}
// Debug/preview: what the tab knows.
export const status = () => ({
  coins,
  last,
  toCheck,
  tracked,
  copies,
  feed,
  problems: Object.fromEntries(problems),
});
