// 🔗 AutoBundle on the page: Auto follows one coin at a time, the best one
// that is not a copy of another coin (rules in bundlecore.js).
//   on its own   this page looks for the coin itself
//   docked       inside the PWE3D Exchange (?dock=1): the Exchange looks for
//                it and sends its pick; this page times the entry and the exits
// Buys go through Auto as always: practice wallet, rug gate, MEV guard, stops.

import {
  BUNDLE,
  STYLES,
  coinsFromPairs,
  createFinder,
  follow,
  newLead,
  ownLinks,
  usd,
} from "./bundlecore.js";

const $ = (id) => document.getElementById(id);
const SCAN_MS = { live: 45_000, sim: 8_000 };
const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
// Simulated coins are minutes old, small and have no name history.
const SIM_CFG = { minLiq: 3_000, minAgeMin: 0, minOriginal: 60 };

let x = null; // ctx from main.js
let finder = null;
let pool = { mint: "", at: 0, p: null };
const S = {
  on: false,
  cfg: { ...BUNDLE },
  lead: newLead(),
  rows: [],
  note: "",
  scannedAt: 0,
  busy: false,
  prevMode: "strategy",
};

/** Inside the Exchange, on the same site. Any other parent is ignored. */
export const docked = (() => {
  try {
    return (
      window.parent !== window &&
      /[?&]dock=1\b/.test(location.search) &&
      window.parent.location.origin === location.origin
    );
  } catch {
    return false;
  }
})();

export const isOn = () => S.on;
export const pickMint = () => S.lead.pick?.mint || "";
/** Auto may only buy the coin AutoBundle follows. */
export const mayBuy = (mint) => !S.on || mint === pickMint();

const text = (v, max) =>
  String(v ?? "")
    .trim()
    .slice(0, max);
const bounded = (v, lo, hi, or) =>
  Number.isFinite(Number(v)) && v !== "" && v !== null
    ? Math.min(hi, Math.max(lo, Number(v)))
    : or;
/** Settings from storage, the panel or the Exchange, kept inside limits. */
export function cleanCfg(c = {}, base = BUNDLE) {
  return {
    ...base,
    name: text(c.name, 24) || base.name,
    style: STYLES[c.style] ? c.style : base.style,
    minOriginal: bounded(c.minOriginal, 50, 100, base.minOriginal),
    minLiq: bounded(c.minLiq, 5_000, 5_000_000, base.minLiq),
  };
}
const scanCfg = () => (x.isSim() ? { ...S.cfg, ...SIM_CFG } : S.cfg);

const simCoin = (p) => ({
  chain: p.chain,
  mint: p.token.address,
  pool: p.pool,
  symbol: p.token.symbol,
  name: p.token.name,
  image: "",
  price: p.priceUsd,
  mcap: p.marketCap,
  liq: p.liquidity || 0,
  createdAt: Date.parse(p.createdAt),
  change: p.change,
  txns: p.txns,
  links: ownLinks(p.links || {}),
});
function makeFinder() {
  const src = x.isSim()
    ? {
        trending: async () =>
          (await x.sim.trendingPools()).map((p) => p.token.address),
        coins: async (mints) =>
          (await x.sim.trendingPools())
            .filter((p) => mints.includes(p.token.address))
            .map(simCoin),
        search: async (q) => (await x.sim.searchPools(q)).map(simCoin),
      }
    : {
        trending: x.trending,
        coins: async (mints) => coinsFromPairs(await x.pairs(mints)),
        search: async (q) => coinsFromPairs(await x.search(q)),
      };
  return createFinder(src, { sim: x.isSim(), skip: x.isPweCoin });
}

