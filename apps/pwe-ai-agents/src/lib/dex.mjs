// Direct Uniswap V2 / V3 quotes and swaps. Brand-new pools trade here before aggregators
// have indexed them, which is what makes a first-block buy possible.
import { encodeFunctionData, getAddress } from "viem";
import { BASE } from "../config.mjs";
import { UNIV2_ROUTER, UNIV3_QUOTER, UNIV3_ROUTER } from "./abi.mjs";

const WETH = getAddress(BASE.weth);
const deadline = () => BigInt(Math.floor(Date.now() / 1000) + 120);

export function canTradeDirect(launch) {
  return (
    launch?.source === "univ2" ||
    (launch?.source === "univ3" && launch.fee !== undefined)
  );
}

/** Tokens out for `amountIn` wei of ETH. */
export async function directQuoteBuy(client, launch, amountIn) {
  if (launch.source === "univ2") {
    const amounts = await client.readContract({
      address: BASE.uniV2Router,
      abi: UNIV2_ROUTER,
      functionName: "getAmountsOut",
      args: [amountIn, [WETH, launch.token]],
    });
    return { amountOut: amounts[1], via: "Uniswap V2 router" };
  }
  if (launch.source === "univ3") {
    const { result } = await client.simulateContract({
      address: BASE.uniV3QuoterV2,
      abi: UNIV3_QUOTER,
      functionName: "quoteExactInputSingle",
      args: [
        {
          tokenIn: WETH,
          tokenOut: launch.token,
          amountIn,
          fee: launch.fee,
          sqrtPriceLimitX96: 0n,
        },
      ],
    });
    return { amountOut: result[0], via: "Uniswap V3 router" };
  }
  throw new Error(`no direct route for ${launch.source}`);
}

/** ETH (as WETH) out for `amountIn` tokens. */
export async function directQuoteSell(client, launch, amountIn) {
  if (launch.source === "univ2") {
    const amounts = await client.readContract({
      address: BASE.uniV2Router,
      abi: UNIV2_ROUTER,
      functionName: "getAmountsOut",
      args: [amountIn, [launch.token, WETH]],
    });
    return { amountOut: amounts[1], via: "Uniswap V2 router" };
  }
  if (launch.source === "univ3") {
    const { result } = await client.simulateContract({
      address: BASE.uniV3QuoterV2,
      abi: UNIV3_QUOTER,
      functionName: "quoteExactInputSingle",
      args: [
        {
          tokenIn: launch.token,
          tokenOut: WETH,
          amountIn,
          fee: launch.fee,
          sqrtPriceLimitX96: 0n,
        },
      ],
    });
    return { amountOut: result[0], via: "Uniswap V3 router" };
  }
  throw new Error(`no direct route for ${launch.source}`);
}

/** Transaction request for a direct buy. */
export function directBuyTx(launch, { amountIn, minOut, recipient }) {
  if (launch.source === "univ2")
    return {
      to: BASE.uniV2Router,
      value: amountIn,
      data: encodeFunctionData({
        abi: UNIV2_ROUTER,
        functionName: "swapExactETHForTokensSupportingFeeOnTransferTokens",
        args: [minOut, [WETH, launch.token], recipient, deadline()],
      }),
    };
  return {
    to: BASE.uniV3SwapRouter02,
    value: amountIn, // SwapRouter02 wraps the ETH it receives
    data: encodeFunctionData({
      abi: UNIV3_ROUTER,
      functionName: "exactInputSingle",
      args: [
        {
          tokenIn: WETH,
          tokenOut: launch.token,
          fee: launch.fee,
          recipient,
          amountIn,
          amountOutMinimum: minOut,
          sqrtPriceLimitX96: 0n,
        },
      ],
    }),
  };
}

/** Transaction request for a direct sell (V2 pays ETH, V3 pays WETH). Needs an approval first. */
export function directSellTx(launch, { amountIn, minOut, recipient }) {
  if (launch.source === "univ2")
    return {
      to: BASE.uniV2Router,
      value: 0n,
      data: encodeFunctionData({
        abi: UNIV2_ROUTER,
        functionName: "swapExactTokensForETHSupportingFeeOnTransferTokens",
        args: [amountIn, minOut, [launch.token, WETH], recipient, deadline()],
      }),
    };
  return {
    to: BASE.uniV3SwapRouter02,
    value: 0n,
    data: encodeFunctionData({
      abi: UNIV3_ROUTER,
      functionName: "exactInputSingle",
      args: [
        {
          tokenIn: launch.token,
          tokenOut: WETH,
          fee: launch.fee,
          recipient,
          amountIn,
          amountOutMinimum: minOut,
          sqrtPriceLimitX96: 0n,
        },
      ],
    }),
  };
}

export function minOutFor(amountOut, slippageBps) {
  return (amountOut * BigInt(10_000 - slippageBps)) / 10_000n;
}
