// HERMES · launch research agent.
//
// For every new launch Hermes:
//   1. reads its PLAY: vamp, tweet, tech or TikTok / meme (or other);
//   2. runs FREE CHECKS from data the desk already has (no credits);
//   3. sends coins that pass to a DEEP CHECK, within a budget per hour:
//        live  -> StalkChain through PWE Stalk (/api/research/coin): mint and freeze
//                 authority, LP burn, concentration, bundles, snipers, organic volume,
//                 smart-money holders and KOL selling;
//        sim   -> a simulated deep check from the simulator's hidden coin data;
//   4. writes an ERP PLAN per coin: Hermes, JEV, Eugenius and PAKWONE each vote, and the
//      plan gives an action (BUY ZONE / WAIT / AVOID), an entry zone, a stop and two
//      targets sized from the coin's ATR.
// JEV's "Hermes Launch Plays" strategy buys only a BUY ZONE plan inside its entry zone,
// and the ERP manages the trade with the plan's stop and targets. Paper trading only.

import { changePct } from "../util.mjs";
import { toBars, atr } from "./bars.mjs";
import { pakwoneDoor } from "./pweStrategies.mjs";
import { narrativeOf } from "./pakwoneCode.mjs";

export const PLAYS = {
  vamp: {
    label: "Vamp",
    desc: "spins off a coin that is already running (same name or ticker with a twist)",
  },
  tweet: {
    label: "Tweet",
    desc: "launched off a viral post (links to an X/Twitter post)",
  },
  tech: {
    label: "Tech",
    desc: "claims a product: AI, agent, bot, protocol, app or tool",
  },
  tiktok: {
    label: "TikTok / meme",
    desc: "viral video, sound, trend or internet-culture meme",
  },
  other: { label: "Other", desc: "no clear play" },
};
export const PLAY_IDS = ["vamp", "tweet", "tech", "tiktok"];

export const HERMES = {
  minAgeSec: 20, // let the first seconds settle
  maxAgeSec: 1800, // a "new launch" is up to 30 minutes old
  budgetPerHour: 10, // deep checks per hour (StalkChain credits)
  minLiqUsd: 3000,
  minLiqToMcap: 0.08,
  maxTop10: 45,
  maxDev: 10,
  maxBundle: 25,
  buyScore: 65, // Hermes BUY at or above
  avoidScore: 45, // Hermes AVOID below
  minPrelim: 55, // a coin must score this on JEV's LT ranking to be worth a deep check
};

const TECH_RE =
  /\b(ai|agi|gpt|agent|agents|bot|bots|llm|neural|quantum|protocol|labs?|dex|swap|chain|compute|robot|robots|tech|app|sdk|terminal|os|network|data|algo)\b/i;
const TIKTOK_RE =
  /\b(tiktok|tik tok|viral|trend|trending|dance|sound|meme|lol|lmao|brainrot|skibidi|rizz|sigma|ohio|npc|cat|dog|capy|chill|guy|moo|deng)\b/i;
const VAMP_TWIST =
  /^(baby|mini|mega|super|real|based|big|lil|little|wif|inu|classic|og|the|2|ii|x|v2|cto|official)|(inu|2|ii|x|v2|cto|classic|og|official|wif|ai|sol|coin|token)$/i;

