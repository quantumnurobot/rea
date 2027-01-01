// 👻 Phantom practice wallet (Eugenius, 2026-12-31: "I don't want the SOL to
// go out. I just want to go ahead and use the Phantom wallet ... I want to
// create a simulated Phantom wallet", then "I want it to be realistic ...
// Not fake").
//
// Practice trades for the SOL that is really in his Phantom wallet:
//  - Phantom is asked for its public address only (standard:connect). This
//    file never asks the wallet to sign, never builds a transaction and never
//    sends one. Live mode and the wallet the trade panel connects are left
//    alone: connecting here doesn't arm them.
//  - The practice balance starts at the real SOL balance on Solana and then
//    follows deposits and withdrawals (the change since the last look).
//    Practice trades never touch the real balance.
//  - Each fill is priced by a live Jupiter quote asked without a wallet
//    address, so Jupiter builds no transaction. The quoted amount already has
//    the pool's fees (pump.fun's included), Jupiter's fee and the price
//    impact in it. On top of that come the Solana network fee, the priority
//    fee and tip, a new token account's rent, a fill 1 to 2 seconds after the
//    click at the price then, and the slippage check: a fill past the
//    slippage fails like a real transaction and still pays the network fee.

import { quoteSol, holdingsSol } from "./solswap.js?v=10b6c9e6";

export const PHANTOM = Object.freeze({
  book: "phantom", // the practice book's name in main.js BOOKS
  baseFeeLamports: 5000, // one signature
  ataRentLamports: 2_039_280, // a new token account, back when it is closed
  landMs: [1000, 2000], // the fill lands 1-2 s after the click
  syncMs: 60_000, // how often the real balance is read while the book is open
  rpc: "https://api.mainnet-beta.solana.com",
});

const KEY = "pwe.phantomPractice";
const WEI_PER_LAMPORT = 10n ** 9n; // practice books count SOL in 18 decimals

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
function write(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: works for this visit */
  }
}

export const state = () => read();
export const address = () => read().address || null;
export const isAddress = (a) =>
  typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a.trim());

export const toWei = (lamports) => BigInt(lamports) * WEI_PER_LAMPORT;
export const toLamports = (wei) => BigInt(wei) / WEI_PER_LAMPORT;
export const solOf = (lamports) => Number(lamports) / 1e9;

// Phantom among the Solana wallets this page found (solwallet.js).
export const findPhantom = (wallets) =>
  (wallets || []).find((w) => /phantom/i.test(w?.name || "")) || null;

// Asks Phantom for the public address and nothing else. The wallet shows its
// own "Connect" window; no signature is asked for, now or later.
export async function connect(wallets) {
  const w = findPhantom(wallets);
  if (!w)
    throw new Error(
      "Phantom isn't in this browser. Install the Phantom extension and reload, or paste your Phantom address",
    );
  const res = await w.features["standard:connect"].connect();
  const acct = (res?.accounts || w.accounts || []).find((a) =>
    (a.chains || ["solana:mainnet"]).some((c) => c.startsWith("solana:")),
  );
  if (!acct?.address) throw new Error("Phantom did not share a Solana address");
  setAddress(acct.address);
  return acct.address;
}

// A pasted address works too (no extension needed to watch a balance).
export function setAddress(a) {
  const addr = String(a || "").trim();
  if (!isAddress(addr)) throw new Error("That isn't a Solana address");
  const s = read();
  if (s.address !== addr) {
    // Another wallet: its balance is read fresh.
    write({ address: addr, seen: null, moves: [] });
  }
  return addr;
}

export function forget() {
  write({});
}

// The real SOL balance, in lamports. Jupiter first (the trade panel reads
// holdings there), then Solana's public RPC.
export async function realBalance(addr = address()) {
  if (!addr) throw new Error("Connect Phantom first");
  try {
    return (await holdingsSol(addr)).sol;
  } catch {
    const res = await fetch(PHANTOM.rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getBalance",
        params: [addr, { commitment: "confirmed" }],
      }),
    });
    const j = await res.json().catch(() => ({}));
    const v = j?.result?.value;
    if (!Number.isFinite(v)) throw new Error("Couldn't read the Phantom balance");
    return BigInt(v);
  }
}

// What a fresh balance reading means for the practice book:
// "start" the first time, then "deposit" / "withdraw" by the change.
export function plan(seen, now) {
  if (seen === null || seen === undefined) return { kind: "start", lamports: BigInt(now) };
  const d = BigInt(now) - BigInt(seen);
  if (d > 0n) return { kind: "deposit", lamports: d };
  if (d < 0n) return { kind: "withdraw", lamports: -d };
  return { kind: "same", lamports: 0n };
}

// Records a reading after main.js has applied plan() to the book.
export function remember(now, move = null) {
  const s = read();
  s.seen = BigInt(now).toString();
  s.seenAt = new Date().toISOString();
  if (move && move.kind !== "same") {
    s.moves = [
      { kind: move.kind, lamports: move.lamports.toString(), at: s.seenAt },
      ...(s.moves || []),
    ].slice(0, 50);
  }
  write(s);
}
// Forget the last reading so the next one starts the book again.
export function restart() {
  const s = read();
  s.seen = null;
  write(s);
}
export const seen = () => {
  const v = read().seen;
  return v === null || v === undefined ? null : BigInt(v);
};

// Network fee of one transaction: base fee + priority fee + tip.
export const networkLamports = (fees) =>
  PHANTOM.baseFeeLamports +
  Math.max(0, Math.floor(fees?.priorityFeeLamports || 0)) +
  Math.max(0, Math.floor(fees?.jitoTipLamports || 0));
