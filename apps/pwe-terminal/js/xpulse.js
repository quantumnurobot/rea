// 𝕏 X hype check: how many X posts talk about a new coin, and whether that
// looks like early hype or copy-paste. A flag to read, never a buy signal: it
// may not feed the rug gate or the scan order. As one of the 🧠 five checks
// (crowdcheck.js) it can hold an Auto practice buy back, never start one.
//
// A web page can't read X posts: X's API is paid, needs a secret key and is
// meant for servers, and X forbids scraping. So a small server of your own
// (apps/pwe-x-server) holds the key and sends back counts only. Without it
// this source is off and says so.

const STORE = "pwe.x.server";
const NEW_MS = 24 * 3_600_000; // only coins under a day old are "new"
const FRESH_MS = 10 * 60_000;
const OLD_MS = 60 * 60_000; // an older reading is no longer shown
const GAP_MS = 60_000; // between coins nobody has opened, to save credits

// ---- pure -----------------------------------------------------------------

export const FLAGS = {
  early: { icon: "🚀", word: "Early hype" },
  spam: { icon: "🤖", word: "Bot-like posts" },
  name: { icon: "❔", word: "Busy name" },
  thin: { icon: "👀", word: "Posts, not checked" },
  talk: { icon: "💬", word: "Some talk" },
  few: { icon: "·", word: "Few posts" },
  quiet: { icon: "·", word: "No posts" },
};

export const isNew = (createdAt, now = Date.now()) => {
  const age = now - Date.parse(createdAt);
  return age >= 0 && age < NEW_MS;
};

const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

// read: { h1, m10, prev50, beforePerH, sample: { posts, authors, copies, weak,
// named } | null } -> { key, icon, word, why: [text] }
export function xFlag(read, { createdAt = null, now = Date.now() } = {}) {
  const { h1, m10, prev50, beforePerH, sample: s } = read;
  // Posts a minute: the last 10 minutes against the 50 before them.
  const speed = prev50 > 0 ? m10 / 10 / (prev50 / 50) : m10 > 0 ? Infinity : 0;
  const why = [`${h1} post${h1 === 1 ? "" : "s"} in the last hour`];
  if (h1 >= 5)
    why.push(
      speed === Infinity
        ? `all ${m10} in the last 10 minutes`
        : `last 10 minutes ${speed.toFixed(1)}× the pace before`,
    );
  if (s?.posts) {
    why.push(`${s.authors} accounts in ${s.posts} posts read`);
    why.push(`${pct(s.copies, s.posts)}% near-identical texts`);
    why.push(`${pct(s.weak, s.authors)}% new, tiny or nonstop accounts`);
    why.push(`${s.named} of ${s.posts} name the contract address`);
  }
  if (beforePerH >= 1)
    why.push(
      `${Math.round(beforePerH)} posts an hour used this name before the coin existed`,
    );
  const out = (key) => ({ key, ...FLAGS[key], why });
  if (!h1) return out("quiet");
  if (h1 < 5) return out("few");
  if (s?.posts >= 5 && (s.copies / s.posts >= 0.5 || s.weak / s.authors >= 0.6))
    return out("spam");
  if (beforePerH >= 5 && h1 < beforePerH * 2) return out("name");
  if (!(s?.posts >= 5)) return out("thin");
  const about = s.named > 0 || (beforePerH !== null && beforePerH < 2);
  const early =
    isNew(createdAt, now) &&
    h1 >= 10 &&
    speed >= 1.5 &&
    s.authors / s.posts >= 0.7 &&
    about;
  return out(early ? "early" : "talk");
}

// Only a Cloudflare worker address: the page's security policy allows no other.
export function cleanUrl(v) {
  try {
    const u = new URL(String(v || "").trim());
    return u.protocol === "https:" &&
      u.hostname.endsWith(".workers.dev") &&
      !u.port
      ? u.origin
      : null;
  } catch {
    return null;
  }
}

export const PROBLEMS = {
  code: "wrong access code",
  setup: "the server has no X key or access code yet",
  slow_down: "too many wrong codes, wait a minute",
  budget: "today's X budget is used up, back at midnight UTC",
  x_key: "X refused the key",
  x_credits: "the X account is out of credits",
  x_busy: "X says slow down",
  x_down: "X can't be reached",
  offline: "your server can't be reached",
};
// How long to stay quiet after each problem.
export function pauseUntil(why, now = Date.now()) {
  if (why === "budget") return (Math.floor(now / 86_400_000) + 1) * 86_400_000;
  if (["code", "setup", "x_key", "x_credits"].includes(why)) return Infinity;
  return now + 2 * 60_000;
}

// ---- reader ---------------------------------------------------------------

const reads = new Map(); // token -> { at, read }
const busy = new Set();
let server = null;
let problem = "";
let pausedTo = 0;
let left = null; // dollars left today, from the server
let lastOther = 0;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    server = s && cleanUrl(s.url) && s.code ? s : null;
  } catch {
    server = null;
  }
}
if (typeof localStorage !== "undefined") load();

export function connect(url, code) {
  const clean = cleanUrl(url);
  if (!clean || !code) return false;
  server = { url: clean, code };
  localStorage.setItem(STORE, JSON.stringify(server));
  problem = "";
  pausedTo = 0;
  lastOther = 0;
  return true;
}
export function disconnect() {
  localStorage.removeItem(STORE);
  server = null;
  problem = "";
  pausedTo = 0;
  left = null;
  reads.clear();
}
export const xStatus = () => ({
  on: !!server,
  url: server?.url || "",
  problem: PROBLEMS[problem] || "",
  left,
});

// The newest reading of a coin, or null. `sim` coins carry their own.
export function xRead(token, now = Date.now()) {
  const r = reads.get(token);
  return r && now - r.at < OLD_MS ? r.read : null;
}

async function ask(p) {
  const token = p.token.address;
  const from = server;
  busy.add(token);
  try {
    const q = new URLSearchParams({
      mint: token,
      symbol: p.token.symbol || "",
      name: p.token.name || "",
      created: String(Date.parse(p.createdAt) || ""),
    });
    const res = await fetch(`${from.url}/v1/coin?${q}`, {
      headers: { Authorization: `Bearer ${from.code}` },
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (server !== from) return; // turned off or changed meanwhile
    if (Number.isFinite(body?.left)) left = body.left;
    if (res?.ok && Number.isFinite(body?.h1)) {
      problem = "";
      if (reads.size > 500) reads.delete(reads.keys().next().value);
      reads.delete(token);
      reads.set(token, { at: Date.now(), read: body });
      return;
    }
    if (body?.error === "coin") {
      reads.set(token, { at: Date.now(), read: null });
      return;
    }
    problem = PROBLEMS[body?.error] ? body.error : "offline";
    pausedTo = pauseUntil(problem);
  } finally {
    busy.delete(token);
  }
}

// Reads at most one coin: the one on screen first, then a new coin from
// `others` once a minute. -> true when something may have changed.
export async function xTick(selected, others = [], now = Date.now()) {
  if (!server || busy.size || now < pausedTo) return false;
  const due = (p, ms) =>
    p?.token?.address &&
    !p.placeholder &&
    isNew(p.createdAt, now) &&
    !(now - (reads.get(p.token.address)?.at ?? 0) < ms);
  let p = due(selected, FRESH_MS) ? selected : null;
  if (!p && now - lastOther >= GAP_MS) {
    p = others.find((x) => due(x, OLD_MS));
    if (p) lastOther = now;
  }
  if (!p) return false;
  await ask(p);
  return true;
}
