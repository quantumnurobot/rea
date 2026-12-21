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
