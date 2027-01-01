// 🔥 FOMO list: coins the top FOMO traders hold right now.
//
// FOMO has no public API a browser can call, so the names and wallets of its
// top traders come from the snapshot in data/fomo.json (see fomo.js). What
// those wallets hold is read live from the chain through Jupiter, and priced
// by DEX Screener. FOMO's own trending board is only as fresh as the
// snapshot, so ranks older than 12 hours are not shown.
//
// Keyless Jupiter answers about five quick calls, then refuses (measured
// 2026-12-22), so the wallets are read one at a time, a few seconds apart.
//
// A holder may be about to sell: this lists who holds what, not what to buy.

import { fmtAge, fomoAgeMs, fomoPros, loadFomo } from "./fomo.js?v=a617e5d9";
import { holdingPairs, mintsToLookUp, walletBalances } from "./propicks.js?v=a617e5d9";

const STORE_NEW = "pwe.fomo.new";
const NEW_KEEP_MS = 6 * 3600_000; // how long a new holding stays marked
const BOARD_MAX_MS = 12 * 3600_000;
const READ_GAP_MS = 4000; // shared with the holder profiles and the rug gate
const LIMIT_WAIT_MS = 15_000; // after Jupiter says slow down
const WALLET_TTL_MS = 3 * 60_000; // re-read a wallet this often
const PAIR_TTL_MS = 60_000;
const DEAD_TTL_MS = 20 * 60_000; // coins without a pool are rechecked rarely
const LOOKUP = { limit: 1500, fullWalletMax: 500 };
const IDLE_MS = 90_000; // stop reading when the tab isn't asking any more
const MIN_LIQ = 5e3;
const MAX_CAP = 50e6;
export const MIN_USD = 50; // smaller bags are mostly airdropped dust

// ---- pure -----------------------------------------------------------------

// Coins in `next` that weren't in `prev`. The first read of a wallet is only
// a baseline: what it already held is not a new buy.
export const newMints = (prev, next) =>
  prev ? [...next.keys()].filter((m) => !prev.has(m)) : [];

export const keepRecent = (marks, now = Date.now()) =>
  Object.fromEntries(
    Object.entries(marks || {}).filter(([, t]) => now - t < NEW_KEEP_MS),
  );

// wallets: Map(name -> { balances }) -> Map(mint -> [{ name, amount, newAt,
// fresh, walletSize }]), the shape mintsToLookUp() reads.
export function heldBy(wallets, marks = {}) {
  const out = new Map();
  for (const [name, { balances }] of wallets)
    for (const [mint, amount] of balances) {
      const newAt = marks[`${mint}|${name}`] || null;
      if (!out.has(mint)) out.set(mint, []);
      out.get(mint).push({
        name,
        amount,
        newAt,
        fresh: !!newAt,
        walletSize: balances.size,
      });
    }
  return out;
}

// Pools with a .fomo tag { names, usd, newAt, rank }: new holdings first, then
// the coins most FOMO traders hold, then the most money.
export function fomoRows(pairs, held, { snap = null, now = Date.now() } = {}) {
  const boardOk = fomoAgeMs(snap, now) < BOARD_MAX_MS;
  const rows = [];
  for (const p of pairs) {
    const mint = p.token.address;
    if ((p.liquidity ?? 0) < MIN_LIQ || (p.marketCap ?? 0) > MAX_CAP) continue;
    // More liquidity than the whole coin is worth: bad data or a wrapped asset.
    if (p.marketCap != null && p.liquidity > p.marketCap) continue;
    const price = Number(p.priceUsd) || 0;
    const hs = (held.get(mint) || [])
      .map((h) => ({ ...h, usd: h.amount * price }))
      .filter((h) => h.usd >= MIN_USD)
      .sort((a, b) => b.usd - a.usd);
    if (!hs.length) continue;
    const rank = boardOk
      ? (snap?.trending || []).find((x) => x.mint === mint)?.rank
      : null;
    rows.push({
      ...p,
      fomo: {
        names: hs.map((h) => h.name),
        usd: hs.reduce((t, h) => t + h.usd, 0),
        newAt: Math.max(0, ...hs.map((h) => h.newAt || 0)) || null,
        rank: rank ?? null,
      },
    });
  }
  return rows.sort(
    (a, b) =>
      (b.fomo.newAt || 0) - (a.fomo.newAt || 0) ||
      b.fomo.names.length - a.fomo.names.length ||
      b.fomo.usd - a.fomo.usd,
  );
}

const usd = (n) =>
  n >= 1e6
    ? `$${(n / 1e6).toFixed(1)}M`
    : n >= 1e3
      ? `$${(n / 1e3).toFixed(1)}K`
      : `$${Math.round(n)}`;

// Second line of a row, e.g. "🔥 @leo, @gtsb · $12.3K · 🆕 4 min ago".
export function fomoLine(f, now = Date.now()) {
  const more = f.names.length > 3 ? ` +${f.names.length - 3}` : "";
  const fresh = f.newAt
    ? ` · 🆕 ${Math.max(1, Math.round((now - f.newAt) / 60000))} min ago`
    : "";
  return `🔥 ${f.names.slice(0, 3).join(", ")}${more} · ${usd(f.usd)}${fresh}${f.rank ? ` · FOMO #${f.rank}` : ""}`;
}

