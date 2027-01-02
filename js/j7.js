// J7 Tracker: how many accounts J7 watches have posted a coin's contract
// address. A flag to read, never a buy signal: nothing here may feed a buy
// check, the rug gate or the scan order.
//
// J7's login can also trade on J7 and has no read-only version, so it never
// comes near this page. Your own small server (apps/pwe-j7-reader) holds it,
// listens to the feed and answers with counts. This page knows only that
// server's address and an access code.

import { cleanUrl } from "./xpulse.js?v=885f06f0";

const STORE = "pwe.j7.server";
const GAP_MS = 12_000;
const MAX_COINS = 30;
const MINT = /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/;

// The server's state -> what the panel says. Only "live" is active: the
// server says it once a real post has come in on the open connection.
export const STATES = {
  live: ["active", "on", "Posts are coming in."],
  open: [
    "connected · no post yet",
    "sim",
    "Signed in to J7. Waiting for the first post.",
  ],
  connecting: ["connecting", "sim", "Your server is connecting to J7."],
  stopped: [
    "stopped",
    "off",
    "You stopped the reader. The server isn't connected to J7.",
  ],
  setup: [
    "needs the J7 login",
    "bad",
    "Your server has no J7 login yet. Add the J7_LOGIN secret in Cloudflare.",
  ],
  login_ended: [
    "login ended",
    "bad",
    "J7 ended this login. Log in to J7 again and replace the J7_LOGIN secret in Cloudflare.",
  ],
  refused: [
    "refused",
    "bad",
    "J7 refused a new login token. Trying again within 30 minutes.",
  ],
  disabled: [
    "account disabled",
    "bad",
    "J7 says this account is disabled. Ask J7's support.",
  ],
  too_many: [
    "too many connections",
    "bad",
    "J7 allows a few connections per account. Close some J7 tabs.",
  ],
  down: [
    "reconnecting",
    "bad",
    "J7 can't be reached. Trying again on its own.",
  ],
};
const PROBLEMS = {
  code: "Wrong access code.",
  setup:
    "Your server has no access code yet. Add the ACCESS_CODE secret in Cloudflare.",
  slow_down: "Too many wrong codes, wait a minute.",
  offline: "Your server can't be reached.",
};

let server = null;
let status = null; // the server's last answer, without the coins
let coins = new Map(); // address -> { posts, named, ticker, first }
let problem = "";
let nextAt = 0;
let busy = false;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    server = s && cleanUrl(s.url) && s.code ? s : null;
  } catch {
    server = null;
  }
}
if (typeof localStorage !== "undefined") load();

function forget() {
  status = null;
  coins = new Map();
  problem = "";
  nextAt = 0;
}
export function connect(url, code) {
  const clean = cleanUrl(url);
  if (!clean || !code) return false;
  server = { url: clean, code };
  localStorage.setItem(STORE, JSON.stringify(server));
  forget();
  return true;
}
export function disconnect() {
  localStorage.removeItem(STORE);
  server = null;
  forget();
}
export const j7Server = () => server?.url || "";
export const j7Stopped = () => status?.state === "stopped";

// -> { on, state, cls, text }
export function j7Line() {
  if (!server)
    return {
      on: false,
      state: "not connected",
      cls: "off",
      text: "Needs your own small server, which holds the J7 login (setup steps: apps/pwe-j7-reader/README.md).",
    };
  if (problem)
    return { on: true, state: "problem", cls: "bad", text: PROBLEMS[problem] };
  const [state, cls, text] = STATES[status?.state] || STATES.connecting;
  return { on: true, state, cls, text };
}

// What J7's accounts posted about a coin in the last hour, or null.
export function j7Read(token) {
  if (problem || status?.state !== "live") return null;
  const c = coins.get(token);
  return c && (c.named > 0 || c.ticker > 0) ? c : null;
}

async function call(path, method = "GET") {
  const from = server;
  busy = true;
  try {
    const res = await fetch(`${from.url}${path}`, {
      method,
      headers: { Authorization: `Bearer ${from.code}` },
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (server !== from) return; // turned off or changed meanwhile
    if (res?.ok && STATES[body?.state]) {
      problem = "";
      const { coins: found, ...rest } = body;
      status = rest;
      coins = new Map(Object.entries(found || {}));
      return;
    }
    problem = PROBLEMS[body?.error] ? body.error : "offline";
    coins = new Map();
    if (problem === "code")
      nextAt = Infinity; // asking again can't help
    else nextAt = Date.now() + 60_000;
  } finally {
    busy = false;
  }
}

// The kill switch on the server itself: closes the J7 connection.
export async function j7Switch(run) {
  if (server) await call(run ? "/v1/start" : "/v1/stop", "POST");
}

// Asks about the coins on the page. -> true when something may have changed.
export async function j7Tick(pools, now = Date.now()) {
  if (!server || busy || now < nextAt) return false;
  nextAt = now + GAP_MS;
  const seen = new Set();
  const q = new URLSearchParams();
  for (const p of pools) {
    const t = p?.token?.address;
    if (seen.size >= MAX_COINS) break;
    if (p?.placeholder || !MINT.test(t || "") || seen.has(t)) continue;
    seen.add(t);
    q.append("c", `${t}.${String(p.token.symbol || "").slice(0, 20)}`);
  }
  await call(`/v1/read?${q}`);
  return true;
}
