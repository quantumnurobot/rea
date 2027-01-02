// Swaps through the KyberSwap aggregator API, which routes across Base DEXes
// (Uniswap, Aerodrome and others). The wallet signs every transaction.

import { API, BASE, NATIVE, TRADING } from "./config.js?v=fe97d538";
import { encodeApprove, isAddress, toHexQuantity } from "./abi.js?v=fe97d538";
import {
  sendTransaction,
  tokenAllowance,
  waitForReceipt,
  wallet,
} from "./wallet.js?v=fe97d538";

const headers = { "x-client-id": API.kyberClientId };

function feeParams() {
  if (!TRADING.feeBps || !isAddress(TRADING.feeReceiver)) return {};
  return {
    feeAmount: String(TRADING.feeBps),
    chargeFeeBy: "currency_in",
    isInBps: "true",
    feeReceiver: TRADING.feeReceiver,
  };
}

export async function quote({ tokenIn, tokenOut, amountIn }) {
  const params = new URLSearchParams({
    tokenIn,
    tokenOut,
    amountIn: amountIn.toString(),
    ...feeParams(),
  });
  const res = await fetch(
    `${API.kyber}/${BASE.kyberChain}/api/v1/routes?${params}`,
    { headers },
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.code !== 0 || !json.data?.routeSummary) {
    throw new Error(
      json.message
        ? `No route: ${json.message}`
        : "No route found for this trade",
    );
  }
  const s = json.data.routeSummary;
  const inUsd = parseFloat(s.amountInUsd);
  const outUsd = parseFloat(s.amountOutUsd);
  const impactPct =
    inUsd > 0 && Number.isFinite(outUsd)
      ? ((inUsd - outUsd) / inUsd) * 100
      : null;
  return {
    routeSummary: s,
    router: json.data.routerAddress,
    amountIn: BigInt(s.amountIn),
    amountOut: BigInt(s.amountOut),
    amountInUsd: inUsd,
    amountOutUsd: outUsd,
    gasUsd: parseFloat(s.gasUsd),
    impactPct,
  };
}

export async function buildSwap(q, slippageBps, deadlineS = 20 * 60) {
  const res = await fetch(
    `${API.kyber}/${BASE.kyberChain}/api/v1/route/build`,
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        routeSummary: q.routeSummary,
        sender: wallet.account,
        recipient: wallet.account,
        slippageTolerance: slippageBps,
        deadline: Math.floor(Date.now() / 1000) + deadlineS,
        source: API.kyberClientId,
      }),
    },
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.code !== 0 || !json.data?.data) {
    throw new Error(
      json.message
        ? `Could not build swap: ${json.message}`
        : "Could not build swap",
    );
  }
  return json.data;
}

// Approves exactly the amount being sold (never an unlimited approval).
export async function ensureAllowance(token, spender, amount, onStatus) {
  if (token.toLowerCase() === NATIVE.toLowerCase()) return;
  const current = await tokenAllowance(token, wallet.account, spender);
  if (current >= amount) return;
  onStatus?.("Approve the token in your wallet…");
  const hash = await sendTransaction({
    to: token,
    data: encodeApprove(spender, amount),
  });
  onStatus?.("Waiting for approval to confirm…");
  const receipt = await waitForReceipt(hash);
  if (receipt.status !== "0x1") throw new Error("Approval failed on-chain");
}

// guard (optional): { deadlineS, fees } where fees() gives the gas fee fields.
export async function executeSwap(q, slippageBps, onStatus, guard = null) {
  const tokenIn = q.routeSummary.tokenIn;
  onStatus?.("Preparing swap…");
  let built = await buildSwap(q, slippageBps, guard?.deadlineS);
  const start = Date.now();
  const router = built.routerAddress || q.router;
  await ensureAllowance(
    tokenIn,
    router,
    BigInt(built.amountIn ?? q.amountIn),
    onStatus,
  );
  // The approval can take longer than a short deadline: build it again.
  if (guard && Date.now() - start > 30_000)
    built = await buildSwap(q, slippageBps, guard.deadlineS);
  const fees = guard ? await guard.fees().catch(() => null) : null;
  const isNative = tokenIn.toLowerCase() === NATIVE.toLowerCase();
  const value = built.transactionValue ?? (isNative ? built.amountIn : "0");
  onStatus?.("Confirm the swap in your wallet…");
  const hash = await sendTransaction({
    to: router,
    data: built.data,
    value: toHexQuantity(value || 0),
    ...(fees
      ? {
          maxPriorityFeePerGas: toHexQuantity(fees.maxPriorityFeePerGas),
          maxFeePerGas: toHexQuantity(fees.maxFeePerGas),
        }
      : {}),
  });
  onStatus?.("Swap sent, waiting for confirmation…", hash);
  const receipt = await waitForReceipt(hash);
  if (receipt.status !== "0x1")
    throw Object.assign(new Error("Swap failed on-chain"), { hash });
  return { hash, receipt };
}
