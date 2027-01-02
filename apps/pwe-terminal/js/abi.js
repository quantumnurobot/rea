// Minimal ERC-20 ABI encoding and unit maths, so the terminal needs no web3 library.

const SELECTORS = {
  balanceOf: "0x70a08231",
  allowance: "0xdd62ed3e",
  approve: "0x095ea7b3",
  decimals: "0x313ce567",
};

export function isAddress(value) {
  return typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value);
}

function word(hexNoPrefix) {
  if (hexNoPrefix.length > 64)
    throw new Error("value does not fit in 32 bytes");
  return hexNoPrefix.padStart(64, "0");
}

function addressWord(address) {
  if (!isAddress(address)) throw new Error(`not an address: ${address}`);
  return word(address.slice(2).toLowerCase());
}

function uintWord(value) {
  const n = BigInt(value);
  if (n < 0n) throw new Error("negative uint");
  return word(n.toString(16));
}

export function encodeBalanceOf(owner) {
  return SELECTORS.balanceOf + addressWord(owner);
}

export function encodeAllowance(owner, spender) {
  return SELECTORS.allowance + addressWord(owner) + addressWord(spender);
}

export function encodeApprove(spender, amount) {
  return SELECTORS.approve + addressWord(spender) + uintWord(amount);
}

export function encodeDecimals() {
  return SELECTORS.decimals;
}

export function decodeUint(hex) {
  if (!hex || hex === "0x") return 0n;
  return BigInt(hex.length > 66 ? hex.slice(0, 66) : hex);
}

export function toHexQuantity(value) {
  return "0x" + BigInt(value).toString(16);
}

// "1.5", 18 -> 1500000000000000000n. Extra decimals are cut, never rounded up.
export function parseUnits(text, decimals) {
  const s = String(text).trim();
  if (!/^\d*(\.\d*)?$/.test(s) || s === "" || s === ".")
    throw new Error(`not a number: ${text}`);
  const [whole, frac = ""] = s.split(".");
  const fracPadded = (frac + "0".repeat(decimals)).slice(0, decimals);
  return (
    BigInt(whole || "0") * 10n ** BigInt(decimals) + BigInt(fracPadded || "0")
  );
}

export function formatUnits(value, decimals, maxFraction = 6) {
  const n = BigInt(value);
  const neg = n < 0n;
  const abs = neg ? -n : n;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  let frac = (abs % base)
    .toString()
    .padStart(decimals, "0")
    .slice(0, maxFraction);
  frac = frac.replace(/0+$/, "");
  return (neg ? "-" : "") + whole.toString() + (frac ? "." + frac : "");
}

// Share of a balance, in whole percent (1-100).
export function percentOf(value, pct) {
  return (BigInt(value) * BigInt(pct)) / 100n;
}

// Lowest acceptable output after slippage, in basis points.
export function minOut(amountOut, slippageBps) {
  return (BigInt(amountOut) * BigInt(10_000 - slippageBps)) / 10_000n;
}
