// SIDEKICK: the coin-selection protocol, scored live for every coin so the trader can
// see WHY a coin is picked. Six readings, each 0-100, with a plain reason:
//   1 Narrative   – a clear play (vamp, tweet, tech, TikTok/meme) and how hot that play is now
//   2 Tech        – tech-savvy story (AI, agents, quantum, protocol...) or tech links
//   3 Entertaining – meme / viral words, TikTok or X post, a fun ticker
//   4 Website     – a website and socials on the listing (sim coins: simulated)
//   5 Sentiment   – the meme market mood plus this coin's buyers vs sellers
//   6 Trending    – this coin's 5-minute move, volume and smart-money buys vs the market
// The total is a weighted average. Hermes ranks coins by it, so the auto trader looks at
// the best stories first; the checks and the ERP plan still decide every trade.
import { classifyPlay } from "./hermes.mjs";
import { changePct } from "../util.mjs";

const SK_TECH =
  /\b(ai|agi|gpt|agent|agents|bot|bots|llm|neural|quantum|protocol|labs?|dex|swap|chain|compute|robot|robots|tech|app|sdk|terminal|os|network|data|algo|node|cyber|byte|pixel|meta|vr|3d)\b/i;
const SK_FUN =
  /\b(tiktok|viral|trend|dance|meme|lol|lmao|brainrot|skibidi|rizz|sigma|ohio|npc|cat|dog|capy|chill|guy|moo|deng|pepe|wif|inu|bonk|frog|ape|chad|based|moon|rocket|king|bro|degen|wojak|doge)\b/i;

export const SIDEKICK_WEIGHTS = {
  narrative: 0.22,
  tech: 0.14,
  fun: 0.14,
  website: 0.12,
  sentiment: 0.16,
  trending: 0.22,
};

const skClamp = (x) => Math.max(0, Math.min(100, Math.round(x)));
/** Split a ticker into words ("ROCKETDAO" → "ROCKET DAO"-ish) for the word tests. */
const skWords = (tok) =>
  `${tok.name ?? ""} ${tok.symbol ?? ""} ${tok.description ?? ""} ${String(
    tok.symbol ?? "",
  )
    .replace(
      /(AI|INU|CAT|DOG|BOT|DAO|SOL|KING|BRO|COIN|MAX|GOD|APE|NODE)/gi,
      " $1 ",
    )
    .trim()}`;
