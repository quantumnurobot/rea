// Dev watch: what the coin's developer wallet has done in its recent trades.
// Used by Auto on new coins: practice buys only while the dev is buying and
// has not sold since. A read of past trades, not a forecast.

export const DEV_WINDOW_MIN = 30;
export const NEW_COIN_HOURS = 24;

const same = (a, b) =>
  !!a && !!b && String(a).toLowerCase() === String(b).toLowerCase();

// trades: [{ time, kind: "buy"|"sell", usd, wallet }]
// -> { state: "buying"|"selling"|"quiet"|"unknown", buys, sells, lastAt, lastKind }
export function devActivity(
  trades,
  devAddr,
  { now = Date.now(), windowMin = DEV_WINDOW_MIN } = {},
) {
  if (!devAddr) return { state: "unknown", buys: 0, sells: 0, lastAt: null };
  const since = now - windowMin * 60_000;
  const mine = (trades || [])
    .filter((t) => same(t.wallet, devAddr))
    .map((t) => ({ ...t, at: Date.parse(t.time) }))
    .filter((t) => Number.isFinite(t.at))
    .sort((a, b) => b.at - a.at);
  const recent = mine.filter((t) => t.at >= since);
  const buys = recent.filter((t) => t.kind === "buy").length;
  const sells = recent.filter((t) => t.kind === "sell").length;
  const usd = (k) =>
    recent
      .filter((t) => t.kind === k)
      .reduce((s, t) => s + (Number(t.usd) || 0), 0);
  const buyUsd = usd("buy");
  const sellUsd = usd("sell");
  const last = mine[0] || null;
  let state = "quiet";
  // Any dev sell in the window, or a last move that was a sell, means selling.
  if (sells > 0 || last?.kind === "sell") state = "selling";
  else if (buys > 0) state = "buying";
  return {
    state,
    buys,
    sells,
    buyUsd,
    sellUsd,
    lastAt: last ? new Date(last.at).toISOString() : null,
    lastKind: last?.kind || null,
  };
}

// A coin counts as new while its pool is younger than NEW_COIN_HOURS.
export function isNewCoin(p, now = Date.now()) {
  const t = Date.parse(p?.createdAt || "");
  return Number.isFinite(t) && now - t < NEW_COIN_HOURS * 3_600_000;
}

export const DEV_TEXT = {
  buying: "👨‍💻 dev buying",
  selling: "👨‍💻 dev selling",
  quiet: "👨‍💻 dev quiet",
  unknown: "👨‍💻 dev wallet unknown",
};

// 👨‍💻 Dev-sell exit (Eugenius, 2026-12-21): did the dev wallet sell since we
// bought? trades as in devActivity; sinceMs = our entry time.
export function devSoldSince(trades, devAddr, sinceMs) {
  if (!devAddr) return null;
  const sells = (trades || []).filter(
    (t) =>
      t.kind === "sell" &&
      same(t.wallet, devAddr) &&
      Date.parse(t.time) >= sinceMs,
  );
  if (!sells.length) return null;
  const usd = sells.reduce((s, t) => s + (Number(t.usd) || 0), 0);
  return { n: sells.length, usd, at: sells.map((t) => t.time).sort()[0] };
}

