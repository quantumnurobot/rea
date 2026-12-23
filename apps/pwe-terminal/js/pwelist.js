// "Powered by PWE": reads the live wallet list from PWE's server with a
// license key. The server decides who gets the list; this file only asks.

const WHY = {
  unknown: "that key isn't known",
  ended: "this license has ended",
  past_due: "the last payment failed, check your Whop account",
  devices: "this key is already used on its other devices",
  slow_down: "too many tries, wait a minute",
  busy: "the license can't be checked right now",
};
export const whyText = (code) => WHY[code] || "PWE's server didn't answer";

export const cleanKey = (s) => String(s || "").trim();
export const keyLooksOk = (k) => /^[A-Za-z0-9-]{8,80}$/.test(k);

const num = (v) => (Number.isFinite(v) ? v : 0);
const isWallet = (w) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w || "");
// Only the fields the tab shows, in the types it expects.
export function readList(j) {
  return {
    at: num(j?.at),
    wallets: num(j?.wallets),
    coins: num(j?.coins),
    list: (Array.isArray(j?.list) ? j.list : [])
      .filter((r) => isWallet(r?.wallet))
      .map((r) => ({
        wallet: r.wallet,
        state: r.state === "ranked" ? "ranked" : "early",
        pnl: num(r.pnl),
        coins: num(r.coins),
        wins: num(r.wins),
        trades: num(r.trades),
        seen: num(r.seen),
      })),
    feed: (Array.isArray(j?.feed) ? j.feed : [])
      .filter((t) => isWallet(t?.wallet))
      .map((t) => ({
        wallet: t.wallet,
        kind: t.kind === "buy" ? "buy" : "sell",
        usd: num(t.usd),
        symbol: String(t.symbol || "?").slice(0, 24),
        at: num(t.at),
      })),
  };
}

// -> the list, or throws an Error with .code
export async function fetchList(url, key, device, fetcher = fetch) {
  const fail = (code) => Object.assign(new Error(whyText(code)), { code });
  let res;
  try {
    res = await fetcher(`${url}/v1/wallets`, {
      headers: { Authorization: `Bearer ${key}`, "X-PWE-Device": device },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw fail("offline");
  }
  const j = await res.json().catch(() => null);
  if (!res.ok || !j) throw fail(j?.error);
  return readList(j);
}
