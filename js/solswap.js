// Solana swaps through Jupiter's Swap API v2: /order builds the transaction,
// your wallet signs it, /execute sends it. Works without a key at a low rate;
// paste a free key from portal.jup.ag in the trade panel for more.

import { API, SOLANA } from "./config.js?v=1cb8152";
import { signSolTransaction } from "./solwallet.js?v=1cb8152";

export const getJupKey = () => {
  try {
    return localStorage.getItem("pwe.jupkey") || "";
  } catch {
    return "";
  }
};
export const setJupKey = (k) => {
  try {
    if (k) localStorage.setItem("pwe.jupkey", k.trim());
    else localStorage.removeItem("pwe.jupkey");
  } catch {
    /* ignore */
  }
};

async function jup(path, init = {}) {
  const key = getJupKey();
  const res = await fetch(`${API.jupiter}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(key ? { "x-api-key": key } : {}),
    },
  });
  if (res.status === 429)
    throw new Error("Jupiter rate limit hit: wait a moment or add a free key");
  if (res.status === 401 || res.status === 403)
    throw new Error("Jupiter refused the request: check the API key");
  const json = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      json?.error || json?.errorMessage || `Jupiter error ${res.status}`,
    );
  return json;
}

const b64ToBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const bytesToB64 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

const num = (x) =>
  x === undefined || x === null || x === "" ? null : Number(x);

// side "buy": SOL -> token; "sell": token -> SOL. amountIn is raw (BigInt).
// fees (optional): { priorityFeeLamports, jitoTipLamports, broadcastFeeType }.
export async function quoteSol({
  side,
  token,
  amountIn,
  slippageBps,
  taker,
  fees = null,
}) {
  const params = new URLSearchParams({
    inputMint: side === "buy" ? SOLANA.nativeMint : token,
    outputMint: side === "buy" ? token : SOLANA.nativeMint,
    amount: amountIn.toString(),
    slippageBps: String(slippageBps),
  });
  if (taker) params.set("taker", taker);
  if (fees) {
    if (fees.priorityFeeLamports > 0)
      params.set("priorityFeeLamports", String(fees.priorityFeeLamports));
    if (fees.jitoTipLamports > 0)
      params.set("jitoTipLamports", String(fees.jitoTipLamports));
    if (fees.priorityFeeLamports > 0 || fees.jitoTipLamports > 0)
      params.set("broadcastFeeType", fees.broadcastFeeType);
  }
  const o = await jup(`/swap/v2/order?${params}`);
  if (o.errorMessage && !o.outAmount) throw new Error(o.errorMessage);
  const impact = num(o.priceImpactPct ?? o.priceImpact);
  return {
    sol: true,
    order: o,
    amountIn: BigInt(o.inAmount ?? amountIn),
    amountOut: BigInt(o.outAmount ?? 0),
    amountInUsd: num(o.inUsdValue),
    amountOutUsd: num(o.outUsdValue),
    // Jupiter reports impact as a fraction in some versions and a percent in others.
    impactPct:
      impact === null
        ? null
        : Math.abs(impact) < 1
          ? Math.abs(impact) * 100
          : Math.abs(impact),
    gasUsd: null,
    // Priority fee and tip together, as Jupiter built them in.
    feeLamports: num(o.prioritizationFeeLamports),
  };
}

// Signs the order's transaction in the wallet and sends it through Jupiter.
export async function executeSol(q, onStatus = () => {}) {
  let o = q.order;
  if (!o?.transaction)
    throw new Error("Get a fresh quote with your wallet connected");
  onStatus("Confirm the swap in your wallet…");
  const signed = await signSolTransaction(b64ToBytes(o.transaction));
  onStatus("Sending…");
  const r = await jup("/swap/v2/execute", {
    method: "POST",
    body: JSON.stringify({
      signedTransaction: bytesToB64(signed),
      requestId: o.requestId,
      ...(o.lastValidBlockHeight
        ? { lastValidBlockHeight: o.lastValidBlockHeight }
        : {}),
    }),
  });
  if (r.status !== "Success") {
    const err = new Error(r.error || "Swap failed");
    err.hash = r.signature;
    throw err;
  }
  return { hash: r.signature };
}

// Wallet balances: SOL and every token, keyed by mint.
export async function holdingsSol(address) {
  const h = await jup(`/ultra/v1/holdings/${address}`);
  const tokens = {};
  for (const [mint, accts] of Object.entries(h.tokens || {})) {
    let amount = 0n;
    let decimals = 0;
    for (const a of accts || []) {
      amount += BigInt(a.amount || "0");
      decimals = a.decimals ?? decimals;
    }
    tokens[mint] = { amount, decimals };
  }
  return { sol: BigInt(h.amount || "0"), tokens };
}
