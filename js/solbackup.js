// 🛟 Backup Solana safety check (Eugenius, 2026-12-31).
//
// The rug gate's main Solana source is Jupiter's audit (+ Raydium's LP burn).
// Brand-new coins are often missing there, so the card read "Safety data
// unavailable" and Auto could buy with nothing checked. In the Begin replay on
// 17 real coins, 3 had their liquidity pulled. This backup fills the gaps
// from other free sources a browser can reach:
//
//   Solana chain  the mint account itself: mint and freeze authority, and
//                 Token-2022 extras (permanent delegate, transfer hook,
//                 transfer fee, non-transferable).
//   RugCheck      top holders (pools and lockers left out), the creator's
//                 share and other launches, LP burned or locked, "rugged".
//   DEX Screener  the pool's liquidity now, to catch liquidity being pulled.
//
// It only fills facts the main check left unknown; it never overrides them.
// Pure parsers plus one fetch helper.

export const SOLANA_RPC = "https://api.mainnet-beta.solana.com";
export const RUGCHECK = "https://api.rugcheck.xyz/v1";
export const DEXSCREENER = "https://api.dexscreener.com";

import { isOnCurve } from "./holders.js?v=e363210a";

const num = (v) =>
  v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v);

// The facts the gate needs to vouch for a coin, with their plain names.
export const VOUCH_KEYS = {
  mintOff: "mint authority",
  freezeOff: "freeze authority",
  top10: "top holders",
};
const FILL_KEYS = [
  "mintOff",
  "freezeOff",
  "top10",
  "dev",
  "lpSafe",
  "devLaunches",
  "holders",
  "devAddr",
];

// getAccountInfo (jsonParsed) of a mint -> authorities and Token-2022 flags.
export function factsFromMintAccount(json) {
  const parsed = json?.result?.value?.data?.parsed;
  const info = parsed?.info;
  if (!info || parsed.type !== "mint") return null;
  const owner = [];
  let tax = null;
  for (const e of Array.isArray(info.extensions) ? info.extensions : []) {
    const st = e?.state || {};
    if (e?.extension === "permanentDelegate" && st.delegate)
      owner.push("permanent delegate: tokens can be taken from holders");
    else if (e?.extension === "transferHook" && st.programId)
      owner.push("transfer hook: a program can block sells");
    else if (e?.extension === "nonTransferable")
      owner.push("non-transferable: it can't be sold");
    else if (e?.extension === "transferFeeConfig") {
      const bps = num(
        st.newerTransferFee?.transferFeeBasisPoints ??
          st.olderTransferFee?.transferFeeBasisPoints,
      );
      if (bps != null) tax = bps / 100;
    }
  }
  return {
    mintOff: !info.mintAuthority,
    freezeOff: !info.freezeAuthority,
    owner,
    tax,
  };
}

// RugCheck /v1/tokens/{mint}/report -> plain facts.
export function factsFromRugCheck(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const tok = r.token || {};
  const auth = (k) => (has(r, k) ? !r[k] : has(tok, k) ? !tok[k] : null);
  const known = r.knownAccounts || {};
  // Pools, lockers and program accounts (like pump.fun's bonding curve,
  // which holds most of a new coin) aren't wallets: they don't count.
  const isPool = (h) => {
    const k = known[h.owner] || known[h.address];
    return (
      k?.type === "AMM" ||
      k?.type === "LOCKER" ||
      (typeof h.owner === "string" && h.owner.length >= 32 && !isOnCurve(h.owner))
    );
  };
  const list = Array.isArray(r.topHolders) ? r.topHolders : null;
  let top10 = null;
  let dev = null;
  let devAtMost = false;
  if (list && list.length) {
    const wallets = list
      .filter((h) => !isPool(h) && num(h.pct) != null)
      .sort((a, b) => num(b.pct) - num(a.pct));
    top10 = wallets.slice(0, 10).reduce((s, h) => s + num(h.pct), 0);
    if (r.creator) {
      const mine = wallets.filter((h) => h.owner === r.creator);
      if (mine.length) dev = mine.reduce((s, h) => s + num(h.pct), 0);
      else if (wallets.length >= 10) {
        // Not among the biggest wallets: holds less than the smallest one.
        dev = num(wallets[wallets.length - 1].pct);
        devAtMost = true;
      }
    }
  }
  let lpSafe = null;
  for (const m of Array.isArray(r.markets) ? r.markets : []) {
    const v = num(m?.lp?.lpLockedPct);
    if (v != null) lpSafe = Math.max(lpSafe ?? 0, v);
  }
  const risks = (Array.isArray(r.risks) ? r.risks : [])
    .filter((x) => x?.level === "danger" && x.name)
    .map((x) => String(x.name));
  return {
    mintOff: auth("mintAuthority"),
    freezeOff: auth("freezeAuthority"),
    top10,
    dev,
    devAtMost,
    devAddr: r.creator || null,
    devLaunches: Array.isArray(r.creatorTokens) ? r.creatorTokens.length : null,
    lpSafe,
    holders: num(r.totalHolders),
    tax: num(r.transferFee?.pct),
    rugged: r.rugged === true,
    risks,
  };
}

