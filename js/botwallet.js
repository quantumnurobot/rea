// 🤖 PWE Bot wallet (Eugenius, 2027-01-01: "There has to be a way for my app
// to be able to do auto firing"). A separate small Solana wallet that lives in
// this browser and signs Live mode's trades by itself, so Auto can buy, sell
// and close with no Phantom pop-up.
//
// Its key is made in this browser with Web Crypto as NON-EXTRACTABLE: no page,
// script or person can read or copy it out, only ask it to sign. The price of
// that: clearing this site's data, or opening the terminal from another
// address (localhost vs the website), loses the wallet. So it only ever holds
// a small amount, and "Send all back" returns the SOL to his main wallet.
//
// Before every signature the wallet checks, on its own, whatever the rest of
// the page says:
//   - the kill switch (paused: only exits and sends back to his main wallet)
//   - it pays the fee itself (it is the first account of the trade)
//   - no plain SOL send over 0.01 SOL except to his main wallet (or into
//     the coin account a swap wraps SOL in)
//   - no handing over of a coin account (Token SetAuthority / Approve)
//   - no change of owner of the wallet itself (System Assign)
//   - the Solana network's simulation of the trade: the SOL that would leave
//     must fit the per-trade limit and what is left of today's spending limit
//   - at most 60 signatures a day
// Then it signs. It registers as a Wallet Standard wallet, the same way
// Phantom does, so solswap.js and livedesk.js use it with no other change.

import { LIMITS, readLimits } from "./livecap.js?v=a617e5d9";

export const BOT_NAME = "PWE Bot wallet";
const RPC = "https://api.mainnet-beta.solana.com";
const CHAIN = "solana:mainnet";
const DB = "pwe-bot";
const SETTINGS = "pwe.bot";
const SYSTEM = "11111111111111111111111111111111";
const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN22 = "TokenzQdBNbLqP5VEhdkAS6EHbzZ3EYoEgTKSvMUVGA";
export const BOT = {
  freeSendSol: 0.01, // tips and fees; bigger plain sends only to his wallet
  feeRoomSol: 0.01, // network fee, tip and coin-account rent on a buy
  maxSignsDay: 60,
};

// ---------- base58 ----------
const ABC = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function b58encode(bytes) {
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let out = "";
  while (n > 0n) {
    out = ABC[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = "1" + out;
  }
  return out;
}
export function b58decode(s) {
  let n = 0n;
  for (const c of s) {
    const i = ABC.indexOf(c);
    if (i < 0) throw new Error("not a Solana address");
    n = n * 58n + BigInt(i);
  }
  const out = [];
  while (n > 0n) {
    out.unshift(Number(n % 256n));
    n /= 256n;
  }
  for (const c of s) {
    if (c !== "1") break;
    out.unshift(0);
  }
  return Uint8Array.from(out);
}
export const isAddress = (s) => {
  try {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s) && b58decode(s).length === 32;
  } catch {
    return false;
  }
};

// ---------- reading a transaction ----------
function u16(bytes, at) {
  // Solana's "compact-u16": 1 to 3 bytes, 7 bits each.
  let v = 0;
  let shift = 0;
  for (let i = 0; i < 3; i++) {
    const b = bytes[at + i];
    v |= (b & 0x7f) << shift;
    shift += 7;
    if (!(b & 0x80)) return [v, at + i + 1];
  }
  throw new Error("bad transaction");
}
const le64 = (d, at) => {
  let v = 0n;
  for (let i = 7; i >= 0; i--) v = v * 256n + BigInt(d[at + i]);
  return v;
};

