// 🏅 Wallet tracker tab: reads one pump.fun coin's trades at a time, keeps the
// record (wallets.js) in this browser and lists the wallets that are ahead.
// "Follow" hands a wallet to copy practice, on paper. Nothing here trades.

import { PWE_LIST } from "./config.js";
import * as pwe from "./pwelist.js";
import * as track from "./wallets.js";

const LIST_MS = 10 * 60_000; // how often the list of coins is renewed
const SHOWN = 15;
const KEY = "pwe.track.book";
const $ = (id) => document.getElementById(id);
let x = null; // ctx from main.js
let on = true;
let open = false;
let busy = false;
let book = track.newBook();
let coins = [];
let coinsAt = 0;
let turn = 0;
let problem = "";
let mine = []; // the wallets he added: { name, wallet }
let feed = []; // newest trades by listed wallets, for this visit
let known = []; // FOMO traders, with the date of that list
let html = "";
let license = { key: "", device: "" };
let paid = null; // PWE's own list, while the license is good
let paidWhy = ""; // why it can't be shown
let paidAt = 0; // last time it was asked for
let paidBusy = false;
let rows = null; // the ranking, worked out again after each reading

const running = () => on && x.isSol() && !x.isSim();
const short = (w) => `${w.slice(0, 4)}…${w.slice(-4)}`;
const usd = (v) =>
  `${v < 0 ? "−" : "+"}$${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
function ago(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60_000));
  return m < 60
    ? `${m}m ago`
    : m < 2880
      ? `${Math.round(m / 60)}h ago`
      : `${Math.round(m / 1440)}d ago`;
}

function save() {
  track.prune(book);
  try {
    x.store.set(KEY, book);
  } catch {
    problem = "this browser's storage is full, the list isn't saved";
  }
}

async function tick() {
  if (busy || !running()) return;
  busy = true;
  try {
    if (!coins.length || Date.now() - coinsAt > LIST_MS) {
      const next = track.pickCoins(await x.pools(), x.isPweCoin);
      if (!running()) return;
      coinsAt = Date.now();
      if (next.length) coins = next;
      problem = coins.length ? "" : "no pump.fun coin passes the checks now";
      return;
    }
    const p = coins[turn++ % coins.length];
    const list = await x.trades(p, track.TRACK.minTradeUsd);
    if (!running()) return;
    const fresh = track.addTrades(book, { ...p.token, pool: p.pool }, list);
    rows = track.ranking(book);
    const names = listed();
    feed = [
      ...fresh
        .filter((t) => names.has(t.wallet))
        .map((t) => ({ ...t, symbol: p.token.symbol })),
      ...feed,
    ]
      .sort((a, b) => b.at - a.at)
      .slice(0, 12);
    problem = "";
    save();
  } catch (e) {
    // The chart comes first on the shared source; the next turn tries again.
    problem = e.status === 429 ? "waiting for the data source" : e.message;
  } finally {
    busy = false;
    render();
  }
}

// 🏅 Powered by PWE: the live list from PWE's server.
const PAID_OPEN_MS = 60_000;
const PAID_KEEP_MS = 30 * 60_000; // an outage: the last list stays this long
async function readPaid(force = false) {
  if (!PWE_LIST || !license.key || paidBusy) return;
  if (!force && (!open || Date.now() - paidAt < PAID_OPEN_MS)) return;
  const { key, device } = license;
  paidBusy = true;
  paidAt = Date.now();
  try {
    const got = await pwe.fetchList(PWE_LIST, key, device);
    if (license.key !== key) return;
    paid = { ...got, readAt: Date.now() };
    paidWhy = "";
  } catch (e) {
    if (license.key !== key) return;
    paidWhy = e.message;
    const temporary =
      !e.code || ["offline", "busy", "slow_down"].includes(e.code);
    if (!temporary || Date.now() - (paid?.readAt || 0) > PAID_KEEP_MS)
      paid = null;
  } finally {
    paidBusy = false;
    render();
  }
}
function renderLicense() {
  $("wt-lic").hidden = !PWE_LIST;
  $("wt-lic-form").hidden = !!license.key;
  $("wt-lic-on").hidden = !license.key;
  $("wt-badge").hidden = !paid;
  $("wt-lic-state").textContent = paidWhy
    ? `PWE's live list isn't open: ${paidWhy}`
    : paid
      ? `${paid.wallets.toLocaleString("en-US")} wallets on ${paid.coins} coins, read ${paid.at ? ago(paid.at) : "soon"}.`
      : "Checking your license";
}

// Every wallet with a place on the tab -> its name.
const listed = () =>
  new Map([
    ...[...rows, ...(paid?.list || [])]
      .filter((r) => r.state === "ranked")
      .map((r) => [r.wallet, short(r.wallet)]),
    ...known.map((k) => [k.wallet, `@${k.handle}`]),
    ...mine.map((m) => [m.wallet, m.name]),
  ]);

function followCell(wallet, name) {
  const e = x.esc;
  return x.follows(wallet)
    ? `<span class="muted">following</span>`
    : `<button type="button" class="btn small-btn" data-wtfollow="${e(wallet)}" data-name="${e(name)}">Follow</button>`;
}
const link = (w) =>
  `<a href="https://solscan.io/account/${x.esc(w)}" target="_blank" rel="noopener" title="${x.esc(w)}">${x.esc(short(w))}</a>`;

function render() {
  rows ||= track.ranking(book);
  const shown = paid ? paid.list : rows;
  const ranked = shown.filter((r) => r.state === "ranked").length;
  $("wt-count").textContent = ranked;
  if (!open) return;
  renderLicense();
  const names = listed();
  const named = new Set([...known, ...mine].map((k) => k.wallet));
  const need = track.TRACK.minCoins;
  const body =
    shown
      .slice(0, paid ? 100 : SHOWN)
      .map((r, i) => {
        const name = names.get(r.wallet) || short(r.wallet);
        return (
          `<tr><td><b>${i + 1}.</b> ${named.has(r.wallet) ? `<b>${x.esc(name)}</b> ` : ""}${link(r.wallet)}<small>${r.state === "ranked" ? "✓ passes the checks" : `early: ${r.coins} of ${need} coins`}</small></td>` +
          `<td class="tp">${usd(r.pnl)}</td><td>${r.wins} of ${r.coins}</td><td>${r.trades}</td><td>${ago(r.seen)}</td>` +
          `<td>${followCell(r.wallet, name)}</td></tr>`
        );
      })
      .join("") ||
    `<tr><td colspan="6">${paid ? "PWE's list is still filling up." : "No wallet in profit yet. Keep the terminal open: each coin takes about 30 seconds."}</td></tr>`;
  const fomo = known
    .map(
      (k) =>
        `<tr><td><b>@${x.esc(k.handle)}</b> ${link(k.wallet)}</td><td class="tp">${usd(k.pnl30dUsd)}</td><td>${Number(k.trades30d) || 0}</td><td>${followCell(k.wallet, `@${k.handle}`)}</td></tr>`,
    )
    .join("");
  const own = mine
    .map((m) => {
      const w = book.wallets[m.wallet];
      const j = w && track.judge(w);
      return (
        `<tr><td><b>${x.esc(m.name)}</b> ${link(m.wallet)}</td>` +
        `<td class="${j ? (j.pnl < 0 ? "stop" : "tp") : ""}">${j ? usd(j.pnl) : "–"}<small>${j ? x.esc(j.why) || `${j.wins} of ${j.coins} won` : "not seen yet"}</small></td>` +
        `<td>${followCell(m.wallet, m.name)}</td>` +
        `<td><button type="button" class="btn small-btn" data-wtdrop="${x.esc(m.wallet)}" aria-label="Remove ${x.esc(m.name)}">✕</button></td></tr>`
      );
    })
    .join("");
  const news =
    (paid ? paid.feed.slice(0, 12) : feed)
      .map(
        (t) =>
          `<li><time>${ago(t.at)}</time> <b>${x.esc(names.get(t.wallet) || short(t.wallet))}</b> ${t.kind === "buy" ? "bought" : "sold"} ${x.esc(t.symbol)}, $${Math.round(t.usd).toLocaleString("en-US")}</li>`,
      )
      .join("") || `<li class="muted">No trades by these wallets yet</li>`;
  const state = !on
    ? "off"
    : x.isSim()
      ? "paused in the simulator: real wallets only"
      : !x.isSol()
        ? "paused: pump.fun is on Solana"
        : problem || `reading ${coins.length} coins, one every 30 s`;
  $("wt-state").textContent =
    `${state} · ${Object.keys(book.wallets).length.toLocaleString("en-US")} wallets on ${Object.keys(book.coins).length} coins so far`;
  const all = body + fomo + own + news;
  if (html === all) return; // keep clicks and hover titles
  html = all;
  $("wt-mine").innerHTML = own;
  $("wt-feed").innerHTML = news;
  $("wt-list").innerHTML = body;
  $("wt-known").innerHTML = fomo;
  $("wt-known-box").hidden = !fomo;
}

function setOpen(v) {
  open = v;
  $("wt-panel").hidden = !v;
  $("wt-tab").classList.toggle("open", v);
  $("wt-tab").setAttribute("aria-expanded", String(v));
  if (v) x.closeOthers();
  render();
  if (v) readPaid();
}
export const hide = () => open && setOpen(false);

export async function init(ctx) {
  x = ctx;
  on = x.store.get("pwe.track.on", true);
  const had = x.store.get(KEY, null);
  if (had?.coins && had?.wallets) book = had;
  mine = x.store.get("pwe.track.mine", []);
  x.names(mine);
  license = { ...license, ...x.store.get("pwe.license", {}) };
  $("wt-on").checked = on;
  $("wt-lic-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const key = pwe.cleanKey(e.target.elements.key.value);
    if (!pwe.keyLooksOk(key))
      return x.toast("🏅 That doesn't look like a license key", "soft");
    license = { key, device: license.device || crypto.randomUUID() };
    x.store.set("pwe.license", license);
    e.target.reset();
    paidWhy = "";
    render();
    readPaid(true);
  });
  $("wt-lic-drop").addEventListener("click", () => {
    license = { ...license, key: "" };
    x.store.set("pwe.license", license);
    paid = null;
    paidWhy = "";
    render();
  });
  $("wt-tab").addEventListener("click", () => setOpen(!open));
  $("wt-hide").addEventListener("click", () => setOpen(false));
  $("wt-on").addEventListener("change", (e) => {
    on = e.target.checked;
    x.store.set("pwe.track.on", on);
    render();
  });
  const saveMine = () => {
    x.store.set("pwe.track.mine", mine);
    x.names(mine);
    render();
  };
  $("wt-import").addEventListener("submit", (e) => {
    e.preventDefault();
    const box = e.target.elements.list;
    const got = track.parseWallets(box.value);
    if (!got.length)
      return x.toast("🏅 No Solana wallet address found in that text", "soft");
    const had = new Set(mine.map((m) => m.wallet));
    const add = got.filter((g) => !had.has(g.wallet));
    mine = [...mine, ...add].slice(0, 300);
    box.value = "";
    saveMine();
    x.toast(`🏅 ${add.length} wallets added to your list`, "soft");
  });
  $("wt-panel").addEventListener("click", (e) => {
    const drop = e.target.closest("[data-wtdrop]")?.dataset.wtdrop;
    if (drop) {
      mine = mine.filter((m) => m.wallet !== drop);
      return saveMine();
    }
    const b = e.target.closest("[data-wtfollow]");
    if (!b) return;
    const bad = x.follow(b.dataset.name, b.dataset.wtfollow);
    x.toast(
      bad
        ? `🏅 Not followed: ${bad}`
        : `🏅 ${b.dataset.name} is now in 🎭 copy practice, on paper`,
      "soft",
    );
    render();
  });
  render();
  x.every(30_000, tick);
  x.every(10_000, () => {
    render();
    readPaid();
  });
  setTimeout(tick, 15_000); // after the page's own first readings
  const f = await x.fomo().catch(() => null);
  known = (f?.traders || []).filter((t) => t.pnl30dUsd > 0);
  if (known.length && f.fetchedAt)
    $("wt-known-date").textContent = new Date(f.fetchedAt).toLocaleDateString(
      [],
      { month: "short", day: "numeric", year: "numeric" },
    );
  render();
}
// Debug/preview: what the tab knows.
export const status = () => ({
  coins,
  problem,
  paid,
  book,
  list: track.ranking(book),
});
