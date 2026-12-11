// Live, read-only market feed from DexScreener's public API (no key, no account).
// It only reads prices; it never trades. Holder-distribution stats are not available
// from this API, so they stay null and Meme Scout treats them as unknown risk.
import { makeToken, recordPrice } from "./token.mjs";

const BASE = "https://api.dexscreener.com";
const CURVE_DEXES = new Set(["pumpfun", "moonshot", "launchlab", "boop"]);
const MIGRATE_MCAP = 69000;

/** Map one DexScreener pair object to fields for our token model. Exported for tests. */
export function pairToFields(pair, nowSec) {
  const created = pair.pairCreatedAt
    ? Math.floor(pair.pairCreatedAt / 1000)
    : nowSec;
  const mcap = Number(pair.marketCap ?? pair.fdv ?? 0);
  const onCurve = CURVE_DEXES.has(String(pair.dexId).toLowerCase());
  const curvePct = onCurve
    ? Math.min(100, Math.max(0, ((mcap - 5000) / (MIGRATE_MCAP - 5000)) * 100))
    : 100;
  const socials = { x: false, telegram: false, website: false };
  for (const s of pair.info?.socials ?? []) {
    const k = String(s.type ?? "").toLowerCase();
    if (k === "twitter" || k === "x") socials.x = true;
    if (k === "telegram") socials.telegram = true;
  }
  if ((pair.info?.websites ?? []).length) socials.website = true;
  const links = [
    ...(pair.info?.socials ?? []).map((s) => s.url),
    ...(pair.info?.websites ?? []).map((w) => w.url),
  ].filter(Boolean);
  return {
    id: pair.baseToken?.address,
    symbol: String(pair.baseToken?.symbol ?? "?").slice(0, 10),
    name: pair.baseToken?.name ?? pair.baseToken?.symbol,
    chain: pair.chainId,
    source: "dexscreener",
    launchpad: pair.dexId ?? null,
    createdAt: created,
    stage: onCurve ? (curvePct >= 70 ? "final" : "new") : "migrated",
    curvePct: Math.round(curvePct * 10) / 10,
    priceUsd: Number(pair.priceUsd ?? 0),
    mcapUsd: mcap,
    liquidityUsd: Number(pair.liquidity?.usd ?? 0),
    volume5mUsd: Number(pair.volume?.m5 ?? 0),
    buys5m: Number(pair.txns?.m5?.buys ?? 0),
    sells5m: Number(pair.txns?.m5?.sells ?? 0),
    socials,
    links,
    description: pair.info?.description ?? "",
    url: pair.url ?? null,
  };
}

export class DexScreenerFeed {
  constructor({
    chain = "solana",
    fetchImpl = globalThis.fetch,
    maxTokens = 60,
  } = {}) {
    this.kind = "live";
    this.chain = chain;
    this.fetch = fetchImpl;
    this.maxTokens = maxTokens;
    this.tokens = new Map();
    this.wallets = [];
    this.lastError = null;
  }

  now() {
    return Math.floor(Date.now() / 1000);
  }

  async getJson(path) {
    const res = await this.fetch(`${BASE}${path}`, {
      headers: { accept: "application/json" },
    });
    if (!res.ok) throw new Error(`DexScreener ${res.status} on ${path}`);
    return res.json();
  }

  /** Poll once. Returns events like the sim feed. */
  async poll() {
    const events = [];
    const now = this.now();
    try {
      const profiles = await this.getJson("/token-profiles/latest/v1");
      const fresh = (Array.isArray(profiles) ? profiles : [])
        .filter((p) => p.chainId === this.chain)
        .map((p) => p.tokenAddress);
      const addrs = [...new Set([...fresh, ...this.tokens.keys()])].slice(
        0,
        this.maxTokens,
      );
      for (let i = 0; i < addrs.length; i += 30) {
        const data = await this.getJson(
          `/latest/dex/tokens/${addrs.slice(i, i + 30).join(",")}`,
        );
        const best = new Map();
        for (const pair of data.pairs ?? []) {
          if (pair.chainId !== this.chain) continue;
          const id = pair.baseToken?.address;
          const cur = best.get(id);
          if (
            !cur ||
            Number(pair.liquidity?.usd ?? 0) > Number(cur.liquidity?.usd ?? 0)
          )
            best.set(id, pair);
        }
        for (const pair of best.values())
          events.push(...this.upsert(pairToFields(pair, now), now));
      }
      this.lastError = null;
    } catch (err) {
      this.lastError = String(err.message ?? err);
      events.push({ type: "feedError", message: this.lastError, t: now });
    }
    return events;
  }

  /** Search DexScreener for coins on this chain and add them to the feed. */
  async search(q) {
    const now = this.now();
    try {
      const data = await this.getJson(
        `/latest/dex/search?q=${encodeURIComponent(q)}`,
      );
      for (const pair of (data.pairs ?? [])
        .filter((p) => p.chainId === this.chain)
        .slice(0, 15)) {
        this.upsert(pairToFields(pair, now), now);
      }
    } catch (err) {
      this.lastError = String(err.message ?? err);
    }
  }

  upsert(f, now) {
    const ev = [];
    const tok = this.tokens.get(f.id);
    if (!tok) {
      const t = makeToken(f);
      if (t.stage === "migrated") t.migratedAt = now;
      recordPrice(t, now);
      this.tokens.set(f.id, t);
      ev.push({ type: "launch", tokenId: f.id, symbol: f.symbol, t: now });
      return ev;
    }
    const wasMigrated = tok.stage === "migrated";
    Object.assign(tok, {
      priceUsd: f.priceUsd,
      mcapUsd: f.mcapUsd,
      liquidityUsd: f.liquidityUsd,
      volume5mUsd: f.volume5mUsd,
      buys5m: f.buys5m,
      sells5m: f.sells5m,
      curvePct: f.curvePct,
      stage: f.stage,
      socials: f.socials,
    });
    if (!wasMigrated && f.stage === "migrated") {
      tok.migratedAt = now;
      ev.push({ type: "migrate", tokenId: f.id, symbol: f.symbol, t: now });
    }
    recordPrice(tok, now);
    return ev;
  }

  prune(keep = () => false) {
    if (this.tokens.size <= this.maxTokens) return;
    const sorted = [...this.tokens.values()].sort(
      (a, b) => a.createdAt - b.createdAt,
    );
    for (const t of sorted) {
      if (this.tokens.size <= this.maxTokens) break;
      if (!keep(t.id)) this.tokens.delete(t.id);
    }
  }
}