async function look() {
  if (S.busy || docked) return;
  S.busy = true;
  paint();
  try {
    finder ||= makeFinder();
    const r = await finder.scan(scanCfg());
    S.rows = r.rows;
    S.note = "";
    if (S.on) advance(r.rows);
  } catch (e) {
    S.note = `The coin list didn't load (${text(e.message, 60)}). Trying again`;
  } finally {
    S.scannedAt = Date.now();
    S.busy = false;
    paint();
  }
}
const state = () => (S.lead.pick ? x.term(S.lead.pick.mint) : null);
function advance(rows) {
  const r = follow(S.lead, rows, state(), S.cfg);
  setLead(r.lead, r.event, r.why);
}
function setLead(lead, event, why) {
  const before = pickMint();
  S.lead = lead;
  S.why = why;
  x.store.set("pwe.bundle.lead", lead);
  if (event === "pick" && pickMint() !== before) {
    x.notify(`🔗 ${S.cfg.name} follows ${why}. Practice only`, "queue");
    x.scanNow();
  }
}

/** Auto's candidate list while AutoBundle runs: the followed coin, only that. */
export async function candidates() {
  const k = S.lead.pick;
  if (!S.on || !k) return [];
  if (pool.mint !== k.mint || Date.now() - pool.at > 30_000) {
    const p = await x.pool(k).catch(() => null);
    if (p || pool.mint !== k.mint) pool = { mint: k.mint, at: Date.now(), p };
  }
  return pool.p ? [pool.p] : [];
}

export function start(cfg = S.cfg, { quiet = false } = {}) {
  if (!x.isSim() && !x.isSol()) {
    // The finder reads Solana. The page opens again there and carries on.
    x.store.set("pwe.bundle.on", true);
    return x.toSolana();
  }
  S.cfg = cleanCfg(cfg);
  if (!docked) x.store.set("pwe.bundle.cfg", S.cfg);
  if (!S.on) {
    S.prevMode = x.scanMode() === "bundle" ? "strategy" : x.scanMode();
    S.on = true;
    S.why = "";
    if (S.lead.pick && !state()?.holding) S.lead = newLead();
    x.store.set("pwe.bundle.on", true);
    x.setScanMode("bundle");
    x.setAuto(true);
    if (!quiet)
      x.toast(
        `🔗 ${S.cfg.name} on: it looks for the best coin that isn't a copy, and Auto follows it. Practice wallet`,
        "soft",
      );
  }
  S.scannedAt = 0;
  tick();
  paint();
}
/** Stops looking and buying. An open practice trade keeps its exits. */
export function stop({ auto = false, mode = "" } = {}) {
  if (!S.on) return;
  S.on = false;
  if (!state()?.holding) S.lead = newLead();
  x.store.set("pwe.bundle.on", false);
  x.store.set("pwe.bundle.lead", S.lead);
  if (!mode) x.setScanMode(S.prevMode);
  if (!auto) x.setAuto(false);
  x.toast(
    `🔗 ${S.cfg.name} off. An open practice trade keeps its exits`,
    "soft",
  );
  paint();
  tell();
}
/** Auto was switched off (its button, a kill switch or a daily limit). */
export const autoOff = () => stop({ auto: true });

function tick() {
  if (!S.on) return;
  if (!docked) {
    const wait = x.isSim() ? SCAN_MS.sim : SCAN_MS.live;
    if (Date.now() - S.scannedAt > wait) look();
    else if (!S.busy && !x.frozen()) advance(null);
  }
  paint();
}

