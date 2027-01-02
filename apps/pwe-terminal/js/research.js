// 🔎 Research: are the buyers real, and is the project real?
// Runs before any LIVE buy (real wallet) and can gate Auto practice buys.
// Three parts, each scored 0 … its max:
//   Buyers (40)   unique wallets vs trades, whale share, bot-like repeat sizes,
//                 fresh wallets (Base: Blockscout tx counts; Solana: Jupiter
//                 organic score / organic buyers)
//   Project (35)  website (own domain vs link page), X account, Telegram/Discord,
//                 description, Jupiter "verified"
//   Market (25)   liquidity, holders, sells allowed
// Verdict: Real (≥ 60) · Mixed (40-59) · Gibberish (< 40).
// Hermes learns, from closed practice trades, which research features went with
// wins and shows a "Hermes lean". It describes what is on-chain and online now;
// it can't prove a team is honest and is not a forecast.

export const RESEARCH_DEFAULTS = {
  liveGate: true, // a live buy needs Real, or a "we researched it" tick
  autoGate: true, // Auto practice buys skip Gibberish projects
  minScore: 60,
  walletSample: 8, // Base: how many top buyers to look up on Blockscout
};

export const FEATURES = [
  ["buyersReal", "Real buyers"],
  ["freshWallets", "Fresh wallets"],
  ["whale", "Whale share"],
  ["socials", "Socials"],
  ["website", "Own website"],
];
export const START_WEIGHTS = Object.fromEntries(FEATURES.map(([k]) => [k, 0]));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const num = (v) => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return Number.isFinite(n) ? n : null;
};

// Link pages and launchpads are not a project website.
const LINK_HOSTS = [
  "linktr.ee",
  "carrd.co",
  "x.com",
  "twitter.com",
  "t.me",
  "telegram.me",
  "pump.fun",
  "dexscreener.com",
  "geckoterminal.com",
  "zora.co",
  "clanker.world",
  "bento.me",
  "beacons.ai",
  "solscan.io",
  "basescan.org",
];
export function hostOf(url) {
  try {
    return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname
      .replace(/^www\./, "")
      .toLowerCase();
  } catch {
    return "";
  }
}
export function isLinkPage(url) {
  const h = hostOf(url);
  return !h || LINK_HOSTS.some((x) => h === x || h.endsWith(`.${x}`));
}

// trades: [{ wallet, kind: "buy"|"sell", usd, time }] from the pool's live trades.
export function buyerFacts(trades = []) {
  const buys = trades.filter((t) => t.kind === "buy" && t.wallet);
  const sells = trades.filter((t) => t.kind === "sell" && t.wallet);
  const byWallet = new Map();
  for (const t of buys) {
    const w = t.wallet.toLowerCase();
    const e = byWallet.get(w) || { n: 0, usd: 0 };
    e.n++;
    e.usd += num(t.usd) || 0;
    byWallet.set(w, e);
  }
  const totalUsd = [...byWallet.values()].reduce((s, e) => s + e.usd, 0);
  const ranked = [...byWallet.entries()].sort((a, b) => b[1].usd - a[1].usd);
  // Bots often buy the exact same size again and again.
  const sizes = new Map();
  for (const t of buys) {
    const k = (num(t.usd) || 0).toFixed(2);
    sizes.set(k, (sizes.get(k) || 0) + 1);
  }
  const sameSize = [...sizes.values()]
    .filter((n) => n >= 3)
    .reduce((s, n) => s + n, 0);
  return {
    trades: trades.length,
    buys: buys.length,
    sells: sells.length,
    uniqueBuyers: byWallet.size,
    uniqueSellers: new Set(sells.map((t) => t.wallet.toLowerCase())).size,
    topShare: totalUsd ? ranked[0][1].usd / totalUsd : null,
    top3Share: totalUsd
      ? ranked.slice(0, 3).reduce((s, [, e]) => s + e.usd, 0) / totalUsd
      : null,
    repeatShare: byWallet.size
      ? [...byWallet.values()].filter((e) => e.n >= 3).length / byWallet.size
      : null,
    sameSizeShare: buys.length ? sameSize / buys.length : null,
    topBuyers: ranked.slice(0, 12).map(([w]) => w),
    topList: ranked.slice(0, 8).map(([wallet, e]) => ({
      wallet,
      buys: e.n,
      usd: e.usd,
      sold: sells.some((t) => t.wallet.toLowerCase() === wallet),
    })),
  };
}