// The parts of a serialized transaction the checks need. Accounts loaded from
// lookup tables are not in `keys`; their index shows as beyond it.
export function readTx(bytes) {
  const [nSig, s0] = u16(bytes, 0);
  const msgAt = s0 + nSig * 64;
  let at = msgAt;
  const v0 = (bytes[at] & 0x80) !== 0;
  if (v0) at++;
  const needSigs = bytes[at];
  at += 3;
  const [nKeys, k0] = u16(bytes, at);
  at = k0;
  const keys = [];
  for (let i = 0; i < nKeys; i++, at += 32)
    keys.push(b58encode(bytes.subarray(at, at + 32)));
  at += 32; // recent blockhash
  const [nIx, i0] = u16(bytes, at);
  at = i0;
  const ixs = [];
  for (let i = 0; i < nIx; i++) {
    const prog = bytes[at++];
    const [nAcc, a0] = u16(bytes, at);
    const accs = [...bytes.subarray(a0, a0 + nAcc)];
    const [nData, d0] = u16(bytes, a0 + nAcc);
    const data = bytes.subarray(d0, d0 + nData);
    at = d0 + nData;
    ixs.push({ program: keys[prog] || "", accs, data });
  }
  return { nSig, sigAt: s0, msgAt, v0, needSigs, keys, ixs };
}

// Reasons this wallet won't sign, from the transaction alone. [] = fine.
export function staticCheck(tx, { me, main }) {
  const no = [];
  if (tx.keys[0] !== me) no.push("the trade is not paid by the bot wallet");
  const key = (i) => tx.keys[i] || "";
  // Wrapping SOL for a swap: SOL goes into a coin account that the same
  // trade syncs (Token SyncNative). How much may leave is the simulation's
  // job below.
  const wrapped = new Set(
    tx.ixs
      .filter(
        (ix) =>
          (ix.program === TOKEN || ix.program === TOKEN22) && ix.data[0] === 17,
      )
      .map((ix) => key(ix.accs[0]))
      .filter(Boolean),
  );
  for (const ix of tx.ixs) {
    const d = ix.data;
    const type = d.length >= 4 ? d[0] | (d[1] << 8) : -1;
    if (ix.program === SYSTEM) {
      if ((type === 1 || type === 10) && key(ix.accs[0]) === me)
        no.push("it would hand the wallet to someone else");
      if (type === 2 && key(ix.accs[0]) === me) {
        const sol = Number(le64(d, 4)) / 1e9;
        const to = key(ix.accs[1]);
        if (to !== main && !wrapped.has(to) && sol > BOT.freeSendSol)
          no.push(`it sends ${sol} SOL to an address that is not your main wallet`);
      }
    }
    if ((ix.program === TOKEN || ix.program === TOKEN22) && d.length) {
      if (d[0] === 6) no.push("it would hand a coin account to someone else");
      if (d[0] === 4 || d[0] === 13)
        no.push("it would let someone else spend your coins");
    }
  }
  return no;
}

// True when every plain SOL send goes to his main wallet and nothing else is
// in it: "Send all back".
const onlyToMain = (tx, { me, main }) =>
  !!main &&
  tx.ixs.length > 0 &&
  tx.ixs.every(
    (ix) =>
      ix.program === SYSTEM &&
      ix.data[0] === 2 &&
      tx.keys[ix.accs[0]] === me &&
      tx.keys[ix.accs[1]] === main,
  );

// Reasons from the simulation: `out` = SOL that would leave the wallet.
export function spendCheck(out, { perTrade, dailySpend, spent, signs, paused }) {
  const no = [];
  if (signs >= BOT.maxSignsDay)
    no.push(`${BOT.maxSignsDay} trades are signed today, the most for one day`);
  if (out <= BOT.feeRoomSol) return no; // a sell or a close: only fees leave
  if (paused) no.push("the kill switch is on: no more buys");
  if (out > perTrade + BOT.feeRoomSol)
    no.push(`${out.toFixed(4)} SOL would leave, over your ${perTrade} SOL a trade`);
  if (spent + out > dailySpend + BOT.feeRoomSol)
    no.push(
      `today's spending limit of ${dailySpend} SOL would be passed (${spent.toFixed(4)} SOL spent)`,
    );
  return no;
}