// ---------- the Exchange around this page ----------
function tell(extra = {}) {
  if (!docked) return;
  const p = S.lead.pick;
  window.parent.postMessage(
    {
      pwe: "bundle",
      from: "terminal",
      on: S.on,
      mint: p?.mint || "",
      ...(p ? state() : {}),
      frozen: x.frozen(),
      ...extra,
    },
    location.origin,
  );
}
function hear(e) {
  if (e.origin !== location.origin || e.source !== window.parent) return;
  const m = e.data;
  if (m?.pwe !== "bundle" || m.from !== "exchange") return;
  if (m.cmd === "stop") return stop();
  if (m.cmd !== "start" && m.cmd !== "pick") return;
  if (m.cmd === "start" && !S.on) start(m.cfg);
  else if (m.cfg) S.cfg = cleanCfg(m.cfg);
  if (!S.on) return;
  const k = m.pick;
  if (!k) {
    // Never let go of a coin that is still held.
    if (!state()?.holding) setLead(newLead(), "", text(m.why, 160));
  } else if (MINT.test(k.mint) && MINT.test(k.pool) && k.mint !== pickMint()) {
    if (state()?.holding) return tell();
    setLead(
      {
        ...newLead(),
        since: Date.now(),
        pick: {
          mint: k.mint,
          pool: k.pool,
          symbol: text(k.symbol, 20),
          name: text(k.name, 60),
          score: bounded(k.score, 0, 100, 0),
          orig: bounded(k.orig, 0, 100, 0),
        },
      },
      "pick",
      text(m.why, 160) || text(k.symbol, 20),
    );
  }
  paint();
  tell();
}

// ---------- the button, the strip and the panel ----------
const pct = (v) =>
  Number.isFinite(v) ? `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%` : "–";
function stepText() {
  const k = S.lead.pick;
  if (docked && x.isSim())
    return "The simulator is on here. Set Data back to GeckoTerminal to follow the Exchange's pick";
  if (!k)
    return S.busy && !S.rows.length
      ? "Reading the trending coins…"
      : S.note ||
          S.why ||
          (docked
            ? "Waiting for the Exchange's pick"
            : "Looking for an original coin that is moving up");
  const t = state();
  if (x.frozen()) return `Frozen on ${k.symbol}`;
  if (t.holding)
    return `Holding ${k.symbol} ${pct(t.pnlPct)} · Auto runs the exits`;
  return `Following ${k.symbol} · ${t.title || "reading its chart"}`;
}
const BADGE = {
  original: ["✓ Original", "ok"],
  copy: ["✕ Copy", "bad"],
  unproven: ["? Unproven", "warn"],
};
function rowHtml(r) {
  const e = x.esc;
  const [label, cls] = BADGE[r.orig?.status] || ["Not checked yet", ""];
  const mine = r.coin.mint === pickMint();
  return `<li class="${r.ok ? "ok" : ""}${mine ? " mine" : ""}">
    <div><b>${e(r.coin.symbol)}</b> <small>${e(r.coin.name)}</small>
      <span class="bd-badge ${cls}">${label}${r.orig?.status === "original" ? ` ${r.orig.score}` : ""}</span>
      <span class="bd-score" title="Movement ${r.parts.move}/40, buyers ${r.parts.buyers}/25, originality ${r.parts.original}/20, liquidity ${r.parts.liquidity}/15">${r.score}</span></div>
    <small>${mine ? "Following now · " : ""}${e(r.why)} · ${usd(r.coin.liq)} liquidity</small>
    ${r.orig ? `<details><summary>Why</summary><ul>${r.orig.reasons.map((q) => `<li>${q.ok ? "✓" : "✕"} ${e(q.text)}</li>`).join("")}</ul></details>` : ""}
  </li>`;
}
let listHtml = "";
function paint() {
  const b = $("bundle-btn");
  if (!b) return;
  b.classList.toggle("on", S.on);
  b.setAttribute("aria-pressed", String(S.on));
  b.querySelector("b").textContent = S.on ? "ON" : "OFF";
  $("bundle-bar").hidden = !S.on;
  $("bundle-name-out").textContent = S.cfg.name;
  $("bundle-text").textContent = stepText();
  const k = S.lead.pick;
  $("bundle-orig").hidden = !k;
  if (k) $("bundle-orig").textContent = `✓ Original ${k.orig}/100`;
  $("bundle-go").textContent = S.on
    ? "Stop AutoBundle"
    : `Create ${S.cfg.name}`;
  $("bundle-go").classList.toggle("on", S.on);
  $("bundle-next").disabled = !k || !!state()?.holding || docked;
  if ($("bundle-panel").hidden) return;
  $("bundle-step").textContent = S.on
    ? stepText()
    : S.busy
      ? "Checking the coins…"
      : S.note ||
        "Off. Create it to start, or press Check coins to look first.";
  const html = docked
    ? "<li><small>The Exchange above shows the coin list.</small></li>"
    : S.rows.slice(0, 14).map(rowHtml).join("") ||
      "<li><small>No list yet.</small></li>";
  // An opened "Why" stays open while nothing in the list changed.
  if (html !== listHtml) $("bundle-list").innerHTML = listHtml = html;
}
function readForm() {
  S.cfg = cleanCfg(
    {
      name: $("bundle-name").value,
      style: $("bundle-style").value,
      minOriginal: $("bundle-min").value,
      minLiq: $("bundle-liq").value,
    },
    S.cfg,
  );
  if (!docked) x.store.set("pwe.bundle.cfg", S.cfg);
  showForm();
  paint();
}
function showForm() {
  $("bundle-name").value = S.cfg.name;
  $("bundle-style").value = S.cfg.style;
  $("bundle-min").value = S.cfg.minOriginal;
  $("bundle-min-out").textContent = S.cfg.minOriginal;
  $("bundle-liq").value = S.cfg.minLiq;
}