// counts: transaction counts of sampled buyer wallets (Base, Blockscout).
export function freshFacts(counts = []) {
  const c = counts.filter((n) => Number.isFinite(n));
  if (!c.length) return null;
  return {
    sampled: c.length,
    freshShare: c.filter((n) => n <= 5).length / c.length,
  };
}

// info: GeckoTerminal token info; links: DEX Screener { websites, socials };
// jup: Jupiter token item (Solana) or null.
export function projectFacts({ info = null, links = null, jup = null } = {}) {
  const websites = [
    ...(info?.websites || []),
    ...(links?.websites || []).map((w) => (typeof w === "string" ? w : w?.url)),
    jup?.website,
  ].filter(Boolean);
  const socials = new Set();
  let x = info?.twitter_handle || jup?.twitter || "";
  if (info?.telegram_handle || jup?.telegram) socials.add("telegram");
  if (info?.discord_url) socials.add("discord");
  for (const s of links?.socials || []) {
    const t = s?.type === "twitter" ? "x" : s?.type;
    if (!t) continue;
    socials.add(t);
    if (t === "x" && !x) x = s.url || "x";
  }
  if (x) socials.add("x");
  const own = websites.filter((u) => !isLinkPage(u));
  return {
    websites,
    ownSite: own[0] || null,
    linkPageOnly: websites.length > 0 && own.length === 0,
    x: x || null,
    socials: [...socials],
    description: (info?.description || "").trim(),
    verified: jup ? !!jup.isVerified : null,
  };
}

// Solana: Jupiter's organic score and organic buyers.
export function jupBuyerFacts(jup) {
  if (!jup) return null;
  const s = jup.stats1h || jup.stats24h || {};
  const buyers = num(s.numBuyers);
  const organic = num(s.numOrganicBuyers);
  return {
    organicScore: num(jup.organicScore),
    organicLabel: jup.organicScoreLabel || null,
    organicShare: buyers && organic !== null ? organic / buyers : null,
  };
}