// ---------- settings (no key in here) ----------
const today = () => new Date().toDateString();
export function settings() {
  let s = {};
  try {
    s = JSON.parse(localStorage.getItem(SETTINGS)) || {};
  } catch {
    /* blank */
  }
  if (s.day !== today()) Object.assign(s, { day: today(), signs: 0, spent: 0 });
  return { main: "", paused: false, signs: 0, spent: 0, ...s };
}
function save(s) {
  localStorage.setItem(SETTINGS, JSON.stringify(s));
  emit();
}
export function setMain(addr) {
  const a = String(addr || "").trim();
  if (a && !isAddress(a)) throw new Error("That is not a Solana address");
  if (a && a === bot.address)
    throw new Error("Use your main Phantom address, not the bot wallet's");
  save({ ...settings(), main: a });
}
export function pause(on = true) {
  save({ ...settings(), paused: !!on });
}
const liveLimits = () => {
  try {
    return readLimits(JSON.parse(localStorage.getItem("pwe.live.limits")));
  } catch {
    return readLimits(null);
  }
};

// ---------- the key ----------
function idb(mode, fn) {
  return new Promise((ok, no) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("keys");
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("keys", mode);
      const req = fn(tx.objectStore("keys"));
      tx.oncomplete = () => ok(req?.result);
      tx.onerror = () => no(tx.error);
    };
  });
}

export const bot = { key: null, address: "", publicKey: null };
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
export const onBotChange = (fn) => listeners.add(fn);

async function load() {
  const k = await idb("readonly", (s) => s.get("bot")).catch(() => null);
  if (!k?.priv || !k?.pub) return false;
  bot.key = k.priv;
  bot.publicKey = new Uint8Array(k.pub);
  bot.address = b58encode(bot.publicKey);
  return true;
}

export const canMake = () =>
  !!globalThis.crypto?.subtle && !!globalThis.indexedDB;

// His button only. Never replaces a wallet that is already here: that one may
// still hold SOL.
export async function makeBot() {
  if (bot.key || (await load())) return bot.address;
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, false, [
    "sign",
    "verify",
  ]);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  await idb("readwrite", (s) => s.put({ priv: pair.privateKey, pub }, "bot"));
  await load();
  announce();
  emit();
  return bot.address;
}

// ---------- the network ----------
async function rpc(method, params) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`Solana network answered ${res.status}`);
  const j = await res.json();
  if (j.error) throw new Error(j.error.message || "Solana network error");
  return j.result;
}
const b64 = (bytes) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function balanceSol(address = bot.address) {
  const r = await rpc("getBalance", [address, { commitment: "confirmed" }]);
  return Number(r.value) / 1e9;
}

// SOL that would leave the bot wallet if the network ran this now.
async function outflow(bytes) {
  const try1 = async () => {
    const [before, sim] = await Promise.all([
      rpc("getBalance", [bot.address, { commitment: "processed" }]),
      rpc("simulateTransaction", [
        b64(bytes),
        {
          encoding: "base64",
          sigVerify: false,
          replaceRecentBlockhash: false,
          commitment: "processed",
          accounts: { encoding: "base64", addresses: [bot.address] },
        },
      ]),
    ]);
    const v = sim.value;
    if (v.err)
      throw Object.assign(new Error(`the network says it would fail (${JSON.stringify(v.err)})`), {
        final: true,
      });
    const after = v.accounts?.[0]?.lamports;
    if (!Number.isFinite(after)) throw new Error("no balance in the simulation");
    return (Number(before.value) - after) / 1e9;
  };
  try {
    return await try1();
  } catch (err) {
    if (err.final) throw err;
    await new Promise((r) => setTimeout(r, 800));
    return try1();
  }
}