export function init(ctx) {
  x = ctx;
  S.cfg = cleanCfg(x.store.get("pwe.bundle.cfg", {}));
  if (!docked) S.lead = { ...newLead(), ...x.store.get("pwe.bundle.lead", {}) };
  $("bundle-style").innerHTML = Object.entries(STYLES)
    .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
    .join("");
  showForm();
  const panel = (open) => {
    $("bundle-panel").hidden = !open;
    if (open) paint();
  };
  $("bundle-btn").addEventListener("click", () =>
    panel($("bundle-panel").hidden),
  );
  $("bundle-more").addEventListener("click", () => panel(true));
  $("bundle-close").addEventListener("click", () => panel(false));
  $("bundle-stop").addEventListener("click", () => stop());
  $("bundle-go").addEventListener("click", () => {
    readForm();
    if (S.on) return stop();
    if (docked) return tell({ want: "start" });
    start();
  });
  $("bundle-look").hidden = docked;
  $("bundle-look").addEventListener("click", () => {
    readForm();
    look();
  });
  $("bundle-next").addEventListener("click", () => {
    const k = S.lead.pick;
    if (!k || state()?.holding) return;
    S.lead = {
      ...S.lead,
      pick: null,
      rest: { ...S.lead.rest, [k.mint]: Date.now() + S.cfg.restMin * 60_000 },
    };
    advance(S.rows);
    paint();
  });
  for (const id of ["bundle-name", "bundle-style", "bundle-min", "bundle-liq"])
    $(id).addEventListener("change", () => {
      readForm();
      S.scannedAt = 0;
    });
  $("bundle-min").addEventListener(
    "input",
    () => ($("bundle-min-out").textContent = $("bundle-min").value),
  );
  setInterval(tick, 2000);
  if (docked) {
    document.documentElement.classList.add("docked");
    window.addEventListener("message", hear);
    setInterval(tell, 1500);
    tell({ ready: true });
  } else if (x.store.get("pwe.bundle.on", false)) {
    // After a reload it goes on only if it was still running.
    start(S.cfg, { quiet: true });
  }
  paint();
}

/** For the console and the browser test. */
export const status = () => ({
  on: S.on,
  docked,
  cfg: S.cfg,
  lead: S.lead,
  text: stepText(),
  term: state(),
  rows: S.rows.map((r) => [
    r.coin.symbol,
    r.score,
    r.ok,
    r.orig?.status,
    r.why,
  ]),
});