// facts: { buyers, fresh, jupBuyers, project, market:{ liquidity, holders, sells } }
// quick: list check without the buyer wallets (project + market, scaled to 100).
export function researchScore(facts = {}, { quick = false } = {}) {
  const { buyers, fresh, jupBuyers, project, market = {} } = facts;
  const parts = [];
  const unknown = [];

  {
    const notes = [];
    let s = 0;
    if (buyers && buyers.buys >= 5) {
      const ratio = buyers.uniqueBuyers / buyers.buys;
      s += ratio >= 0.7 ? 12 : ratio >= 0.4 ? 7 : 2;
      notes.push(
        `${buyers.uniqueBuyers} different wallets made ${buyers.buys} buys`,
      );
      if (buyers.top3Share !== null) {
        s += buyers.top3Share <= 0.4 ? 8 : buyers.top3Share <= 0.7 ? 4 : 0;
        notes.push(
          `top 3 buyers = ${Math.round(buyers.top3Share * 100)}% of buy volume`,
        );
      }
      if (buyers.sameSizeShare !== null) {
        s +=
          buyers.sameSizeShare <= 0.2 ? 6 : buyers.sameSizeShare <= 0.5 ? 2 : 0;
        if (buyers.sameSizeShare > 0.2)
          notes.push(
            `${Math.round(buyers.sameSizeShare * 100)}% of buys repeat the exact same size (bot-like)`,
          );
      }
      if (buyers.sells > 0)
        ((s += 2), notes.push(`${buyers.uniqueSellers} wallets have sold`));
      else notes.push("no sells in the recent trades");
    } else {
      unknown.push("too few recent trades to judge the buyers");
      notes.push("too few recent trades");
    }
    if (fresh) {
      s += fresh.freshShare <= 0.3 ? 12 : fresh.freshShare <= 0.6 ? 5 : 0;
      notes.push(
        `${Math.round(fresh.freshShare * 100)}% of ${fresh.sampled} top buyers are fresh wallets (≤5 txs)`,
      );
    } else if (
      jupBuyers?.organicScore !== null &&
      jupBuyers?.organicScore !== undefined
    ) {
      const o = jupBuyers.organicScore;
      s += o >= 60 ? 12 : o >= 30 ? 6 : 0;
      notes.push(
        `Jupiter organic score ${Math.round(o)}${jupBuyers.organicLabel ? ` (${jupBuyers.organicLabel})` : ""}`,
      );
    } else unknown.push("buyer wallet ages not available");
    parts.push({
      key: "buyers",
      name: "Buyers are real",
      max: 40,
      score: clamp(s, 0, 40),
      notes,
    });
  }

  {
    const notes = [];
    let s = 0;
    if (project?.ownSite)
      ((s += 12), notes.push(`website ${hostOf(project.ownSite)}`));
    else if (project?.linkPageOnly)
      ((s += 3), notes.push("only a link page, no own website"));
    else notes.push("no website");
    if (project?.x) ((s += 9), notes.push("X account linked"));
    else notes.push("no X account");
    const other = (project?.socials || []).filter((x) => x !== "x");
    if (other.length)
      ((s += Math.min(6, other.length * 3)), notes.push(other.join(", ")));
    const d = project?.description || "";
    if (d.length >= 120) ((s += 5), notes.push("has a description"));
    else if (d.length) s += 2;
    if (project?.verified) ((s += 3), notes.push("Jupiter verified"));
    parts.push({
      key: "project",
      name: "Project is real",
      max: 35,
      score: clamp(s, 0, 35),
      notes,
    });
  }

  {
    const notes = [];
    let s = 0;
    const liq = num(market.liquidity);
    if (liq !== null) {
      s += liq >= 50_000 ? 10 : liq >= 10_000 ? 6 : liq >= 3_000 ? 2 : 0;
      notes.push(`liquidity $${Math.round(liq).toLocaleString("en-US")}`);
    }
    const h = num(market.holders);
    if (h !== null) {
      s += h >= 1000 ? 10 : h >= 300 ? 6 : h >= 100 ? 3 : 0;
      notes.push(`${h.toLocaleString("en-US")} holders`);
    }
    if ((num(market.sells) || 0) > 0)
      ((s += 5), notes.push("sells go through"));
    parts.push({
      key: "market",
      name: "Market",
      max: 25,
      score: clamp(s, 0, 25),
      notes,
    });
  }

  if (quick) {
    const kept = parts.filter((p) => p.key !== "buyers");
    const got = kept.reduce((s, p) => s + p.score, 0);
    const max = kept.reduce((s, p) => s + p.max, 0);
    const total = Math.round((got / max) * 100);
    const verdict = total >= 60 ? "real" : total >= 40 ? "mixed" : "gibberish";
    return { total, verdict, parts: kept, unknown, quick: true, features: {} };
  }
  const total = parts.reduce((s, p) => s + p.score, 0);
  const verdict = total >= 60 ? "real" : total >= 40 ? "mixed" : "gibberish";
  return { total, verdict, parts, unknown, features: researchFeatures(facts) };
}

// Hermes features, each −1 … +1 (positive = looks healthier).
export function researchFeatures({ buyers, fresh, jupBuyers, project } = {}) {
  const f = {};
  if (buyers && buyers.buys >= 5)
    f.buyersReal = clamp((buyers.uniqueBuyers / buyers.buys) * 2 - 1, -1, 1);
  if (fresh) f.freshWallets = clamp(1 - fresh.freshShare * 2, -1, 1);
  else if (jupBuyers?.organicScore != null)
    f.freshWallets = clamp(jupBuyers.organicScore / 50 - 1, -1, 1);
  if (buyers?.top3Share != null)
    f.whale = clamp(1 - buyers.top3Share * 2, -1, 1);
  if (project) {
    f.socials = clamp((project.socials.length - 1) / 2, -1, 1);
    f.website = project.ownSite ? 1 : project.linkPageOnly ? 0 : -1;
  }
  return f;
}

