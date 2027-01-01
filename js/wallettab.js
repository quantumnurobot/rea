// 🏅 Wallet tracker tab: reads one pump.fun coin's trades at a time, keeps the
// record (wallets.js) in this browser and lists the wallets that are ahead.
// "Follow" hands a wallet to copy practice, on paper. Nothing here trades.

import * as track from "./wallets.js?v=c4da8d2b";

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
let look = ""; // the row whose trades are open: "list:wallet"
let html = "";
let auto = true; // follow the top five by themselves
let top = []; // their wallets, best first
let topAt = 0; // when the places were last given out
let removed = []; // wallets he took out of the top five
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

// Gives out the five places and hands them to copy practice, on paper.
function pickTop(now = Date.now()) {
  rows ||= track.ranking(book);
  const renew = now - topAt >= track.TOP.everyMs;
  if (renew) topAt = now;
  const five = auto ? track.topFive(rows, top, { skip: removed, renew }) : [];
  top = five.map((r) => r.wallet);
  const names = listed();
  x.setAuto(
    top.map((wallet) => ({ wallet, name: names.get(wallet) || short(wallet) })),
  );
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
    pickTop();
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

// Every wallet with a place on the tab -> its name.
const listed = () =>
  new Map([
    ...top.map((w) => [w, short(w)]),
    ...rows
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
  `<a href="${x.esc(track.solscan(w))}" target="_blank" rel="noopener" title="Open on Solscan: ${x.esc(w)}">${x.esc(short(w))} ↗</a>`;
const lookBtn = (list, w) =>
  `<button type="button" class="btn small-btn" data-wtlook="${list}:${x.esc(w)}" aria-expanded="${look === `${list}:${w}`}" title="Recent trades and profit">Trades</button> `;
// The opened row under a wallet: its last coins, and Solscan for the rest.
function lookRow(list, w, cols) {
  if (look !== `${list}:${w}`) return "";
  const e = x.esc;
  const lines = track
    .recent(book, w)
    .map(
      (c) =>
        `<li><time>${ago(c.at)}</time> <b>${e(c.symbol)}</b> ${c.buys} bought, ${c.sells} sold · ${c.pnl == null ? "no profit seen yet" : `<span class="${c.pnl < 0 ? "stop" : "tp"}">${usd(c.pnl)}</span>`}</li>`,
    )
    .join("");
  const j = book.wallets[w] && track.judge(book.wallets[w]);
  return (
    `<tr class="wt-look"><td colspan="${cols}">${j ? `<b>Profit seen: <span class="${j.pnl < 0 ? "stop" : "tp"}">${usd(j.pnl)}</span></b> on trades of $${track.TRACK.minTradeUsd}+ this terminal read` : ""}` +
    `<ul class="dt-list">${lines || `<li class="muted">This terminal hasn't read a trade by this wallet yet</li>`}</ul>` +
    `<a href="${e(track.solscan(w, true))}" target="_blank" rel="noopener">All its trades on Solscan ↗</a></td></tr>`
  );
}

function copyCell(wallet) {
  const r = x.recordOf(wallet);
  const state = !r.on
    ? "🎭 copy practice is off"
    : r.error
      ? r.error
      : r.proven
        ? "✓ proven on paper"
        : r.failed
          ? "✗ loses on paper"
          : r.read
            ? `${r.n} of ${r.proof} copies closed`
            : "first reading soon";
  return `<td class="${r.n ? (r.net < 0 ? "stop" : "tp") : ""}">${r.n ? usd(r.net) : "–"}${r.open ? ` · ${r.open} open` : ""}<small>${x.esc(state)}</small></td>`;
}
function topRows(names) {
  const by = new Map(rows.map((r) => [r.wallet, r]));
  const need = track.TRACK.minCoins;
  return Array.from({ length: track.TOP.size }, (_, i) => {
    const r = by.get(top[i]);
    if (!r)
      return `<tr class="wt-free"><td><b>${i + 1}.</b> Free place</td><td colspan="4">${i === top.length ? "Filled when another wallet on the list is in profit" : ""}</td></tr>`;
    const name = names.get(r.wallet);
    return (
      `<tr><td><b>${i + 1}.</b> ${name === short(r.wallet) ? "" : `<b>${x.esc(name)}</b> `}${link(r.wallet)}<small>${r.state === "ranked" ? "✓ passes the checks" : `early: ${r.coins} of ${need} coins`}</small></td>` +
      `<td class="tp">${usd(r.pnl)}</td><td>${r.wins} of ${r.coins}</td>${copyCell(r.wallet)}` +
      `<td class="wt-do">${lookBtn("top", r.wallet)}<button type="button" class="btn small-btn" data-wtout="${x.esc(r.wallet)}" aria-label="Take ${x.esc(name)} out of the top five" title="Take out: the next one moves up">✕</button></td></tr>` +
      lookRow("top", r.wallet, 5)
    );
  }).join("");
}

function render() {
  rows ||= track.ranking(book);
  const ranked = rows.filter((r) => r.state === "ranked").length;
  $("wt-count").textContent = ranked;
  if (!open) return;
  const names = listed();
  const named = new Set([...known, ...mine].map((k) => k.wallet));
  const need = track.TRACK.minCoins;
  const body =
    rows
      .slice(0, SHOWN)
      .map((r, i) => {
        const name = names.get(r.wallet) || short(r.wallet);
        return (
          `<tr><td><b>${i + 1}.</b> ${named.has(r.wallet) ? `<b>${x.esc(name)}</b> ` : ""}${link(r.wallet)}<small>${r.state === "ranked" ? "✓ passes the checks" : `early: ${r.coins} of ${need} coins`}</small></td>` +
          `<td class="tp">${usd(r.pnl)}</td><td>${r.wins} of ${r.coins}</td><td>${r.trades}</td><td>${ago(r.seen)}</td>` +
          `<td class="wt-do">${lookBtn("list", r.wallet)}${followCell(r.wallet, name)}</td></tr>` +
          lookRow("list", r.wallet, 6)
        );
      })
      .join("") ||
    `<tr><td colspan="6">No wallet in profit yet. Keep the terminal open: each coin takes about 30 seconds.</td></tr>`;
  const fomo = known
    .map(
      (k) =>
        `<tr><td><b>@${x.esc(k.handle)}</b> ${link(k.wallet)}</td><td class="tp">${usd(k.pnl30dUsd)}</td><td>${Number(k.trades30d) || 0}</td><td class="wt-do">${lookBtn("fomo", k.wallet)}${followCell(k.wallet, `@${k.handle}`)}</td></tr>${lookRow("fomo", k.wallet, 4)}`,
    )
    .join("");
  const own = mine
    .map((m) => {
      const w = book.wallets[m.wallet];
      const j = w && track.judge(w);
      return (
        `<tr><td><b>${x.esc(m.name)}</b> ${link(m.wallet)}</td>` +
        `<td class="${j ? (j.pnl < 0 ? "stop" : "tp") : ""}">${j ? usd(j.pnl) : "–"}<small>${j ? x.esc(j.why) || `${j.wins} of ${j.coins} won` : "not seen yet"}</small></td>` +
        `<td class="wt-do">${lookBtn("mine", m.wallet)}${followCell(m.wallet, m.name)}</td>` +
        `<td><button type="button" class="btn small-btn" data-wtdrop="${x.esc(m.wallet)}" aria-label="Remove ${x.esc(m.name)}">✕</button></td></tr>` +
        lookRow("mine", m.wallet, 4)
      );
    })
    .join("");
  const news =
    feed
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
  const five = auto ? topRows(names) : "";
  $("wt-top-box").hidden = !auto;
  $("wt-back").hidden = !removed.length;
  $("wt-back").textContent = `Put back ${removed.length} removed`;
  const all = five + body + fomo + own + news;
  if (html === all) return; // keep clicks and hover titles
  html = all;
  $("wt-top").innerHTML = five;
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
}
export const hide = () => open && setOpen(false);

export async function init(ctx) {
  x = ctx;
  on = x.store.get("pwe.track.on", true);
  const had = x.store.get(KEY, null);
  if (had?.coins && had?.wallets) book = had;
  mine = x.store.get("pwe.track.mine", []);
  x.names(mine);
  auto = x.store.get("pwe.track.auto", true);
  removed = x.store.get("pwe.track.removed", []);
  top = x.store.get("pwe.lead.auto", []).filter((l) => !l.leaving);
  top = top.map((l) => l.wallet);
  $("wt-on").checked = on;
  $("wt-auto").checked = auto;
  const saveTop = () => {
    x.store.set("pwe.track.auto", auto);
    x.store.set("pwe.track.removed", removed);
    pickTop();
    render();
  };
  $("wt-auto").addEventListener("change", (e) => {
    auto = e.target.checked;
    topAt = 0;
    saveTop();
  });
  $("wt-back").addEventListener("click", () => {
    removed = [];
    topAt = 0;
    saveTop();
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
    const see = e.target.closest("[data-wtlook]")?.dataset.wtlook;
    if (see) {
      look = look === see ? "" : see;
      return render();
    }
    const out = e.target.closest("[data-wtout]")?.dataset.wtout;
    if (out) {
      removed = [...removed, out].slice(-200);
      return saveTop();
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
  pickTop();
  render();
  x.every(30_000, tick);
  x.every(10_000, render);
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
  book,
  top,
  list: track.ranking(book),
});
