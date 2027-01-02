// FOMO social-trading data for Pro picks and the Trade analysis card.
//
// FOMO has no public, keyless API a browser can call. Claude reads it through
// the StalkChain connector and saves a snapshot to data/fomo.json: the top
// FOMO traders of the last 30 days (with their proven Solana wallets), the
// FOMO trending board, and coins several FOMO traders bought together.
// The trader wallets stay useful for days, because their live holdings are
// read straight from the chain (Jupiter) by propicks.js. The board and the
// group entries go stale within hours, so their weight fades with age.

const URL_ = "./data/fomo.json";
const TTL_MS = 5 * 60_000;
let cache = { at: 0, v: null };

const HOUR = 3600_000;

export async function loadFomo(fetchFn = fetch) {
  if (cache.v && Date.now() - cache.at < TTL_MS) return cache.v;
  try {
    const res = await fetchFn(URL_, { cache: "no-cache" });
    const v = res.ok ? await res.json() : null;
    cache = { at: Date.now(), v };
  } catch {
    cache = { at: Date.now(), v: null };
  }
  return cache.v;
}

export const fomoAgeMs = (snap, now = Date.now()) =>
  snap?.fetchedAt ? now - Date.parse(snap.fetchedAt) : Infinity;

export function fmtAge(ms) {
  if (!Number.isFinite(ms)) return "unknown age";
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / 60000))} min old`;
  if (ms < 48 * HOUR) return `${Math.round(ms / HOUR)} h old`;
  return `${Math.round(ms / (24 * HOUR))} days old`;
}

const usd = (n) =>
  n >= 1e6
    ? `$${(n / 1e6).toFixed(1)}M`
    : n >= 1e3
      ? `$${Math.round(n / 1e3)}k`
      : `$${Math.round(n)}`;

// Top FOMO traders as Pro picks wallets.
export function fomoPros(snap) {
  const day = snap?.fetchedAt ? snap.fetchedAt.slice(0, 10) : "";
  return (snap?.traders || [])
    .filter((t) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(t?.wallet || ""))
    .map((t) => ({
      id: `fomo:${t.handle}`,
      name: `@${t.handle}`,
      style: "swing",
      fomo: true,
      wallets: [t.wallet],
      record: `FOMO top trader: ${t.pnl30dUsd >= 0 ? "+" : "-"}${usd(Math.abs(t.pnl30dUsd))} over 30 days, ${t.trades30d} trades (FOMO leaderboard ${day})`,
    }));
}

// FOMO board and group-entry signals for one coin, with a points bonus that
// fades as the snapshot ages: full weight under 3 h, a little under 12 h,
// nothing after.
export function fomoSignals(snap, mint, now = Date.now()) {
  if (!snap || !mint) return null;
  const age = fomoAgeMs(snap, now);
  const board = (snap.trending || []).find((t) => t.mint === mint) || null;
  const entry = (snap.entries || []).find((e) => e.mint === mint) || null;
  if (!board && !entry)
    return { board: null, entry: null, age, bonus: 0, reasons: [] };
  const w = age < 3 * HOUR ? 1 : age < 12 * HOUR ? 0.4 : 0;
  let bonus = 0;
  const reasons = [];
  if (board) {
    bonus += board.rank <= 10 ? 8 : 5;
    reasons.push(`FOMO trending #${board.rank}`);
  }
  if (entry) {
    bonus += Math.min(15, entry.traders.length * 5);
    reasons.push(
      `${entry.traders.length} FOMO traders bought within ${entry.windowMin} min (${entry.traders
        .slice(0, 3)
        .map((h) => `@${h}`)
        .join(", ")})`,
    );
  }
  return {
    board,
    entry,
    age,
    bonus: Math.round(bonus * w),
    reasons: reasons.map((r) => `${r}, snapshot ${fmtAge(age)}`),
  };
}