// The tab's status line. Reads are spaced and sometimes refused, so it says how
// old the newest one is, and says so plainly when nothing comes in.
const STALLED_MS = 5 * 60_000;
export function fomoStatus({
  coins,
  read,
  total,
  lastAt,
  error = "",
  list,
  now = Date.now(),
}) {
  if (error && !lastAt)
    return `⚠️ No FOMO data coming in: ${error}. Still trying · ${list}`;
  const ago = now - lastAt;
  if (error && ago > STALLED_MS)
    return `⚠️ FOMO data stopped ${Math.round(ago / 60_000)} min ago: ${error}. Still trying · ${list}`;
  if (read < total)
    return `Reading FOMO wallets: ${read} of ${total} (about ${Math.ceil(((total - read) * READ_GAP_MS) / 1000)} s left) · ${list}`;
  const age =
    ago < 60_000
      ? `${Math.max(1, Math.round(ago / 1000))} s`
      : `${Math.round(ago / 60_000)} min`;
  return `🟢 ${coins} coins held by ${total} top FOMO traders · last wallet read ${age} ago, each re-read every 3 min · ${list}`;
}

// ---- live reader ----------------------------------------------------------

const wallets = new Map(); // name -> { at, balances }
const pairs = new Map(); // mint -> { at, pair | null }
let reading = false;
let askedAt = 0;
let lastAt = 0; // newest wallet read that worked
let error = ""; // why the newest read failed, "" when it worked
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const readMarks = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_NEW)) || {};
  } catch {
    return {};
  }
};
function saveMarks(marks) {
  try {
    localStorage.setItem(STORE_NEW, JSON.stringify(marks));
  } catch {
    /* storage full: new holdings just lose their mark */
  }
}

// Turning the switch off or leaving the tab ends the wallet reads.
export const stopFomo = () => (askedAt = 0);

async function readWallets(traders, onRead) {
  if (reading) return;
  reading = true;
  try {
    while (Date.now() - askedAt < IDLE_MS) {
      const due = traders.find(
        (t) => Date.now() - (wallets.get(t.name)?.at ?? 0) > WALLET_TTL_MS,
      );
      if (!due) {
        await wait(READ_GAP_MS);
        continue;
      }
      let gap = READ_GAP_MS;
      const had = wallets.get(due.name);
      try {
        const balances = await walletBalances(due.wallets[0]);
        const at = (lastAt = Date.now());
        error = "";
        const marks = keepRecent(readMarks(), at);
        // After a long pause a "new" coin could be hours old: baseline again.
        const prev = had && at - had.at < 3 * WALLET_TTL_MS && had.balances;
        for (const m of newMints(prev, balances))
          marks[`${m}|${due.name}`] ??= at;
        saveMarks(marks);
        wallets.set(due.name, { at, balances });
        // Draw as the first round comes in, then once a round.
        const left = traders.some(
          (t) => Date.now() - (wallets.get(t.name)?.at ?? 0) > WALLET_TTL_MS,
        );
        if (!left || (!had && wallets.size % 4 === 1)) onRead?.();
      } catch (err) {
        const first = !error;
        error = err.message;
        if (first && !lastAt) onRead?.();
        gap = LIMIT_WAIT_MS;
      }
      await wait(gap);
    }
  } finally {
    reading = false;
  }
}

async function pairsFor(held) {
  const now = Date.now();
  const want = mintsToLookUp(held, LOOKUP);
  const due = want
    .filter((m) => {
      const had = pairs.get(m);
      return !had || now - had.at > (had.pair ? PAIR_TTL_MS : DEAD_TTL_MS);
    })
    .slice(0, 600);
  if (due.length) {
    const got = await holdingPairs(
      new Map(due.map((m) => [m, held.get(m)])),
      fetch,
      LOOKUP,
    ).catch(() => null);
    if (got) {
      const by = new Map(got.map((p) => [p.token.address, p]));
      for (const m of due)
        pairs.set(m, { at: now, pair: by.get(m) || pairs.get(m)?.pair });
    }
  }
  return want.map((m) => pairs.get(m)?.pair).filter(Boolean);
}

// { pools, status } for the 🔥 FOMO tab. The first call starts the reader;
// onRead runs when more wallets are in and the list is worth redrawing.
export async function fomoFeed(onRead) {
  const snap = await loadFomo();
  const traders = fomoPros(snap);
  if (!traders.length)
    throw new Error("The FOMO trader list didn't load, trying again shortly");
  askedAt = Date.now();
  readWallets(traders, onRead);
  const held = heldBy(wallets, keepRecent(readMarks()));
  const pools = fomoRows(await pairsFor(held), held, { snap });
  const n = traders.filter((t) => wallets.has(t.name)).length;
  const list = `trader list ${fmtAge(fomoAgeMs(snap))}`;
  return {
    pools,
    status: fomoStatus({
      coins: pools.length,
      read: n,
      total: traders.length,
      lastAt,
      error,
      list,
    }),
  };
}
