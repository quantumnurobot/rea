// 🛡 Rug gate (before any auto buy) and 🚨 rug-watch (on open practice
// positions), for Base and Solana. Pure rules plus small fetch helpers.
//
// Gate checks, where the data can be reached from a browser:
//   Base   GoPlus token security: honeypot, can't sell, mintable, hidden
//          owner, owner can change balances, taxes, top-10 holders, creator
//          share, LP holders (burned/locked); honeypot.is buy/sell simulation.
//   Solana Jupiter audit: mint and freeze authority, top-10 holders, dev
//          share, dev's earlier launches; Raydium LP burned %. Gaps are
//          filled by the 🛟 backup check (solbackup.js): the mint account on
//          the Solana chain, RugCheck and DEX Screener.
// Anything a source can't answer is "unknown": shown, and blocking only when
// the strict switch is on. On Solana, a coin that neither the main nor the
// backup check can vouch for (mint authority, freeze authority and top
// holders all known) is skipped while `vouch` is on (the default).

import * as backup from "./solbackup.js?v=a617e5d9";

export const RUG_DEFAULTS = {
  maxTop10Pct: 35,
  maxDevPct: 10,
  minLpSafePct: 90, // LP burned or locked
  maxTaxPct: 10,
  maxDevLaunches: 10, // Solana: the dev launched this many coins before
  strict: false, // also block when LP safety is unknown
  vouch: true, // Solana: skip a coin no safety check can vouch for
  // rug-watch
  liqDropPct: 40, // pool liquidity down this much from entry: exit
  fastDropPct: 30, // price down this much inside a minute: exit
  retracePct: 35, // price down this much from its high since entry: exit
  pakDropPct: 15, // ...or this much when the Pakwone code has turned RG (the short trend)
};

const BURN = new Set([
  "0x0000000000000000000000000000000000000000",
  "0x000000000000000000000000000000000000dead",
  "0xdead000000000000000042069420694206942069",
]);
const num = (v) =>
  v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v);

// GoPlus (Base) token_security result for one token -> plain facts.
export function factsFromGoPlus(r) {
  if (!r) return null;
  const yes = (k) => r[k] === "1";
  const lp = Array.isArray(r.lp_holders) ? r.lp_holders : [];
  let lpSafe = null;
  if (lp.length) {
    lpSafe = 0;
    for (const h of lp) {
      const share = (num(h.percent) ?? 0) * 100;
      if (BURN.has(String(h.address).toLowerCase()) || h.is_locked === 1)
        lpSafe += share;
    }
  }
  const holders = Array.isArray(r.holders) ? r.holders : [];
  const top10 = holders.length
    ? holders
        .filter((h) => !BURN.has(String(h.address).toLowerCase()))
        .slice(0, 10)
        .reduce((s, h) => s + (num(h.percent) ?? 0) * 100, 0)
    : null;
  // Biggest single wallet: burns, locks and contracts (pools) don't count.
  const wallets = holders.filter(
    (h) =>
      !BURN.has(String(h.address).toLowerCase()) &&
      Number(h.is_contract) !== 1 &&
      Number(h.is_locked) !== 1,
  );
  const topHolder = wallets.length
    ? Math.max(...wallets.map((h) => (num(h.percent) ?? 0) * 100))
    : null;
  return {
    honeypot: yes("is_honeypot"),
    cannotSell: yes("cannot_sell_all") || yes("cannot_buy"),
    mintOff: r.is_mintable === undefined ? null : !yes("is_mintable"),
    freezeOff: yes("transfer_pausable") ? false : true,
    owner: [
      yes("hidden_owner") && "hidden owner",
      yes("owner_change_balance") && "owner can change balances",
      yes("can_take_back_ownership") && "owner can take back ownership",
      yes("selfdestruct") && "self-destruct",
      yes("slippage_modifiable") && "tax can be changed",
      yes("is_blacklisted") && "blacklist",
    ].filter(Boolean),
    buyTax: num(r.buy_tax) == null ? null : num(r.buy_tax) * 100,
    sellTax: num(r.sell_tax) == null ? null : num(r.sell_tax) * 100,
    top10,
    topHolder,
    dev: num(r.creator_percent) == null ? null : num(r.creator_percent) * 100,
    devAddr: r.creator_address || null,
    lpSafe,
    holders: num(r.holder_count),
  };
}