// A failed transaction still pays the base and priority fee (the tip is
// part of the transaction and goes back with it).
export const failLamports = (fees) =>
  PHANTOM.baseFeeLamports +
  Math.max(0, Math.floor(fees?.priorityFeeLamports || 0));

const scale = (d) => 10n ** BigInt(18 - Math.min(18, Math.max(0, d)));

// A practice quote from a live Jupiter quote, in the book's 18-decimal units.
// side "buy": amount18 is the SOL put into the swap; the book is charged that
// plus the network fee (and a new token account's rent).
// side "sell": amount18 is the coin; the book gets the SOL out less the
// network fee (plus the rent back when the position is closed).
export async function quote({
  side,
  token,
  amount18,
  decimals,
  slippageBps,
  fees = null,
  solUsd,
  priceUsd = null,
  newAccount = false,
  closing = false,
}) {
  if (!Number.isInteger(decimals)) throw new Error("Coin decimals unknown");
  if (!(solUsd > 0)) throw new Error("No live SOL price yet");
  const amt = BigInt(amount18);
  const raw = side === "buy" ? toLamports(amt) : amt / scale(decimals);
  if (raw <= 0n) throw new Error("Trade too small");
  // No `taker`: Jupiter quotes the route and builds no transaction.
  const q = await quoteSol({ side, token, amountIn: raw, slippageBps });
  if (q.order) delete q.order.transaction;
  const net = networkLamports(fees);
  const rent = side === "buy" ? (newAccount ? PHANTOM.ataRentLamports : 0) : closing ? -PHANTOM.ataRentLamports : 0;
  const unitsOf = (r, d) => Number(r) / 10 ** d;
  let out;
  if (side === "buy") {
    const spend = q.amountIn + BigInt(net + rent);
    const tokens = q.amountOut * scale(decimals);
    const tokUsd =
      q.amountOutUsd ??
      (priceUsd > 0 ? unitsOf(q.amountOut, decimals) * priceUsd : null);
    out = {
      amountIn: toWei(spend),
      amountOut: tokens,
      amountInUsd: solOf(spend) * solUsd,
      amountOutUsd: tokUsd,
    };
  } else {
    let got = q.amountOut - BigInt(net + rent); // rent < 0: comes back
    if (got < 0n) got = 0n;
    const tokUsd =
      q.amountInUsd ??
      (priceUsd > 0 ? unitsOf(raw, decimals) * priceUsd : null);
    out = {
      amountIn: raw * scale(decimals),
      amountOut: toWei(got),
      amountInUsd: tokUsd,
      amountOutUsd: solOf(got) * solUsd,
    };
  }
  return {
    ...out,
    phantom: true,
    impactPct: q.impactPct,
    gasUsd: solOf(net) * solUsd,
    feeLamports: null, // shown as gasUsd: the trade panel's own row
    netLamports: net,
    failLamports: failLamports(fees),
    rentLamports: rent,
    swapOut: q.amountOut, // raw, before the network fee
    jupFeeBps: Number.isFinite(Number(q.order?.feeBps)) ? Number(q.order.feeBps) : null,
    router: q.order?.router || q.order?.swapType || null,
    slippageBps,
    side,
    at: Date.now(),
    args: {
      side,
      token,
      amount18: amt.toString(),
      decimals,
      slippageBps,
      fees,
      solUsd,
      priceUsd,
      newAccount,
      closing,
    },
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The fill itself: the trade lands 1-2 s after the click, at Jupiter's price
// then. Worse than the quote by more than the slippage, it fails like a real
// transaction; err.feeWei is the network fee it still costs.
export async function fill(ref, { wait = sleep, rand = Math.random } = {}) {
  const [a, b] = PHANTOM.landMs;
  const ms = Math.round(a + rand() * (b - a));
  await wait(ms);
  const now = await quote(ref.args);
  const bps = BigInt(Math.max(0, Math.round(ref.slippageBps || 0)));
  const floor = (ref.swapOut * (10_000n - bps)) / 10_000n;
  if (now.swapOut < floor) {
    const err = new Error(
      `Transaction failed (practice): the price moved past your ${(Number(bps) / 100).toFixed(1)}% slippage in ${(ms / 1000).toFixed(1)} s. Nothing was bought or sold; the network fee of ${solOf(ref.failLamports).toFixed(6)} SOL was paid, as on Solana`,
    );
    err.feeWei = toWei(ref.failLamports);
    err.slipped = true;
    throw err;
  }
  return {
    ...now,
    delaySec: +(ms / 1000).toFixed(1),
    feesUsd: solOf(now.netLamports + Math.max(0, now.rentLamports)) * now.args.solUsd,
    sandwichPct: 0,
  };
}

// One line about a quote for the trade panel.
export function costLine(q) {
  if (!q?.phantom) return "";
  const parts = [
    `network ${solOf(q.netLamports).toFixed(6)} SOL`,
  ];
  if (q.rentLamports > 0)
    parts.push(`new token account ${solOf(q.rentLamports).toFixed(5)} SOL (back when sold out)`);
  if (q.rentLamports < 0)
    parts.push(`token account rent back ${solOf(-q.rentLamports).toFixed(5)} SOL`);
  if (q.jupFeeBps !== null) parts.push(`Jupiter fee ${(q.jupFeeBps / 100).toFixed(2)}% (in the quote)`);
  return `Live Jupiter quote${q.router ? ` via ${q.router}` : ""}; pool fees and price impact are in it. Plus ${parts.join(", ")}. Fills 1-2 s after the click; nothing is signed or sent`;
}