// Checks, then signs. Returns the signed bytes.
export async function signBot(bytes) {
  if (!bot.key) throw new Error("There is no bot wallet in this browser");
  const s = settings();
  const tx = readTx(bytes);
  const who = { me: bot.address, main: s.main, paused: s.paused };
  const no = staticCheck(tx, who);
  if (!no.length && !onlyToMain(tx, who)) {
    let out;
    try {
      out = await outflow(bytes);
    } catch (err) {
      throw new Error(`🤖 Bot wallet did not sign: it couldn't check the trade (${err.message})`);
    }
    const lim = liveLimits();
    no.push(
      ...spendCheck(out, {
        perTrade: lim.perTrade,
        dailySpend: lim.dailySpend ?? LIMITS.dailySpend.def,
        spent: s.spent,
        signs: s.signs,
        paused: s.paused,
      }),
    );
    if (!no.length) s.spent += Math.max(0, out);
  }
  if (no.length) throw new Error(`🤖 Bot wallet did not sign: ${no.join("; ")}`);
  const msg = bytes.subarray(tx.msgAt);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, bot.key, msg));
  const out = Uint8Array.from(bytes);
  out.set(sig, tx.sigAt); // the first signature belongs to the fee payer
  s.signs += 1;
  save(s);
  return out;
}

// "Send all back": every SOL in the bot wallet to his main wallet. Coins are
// sold first with Live's Sell buttons; this moves SOL only.
export async function sendAllBack() {
  const s = settings();
  if (!bot.key) throw new Error("There is no bot wallet in this browser");
  if (!isAddress(s.main)) throw new Error("Set your main wallet address first");
  const bal = await rpc("getBalance", [bot.address, { commitment: "confirmed" }]);
  const lamports = BigInt(bal.value) - 5000n;
  if (lamports <= 0n) throw new Error("The bot wallet is empty");
  const { value } = await rpc("getLatestBlockhash", [{ commitment: "confirmed" }]);
  const data = new Uint8Array(12);
  data[0] = 2;
  let v = lamports;
  for (let i = 4; i < 12; i++, v >>= 8n) data[i] = Number(v & 0xffn);
  const msg = [
    1, 0, 1, // one signer, the bot; the System program is read-only
    3,
    ...bot.publicKey,
    ...b58decode(s.main),
    ...new Uint8Array(32), // the System program's address is 32 zero bytes
    ...b58decode(value.blockhash),
    1, // one instruction
    2, 2, 0, 1, 12, ...data,
  ];
  const bytes = Uint8Array.from([1, ...new Uint8Array(64), ...msg]);
  const signed = await signBot(bytes);
  const hash = await rpc("sendTransaction", [b64(signed), { encoding: "base64" }]);
  return { hash, sol: Number(lamports) / 1e9 };
}

// ---------- Wallet Standard ----------
const ICON =
  "data:image/svg+xml;base64," +
  btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0f766e"/><text x="16" y="22" font-size="16" text-anchor="middle" fill="#fff">B</text></svg>',
  );
const account = () => ({
  address: bot.address,
  publicKey: bot.publicKey,
  chains: [CHAIN],
  features: ["solana:signTransaction"],
});
const standard = {
  version: "1.0.0",
  name: BOT_NAME,
  icon: ICON,
  chains: [CHAIN],
  get accounts() {
    return bot.key ? [account()] : [];
  },
  features: {
    "standard:connect": {
      version: "1.0.0",
      connect: async () => {
        if (!bot.key && !(await load())) throw new Error("Make the bot wallet first");
        return { accounts: [account()] };
      },
    },
    "standard:disconnect": { version: "1.0.0", disconnect: async () => {} },
    "standard:events": { version: "1.0.0", on: () => () => {} },
    "solana:signTransaction": {
      version: "1.0.0",
      supportedTransactionVersions: ["legacy", 0],
      signTransaction: async (...inputs) => {
        const out = [];
        for (const i of inputs) {
          if (i.account?.address !== bot.address)
            throw new Error("Not the bot wallet's account");
          out.push({ signedTransaction: await signBot(i.transaction) });
        }
        return out;
      },
    },
  },
};
export const isBot = (w) => w?.name === BOT_NAME && w === standard;

let registerFn = null;
function announce() {
  if (bot.key && registerFn) registerFn(standard);
}
// solwallet.js hands its register() here. Only a wallet made in this browser
// shows up; nothing is made by loading the page.
export async function initBot(register) {
  registerFn = register;
  if (canMake()) await load().catch(() => false);
  announce();
  emit();
}
