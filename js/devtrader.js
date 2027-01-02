// 🎭 Developer + Trader panel (Eugenius, 2026-12-23: "be a developer and a
// trader at the same time"). The trader half copies leader wallets on paper
// (copylead.js), the developer half is the launch desk (devdesk.js). PWE
// coins are never copied or auto-traded, and nothing here signs or deploys.
// main.js passes in what it needs through init(ctx).

import * as copy from "./copylead.js?v=e363210a";
import * as desk from "./devdesk.js?v=e363210a";
import { solscan } from "./wallets.js?v=e363210a";

const COPIES_KEPT = 400; // closed copies kept per book
const $ = (id) => document.getElementById(id);
let x = null; // ctx
let leaders = []; // the ones he picked, at most 5
let auto = []; // the 🏅 top five, followed by themselves
let on = true;
let act = true;
let open = false;
let copies = { live: [], sim: [] };
const snaps = new Map(); // wallet -> snapshot (memory only)
const errors = new Map(); // wallet -> last reading problem
const log = []; // newest first: { at, text }
const asked = new Set(); // sell prompts already shown
let turn = 0;
let busy = false;
let simAt = 0; // start of the simulator session the leaders belong to
let trades = {}; // book|token -> { name, wallet, amount, entry, symbol, pool, chain }
let deskState = { start: "", done: {}, rules: {}, coin: desk.LAUNCH_ORDER[0] };
let calc = { volume: 100_000, cap: 100_000 };

const kind = () => (x.isSim() ? "sim" : "live");
const book = () => copies[kind()];
const isMine = (wallet) => leaders.some((l) => l.wallet === wallet);
const followed = () => [...leaders, ...auto.filter((l) => !isMine(l.wallet))];
const active = () => (x.isSim() ? copy.SIM_LEADERS : followed());
const running = () => on && (x.isSim() || x.isSol());
const nameOf = (w) =>
  [...followed(), ...copy.SIM_LEADERS].find((l) => l.wallet === w)?.name || "?";
