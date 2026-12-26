// What is remembered of J7's posts: which contract addresses and $TICKERS a
// post names, when, and by which account. No post text is kept. All of it is
// in memory only and gone after six hours.

const KEEP_MS = 6 * 3_600_000;
const HOUR = 3_600_000;
const MAX_POSTS = 5_000;
const MAX_NAMES = 40; // per post
const WAIT_MS = 60_000; // a coin link that arrived before its post

// Profile fields: an address in someone's bio is not a post about the coin.
const SKIP = new Set(["bio", "banner", "website", "location", "avatar"]);
const SOL = /(?<![A-Za-z0-9])[1-9A-HJ-NP-Za-km-z]{32,44}(?![A-Za-z0-9])/g;
const EVM = /0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/g;
const TICKER = /\$([A-Za-z][A-Za-z0-9_]{0,14})(?![A-Za-z0-9_])/g;

export const mintKey = (m) => (/^0x/i.test(m) ? m.toLowerCase() : m);

export function namesIn(post) {
  const s = JSON.stringify(post, (k, v) => (SKIP.has(k) ? undefined : v)) || "";
  return {
    mints: [...(s.match(SOL) || []), ...(s.match(EVM) || [])]
      .slice(0, MAX_NAMES)
      .map(mintKey),
    tickers: [...s.matchAll(TICKER)]
      .slice(0, MAX_NAMES)
      .map((m) => m[1].toUpperCase()),
  };
}

const timeOf = (v, now) => {
  const t = typeof v === "number" ? v : Date.parse(v);
  return t > 0 && t <= now ? t : now;
};

export class Posts {
  constructor() {
    this.clear();
  }
  clear() {
    this.byId = new Map(); // id -> { at, who, mints: Set, tickers: Set }
    this.early = new Map(); // id -> { at, mint }
    this.lastAt = 0;
  }

  // A post, or a fuller copy of one already seen: J7 sends both, and a later
  // copy can hold less, so names are only ever added.
  add(post, now) {
    const id = post?.id && String(post.id);
    if (!id) return false;
    const had = this.byId.get(id);
    const handle = post.author?.handle;
    if (!had && !handle) return false;
    const p = had || {
      at: timeOf(post.createdAt, now),
      who: String(handle).toLowerCase(),
      mints: new Set(),
      tickers: new Set(),
    };
    const n = namesIn(post);
    for (const m of n.mints) p.mints.add(m);
    for (const t of n.tickers) p.tickers.add(t);
    const early = this.early.get(id);
    if (early) {
      p.mints.add(early.mint);
      this.early.delete(id);
    }
    if (!had) {
      this.byId.set(id, p);
      this.lastAt = Math.max(this.lastAt, p.at);
    }
    this.prune(now);
    return true;
  }

  // J7's own "this post is about that coin", which can come before the post.
  link(id, mint, now) {
    if (!id || typeof mint !== "string") return;
    const p = this.byId.get(String(id));
    if (p) p.mints.add(mintKey(mint));
    else this.early.set(String(id), { at: now, mint: mintKey(mint) });
  }
  remove(id) {
    this.byId.delete(String(id));
  }

  prune(now) {
    for (const [id, e] of this.early)
      if (now - e.at > WAIT_MS) this.early.delete(id);
    if (this.byId.size > MAX_POSTS)
      this.byId.delete(this.byId.keys().next().value);
    if (now - (this.prunedAt || 0) < 60_000) return;
    this.prunedAt = now;
    for (const [id, p] of this.byId)
      if (now - p.at > KEEP_MS) this.byId.delete(id);
  }

  // Counts of the last hour for one coin. No account names leave.
  count({ mint, symbol }, now) {
    const key = mintKey(mint);
    const tick = String(symbol || "")
      .replace(/^\$/, "")
      .toUpperCase();
    const named = new Set();
    const ticker = new Set();
    let posts = 0;
    let first = null;
    for (const p of this.byId.values()) {
      if (now - p.at > KEEP_MS) continue;
      const has = p.mints.has(key);
      if (has && (first === null || p.at < first)) first = p.at;
      if (now - p.at > HOUR) continue;
      if (has) {
        posts++;
        named.add(p.who);
      } else if (tick && p.tickers.has(tick)) ticker.add(p.who);
    }
    return { posts, named: named.size, ticker: ticker.size, first };
  }
}
