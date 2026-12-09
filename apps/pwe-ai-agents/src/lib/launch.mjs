// Turn a factory log into a "launch": the new token, the pool and how to trade it.
// Only pools against ETH/WETH count, because that is what the agents buy with.
import { decodeEventLog, getAddress, zeroAddress } from "viem";
import { BASE } from "../config.mjs";
import { EVENTS } from "./abi.mjs";

const WETH = getAddress(BASE.weth);

export const SOURCES = {
  univ2: { address: BASE.uniV2Factory, event: EVENTS.univ2, dex: "Uniswap V2" },
  univ3: { address: BASE.uniV3Factory, event: EVENTS.univ3, dex: "Uniswap V3" },
  univ4: {
    address: BASE.uniV4PoolManager,
    event: EVENTS.univ4,
    dex: "Uniswap V4",
  },
  aerodrome: {
    address: BASE.aerodromeFactory,
    event: EVENTS.aerodrome,
    dex: "Aerodrome",
  },
};

const isEth = (a) => a === WETH || a === zeroAddress;

/** Decode one log from a watched source. Returns a launch or null. */
export function decodeLaunch(source, log) {
  const src = SOURCES[source];
  if (!src) return null;
  let ev;
  try {
    ev = decodeEventLog({
      abi: [src.event],
      data: log.data,
      topics: log.topics,
    });
  } catch {
    return null;
  }
  const a = ev.args;
  const t0 = getAddress(a.token0 ?? a.currency0);
  const t1 = getAddress(a.token1 ?? a.currency1);
  if (isEth(t0) === isEth(t1)) return null; // need exactly one ETH side
  const token = isEth(t0) ? t1 : t0;
  const launch = {
    source,
    dex: src.dex,
    token,
    quote: isEth(t0) ? t0 : t1,
    pool: a.pair ?? a.pool ?? a.id,
    fee: a.fee !== undefined ? Number(a.fee) : undefined,
    stable: a.stable,
    hooks: a.hooks,
    block: log.blockNumber,
    tx: log.transactionHash,
  };
  if (source === "aerodrome" && a.stable) return null; // stable pools are not launches
  return launch;
}