// Jupiter Tokens v2 item (+ optional Raydium LP burn) -> the same facts.
export function factsFromJupiter(t, raydiumBurnPct = null) {
  if (!t) return null;
  const a = t.audit || {};
  const b = (v) => (typeof v === "boolean" ? v : null);
  return {
    honeypot: false,
    cannotSell: false,
    mintOff: b(a.mintAuthorityDisabled),
    freezeOff: b(a.freezeAuthorityDisabled),
    owner: [],
    buyTax: null,
    sellTax: null,
    top10: num(a.topHoldersPercentage),
    dev: num(a.devBalancePercentage),
    devAddr: t.dev || null,
    devLaunches: num(a.devMints),
    lpSafe: raydiumBurnPct,
    holders: num(t.holderCount),
    chain: "solana",
  };
}

// facts -> { pass, fails[], unknown[], ok[] }
export function rugVerdict(f, cfg = RUG_DEFAULTS) {
  const fails = [];
  const unknown = [];
  const ok = [];
  if (!f)
    return {
      pass: false,
      fails: ["no safety data for this coin"],
      unknown,
      ok,
    };
  if (f.rugged) fails.push("RugCheck marks it rugged: liquidity was pulled");
  if (f.honeypot) fails.push("honeypot: sells fail");
  if (f.cannotSell) fails.push("can't sell (or buy) freely");
  for (const o of f.owner || []) fails.push(o);
  const check = (v, bad, okText, badText, unknownText) => {
    if (v == null) unknown.push(unknownText);
    else if (bad(v)) fails.push(badText(v));
    else ok.push(okText(v));
  };
  check(
    f.mintOff,
    (v) => v === false,
    () => "mint revoked",
    () => "mint authority still on: supply can be printed",
    "mint authority unknown",
  );
  check(
    f.freezeOff,
    (v) => v === false,
    () => "freeze/pause off",
    () => "freeze or pause is on: holders can be locked",
    "freeze authority unknown",
  );
  check(
    f.lpSafe,
    (v) => v < cfg.minLpSafePct,
    (v) => `LP ${v.toFixed(0)}% burned/locked`,
    (v) => `only ${v.toFixed(0)}% of LP burned/locked: liquidity can be pulled`,
    "LP burn/lock unknown (V3/V4 or new pool)",
  );
  check(
    f.top10,
    (v) => v > cfg.maxTop10Pct,
    (v) => `top-10 hold ${v.toFixed(0)}%`,
    (v) => `top-10 hold ${v.toFixed(0)}% (cap ${cfg.maxTop10Pct}%)`,
    "top holders unknown",
  );
  check(
    f.dev,
    (v) => v > cfg.maxDevPct,
    (v) => `dev holds ${f.devAtMost ? "under " : ""}${v.toFixed(1)}%`,
    (v) =>
      `dev holds ${f.devAtMost ? "up to " : ""}${v.toFixed(1)}% (cap ${cfg.maxDevPct}%)`,
    "dev share unknown",
  );
  const tax = Math.max(f.buyTax ?? -1, f.sellTax ?? -1);
  if (tax > cfg.maxTaxPct)
    fails.push(`tax ${tax.toFixed(1)}% (cap ${cfg.maxTaxPct}%)`);
  else if (tax >= 0) ok.push(`tax ${tax.toFixed(1)}%`);
  if (f.devLaunches != null && f.devLaunches > cfg.maxDevLaunches)
    fails.push(`dev launched ${f.devLaunches} coins before (serial launcher)`);
  if (cfg.strict && f.lpSafe == null) fails.push("strict: LP safety unknown");
  for (const n of f.notes || []) unknown.push(n);
  if (f.chain === "solana") {
    const missing = backup.missingVouch(f);
    if (missing.length) {
      if (cfg.vouch !== false)
        fails.push(
          `no safety check could vouch for it (${missing.join(", ")} unknown, main and backup)`,
        );
      else
        unknown.push(
          `not vouched for (${missing.join(", ")} unknown): bought anyway, "skip unvouched" is off`,
        );
    }
  }
  return {
    pass: !fails.length,
    fails,
    unknown,
    ok,
    backup: f.filled?.length ? f.filled : null,
  };
}

