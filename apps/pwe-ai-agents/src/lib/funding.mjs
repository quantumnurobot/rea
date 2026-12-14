// Funding Tracker rules (pure): spot an operator wallet funding a fresh dev wallet, and
// predict the address of the next contract a known deployer will create.
import { getAddress, getContractAddress } from "viem";

/**
 * @param {{address, minWei:bigint, maxWei:bigint, freshOnly:boolean}} op
 * @param {{from:string, to:string, value:bigint}} transfer
 * @param {boolean} recipientIsFresh  true when the recipient had never sent a transaction
 */
export function fundingMatches(op, transfer, recipientIsFresh) {
  if (!transfer.to || getAddress(transfer.from) !== op.address) return false;
  if (transfer.value < op.minWei || transfer.value > op.maxWei) return false;
  if (op.freshOnly && !recipientIsFresh) return false;
  return true;
}

/** Addresses the deployer's next `count` plain deployments (CREATE) will get. */
export function predictDeployments(deployer, nonce, count = 3) {
  const out = [];
  for (let i = 0; i < count; i++)
    out.push(getContractAddress({ from: deployer, nonce: BigInt(nonce + i) }));
  return out;
}

/** Walk a callTracer result and list every ETH transfer inside it (internal ones too). */
export function flattenCalls(call, acc = []) {
  if (!call) return acc;
  const value = call.value ? BigInt(call.value) : 0n;
  if (
    value > 0n &&
    call.to &&
    (call.type === "CALL" || call.type === undefined)
  )
    acc.push({ from: call.from, to: call.to, value });
  for (const c of call.calls ?? []) flattenCalls(c, acc);
  return acc;
}