// 📦 Bundle / sniper check (Eugenius, 2026-12-21): wallets other than the
// dev that bought in the launch block (the first LAUNCH_BLOCK_S seconds of
// trading). BUNDLE_MIN or more different wallets there = bundled launch:
// those coins tend to be dumped on later buyers. If the coin's first trades
// aren't in the trade history we can see, the answer is "unknown", not safe.
// 2026-12-21: ADA (Base) was skipped with 5 wallets in its first 3 s and then
// ran +245%: on a hot launch real buyers land in the first blocks too. Now
// only the launch second itself counts, and 6+ wallets there.
export const LAUNCH_BLOCK_S = 1;
export const BUNDLE_MIN = 6;
export function launchBundle(
  trades,
  { devAddr = null, createdAt = null } = {},
) {
  const list = (trades || [])
    .map((t) => ({ ...t, at: Date.parse(t.time) }))
    .filter((t) => Number.isFinite(t.at))
    .sort((a, b) => a.at - b.at);
  if (!list.length) return { known: false, why: "no trades yet" };
  const born = Date.parse(createdAt || "");
  const first = list[0].at;
  if (Number.isFinite(born) && first - born > 120_000)
    return {
      known: false,
      why: "launch trades not in the history we can see",
    };
  const block = list.filter(
    (t) =>
      t.at - first <= LAUNCH_BLOCK_S * 1000 &&
      t.kind === "buy" &&
      t.wallet &&
      !same(t.wallet, devAddr),
  );
  const wallets = new Set(block.map((t) => String(t.wallet).toLowerCase()));
  const usd = block.reduce((s, t) => s + (Number(t.usd) || 0), 0);
  const bundled = wallets.size >= BUNDLE_MIN;
  return {
    known: true,
    bundled,
    wallets: wallets.size,
    usd,
    why: bundled
      ? `${wallets.size} wallets bought in the first ${LAUNCH_BLOCK_S} s (bundled or sniped launch)`
      : `${wallets.size} wallet${wallets.size === 1 ? "" : "s"} in the launch block`,
  };
}

// 🐾 Early-wallet watch (Eugenius, 2026-12-22: "yes", alert only): the wallets
// other than the dev that bought in the launch second, and whether they sell.
// They are often the dev team's side wallets or snipers; the trades alone
// can't tell which. A wallet that moves its coins elsewhere first isn't seen.
// complete: the list is known to reach back to the pool's first trade.
export const EARLY_MAX_GAP_S = 5;
export function launchWallets(
  trades,
  { devAddr = null, createdAt = null, complete = false } = {},
) {
  const list = (trades || [])
    .map((t) => ({ ...t, at: Date.parse(t.time) }))
    .filter((t) => Number.isFinite(t.at))
    .sort((a, b) => a.at - b.at);
  if (!list.length) return { known: false, wallets: new Set() };
  const first = list[0].at;
  const gap = Math.abs(first - Date.parse(createdAt || ""));
  // Without the real first trades, later buyers would be named by mistake.
  if (!complete && !(gap <= EARLY_MAX_GAP_S * 1000))
    return { known: false, wallets: new Set() };
  const wallets = new Set(
    list
      .filter(
        (t) =>
          t.at - first <= LAUNCH_BLOCK_S * 1000 &&
          t.kind === "buy" &&
          t.wallet &&
          !same(t.wallet, devAddr),
      )
      .map((t) => String(t.wallet).toLowerCase()),
  );
  return { known: true, wallets };
}

// Adds the sells of these wallets to `seen` (key -> { wallet, at, usd }). The
// same trade can come from two live feeds, so the transaction is the key.
export function noteEarlySells(trades, wallets, seen) {
  for (const t of trades || []) {
    const wallet = String(t.wallet || "").toLowerCase();
    const at = Date.parse(t.time);
    if (t.kind !== "sell" || !wallets.has(wallet) || !Number.isFinite(at))
      continue;
    const key = t.tx ? `${t.tx}|${wallet}` : t.id || `${t.time}|${wallet}`;
    if (!seen.has(key)) seen.set(key, { wallet, at, usd: Number(t.usd) || 0 });
  }
  return seen;
}

// How far the selling has gone: 0 nobody, 1 some, 2 half or more, 3 all.
export function earlyStage(sold, size) {
  if (!sold || !size) return 0;
  if (sold >= size) return 3;
  return sold * 2 >= size ? 2 : 1;
}

// One alert for the first sell since you opened or bought the coin, then one
// more when half and when all of them have sold.
export function earlyStatus(seen, size, sinceMs, alerted = 0) {
  const all = [...seen.values()];
  const count = (l) => new Set(l.map((x) => x.wallet)).size;
  const sold = count(all);
  const fresh = all.filter((x) => x.at >= sinceMs);
  const before = earlyStage(count(all.filter((x) => x.at < sinceMs)), size);
  const stage = earlyStage(sold, size);
  return {
    size,
    sold,
    usd: all.reduce((s, x) => s + x.usd, 0),
    stage,
    alert: fresh.length > 0 && (!alerted || stage > Math.max(alerted, before)),
  };
}
