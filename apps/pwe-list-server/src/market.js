// pump.fun market data from CoinGecko's paid onchain API, whose plans include
// a commercial license (the keyless GeckoTerminal API is not for sold products).

const BASE = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";
const num = (v) => (v == null || v === "" ? null : Number(v));
const idAddress = (id) => (id ? id.split("_").slice(1).join("_") : "");

async function get(path, key, fetcher) {
  const res = await fetcher(`${BASE}${path}`, {
    headers: { "x-cg-pro-api-key": key, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`CoinGecko error ${res.status}`);
  const json = await res.json();
  return json;
}

// Raw pool -> the shape wallets.js pickCoins() reads.
export function toPool(p, included = []) {
  const a = p.attributes || {};
  const id = p.relationships?.base_token?.data?.id;
  const token = included.find((i) => i.id === id)?.attributes;
  return {
    pool: a.address,
    token: {
      address: token?.address || idAddress(id),
      symbol: token?.symbol || (a.name || "?").split(" / ")[0],
    },
    liquidity: num(a.reserve_in_usd),
    volume: { h24: num(a.volume_usd?.h24) },
    txns: { h24: a.transactions?.h24 || {} },
  };
}

// Raw trades -> wallets.js addTrades() shape, seen from the coin's side.
export function toTrades(json, token) {
  return (json?.data || []).map((t) => {
    const a = t.attributes || {};
    const buy = a.to_token_address === token;
    return {
      id: t.id || `${a.tx_hash}-${a.from_token_amount}-${a.to_token_amount}`,
      time: a.block_timestamp,
      wallet: a.tx_from_address || "",
      kind: buy ? "buy" : "sell",
      usd: num(a.volume_in_usd),
      amount: buy ? a.to_token_amount : a.from_token_amount,
    };
  });
}

export const LIST_PAGES = [
  ["24h", 1],
  ["6h", 1],
  ["24h", 2],
];
export async function pools(key, fetcher = fetch) {
  const out = [];
  for (const [duration, page] of LIST_PAGES) {
    const j = await get(
      `/trending_pools?include=base_token&duration=${duration}&page=${page}`,
      key,
      fetcher,
    );
    out.push(...(j.data || []).map((p) => toPool(p, j.included)));
  }
  return out;
}
export async function trades(pool, token, minUsd, key, fetcher = fetch) {
  const j = await get(
    `/pools/${encodeURIComponent(pool)}/trades?trade_volume_in_usd_greater_than=${minUsd}`,
    key,
    fetcher,
  );
  return toTrades(j, token);
}