const skHash = (s) =>
  [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Score one coin. ctx: { now, others (array of tokens), heat (playHeat rows),
 * sentiment ({score}), market ({ medMove, medVol }) }.
 */
export function protocolScore(tok, ctx) {
  const { now } = ctx;
  const text = skWords(tok);
  const links = (tok.links ?? []).map((l) => String(l).toLowerCase());
  const sim = tok.source === "sim";
  // 1 narrative
  const play = classifyPlay(tok, ctx.others ?? []);
  const heat = (ctx.heat ?? []).find((h) => h.play === play.play);
  const heatPts = heat?.coins
    ? (heat.up / heat.coins) * 25 + Math.max(-10, Math.min(15, heat.avg5m / 4))
    : 0;
  const narrative = skClamp((play.play === "other" ? 20 : 55) + heatPts);
  // 2 tech
  const techWord = SK_TECH.exec(text)?.[0];
  const techLink = links.some((l) =>
    /github|docs\.|gitbook|whitepaper/.test(l),
  );
  const tech = skClamp(
    (techWord ? 65 : 20) +
      (techLink ? 25 : 0) +
      (play.play === "tech" ? 10 : 0),
  );
  // 3 entertaining
  const funWord = SK_FUN.exec(text)?.[0];
  const funLink = links.some((l) =>
    /tiktok\.com|(x|twitter)\.com\/[^/]+\/status\//.test(l),
  );
  const fun = skClamp(
    (funWord ? 60 : 25) +
      (funLink ? 25 : 0) +
      (play.play === "tiktok" || play.play === "tweet" ? 15 : 0),
  );
  // 4 website (sim coins: a steady simulated answer per coin)
  let site, siteWhy;
  if (sim) {
    const h = skHash(tok.id) % 100;
    site = h < 55 ? 80 : h < 80 ? 50 : 15;
    siteWhy =
      site === 80
        ? "site + X + Telegram (sim)"
        : site === 50
          ? "X only, no site (sim)"
          : "no site or socials (sim)";
  } else {
    const hasSite = links.some(
      (l) =>
        /^https?:\/\//.test(l) &&
        !/(x|twitter|t\.me|telegram|tiktok|discord)/.test(l),
    );
    const hasX = links.some((l) => /(x|twitter)\.com/.test(l));
    const hasTg = links.some((l) => /t\.me|telegram/.test(l));
    site = (hasSite ? 50 : 0) + (hasX ? 25 : 0) + (hasTg ? 15 : 0) + 10;
    siteWhy =
      [hasSite && "website", hasX && "X", hasTg && "Telegram"]
        .filter(Boolean)
        .join(" + ") || "no site or socials listed";
  }
  const website = skClamp(site);
  // 5 sentiment
  const mood = ctx.sentiment?.score ?? 50;
  const flow =
    tok.buys5m + tok.sells5m > 0
      ? tok.buys5m / (tok.buys5m + tok.sells5m)
      : 0.5;
  const sentiment = skClamp(mood * 0.5 + flow * 100 * 0.5);
  // 6 trending
  const age = Math.max(1, now - tok.createdAt);
  const move = changePct(tok, now, Math.min(300, age));
  const med = ctx.market?.medMove ?? 0;
  const vol = tok.volume5mUsd ?? tok.vol5mUsd ?? 0;
  const medVol = ctx.market?.medVol || 1;
  const smart = (tok.smartBuys ?? []).filter((b) => b.t >= now - 300).length;
  const trending = skClamp(
    50 +
      Math.max(-30, Math.min(30, (move - med) / 2)) +
      Math.min(15, (vol / medVol - 1) * 5) +
      Math.min(15, smart * 5),
  );
  const parts = [
    {
      key: "narrative",
      label: "Narrative",
      score: narrative,
      why: `${play.play === "other" ? "no clear play" : `${play.play} play`}${heat?.coins ? ` · play heat ${heat.up}/${heat.coins} up, ${heat.avg5m >= 0 ? "+" : ""}${heat.avg5m}%` : ""}`,
    },
    {
      key: "tech",
      label: "Tech savvy",
      score: tech,
      why: techWord
        ? `"${techWord}" in the story${techLink ? " + code/docs link" : ""}`
        : techLink
          ? "code/docs link"
          : "no tech angle",
    },
    {
      key: "fun",
      label: "Entertaining",
      score: fun,
      why: funWord
        ? `"${funWord}" meme${funLink ? " + viral post" : ""}`
        : funLink
          ? "viral post link"
          : "plain name",
    },
    {
      key: "website",
      label: "Website & socials",
      score: website,
      why: siteWhy,
    },
    {
      key: "sentiment",
      label: "Sentiment",
      score: sentiment,
      why: `market mood ${Math.round(mood)} · buyers ${Math.round(flow * 100)}% of trades`,
    },
    {
      key: "trending",
      label: "Trending",
      score: trending,
      why: `${move >= 0 ? "+" : ""}${move.toFixed(1)}% vs market ${med >= 0 ? "+" : ""}${med.toFixed(1)}%${smart ? ` · ${smart} smart buys` : ""}`,
    },
  ];
  const total = skClamp(
    parts.reduce((a, p) => a + p.score * SIDEKICK_WEIGHTS[p.key], 0),
  );
  return {
    tokenId: tok.id,
    symbol: tok.symbol,
    total,
    play: play.play,
    parts,
    sim,
  };
}

/** Market medians the trending reading compares against. */
export function marketStats(tokens, now) {
  const live = [...tokens.values()].filter(
    (t) => !t.rugged && t.stage !== "dead",
  );
  const med = (a) =>
    a.length ? a.sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0;
  return {
    medMove: med(
      live.map((t) =>
        changePct(t, now, Math.min(300, Math.max(1, now - t.createdAt))),
      ),
    ),
    medVol: med(live.map((t) => t.volume5mUsd ?? t.vol5mUsd ?? 0)),
  };
}