// Hermes: one learning step from a closed practice trade (weights −2 … +2).
export function hermesLearnResearch(w, fAtEntry, pnlPct, lr = 0.15) {
  const out = { ...START_WEIGHTS, ...w };
  const y = Math.tanh(pnlPct / 20);
  for (const [k] of FEATURES) {
    const x = fAtEntry?.[k];
    if (x == null) continue;
    out[k] = clamp(out[k] + lr * y * x, -2, 2);
  }
  return out;
}

// Hermes lean: −100 … +100 from what it has learned (0 until it has trades).
export function hermesLean(w, f) {
  let s = 0;
  let n = 0;
  for (const [k] of FEATURES)
    if (f?.[k] != null) ((s += (w?.[k] || 0) * f[k]), n++);
  return n ? Math.round(clamp((s / n) * 50, -100, 100)) : 0;
}

// Base: transaction counts for up to `n` wallets from Blockscout.
export async function walletTxCounts(
  wallets,
  { fetchFn = fetch, base, n = 8 } = {},
) {
  const pick = wallets.slice(0, n);
  const out = await Promise.all(
    pick.map((w) =>
      fetchFn(`${base}/api/v2/addresses/${w}/counters`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => num(j?.transactions_count))
        .catch(() => null),
    ),
  );
  return out;
}

// Live pulse meters, each −1 … +1 with a label.
// pool: { volume:{h1,h24}, change:{m5,h1}, txns:{h1:{buys,sells}} };
// rows: chart candles; flow: { buys, sells } in the last minute.
export function pulse({
  pool = null,
  rows = [],
  flow = null,
  atrFn = null,
} = {}) {
  const out = {};
  const h1 = num(pool?.volume?.h1);
  const h24 = num(pool?.volume?.h24);
  if (h1 !== null && h24) {
    const r = h1 / (h24 / 24);
    out.volume = {
      v: clamp(Math.log2(Math.max(r, 0.01)) / 2, -1, 1),
      label: `${r.toFixed(1)}× the day's hourly average`,
    };
  }
  const m5 = num(pool?.change?.m5);
  const c1 = num(pool?.change?.h1);
  if (m5 !== null || c1 !== null) {
    const v = clamp(((m5 ?? 0) / 15 + (c1 ?? 0) / 40) / 2, -1, 1);
    out.momentum = {
      v,
      label: `${m5 === null ? "–" : `${m5 > 0 ? "+" : ""}${m5.toFixed(1)}%`} 5m · ${c1 === null ? "–" : `${c1 > 0 ? "+" : ""}${c1.toFixed(1)}%`} 1h`,
    };
  }
  let b = flow?.buys || 0;
  let sl = flow?.sells || 0;
  let win = "last minute";
  if (b + sl < 3) {
    b = num(pool?.txns?.h1?.buys) || 0;
    sl = num(pool?.txns?.h1?.sells) || 0;
    win = "last hour";
  }
  if (b + sl > 0) {
    const v = (b - sl) / (b + sl);
    out.longShort = {
      v,
      label: `${v >= 0.1 ? "LONG" : v <= -0.1 ? "SHORT" : "EVEN"} · ${Math.round((b / (b + sl)) * 100)}% buys (${b}/${b + sl}, ${win})`,
    };
  }
  if (atrFn && rows.length >= 30) {
    const a = atrFn(rows, 14);
    const now = a[a.length - 1];
    const before = a[a.length - 15];
    if (now && before) {
      const ch = now / before - 1;
      out.atr = {
        v: clamp(ch, -1, 1),
        label: `ATR ${ch >= 0 ? "+" : ""}${Math.round(ch * 100)}% over 14 candles: ${ch > 0.1 ? "rising, bigger swings" : ch < -0.1 ? "falling, calmer" : "steady"}`,
      };
    }
  }
  return out;
}
export const PULSE = [
  ["volume", "📊 Volume"],
  ["momentum", "🚀 Momentum"],
  ["longShort", "⚖️ Long / short"],
  ["atr", "📏 ATR"],
];

export const VERDICT_ICON = { real: "✅", mixed: "⚠️", gibberish: "⛔" };

export const VERDICT_TEXT = {
  real: "✅ Looks real",
  mixed: "⚠️ Mixed: research more",
  gibberish: "⛔ Looks like gibberish",
};
