// Solana wallets through the Wallet Standard (Phantom, Solflare, Backpack and
// others register themselves this way). The wallet holds the keys and signs;
// this page never sees a private key.

import { SOLANA } from "./config.js?v=10b6c9e6";
import { initBot } from "./botwallet.js?v=10b6c9e6";

const found = new Map(); // name -> wallet
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function register(...wallets) {
  for (const w of wallets) {
    const ok =
      w?.chains?.some((c) => c.startsWith("solana:")) &&
      w.features?.["standard:connect"] &&
      w.features?.["solana:signTransaction"];
    if (ok) found.set(w.name, w);
  }
  emit();
  return () => {};
}

let started = false;
export function discover() {
  if (started) return;
  started = true;
  const api = { register };
  window.addEventListener("wallet-standard:register-wallet", (e) => {
    try {
      e.detail(api);
    } catch {
      /* a broken wallet should not break the page */
    }
  });
  window.dispatchEvent(
    new CustomEvent("wallet-standard:app-ready", { detail: api }),
  );
  // 🤖 The PWE Bot wallet joins the list once it has been made here.
  initBot(register).catch(() => {});
}

export const solWallet = {
  wallet: null,
  account: null,
  get connected() {
    return !!this.account;
  },
  get address() {
    return this.account?.address || null;
  },
};

export const listSolWallets = () => [...found.values()];
export function onSolChange(fn) {
  listeners.add(fn);
}

export async function connectSol(w, { silent = false } = {}) {
  const res = await w.features["standard:connect"].connect(
    silent ? { silent: true } : undefined,
  );
  const account = (res?.accounts || w.accounts || []).find((a) =>
    (a.chains || [SOLANA.wsChain]).some((c) => c.startsWith("solana:")),
  );
  if (!account) throw new Error("The wallet did not share a Solana account");
  solWallet.wallet = w;
  solWallet.account = account;
  try {
    localStorage.setItem("pwe.solwallet", w.name);
  } catch {
    /* ignore */
  }
  w.features["standard:events"]?.on?.("change", ({ accounts }) => {
    if (accounts) {
      solWallet.account = accounts[0] || null;
      emit();
    }
  });
  emit();
  return account;
}

export async function disconnectSol() {
  try {
    await solWallet.wallet?.features["standard:disconnect"]?.disconnect();
  } catch {
    /* ignore */
  }
  solWallet.wallet = null;
  solWallet.account = null;
  try {
    localStorage.removeItem("pwe.solwallet");
  } catch {
    /* ignore */
  }
  emit();
}

// Asks the wallet to sign a serialized transaction; returns the signed bytes.
export async function signSolTransaction(bytes) {
  const w = solWallet.wallet;
  if (!w || !solWallet.account) throw new Error("Connect a Solana wallet");
  const [out] = await w.features["solana:signTransaction"].signTransaction({
    account: solWallet.account,
    transaction: bytes,
    chain: SOLANA.wsChain,
  });
  return out.signedTransaction;
}