// Rug-watch: should an open position be dumped right now?
// pos = { liqEntry, liqNow, pxHistory: [{t, px}], peak, pakCode }
// peak = highest price since entry; pakCode = the coin's Pakwone code now.
export function rugAlarm(pos, nowMs, cfg = RUG_DEFAULTS) {
  cfg = { ...RUG_DEFAULTS, ...cfg };
  if (pos.liqEntry > 0 && pos.liqNow >= 0) {
    const drop = (1 - pos.liqNow / pos.liqEntry) * 100;
    if (drop >= cfg.liqDropPct)
      return `liquidity pulled −${drop.toFixed(0)}% since entry`;
  }
  const h = (pos.pxHistory || []).filter((x) => nowMs - x.t <= 60_000);
  if (h.length >= 2) {
    const hi = Math.max(...h.map((x) => x.px));
    const last = h[h.length - 1].px;
    const drop = (1 - last / hi) * 100;
    if (drop >= cfg.fastDropPct)
      return `price −${drop.toFixed(0)}% inside a minute (dump)`;
  }
  const last = h.length ? h[h.length - 1].px : null;
  if (pos.peak > 0 && last > 0) {
    const drop = (1 - last / pos.peak) * 100;
    if (drop >= cfg.retracePct)
      return `retraced −${drop.toFixed(0)}% from its high since entry`;
    if (pos.pakCode === "RG" && drop >= cfg.pakDropPct)
      return `Pakwone RG (short trend) and −${drop.toFixed(0)}% from its high`;
  }
  return null;
}

export const GOPLUS_BASE =
  "https://api.gopluslabs.io/api/v1/token_security/8453";
export const HONEYPOT_IS = "https://api.honeypot.is/v2/IsHoneypot";
export const RAYDIUM_MINT = "https://api-v3.raydium.io/pools/info/mint";

// Fetches the facts for one token. Returns { facts, ms, sources, liquidity }.
// On Solana the 🛟 backup check runs when the main one leaves a gap;
// `liquidity` is DEX Screener's reading then (null otherwise).
export async function fetchRugFacts(
  token,
  chain,
  { fetchFn = fetch, jupiter, rpc } = {},
) {
  const t0 = Date.now();
  const sources = {};
  const get = (name, url) =>
    fetchFn(url)
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)),
      )
      .then((j) => ((sources[name] = "ok"), j))
      .catch((e) => ((sources[name] = e.message), null));
  let facts = null;
  let liquidity = null;
  if (chain === "solana") {
    const [jup, ray] = await Promise.all([
      get(
        "Jupiter",
        `${jupiter}/tokens/v2/search?query=${encodeURIComponent(token)}`,
      ),
      get(
        "Raydium",
        `${RAYDIUM_MINT}?mint1=${token}&poolType=all&poolSortField=liquidity&sortType=desc&pageSize=1&page=1`,
      ),
    ]);
    const item = (Array.isArray(jup) ? jup : []).find((x) => x?.id === token);
    const burn = num(ray?.data?.data?.[0]?.burnPercent);
    facts = factsFromJupiter(item, burn);
    if (backup.needsBackup(facts)) {
      const b = await backup.fetchBackup(token, { fetchFn, rpc });
      Object.assign(sources, b.sources);
      facts = backup.mergeBackup(facts, b);
      liquidity = b.liquidity;
    }
  } else {
    const [gp, hp] = await Promise.all([
      get("GoPlus", `${GOPLUS_BASE}?contract_addresses=${token}`),
      get("honeypot.is", `${HONEYPOT_IS}?address=${token}&chainID=8453`),
    ]);
    facts = factsFromGoPlus(gp?.result?.[String(token).toLowerCase()]);
    if (hp && facts) {
      if (hp.honeypotResult?.isHoneypot === true) facts.honeypot = true;
      const r = hp.simulationResult || {};
      if (num(r.buyTax) != null)
        facts.buyTax = Math.max(facts.buyTax ?? 0, num(r.buyTax));
      if (num(r.sellTax) != null)
        facts.sellTax = Math.max(facts.sellTax ?? 0, num(r.sellTax));
    }
  }
  return { facts, ms: Date.now() - t0, sources, liquidity };
}
