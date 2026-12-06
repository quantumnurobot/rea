// PWE Stalk inside PWE Memecoin: KOL, whale, insider and smart-money trades.
//
// Sources:
//   sim        simulated demo traders on the simulator's coins (clearly labelled)
//   pwe-stalk  the PWE Stalk server (apps/pwe-stalk), which holds the StalkChain key;
//              this app only reads its JSON feed, so the key never reaches the page
//
// Every Stalk buy of a coin the desk knows is added to that coin's `smartBuys`, so
// JEV's Smart Wallet Follow, New Pairs Fast Consensus, LT, Meme Skill sizing,
// sentiment and Narrative Watch all see it. Paper trading only.

export const STALK_CATEGORIES = ["kol", "whale", "insider", "smart"];

/** Simulated traders for the simulator only. Invented handles, not real people. */
export const SIM_ROSTER = [
  { who: "@sim_alpha", label: "Sim Alpha", category: "kol" },
  { who: "@sim_bravo", label: "Sim Bravo", category: "kol" },
  { who: "@sim_charlie", label: "Sim Charlie", category: "kol" },
  { who: "sim-whale-1", label: "Sim Whale 1", category: "whale" },
  { who: "sim-whale-2", label: "Sim Whale 2", category: "whale" },
  { who: "sim-insider", label: "Sim Dev-linked", category: "insider" },
  { who: "sim-sniper-7", label: "Sim Sniper 7", category: "smart" },
  { who: "sim-sniper-22", label: "Sim Sniper 22", category: "smart" },
];

const KEEP = 1000;
const SMART_WINDOW = 600; // seconds of Stalk buys kept on a coin's smartBuys

/** Normalise one PWE Stalk server trade (apps/pwe-stalk /api/feed) for the desk. */
export function fromPweStalk(x) {
  if (!x || (x.side !== "buy" && x.side !== "sell")) return null;
  const mint = String(x.token_mint ?? "");
  if (!mint) return null;
  const who = String(x.wallet ?? "") || "private";
  return {
    key: String(x.signature || `${who}|${x.time_ms}|${mint}|${x.side}`),
    t: Math.floor(Number(x.time_ms ?? 0) / 1000),
    who,
    label: String(x.label || x.wallet_short || who),
    category: STALK_CATEGORIES.includes(x.category) ? x.category : "",
    side: x.side,
    mint,
    symbol: String(x.token_symbol ?? "?"),
    sizeSol: Number(x.size_sol) || null,
    usd: x.amount_usd == null ? null : Number(x.amount_usd),
    source: String(x.source ?? "pwe-stalk"),
  };
}

export class StalkHub {
  /** @param {{simulated?: boolean, solUsd?: number, rand?: () => number}} o */
  constructor({ simulated = false, solUsd = 150, rand = Math.random } = {}) {
    this.simulated = simulated;
    this.solUsd = solUsd;
    this.rand = rand;
    this.trades = []; // newest first
    this.keys = new Set();
    this.source = simulated
      ? { kind: "sim", ok: true, error: "", lastT: null }
      : { kind: "off", ok: false, error: "", lastT: null };
    this.follows = new Map(); // who -> { label, presetIdx, since }
    this.ltPins = new Map(); // tokenId -> { t, symbol, why }
    this.simHeld = new Map(); // `${who}|${tokenId}` -> true (sim traders' open bags)
    this.seq = 0;
  }

  /** Add trades (any order). Returns the new ones, oldest first. */
  ingest(list, tokens, now) {
    const fresh = [];
    for (const raw of list) {
      if (!raw || this.keys.has(raw.key)) continue;
      const tok = tokens.get(raw.tokenId ?? raw.mint);
      const tr = {
        ...raw,
        tokenId: tok ? tok.id : null,
        symbol: tok ? tok.symbol : raw.symbol,
      };
      this.keys.add(tr.key);
      fresh.push(tr);
      if (tok && tr.side === "buy") {
        tok.smartBuys.push({
          t: tr.t,
          wallet: tr.label || tr.who,
          usd: tr.usd ?? (tr.sizeSol ? tr.sizeSol * this.solUsd : 0),
          source: "stalk",
          category: tr.category,
        });
        tok.smartBuys.sort((a, b) => a.t - b.t);
      }
    }
    if (fresh.length) {
      this.trades.push(...fresh);
      this.trades.sort((a, b) => b.t - a.t);
      for (const old of this.trades.splice(KEEP)) this.keys.delete(old.key);
    }
    if (!this.simulated)
      for (const tok of tokens.values())
        while (
          tok.smartBuys.length &&
          tok.smartBuys[0].source === "stalk" &&
          tok.smartBuys[0].t < now - SMART_WINDOW
        )
          tok.smartBuys.shift();
    return fresh.sort((a, b) => a.t - b.t);
  }

