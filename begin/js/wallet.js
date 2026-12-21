// Browser wallet connection (MetaMask, Coinbase Wallet, Rabby and any other
// EIP-1193 wallet). Keys never leave the wallet; the terminal only asks it to sign.

import { BASE } from "./config.js?v=begin1218";
import {
  decodeUint,
  encodeBalanceOf,
  encodeAllowance,
  encodeDecimals,
} from "./abi.js?v=begin1218";

const providers = new Map(); // uuid -> { info, provider }

export function discoverWallets() {
  window.addEventListener("eip6963:announceProvider", (e) => {
    const { info, provider } = e.detail || {};
    if (info?.uuid && provider) providers.set(info.uuid, { info, provider });
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}

export function listWallets() {
  const list = [...providers.values()];
  if (!list.length && window.ethereum) {
    list.push({
      info: { uuid: "injected", name: "Browser wallet", icon: "" },
      provider: window.ethereum,
    });
  }
  return list;
}

export const wallet = {
  provider: null,
  account: null,
  chainId: null,
  listeners: new Set(),
  onChange(fn) {
    this.listeners.add(fn);
  },
  emit() {
    for (const fn of this.listeners) fn(this);
  },
  get connected() {
    return Boolean(this.provider && this.account);
  },
  get onRightChain() {
    return this.chainId === BASE.id;
  },
};

export async function connect(entry) {
  const provider = entry.provider;
  const accounts = await provider.request({ method: "eth_requestAccounts" });
  wallet.provider = provider;
  wallet.account = (accounts?.[0] || "").toLowerCase() || null;
  wallet.chainId = parseInt(
    await provider.request({ method: "eth_chainId" }),
    16,
  );
  provider.on?.("accountsChanged", (acc) => {
    wallet.account = (acc?.[0] || "").toLowerCase() || null;
    if (!wallet.account) wallet.provider = null;
    wallet.emit();
  });
  provider.on?.("chainChanged", (id) => {
    wallet.chainId = parseInt(id, 16);
    wallet.emit();
  });
  localStorage.setItem("pwe.wallet", entry.info.uuid);
  wallet.emit();
  return wallet;
}

export function disconnect() {
  wallet.provider = null;
  wallet.account = null;
  localStorage.removeItem("pwe.wallet");
  wallet.emit();
}

export async function switchToChain() {
  try {
    await wallet.provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: BASE.hexId }],
    });
  } catch (err) {
    if (err?.code !== 4902) throw err;
    await wallet.provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: BASE.hexId,
          chainName: BASE.name,
          nativeCurrency: {
            name: "Ether",
            symbol: BASE.nativeSymbol,
            decimals: BASE.nativeDecimals,
          },
          rpcUrls: BASE.rpcUrls,
          blockExplorerUrls: [BASE.explorer],
        },
      ],
    });
  }
  wallet.chainId = BASE.id;
  wallet.emit();
}

// Read calls go to the wallet when it is on the right chain, otherwise to the public RPC.
let rpcId = 1;
export async function rpc(method, params) {
  if (wallet.provider && wallet.onRightChain)
    return wallet.provider.request({ method, params });
  const res = await fetch(BASE.rpcUrls[0], {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: rpcId++, method, params }),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || "RPC error");
  return json.result;
}

const ethCall = (to, data) => rpc("eth_call", [{ to, data }, "latest"]);

export async function nativeBalance(owner) {
  return decodeUint(await rpc("eth_getBalance", [owner, "latest"]));
}

export async function tokenBalance(token, owner) {
  return decodeUint(await ethCall(token, encodeBalanceOf(owner)));
}

export async function tokenAllowance(token, owner, spender) {
  return decodeUint(await ethCall(token, encodeAllowance(owner, spender)));
}

const decimalsCache = new Map();
export async function tokenDecimals(token) {
  if (!decimalsCache.has(token)) {
    decimalsCache.set(
      token,
      Number(decodeUint(await ethCall(token, encodeDecimals()))),
    );
  }
  return decimalsCache.get(token);
}

export async function sendTransaction(tx) {
  return wallet.provider.request({
    method: "eth_sendTransaction",
    params: [{ from: wallet.account, ...tx }],
  });
}

export async function waitForReceipt(
  hash,
  { timeoutMs = 120_000, intervalMs = 2_000 } = {},
) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const receipt = await rpc("eth_getTransactionReceipt", [hash]);
    if (receipt) return receipt;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(
    "Timed out waiting for the transaction. Check it on Basescan.",
  );
}