const money = (v) => `${v < 0 ? "−" : "+"}$${Math.abs(v).toFixed(2)}`;
const pct = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(0)}%`;

function note(text) {
  log.unshift({ at: Date.now(), text });
  log.length = Math.min(log.length, 40);
}
function saveCopies() {
  const k = kind();
  const l = copies[k];
  const done = l.filter((c) => c.closedAt);
  if (done.length > COPIES_KEPT) {
    const drop = new Set(done.slice(0, done.length - COPIES_KEPT));
    copies[k] = l.filter((c) => !drop.has(c));
  }
  x.store.set(`pwe.lead.copies.${k}`, copies[k]);
}

// ---------- trader: read one leader per turn ----------
async function readWallet(l) {
  if (x.isSim())
    return copy.simHoldings(l, await x.pools(), await x.nativeUsd());
  return x.walletHoldings(l.wallet);
}
async function readNext() {
  const list = active();
  if (!list.length) return;
  if (!x.isSim() && !x.walletSlot()) return; // the shared source needs a pause
  const l = list[turn++ % list.length];
  const mode = kind();
  let next;
  try {
    next = copy.snapshot(await readWallet(l));
  } catch (e) {
    errors.set(l.wallet, e.message);
    if (/rate limit/i.test(e.message)) x.walletBusy();
    return;
  }
  if (mode !== kind()) return;
  const prev = snaps.get(l.wallet);
  if (copy.badRead(prev, next)) return;
  errors.delete(l.wallet);
  snaps.set(l.wallet, next);
  await leaderSells(l, next);
  const d = copy.diff(prev, next);
  if (d.bought.length) await leaderBuys(l, prev, next, d, mode);
}

async function leaderSells(l, snap) {
  let changed = false;
  copies[kind()] = book().map((c) => {
    if (c.closedAt || c.wallet !== l.wallet || !copy.leaderOut(c, snap))
      return c;
    changed = true;
    const r = copy.closeForLeader(c);
    note(`${l.name} sold ${c.symbol}: copy closed ${pct(r.pct)}`);
    return r;
  });
  if (changed) saveCopies();
  for (const [id, t] of Object.entries(trades))
    if (
      t.wallet === l.wallet &&
      t.chain === chainNow() &&
      (snap.coins.get(t.token) || 0) < t.amount * 0.5
    )
      askSell(id, t, `${l.name} sold`);
}

async function leaderBuys(l, prev, next, d, mode) {
  if (l.leaving) return; // out of the top five: only its sales matter now
  // The dearest coins matter; a wallet can be sent hundreds of dust coins.
  const ask = [...d.bought.slice(0, 20), ...d.sold.slice(0, 10)].map(
    (c) => c.address,
  );
  const pairs = new Map(
    (await x.pairs(ask).catch(() => [])).map((p) => [p.token.address, p]),
  );
  if (mode !== kind()) return;
  const px = new Map([...pairs].map(([a, p]) => [a, p.priceUsd]));
  const how = copy.paidFor(prev, next, d, px, await x.nativeUsd());
  for (const b of d.bought) {
    const pair = pairs.get(b.address);
    if (!pair || b.amount * pair.priceUsd < copy.COPY.minBuyUsd) continue;
    const sym = pair.token.symbol;
    if (x.isPweCoin(b.address)) {
      note(`${l.name} has ${sym}: a PWE coin, never copied`);
      continue;
    }
    if (!how.paid) {
      note(`${l.name} got ${sym} without paying for it: not copied`);
      continue;
    }
    const mine = book().filter((c) => !c.closedAt && c.wallet === l.wallet);
    if (mine.length >= copy.COPY.maxOpen) {
      note(`${l.name} bought ${sym}: ${mine.length} copies already open`);
      continue;
    }
    if (mine.some((c) => c.token === b.address)) continue;
    const code = x.code(pair);
    const safety = await x.safety(pair).catch(() => null);
    if (mode !== kind()) return;
    const fails = copy.copyFails(
      { pair, safety, code: code.code, codeOk: code.ok, leaderPx: how.px },
      { sim: x.isSim() },
    );
    if (fails.length) {
      note(`${l.name} bought ${sym}, skipped: ${fails[0]}`);
      continue;
    }
    // Judged on the record before this copy.
    const proven = copy.score(book(), l.wallet).proven;
    book().push(copy.openCopy({ leader: l, pair, leaderAmount: b.amount }));
    saveCopies();
    note(`${l.name} bought ${sym}: paper copy opened`);
    // Not awaited: a slow price source must not stop the readings.
    if (proven)
      practiceCopy(l, pair, b.amount).catch((e) =>
        note(`${sym}: no practice buy, ${e.message}`),
      );
  }
}

// ---------- a proven leader's buy goes to the practice wallet ----------
const chainNow = () => (x.isSim() ? "sim" : "solana");
async function practiceCopy(l, pair, amount) {
  const sym = pair.token.symbol;
  if (!act || !x.autoOn()) {
    x.notify(
      `🎭 ${l.name} (proven on paper) bought ${sym}. Turn 🤖 Auto on to follow in practice.`,
      "queue",
    );
    return;
  }
  const s = await x.practiceBuy(
    pair,
    `Auto practice buy on 🎭 Copy: ${l.name} bought ${sym}`,
  );
  if (!s.id) return note(`${sym}: no practice buy, ${s.refused}`);
  trades[s.id] = {
    name: l.name,
    wallet: l.wallet,
    amount,
    entry: s.entry,
    symbol: sym,
    token: pair.token.address,
    pool: pair.pool,
    chain: chainNow(),
  };
  x.store.set("pwe.lead.trades", trades);
}

// Auto never takes the profit itself: it asks, once per reason.
function askSell(id, t, why) {
  const key = `${id}:${why}`;
  if (asked.has(key) || !x.isHeld(id)) return;
  asked.add(key);
  x.notify(
    `🎭 ${t.symbol}: ${why}. Sell your practice copy? Your call.`,
    "queue",
  );
  x.sellPrompt({
    title: `🎭 ${why} · ${t.symbol}`,
    text: `Practice copy of ${t.name}`,
    pool: t.pool,
    token: t.token,
  });
}

// ---------- the 🏅 top five ----------
// Open paper copies or practice trades of this wallet, simulator left out.
const hasOpen = (wallet) =>
  copies.live.some((c) => !c.closedAt && c.wallet === wallet) ||
  Object.values(trades).some(
    (t) => t.wallet === wallet && t.chain === "solana",
  );
let autoWant = []; // [{ name, wallet }]
export function setAuto(want) {
  autoWant = want;
  const next = copy.nextAuto(auto, want, hasOpen);
  if (JSON.stringify(next) === JSON.stringify(auto)) return;
  const on = (list) => new Set(list.map((l) => l.wallet));
  const [was, is] = [on(auto), on(next)];
  for (const l of next)
    if (!was.has(l.wallet)) note(`${l.name} joined your top five`);
  for (const l of auto)
    if (!is.has(l.wallet)) {
      if (!isMine(l.wallet)) snaps.delete(l.wallet);
      note(`${l.name} left your top five`);
    }
  auto = next;
  x.store.set("pwe.lead.auto", auto);
  render();
}
// How the copies of one followed wallet do, for the 🏅 tab.
export const recordOf = (wallet) => ({
  ...copy.score(copies.live, wallet),
  on,
  proof: copy.COPY.proof,
  error: errors.get(wallet) || "",
  read: snaps.has(wallet),
});

async function markCopies() {
  const mode = kind();
  const openNow = book().filter((c) => !c.closedAt);
  const mineIds = Object.entries(trades).filter(
    ([, t]) => t.chain === chainNow(),
  );
  for (const [id] of mineIds)
    if (!x.isHeld(id)) {
      delete trades[id];
      x.store.set("pwe.lead.trades", trades);
    }
  const want = [
    ...new Set([
      ...openNow.map((c) => c.token),
      ...mineIds.map(([, t]) => t.token),
    ]),
  ];
  if (!want.length) return;
  let list;
  try {
    list = await x.pairs(want);
  } catch {
    return; // the price source is down, not the coins
  }
  if (mode !== kind()) return;
  const by = new Map(list.map((p) => [p.token.address, p]));
  copies[mode] = book().map((c) => {
    if (c.closedAt) return c;
    const n = copy.stepCopy(c, by.get(c.token));
    if (n.closedAt)
      note(
        `${nameOf(c.wallet)} copy of ${c.symbol} closed ${pct(n.pct)}: ${n.why}`,
      );
    return n;
  });
  saveCopies();
  for (const [id, t] of mineIds) {
    const px = by.get(t.token)?.priceUsd;
    if (trades[id] && px >= t.entry * (1 + copy.COPY.targetPct / 100))
      askSell(id, t, `target +${copy.COPY.targetPct}% reached`);
  }
}

async function tick() {
  if (busy || !running()) return;
  busy = true;
  try {
    if (x.isSim()) {
      const at = x.simStart();
      if (at !== simAt) {
        // A new simulator session has other coins: its record starts over.
        const known = x.store.get("pwe.lead.simAt", 0);
        if (known !== at) {
          copies.sim = [];
          saveCopies();
          x.store.set("pwe.lead.simAt", at);
        }
        copy.resetSimLeaders();
        for (const l of copy.SIM_LEADERS) snaps.delete(l.wallet);
        simAt = at;
      }
    }
    // Simulated wallets have no reading limit.
    const n = x.isSim() ? active().length : 1;
    for (let i = 0; i < n; i++) await readNext();
    await markCopies();
    if (auto.some((l) => l.leaving)) setAuto(autoWant); // may be free to go
  } catch (e) {
    console.warn("Developer + Trader:", e);
  } finally {
    busy = false;
  }
}

// ---------- painting ----------
let last = {};
// Repaint only on a change, so clicks and hover titles aren't cut off.
function paint(id, html) {
  if (last[id] === html) return;
  last[id] = html;
  $(id).innerHTML = html;
}
function record(s) {
  if (s.proven) return `<b class="dt-ok">✓ proven</b>`;
  if (s.failed) return `<b class="dt-bad">✗ not copied</b>`;
  return `${s.n}/${copy.COPY.proof} copies`;
}
function renderTrader() {
  const e = x.esc;
  const sim = x.isSim();
  const rows = active().map((l) => {
    const s = copy.score(book(), l.wallet);
    const err = !sim && errors.get(l.wallet);
    const luck = s.net > 0 && s.netExBest <= 0;
    return (
      `<tr><td>${sim ? `<b>${e(l.name)}</b>` : `<a href="${e(solscan(l.wallet))}" target="_blank" rel="noopener" title="Open on Solscan: ${e(l.wallet)}"><b>${e(l.name)}</b> ↗</a>`}${l.auto ? ` <span class="muted">${l.leaving ? "left the top five" : "🏅 top five"}</span>` : ""}<small>${sim ? "simulated" : err ? e(err) : snaps.has(l.wallet) ? "reading" : "first reading soon"}</small></td>` +
      `<td>${record(s)}</td><td>${s.n ? `${s.wins} of ${s.n}` : "–"}</td>` +
      `<td class="${s.n ? (s.net < 0 ? "stop" : "tp") : ""}">${s.n ? money(s.net) : "–"}${luck ? `<small>one lucky copy</small>` : ""}</td>` +
      `<td>${s.open}</td>` +
      `<td>${sim || l.auto ? "" : `<button type="button" class="btn small-btn" data-dtdrop="${e(l.wallet)}" aria-label="Stop following ${e(l.name)}">✕</button>`}</td></tr>`
    );
  });
  paint(
    "dt-leaders",
    rows.join("") ||
      `<tr><td colspan="6">No leaders yet: add a wallet below.</td></tr>`,
  );
  const opened = book().filter((c) => !c.closedAt);
  paint(
    "dt-open",
    opened.length
      ? opened
          .map(
            (c) =>
              `<li><b>${e(c.symbol)}</b> ${e(nameOf(c.wallet))} <span class="${copy.netPct(c) < 0 ? "stop" : "tp"}">${pct(copy.netPct(c))}</span></li>`,
          )
          .join("")
      : `<li class="muted">None open</li>`,
  );
  paint(
    "dt-log",
    log.length
      ? log
          .slice(0, 8)
          .map(
            (r) =>
              `<li><time>${new Date(r.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time> ${e(r.text)}</li>`,
          )
          .join("")
      : `<li class="muted">Nothing yet. A leader's first reading only sets the starting point.</li>`,
  );
  $("dt-add").hidden = sim;
  $("dt-state").textContent = !on
    ? "off"
    : running()
      ? sim
        ? "simulated leaders"
        : `one wallet every 5 s, ${active().length * 5} s for all`
      : "Solana only";
}
function renderDesk() {
  const e = x.esc;
  const coins = new Map(x.coins().map((c) => [c.symbol, c]));
  paint(
    "dt-coins",
    desk
      .schedule(deskState.start)
      .map(({ symbol, date }) => {
        const c = coins.get(symbol);
        const p = x.coinPool(symbol);
        const n = desk.checksDone(deskState.done[symbol]);
        const fee =
          p && desk.paysCreator(p.dex)
            ? desk.creatorFees({
                volumeUsd: p.volume?.h24,
                mcUsd: p.marketCap,
                solUsd: x.solUsdNow(),
              })
            : null;
        return (
          `<tr data-dtcoin="${e(symbol)}" class="${symbol === deskState.coin ? "sel" : ""}"><td><button type="button" class="dt-pick">$${e(symbol)}</button></td>` +
          `<td>${date ? date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) : "no date"}</td>` +
          `<td class="${n === desk.CHECKS.length ? "tp" : ""}">${n}/${desk.CHECKS.length}</td>` +
          `<td>${p ? "● live" : c?.address ? "no pool yet" : "not launched"}</td>` +
          `<td>${fee ? `~$${fee.usd.toFixed(2)}<small>${fee.pct}%</small>` : "–"}</td></tr>`
        );
      })
      .join(""),
  );
  const sym = deskState.coin;
  const done = deskState.done[sym] || {};
  $("dt-coin-name").textContent = `$${sym}`;
  paint(
    "dt-checks",
    desk.CHECKS.map(
      ([k, t]) =>
        `<li><label class="check"><input type="checkbox" data-dtck="${k}"${done[k] ? " checked" : ""}/> ${e(t)}</label></li>`,
    ).join(""),
  );
  const bad = desk.walletProblems({
    coins: [...coins.values()],
    trading: x.tradingWallets(),
    leaders: followed().map((l) => l.wallet),
  });
  paint(
    "dt-line",
    bad.length
      ? bad.map((b) => `<b class="dt-bad">⚠ ${e(b)}</b>`).join("<br/>")
      : `<span class="muted">PWE coins are never copied or auto-traded. Keep the dev wallet and the trading wallet apart.</span>`,
  );
  $("dt-rules-text").value = desk.rulesText(
    sym,
    deskState.rules,
    coins.get(sym)?.dev,
  );
  const f = desk.creatorFees({
    volumeUsd: calc.volume,
    mcUsd: calc.cap,
    solUsd: x.solUsdNow(),
  });
  $("dt-fee").textContent = f
    ? `${f.pct}% of each trade: about $${f.usd.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
    : "Waiting for the SOL price";
}
function render() {
  const s = active().filter((l) => copy.score(book(), l.wallet).proven).length;
  $("dt-count").textContent = `${s}/${active().length}`;
  if (!open) return;
  renderTrader();
  renderDesk();
}
const saveDesk = () => x.store.set("pwe.desk", deskState);

function setOpen(v) {
  open = v;
  $("dt-panel").hidden = !v;
  $("dt-tab").classList.toggle("open", v);
  $("dt-tab").setAttribute("aria-expanded", String(v));
  if (v) {
    x.closeOthers();
    if (!x.isSim()) x.nativeUsd().then(render, () => {});
  }
  render();
}
let addLeader = () => "still loading, try again";
// For the 🏅 wallet tracker: "" when it is followed now, else the reason.
export const follow = (name, wallet) => addLeader(name, wallet);
export const follows = (wallet) =>
  isMine(wallet) || auto.some((l) => l.wallet === wallet && !l.leaving);
export const hide = () => open && setOpen(false);
export const isOn = () => on;
export function setOn(v) {
  on = v;
  x.store.set("pwe.lead.on", v);
  $("dt-on").checked = v;
  if (!v) snaps.clear(); // a pause must not turn into late buys
  render();
}
// Extra fields for a practice position that is a copy (see armStop).
export const copyStop = () => ({
  copy: true,
  hold: true, // closes on the rug alarm or its own stop; the rest is his call
  ladder: true,
  tps: [],
  tpHit: 0,
  planStop: 0,
  fib: false,
});

export async function init(ctx) {
  x = ctx;
  on = x.store.get("pwe.lead.on", true);
  act = x.store.get("pwe.lead.act", true);
  copies = {
    live: x.store.get("pwe.lead.copies.live", []),
    sim: x.store.get("pwe.lead.copies.sim", []),
  };
  trades = x.store.get("pwe.lead.trades", {});
  auto = x.store.get("pwe.lead.auto", []);
  autoWant = auto.filter((l) => !l.leaving);
  deskState = { ...deskState, ...x.store.get("pwe.desk", {}) };
  $("dt-on").checked = on;
  $("dt-act").checked = act;
  $("dt-start").value = deskState.start;
  for (const [k, v] of Object.entries(desk.cleanRules(deskState.rules)))
    $("dt-rules").elements[k].value = v;
  $("dt-tab").addEventListener("click", () => setOpen(!open));
  $("dt-hide").addEventListener("click", () => setOpen(false));
  $("dt-on").addEventListener("change", (e) => setOn(e.target.checked));
  $("dt-act").addEventListener("change", (e) => {
    act = e.target.checked;
    x.store.set("pwe.lead.act", act);
  });
  const saveLeaders = () => {
    x.store.set("pwe.lead.wallets", leaders);
    render();
  };
  addLeader = (name, wallet) => {
    const bad = copy.leaderProblem(wallet, leaders);
    if (bad) return bad;
    leaders.push({
      name: name.trim().slice(0, 24) || `Wallet ${wallet.slice(0, 4)}`,
      wallet,
    });
    saveLeaders();
    return "";
  };
  $("dt-add").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const bad = addLeader(f.name.value, f.wallet.value.trim());
    if (bad) return x.toast(`🎭 Not added: ${bad}`, "soft");
    e.target.reset();
  });
  $("dt-leaders").addEventListener("click", (e) => {
    const b = e.target.closest("[data-dtdrop]");
    if (!b) return;
    leaders = leaders.filter((l) => l.wallet !== b.dataset.dtdrop);
    // Still in the top five: it stays followed, with its copies.
    if (auto.some((l) => l.wallet === b.dataset.dtdrop)) return saveLeaders();
    snaps.delete(b.dataset.dtdrop);
    // Its open paper copies can't be followed any more.
    copies.live = copies.live.filter(
      (c) => c.closedAt || c.wallet !== b.dataset.dtdrop,
    );
    x.store.set("pwe.lead.copies.live", copies.live);
    saveLeaders();
  });
  $("dt-start").addEventListener("change", (e) => {
    deskState.start = e.target.value;
    saveDesk();
    render();
  });
  $("dt-coins").addEventListener("click", (e) => {
    const tr = e.target.closest("[data-dtcoin]");
    if (!tr) return;
    deskState.coin = tr.dataset.dtcoin;
    saveDesk();
    render();
  });
  $("dt-checks").addEventListener("change", (e) => {
    const k = e.target.dataset.dtck;
    if (!k) return;
    (deskState.done[deskState.coin] ||= {})[k] = e.target.checked;
    saveDesk();
    render();
  });
  $("dt-rules").addEventListener("input", (e) => {
    deskState.rules = desk.cleanRules({
      ...deskState.rules,
      [e.target.name]: e.target.value,
    });
    saveDesk();
    render();
  });
  $("dt-calc").addEventListener("input", (e) => {
    calc = { ...calc, [e.target.name]: Number(e.target.value) || 0 };
    render();
  });
  $("dt-copy-rules").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("dt-rules-text").value);
      x.toast("🎭 Rules copied. Post only what you will keep.", "soft");
    } catch {
      $("dt-rules-text").select();
      x.toast("Press Ctrl+C to copy the rules", "soft");
    }
  });
  leaders = x.store.get("pwe.lead.wallets", null);
  if (!leaders) {
    leaders = copy.pickLeaders(await x.topTraders().catch(() => []));
    if (leaders.length) x.store.set("pwe.lead.wallets", leaders);
  }
  render();
  x.every(5_000, tick);
  x.every(2_000, render);
}
// Debug/preview: what the panel knows.
export const status = () => ({
  leaders: active().map((l) => ({ ...l, ...copy.score(book(), l.wallet) })),
  copies: book(),
  trades,
  log,
  errors: Object.fromEntries(errors),
});