const norm = (s) =>
  String(s ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
function root(sym) {
  let s = norm(sym);
  for (let i = 0; i < 3; i++) s = s.replace(VAMP_TWIST, "");
  return s;
}

/** Which play a coin is. `others` are the desk's other coins (to spot vamps). */
export function classifyPlay(tok, others = []) {
  if (tok.origin?.play) {
    const o = tok.origin;
    return {
      play: o.play,
      why: o.why ?? PLAYS[o.play].desc,
      ref: o.ref ?? null,
      simulated: tok.source === "sim",
    };
  }
  const links = (tok.links ?? []).map((l) => String(l).toLowerCase());
  const text = `${tok.name ?? ""} ${tok.symbol ?? ""} ${tok.description ?? ""}`;
  // Vamp: an older, bigger coin with the same root ticker
  const r = root(tok.symbol);
  if (r.length >= 3) {
    const target = others.find(
      (o) =>
        o.id !== tok.id &&
        !o.rugged &&
        o.createdAt < tok.createdAt &&
        o.mcapUsd > Math.max(tok.mcapUsd * 3, 50_000) &&
        root(o.symbol) === r,
    );
    if (target)
      return {
        play: "vamp",
        why: `same root as ${target.symbol} ($${Math.round(target.mcapUsd / 1000)}K), launched after it`,
        ref: target.id,
      };
  }
  const post = links.find((l) => /(x|twitter)\.com\/[^/]+\/status\//.test(l));
  if (post || /\btweet\b/i.test(text))
    return {
      play: "tweet",
      why: post ? "links to an X post" : "named after a tweet",
      ref: post ?? null,
    };
  if (links.some((l) => l.includes("tiktok.com")))
    return { play: "tiktok", why: "links to TikTok", ref: null };
  if (TECH_RE.test(text))
    return { play: "tech", why: `tech word in "${tok.name}"`, ref: null };
  if (TIKTOK_RE.test(text))
    return {
      play: "tiktok",
      why: `meme / trend word in "${tok.name}"`,
      ref: null,
    };
  return { play: "other", why: "no clear play", ref: null };
}

/** Free checks from data the desk already has. */
export function freeChecks(tok, now, risk, p = HERMES) {
  const age = now - tok.createdAt;
  const liqRatio = tok.mcapUsd > 0 ? tok.liquidityUsd / tok.mcapUsd : 0;
  const checks = [
    [
      "Age 20 s – 30 min",
      age >= p.minAgeSec && age <= p.maxAgeSec,
      `${Math.round(age)} s`,
    ],
    [
      "Not rugged",
      !tok.rugged && tok.stage !== "dead",
      tok.rugged ? "rugged" : "ok",
    ],
    [
      "Risk grade LOW or MED",
      risk.grade === "LOW" || risk.grade === "MED",
      risk.grade,
    ],
    [
      "Liquidity ≥ $3K",
      tok.liquidityUsd >= p.minLiqUsd,
      `$${Math.round(tok.liquidityUsd)}`,
    ],
    [
      "Liquidity ≥ 8% of mcap",
      liqRatio >= p.minLiqToMcap,
      `${(liqRatio * 100).toFixed(0)}%`,
    ],
    [
      "Buyers ≥ sellers (5m)",
      tok.buys5m >= tok.sells5m,
      `${tok.buys5m}/${tok.sells5m}`,
    ],
    [
      "Top 10 ≤ 45%",
      tok.top10Pct == null || tok.top10Pct <= p.maxTop10,
      tok.top10Pct == null ? "unknown" : `${tok.top10Pct}%`,
    ],
    [
      "Dev ≤ 10%",
      tok.devPct == null || tok.devPct <= p.maxDev,
      tok.devPct == null ? "unknown" : `${tok.devPct}%`,
    ],
    [
      "Bundles ≤ 25%",
      tok.bundlePct == null || tok.bundlePct <= p.maxBundle,
      tok.bundlePct == null ? "unknown" : `${tok.bundlePct}%`,
    ],
  ].map(([name, ok, detail]) => ({ name, ok: Boolean(ok), detail }));
  return {
    pass: checks.every((c) => c.ok),
    checks,
    failed: checks.filter((c) => !c.ok).map((c) => c.name),
  };
}

/** Score a deep check (StalkChain coin research, or its simulated twin), 0-100. */
export function deepScore(d) {
  const s = d.safety ?? {};
  const why = [];
  let score = 60;
  const add = (pts, text) => {
    score += pts;
    if (text) why.push(`${pts > 0 ? "+" : ""}${pts} ${text}`);
  };
  if (s.risk?.rugged) add(-60, "flagged rugged");
  if (s.mintAuthorityActive) add(-25, "mint authority live");
  if (s.freezeAuthorityActive) add(-25, "freeze authority live");
  const lp = s.lpBurnedPercent;
  if (lp != null)
    lp >= 95
      ? add(8, "LP burned")
      : lp < 50
        ? add(-15, `only ${lp}% LP burned`)
        : add(-3, `${lp}% LP burned`);
  const top10 = s.concentration?.top10Percent ?? s.top10Percent;
  if (top10 != null)
    top10 > 45
      ? add(-12, `top 10 hold ${Math.round(top10)}%`)
      : top10 < 25 && add(5, "spread holders");
  const bundle = s.launch?.bundle?.heldNowPercent;
  if (bundle != null && bundle > 10)
    add(-15, `bundle holds ${Math.round(bundle)}%`);
  const snipers = s.launch?.snipers?.heldNowPercent;
  if (snipers != null && snipers > 10)
    add(-10, `snipers hold ${Math.round(snipers)}%`);
  const organic = s.flow24h?.organicSharePct;
  if (organic != null)
    organic < 5
      ? add(-8, `${organic}% organic volume`)
      : organic >= 20 && add(6, `${organic}% organic volume`);
  const kol = d.smart_money_holders?.trackedHolderCount;
  if (kol != null)
    kol >= 10
      ? add(12, `${kol} smart-money holders`)
      : kol >= 3
        ? add(6, `${kol} smart-money holders`)
        : add(-4, "no smart money yet");
  const sell = d.kol_selling;
  if (sell?.thresholdCrossed) add(-15, `${sell.sellersPct}% of KOLs selling`);
  return { score: Math.max(0, Math.min(100, Math.round(score))), why };
}

/** Simulated deep check from the simulator's hidden coin data (labelled sim). */
export function simDeep(tok, now) {
  const bad =
    (tok.bundlePct ?? 0) > 20 ||
    (tok.devPct ?? 0) > 8 ||
    (tok.insiderPct ?? 0) > 12;
  const kol = tok.smartBuys.filter((b) => b.t >= now - 600).length;
  return {
    simulated: true,
    safety: {
      mintAuthorityActive: false,
      freezeAuthorityActive: bad && (tok.devPct ?? 0) > 10,
      lpBurnedPercent: bad ? 60 : 100,
      concentration: { top10Percent: tok.top10Pct },
      launch: {
        bundle: { heldNowPercent: tok.bundlePct },
        snipers: { heldNowPercent: tok.sniperPct },
      },
      flow24h: { organicSharePct: bad ? 3 : 25 },
      risk: { rugged: tok.rugged },
    },
    smart_money_holders: { trackedHolderCount: kol },
    kol_selling: { sellersPct: 0, thresholdCrossed: false },
  };
}

export class Hermes {
  constructor({ simulated = true, budgetPerHour = HERMES.budgetPerHour } = {}) {
    this.simulated = simulated;
    this.budgetPerHour = budgetPerHour;
    this.research = new Map(); // tokenId -> {t, status, score, why, deep, source, error}
    this.spent = []; // times of deep checks (budget)
    this.queue = []; // live: tokenIds waiting for PWE Stalk
    this.source = simulated ? "sim" : "off"; // sim | stalkchain | off
    this.plays = new Map(); // tokenId -> play
  }

  budgetLeft(now) {
    this.spent = this.spent.filter((t) => t > now - 3600);
    return Math.max(0, this.budgetPerHour - this.spent.length);
  }

  /**
   * One pass: classify new coins, free-check them, and spend the deep-check budget on
   * the best candidates first (passed free checks, LT score ≥ minPrelim, highest first).
   */
  step(tokens, now, scout, prelim = () => 0) {
    const all = [...tokens.values()];
    const fresh = all
      .filter(
        (t) =>
          now - t.createdAt <= HERMES.maxAgeSec &&
          !t.rugged &&
          t.stage !== "dead",
      )
      .sort((a, b) => b.createdAt - a.createdAt);
    const out = [];
    const candidates = [];
    for (const t of fresh) {
      if (!this.plays.has(t.id)) this.plays.set(t.id, classifyPlay(t, all));
      const risk = scout(t);
      const fc = freeChecks(t, now, risk);
      const pre = prelim(t);
      if (fc.pass && !this.research.has(t.id) && pre >= HERMES.minPrelim)
        candidates.push({ t, pre });
      out.push({ tok: t, risk, fc });
    }
    candidates.sort((a, b) => b.pre - a.pre);
    for (const { t } of candidates) {
      if (this.budgetLeft(now) <= 0) break;
      if (this.simulated) {
        this.spent.push(now);
        this.complete(t.id, simDeep(t, now), now, "sim");
      } else if (this.source === "stalkchain") {
        this.spent.push(now);
        this.queue.push(t.id);
        this.research.set(t.id, {
          t: now,
          status: "pending",
          source: "stalkchain",
        });
      }
    }
    for (const id of this.plays.keys())
      if (!tokens.has(id)) this.plays.delete(id);
    for (const id of this.research.keys())
      if (!tokens.has(id)) this.research.delete(id);
    return out;
  }

  /** Live: next coin to research through PWE Stalk. */
  nextLive() {
    return this.queue.shift() ?? null;
  }

  complete(tokenId, data, now, source = "stalkchain") {
    const parts = data?.parts ?? data ?? {};
    const failed = Object.entries(parts).filter(([, v]) => v && v.error);
    const ds = deepScore(parts);
    this.research.set(tokenId, {
      t: now,
      status: "done",
      source,
      score: ds.score,
      why: ds.why,
      errors: failed.map(([k, v]) => `${k}: ${v.error}`),
    });
  }

  fail(tokenId, now, error) {
    this.research.set(tokenId, {
      t: now,
      status: "error",
      source: "stalkchain",
      error: String(error),
    });
  }
}

const VOTE = { BUY: 1, WAIT: 0, AVOID: -1 };

/** The ERP plan for one coin: each agent's vote, the action and the price levels. */
export function buildPlan(
  tok,
  now,
  { research, play, risk, fc, ltRow, sentiment, pakwone, held },
) {
  // --- votes ---
  const votes = [];
  // Hermes: research
  if (research?.status === "done")
    votes.push({
      agent: "Hermes",
      vote:
        research.score >= HERMES.buyScore
          ? "BUY"
          : research.score < HERMES.avoidScore
            ? "AVOID"
            : "WAIT",
      why: `research ${research.score}/100${research.source === "sim" ? " (sim)" : ""}: ${research.why.slice(0, 3).join(", ") || "clean"}`,
    });
  else
    votes.push({
      agent: "Hermes",
      vote: fc.pass ? "WAIT" : "AVOID",
      why: fc.pass
        ? research?.status === "pending"
          ? "deep check running"
          : "passed free checks, waiting for a deep check"
        : `failed: ${fc.failed.slice(0, 2).join(", ")}`,
    });
  // JEV: LT all-signals score + Meme Skill no-chasing
  const ch60 = changePct(tok, now, 60);
  if (ch60 > 150)
    votes.push({
      agent: "JEV",
      vote: "WAIT",
      why: `+${ch60.toFixed(0)}% in 1 min: no chasing`,
    });
  else if (ltRow)
    votes.push({
      agent: "JEV",
      vote: ltRow.score >= 66 ? "BUY" : ltRow.score >= 50 ? "WAIT" : "AVOID",
      why: `LT ${ltRow.score} (#${ltRow.rank}): ${ltRow.why}`,
    });
  else votes.push({ agent: "JEV", vote: "WAIT", why: "not ranked yet" });
  // Eugenius: market mood + narrative
  const mood = sentiment?.score ?? 50;
  const nRank =
    (pakwone?.narratives ?? []).findIndex((n) => n.name === narrativeOf(tok)) +
    1;
  votes.push({
    agent: "Eugenius",
    vote:
      mood >= 55 && nRank > 0 && nRank <= 3
        ? "BUY"
        : mood < 35
          ? "AVOID"
          : "WAIT",
    why: `meme mood ${Math.round(mood)}/100, ${narrativeOf(tok)} narrative #${nRank || "–"}`,
  });
  // PAKWONE: coin door + market regime (forex, indices, crypto)
  const door = pakwoneDoor(tok, now);
  const regime = pakwone?.regime ?? "NOT CONNECTED";
  votes.push({
    agent: "PAKWONE",
    vote:
      door === "GR" && regime !== "RISK-OFF"
        ? "BUY"
        : door === "RG" || regime === "RISK-OFF"
          ? "AVOID"
          : "WAIT",
    why: `coin door ${door}, markets ${regime}`,
  });

  const buys = votes.filter((v) => v.vote === "BUY").length;
  const avoids = votes.filter((v) => v.vote === "AVOID").length;
  const hermesVote = votes[0].vote;
  let action =
    hermesVote === "AVOID" || risk.grade === "HIGH" || risk.grade === "EXTREME"
      ? "AVOID"
      : hermesVote === "BUY" && buys >= 3 && avoids === 0
        ? "BUY ZONE"
        : avoids >= 2
          ? "AVOID"
          : "WAIT";
  if (held) action = "HOLD";

  // --- levels from ATR on 5-second bars ---
  const price = tok.priceUsd;
  const bars = toBars(tok.history ?? [], 5);
  const a = bars.length >= 15 ? atr(bars, 14).at(-1) : price * 0.04;
  const atrAbs = Math.min(
    Math.max(a || price * 0.04, price * 0.01),
    price * 0.15,
  );
  const zoneLow = price - atrAbs;
  const zoneHigh = price + 0.3 * atrAbs;
  const stop = Math.max(zoneLow - 1.5 * atrAbs, price * 0.75);
  const risk1 = price - stop;
  const tp1 = price + 2 * risk1;
  const tp2 = price + 4 * risk1;
  const score = Math.round(
    (research?.status === "done" ? research.score : 40) * 0.45 +
      (ltRow?.score ?? 40) * 0.25 +
      mood * 0.15 +
      (door === "GR" ? 100 : door === "RG" ? 0 : 50) * 0.15,
  );
  return {
    tokenId: tok.id,
    symbol: tok.symbol,
    ageSec: Math.round(now - tok.createdAt),
    play: play?.play ?? "other",
    playLabel: PLAYS[play?.play ?? "other"].label,
    playWhy: play?.why ?? "",
    simulated: Boolean(play?.simulated) || research?.source === "sim",
    grade: risk.grade,
    freePass: fc.pass,
    free: fc.checks,
    research: research
      ? {
          status: research.status,
          score: research.score ?? null,
          why: research.why ?? [],
          source: research.source,
          error: research.error ?? null,
        }
      : null,
    votes,
    tally: votes.reduce((s, v) => s + VOTE[v.vote], 0),
    action,
    score,
    price,
    zone: [zoneLow, zoneHigh],
    stop,
    tp1,
    tp2,
    stopPct: (stop / price - 1) * 100,
    tp1Pct: (tp1 / price - 1) * 100,
    tp2Pct: (tp2 / price - 1) * 100,
    exits:
      "TP1: sell half, stop to break-even · TP2: sell the rest · stop: sell all · 30 min max hold",
  };
}

/** Play heat: how each play type is doing among launches in the last 30 minutes. */
export function playHeat(tokens, now, plays) {
  const out = Object.fromEntries(
    PLAY_IDS.concat("other").map((p) => [
      p,
      { play: p, label: PLAYS[p].label, coins: 0, up: 0, avg5m: 0 },
    ]),
  );
  for (const [id, pl] of plays) {
    const t = tokens.get(id);
    if (!t) continue;
    const row = out[pl.play] ?? out.other;
    const ch = changePct(t, now, Math.min(300, Math.max(1, now - t.createdAt)));
    row.coins++;
    if (ch > 0) row.up++;
    row.avg5m += ch;
  }
  return Object.values(out).map((r) => ({
    ...r,
    avg5m: r.coins ? Math.round((r.avg5m / r.coins) * 10) / 10 : 0,
  }));
}
