// KyberSwap aggregator: routes across every Base DEX. Used for sells, and for buys when
// the pool is not a plain Uniswap V2/V3 pool we can call directly.
import { API } from "../config.mjs";
import { getJson } from "./http.mjs";

const headers = { "x-client-id": API.kyberClientId };

export async function kyberQuote({
  tokenIn,
  tokenOut,
  amountIn,
  timeoutMs = 4000,
}) {
  const q = new URLSearchParams({
    tokenIn,
    tokenOut,
    amountIn: amountIn.toString(),
  });
  const r = await getJson(`${API.kyber}/routes?${q}`, { headers, timeoutMs });
  const s = r.json?.data?.routeSummary;
  if (!r.ok || r.json?.code !== 0 || !s)
    throw new Error(`KyberSwap: ${r.json?.message ?? r.error ?? "no route"}`);
  return {
    routeSummary: s,
    router: r.json.data.routerAddress,
    amountOut: BigInt(s.amountOut),
    via: "KyberSwap",
  };
}

export async function kyberBuild(q, { sender, slippageBps, timeoutMs = 4000 }) {
  const r = await getJson(`${API.kyber}/route/build`, {
    method: "POST",
    headers,
    timeoutMs,
    body: {
      routeSummary: q.routeSummary,
      sender,
      recipient: sender,
      slippageTolerance: slippageBps,
      deadline: Math.floor(Date.now() / 1000) + 120,
      source: API.kyberClientId,
    },
  });
  const d = r.json?.data;
  if (!r.ok || r.json?.code !== 0 || !d?.data)
    throw new Error(
      `KyberSwap build: ${r.json?.message ?? r.error ?? "failed"}`,
    );
  return {
    to: d.routerAddress,
    data: d.data,
    value: BigInt(d.transactionValue ?? 0),
  };
}