// DEX Screener /tokens/v1/solana/{mint} -> the deepest pool's liquidity ($).
export function liquidityFromDex(json) {
  const pairs = Array.isArray(json) ? json : json?.pairs;
  if (!Array.isArray(pairs) || !pairs.length) return null;
  let best = null;
  for (const p of pairs) {
    const v = num(p?.liquidity?.usd);
    if (v != null) best = Math.max(best ?? 0, v);
  }
  return best;
}

// Liquidity samples [{t, usd}] -> how far it fell (%) from its high inside
// the window to the newest sample, or null without two samples.
export function liquidityDrop(samples, now, windowMs = 10 * 60_000) {
  const s = (samples || []).filter(
    (x) => now - x.t <= windowMs && Number.isFinite(x.usd) && x.usd >= 0,
  );
  if (s.length < 2) return null;
  const last = s[s.length - 1].usd;
  const hi = Math.max(...s.map((x) => x.usd));
  if (!(hi > 0)) return null;
  return Math.max(0, (1 - last / hi) * 100);
}

// Which vouch facts are still unknown, by plain name.
export const missingVouch = (f) =>
  Object.entries(VOUCH_KEYS)
    .filter(([k]) => f?.[k] == null)
    .map(([, name]) => name);

// Does the main check leave something the backup could answer?
export const needsBackup = (f) =>
  !f ||
  ["mintOff", "freezeOff", "top10", "dev", "lpSafe"].some((k) => f[k] == null);

// Fill the main facts' gaps from the backup readings. Returns new facts with
// `filled` = [{ what, from }] and `notes` = plain warnings.
export function mergeBackup(main, { chain = null, rugcheck = null } = {}) {
  const f = {
    honeypot: false,
    cannotSell: false,
    mintOff: null,
    freezeOff: null,
    owner: [],
    buyTax: null,
    sellTax: null,
    top10: null,
    dev: null,
    devAddr: null,
    devLaunches: null,
    lpSafe: null,
    holders: null,
    ...(main || {}),
  };
  f.owner = [...(f.owner || [])];
  const filled = [];
  const notes = [];
  const names = {
    mintOff: "mint authority",
    freezeOff: "freeze authority",
    top10: "top holders",
    dev: "developer share",
    lpSafe: "LP burned/locked",
    devLaunches: "developer's other launches",
    holders: "holder count",
  };
  // The chain's own mint account is the most direct answer, so it goes first.
  for (const [src, from] of [
    [chain, "Solana chain"],
    [rugcheck, "RugCheck"],
  ]) {
    if (!src) continue;
    for (const k of FILL_KEYS) {
      if (f[k] == null && src[k] != null) {
        f[k] = src[k];
        if (k === "dev" && src.devAtMost) f.devAtMost = true;
        if (names[k]) filled.push({ what: names[k], from });
      }
    }
    for (const o of src.owner || []) if (!f.owner.includes(o)) f.owner.push(o);
    if (src.tax != null) {
      f.buyTax = Math.max(f.buyTax ?? 0, src.tax);
      f.sellTax = Math.max(f.sellTax ?? 0, src.tax);
    }
  }
  if (rugcheck?.rugged) f.rugged = true;
  for (const r of rugcheck?.risks || []) notes.push(`RugCheck warns: ${r}`);
  f.filled = filled;
  f.notes = notes;
  f.chain = "solana";
  return f;
}

// Reads the backup sources for one Solana mint. Each source that fails is
// simply left out. Returns { chain, rugcheck, liquidity, sources }.
export async function fetchBackup(
  mint,
  { fetchFn = fetch, rpc = SOLANA_RPC } = {},
) {
  const sources = {};
  const get = (name, url, init) =>
    fetchFn(url, init)
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)),
      )
      .then((j) => ((sources[name] = "ok"), j))
      .catch((e) => ((sources[name] = e.message || "failed"), null));
  const [acct, rc, dex] = await Promise.all([
    get("Solana chain", rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getAccountInfo",
        params: [mint, { encoding: "jsonParsed" }],
      }),
    }),
    get("RugCheck", `${RUGCHECK}/tokens/${encodeURIComponent(mint)}/report`, {
      headers: { Accept: "application/json" },
    }),
    get(
      "DEX Screener",
      `${DEXSCREENER}/tokens/v1/solana/${encodeURIComponent(mint)}`,
    ),
  ]);
  return {
    chain: factsFromMintAccount(acct),
    rugcheck: factsFromRugCheck(rc),
    liquidity: liquidityFromDex(dex),
    sources,
  };
}