  /** Simulator: about one trader move every 4 s, on live coins with buying pressure. */
  simStep(tokens, now) {
    if (!this.simulated) return [];
    const r = this.rand;
    if (r() > 0.25) return [];
    const live = [...tokens.values()].filter(
      (t) => !t.rugged && t.stage !== "dead" && now - t.createdAt >= 15,
    );
    if (!live.length) return [];
    const p = SIM_ROSTER[Math.floor(r() * SIM_ROSTER.length)];
    const held = [...this.simHeld.keys()].filter((k) =>
      k.startsWith(p.who + "|"),
    );
    let side = "buy";
    let tok;
    if (held.length && r() < 0.4) {
      side = "sell";
      tok = tokens.get(held[Math.floor(r() * held.length)].split("|")[1]);
      if (!tok) return [];
      this.simHeld.delete(`${p.who}|${tok.id}`);
    } else {
      // weight coins by recent buying pressure
      const w = live.map((t) =>
        Math.max(0.2, (t.buys5m + 1) / (t.sells5m + 1)),
      );
      let pick = r() * w.reduce((a, b) => a + b, 0);
      tok = live.find((_, i) => (pick -= w[i]) <= 0) ?? live[0];
      this.simHeld.set(`${p.who}|${tok.id}`, true);
    }
    const base =
      p.category === "whale"
        ? 60 + r() * 240
        : p.category === "kol"
          ? 2 + r() * 30
          : 1 + r() * 15;
    const sizeSol = Math.round(base * 100) / 100;
    return this.ingest(
      [
        {
          key: `sim-stalk-${++this.seq}`,
          t: now,
          who: p.who,
          label: p.label,
          category: p.category,
          side,
          tokenId: tok.id,
          mint: tok.id,
          symbol: tok.symbol,
          sizeSol,
          usd: Math.round(sizeSol * this.solUsd),
          source: "sim",
        },
      ],
      tokens,
      now,
    );
  }

  /** Trades on one coin, for chart markers. */
  markers(tokenId) {
    return this.trades
      .filter((x) => x.tokenId === tokenId)
      .map(({ t, side, who, label, category, sizeSol, usd }) => ({
        t,
        side,
        who,
        label,
        category,
        sizeSol,
        usd,
      }))
      .reverse();
  }

  follow({ who, label = "", on = true, presetIdx = null, now = 0 }) {
    if (!who || who === "private")
      throw new Error("Only a named trader can be copied.");
    if (on)
      this.follows.set(who, { label: label || who, presetIdx, since: now });
    else this.follows.delete(who);
    return this.follows.has(who);
  }

  /** The Stalk tab's data. */
  view(now, { held = new Set() } = {}) {
    const hour = this.trades.filter((x) => x.t >= now - 3600);
    const byTok = new Map();
    for (const x of hour) {
      const k = x.tokenId ?? x.mint;
      const row = byTok.get(k) ?? {
        tokenId: x.tokenId,
        mint: x.mint,
        symbol: x.symbol,
        buyers: new Set(),
        sellers: new Set(),
        netSol: 0,
        netUsd: 0,
      };
      if (x.side === "buy") row.buyers.add(x.who);
      else row.sellers.add(x.who);
      const s = x.side === "buy" ? 1 : -1;
      row.netSol += s * (x.sizeSol ?? 0);
      row.netUsd += s * (x.usd ?? 0);
      byTok.set(k, row);
    }
    const mostBought = [...byTok.values()]
      .map((r) => ({
        tokenId: r.tokenId,
        mint: r.mint,
        symbol: r.symbol,
        buyers: r.buyers.size,
        sellers: r.sellers.size,
        netSol: Math.round(r.netSol * 100) / 100,
        netUsd: Math.round(r.netUsd),
      }))
      .filter((r) => r.buyers)
      .sort(
        (a, b) =>
          b.buyers - a.buyers || b.netSol - a.netSol || b.netUsd - a.netUsd,
      )
      .slice(0, 10);
    const latestBuy =
      this.trades.find(
        (x) =>
          x.side === "buy" &&
          x.tokenId &&
          (x.category === "kol" || x.category === "whale"),
      ) ?? null;
    return {
      source: this.source,
      simulated: this.simulated,
      trades: this.trades.slice(0, 120).map((x) => ({
        ...x,
        ageSec: Math.max(0, now - x.t),
        held: x.tokenId ? held.has(x.tokenId) : false,
        copied: this.follows.has(x.who),
        pinned: x.tokenId ? this.ltPins.has(x.tokenId) : false,
      })),
      mostBought,
      latestBuy: latestBuy
        ? {
            tokenId: latestBuy.tokenId,
            symbol: latestBuy.symbol,
            who: latestBuy.label || latestBuy.who,
            t: latestBuy.t,
          }
        : null,
      follows: [...this.follows.entries()].map(([who, f]) => ({ who, ...f })),
      lastHour: {
        trades: hour.length,
        buys: hour.filter((x) => x.side === "buy").length,
      },
    };
  }
}

/** Read the PWE Stalk server's feed (server side only; the key stays in that server). */
export async function pollPweStalk(baseUrl, fetchImpl = globalThis.fetch) {
  const url = `${String(baseUrl).replace(/\/$/, "")}/api/feed?limit=200`;
  const res = await fetchImpl(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`PWE Stalk answered HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data))
    throw new Error("PWE Stalk did not return a trade list");
  return data.map(fromPweStalk).filter(Boolean);
}
