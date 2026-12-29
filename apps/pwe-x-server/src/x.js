// Reads X's official API v2 for one coin and boils it down to counts. Post
// texts and account names are only looked at here: none are kept or sent on.

const API = "https://api.x.com/2";
export const WINDOW_MS = 6 * 3_600_000;
const MIN = 60_000;
// X's pay-per-use prices (docs.x.com, December 2026).
export const COST = { counts: 0.005, post: 0.005, user: 0.01 };
export const sampleCost = (n) => n * (COST.post + COST.user);
export const SAMPLE_FROM = 5; // posts in the last hour before any are read

const CONTEXT = "(solana OR pumpfun OR memecoin OR crypto)";

// Names come from strangers' coins: quotes and slashes would end the phrase
// and let a name add its own search words.
const phrase = (s) =>
  String(s || "")
    .replace(/["\\\p{C}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);

// The contract address is the only sure match. "$TICKER" and the name (with a
// crypto word next to it) also match other coins and plain talk.
export function buildQuery({ mint, symbol, name }, { cashtag = true } = {}) {
  const sym = phrase(symbol).replace(/^\$/, "");
  const nm = phrase(name);
  const parts = [`"${mint}"`];
  if (cashtag && /^[A-Za-z]{1,15}$/.test(sym)) parts.push(`$${sym}`);
  else if (sym) parts.push(`("${sym}" ${CONTEXT})`);
  if (nm.length >= 3 && nm.toLowerCase() !== sym.toLowerCase())
    parts.push(`("${nm}" ${CONTEXT})`);
  return `(${parts.join(" OR ")}) -is:retweet`;
}

async function get(path, params, { key, fetcher }) {
  const res = await fetcher(`${API}${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (res.ok) return res.json();
  throw Object.assign(new Error(`X error ${res.status}`), {
    status: res.status,
  });
}

// Per-minute counts -> last 10 minutes, last hour, the 50 minutes before
// those 10, and posts an hour before the coin existed (null when the 6-hour
// window doesn't reach at least half an hour back before it).
export function readCounts(json, { now, createdAt }) {
  let m10 = 0;
  let h1 = 0;
  let before = 0;
  const from = now - WINDOW_MS;
  for (const b of json?.data || []) {
    const t = Date.parse(b.start);
    const n = Number(b.tweet_count) || 0;
    if (t >= now - 10 * MIN) m10 += n;
    if (t >= now - 60 * MIN) h1 += n;
    if (createdAt && t < createdAt) before += n;
  }
  const beforeH = createdAt ? (createdAt - from) / 3_600_000 : 0;
  return {
    m10,
    h1,
    prev50: h1 - m10,
    beforePerH: beforeH >= 0.5 ? before / beforeH : null,
  };
}

const bare = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/https?:\/\/\S+|[@#$][\p{L}\p{N}_]+/gu, " ")
    .replace(/\b[1-9a-z]{32,44}\b/g, " ")
    .replace(/[^\p{L}\p{Extended_Pictographic}]+/gu, " ")
    .trim();

// New, nearly unfollowed or posting nonstop. A sign of a throwaway or bot
// account, not proof: plenty of real people have small accounts.
export function weakAccount(u, now) {
  const days = (now - Date.parse(u?.created_at)) / 86_400_000;
  const m = u?.public_metrics || {};
  if (!(days >= 30)) return true;
  if ((m.followers_count ?? 0) < 10) return true;
  return (m.tweet_count ?? 0) / days > 100;
}

export function readSample(json, { mint, now }) {
  const posts = json?.data || [];
  const users = new Map((json?.includes?.users || []).map((u) => [u.id, u]));
  const same = new Map();
  for (const p of posts) {
    const k = bare(p.text);
    same.set(k, (same.get(k) || 0) + 1);
  }
  const authors = new Set(posts.map((p) => p.author_id));
  return {
    posts: posts.length,
    authors: authors.size,
    copies: posts.filter((p) => same.get(bare(p.text)) > 1).length,
    weak: [...authors].filter((id) => weakAccount(users.get(id), now)).length,
    // Links are shortened in the text; the full address is in the entities.
    named: posts.filter((p) =>
      JSON.stringify([p.text, p.entities?.urls || []]).includes(mint),
    ).length,
  };
}

// One coin. `spend(usd)` books the cost first and says whether it fits today.
export async function readCoin(coin, { key, fetcher, now, sample, spend }) {
  if (!spend(COST.counts)) return { error: "budget" };
  let query = buildQuery(coin);
  const counts = () =>
    get(
      "/tweets/counts/recent",
      {
        query,
        granularity: "minute",
        start_time: new Date(now - WINDOW_MS).toISOString(),
      },
      { key, fetcher },
    );
  // X may not accept every ticker as a $tag: search it as a word instead.
  const json = await counts().catch((e) => {
    const plain = buildQuery(coin, { cashtag: false });
    if (e.status !== 400 || plain === query) throw e;
    query = plain;
    return counts();
  });
  const out = { at: now, ...readCounts(json, { now, ...coin }), sample: null };
  if (out.h1 < SAMPLE_FROM || !spend(sampleCost(sample))) return out;
  const found = await get(
    "/tweets/search/recent",
    {
      query,
      max_results: String(sample),
      start_time: new Date(now - 3_600_000).toISOString(),
      "tweet.fields": "author_id,created_at,entities",
      expansions: "author_id",
      "user.fields": "created_at,public_metrics",
    },
    { key, fetcher },
  ).catch(() => null); // the counts still stand
  if (found) out.sample = readSample(found, { mint: coin.mint, now });
  return out;
}
