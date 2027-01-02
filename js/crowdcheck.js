// 🧠 Five checks before a practice buy (Eugenius, 2026-12-28: "i need for you
// to see the detection of sentiment, funny, narrative, social craze, and what
// x has to say"): what the crowd around a coin looks like right now.
//   💬 Sentiment     buyers against sellers in the coin's own trades
//   😂 Funny         an estimate from the words in its name and description
//   🧭 Narrative     its theme against DEX Screener's list of trending themes
//   🚀 Social craze  how fast people pile in: trades now against before
//   𝕏 X says        post counts from your own X server (xpulse.js)
// Everything is worked out from what was read earlier, so a buy never waits
// for it. A check that couldn't be read says so and never counts as good.
// A reading of now, not a forecast.

import { FLAGS } from "./xpulse.js?v=c6790072";

export const RULE = {
  minGood: 2,
  minTrades: 5,
  crazeTrades: 30,
  crazePace: 1.5,
};

// DEX Screener's theme slugs -> the words that put a coin in that theme. A
// theme that isn't listed here is matched by its own name.
const THEMES = {
  cat: /\bcat|cats?\b|kitt(y|en)|meow|\bneko/i,
  dog: /\bdog|dog(e|gy)?\b|\binu\b|pupp(y|ies)|\bshib|\bwif\b|\bbonk|corgi|husky/i,
  ai: /\bai\b|\bgpt|\bagent(s|ic)?\b|\bllms?\b|artificial intelligence|neural/i,
  chinese: /\p{Script=Han}|\bchinese\b/iu,
  "elon-musk": /\belon|\bmusk\b|spacex|\bgrok\b/i,
  "internet-animals":
    /hippo|capybara|penguin|\botter|raccoon|\bgoat\b|\bducks?\b|\bfrogs?\b|\bpepe|monkey|\bpanda|hamster|squirrel/i,
  character: /\bmascot/i,
  stonks: /\bstonks?\b/i,
  trump: /\btrump|\bmaga\b|melania/i,
  slang: /\brizz|\bsigma\b|\bbased\b|\bmogg|looksmax/i,
  brainrot: /brain ?rot|skibidi|tralalero|\bsahur\b/i,
  nft: /\bnfts?\b/i,
};
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordsOf = (m) =>
  THEMES[m.slug] ||
  (m.name ? new RegExp(`\\b${escRe(m.name)}\\b`, "iu") : null);

const signed = (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
const textOf = (p) => `${p?.token?.symbol || ""} ${p?.token?.name || ""}`;

// The trending theme a coin belongs to: the fastest-rising one that fits.
// -> { name, h1, h6 } or null
export function themeOf(p, desc, metas) {
  const text = `${textOf(p)} ${desc || ""}`;
  return (
    (metas || [])
      .filter((m) => Number.isFinite(m.h1) && wordsOf(m)?.test(text))
      .sort((a, b) => b.h1 - a.h1)[0] || null
  );
}

// Buyers against sellers: the last minute when it is busy, else 5 minutes,
// else the hour.
function sentiment(p, flow) {
  const base = {
    key: "sentiment",
    icon: "💬",
    name: "Sentiment",
    from: "trades",
  };
  for (const [t, win] of [
    [flow, "last minute"],
    [p?.txns?.m5, "last 5 min"],
    [p?.txns?.h1, "last hour"],
  ]) {
    const n = (t?.buys || 0) + (t?.sells || 0);
    if (n < RULE.minTrades) continue;
    const share = t.buys / n;
    return {
      ...base,
      state: share >= 0.55 ? "good" : share <= 0.4 ? "bad" : "weak",
      value: `${Math.round(share * 100)}% buyers`,
      why: `${t.buys} buys, ${t.sells} sells, ${win}`,
    };
  }
  return {
    ...base,
    state: "unknown",
    value: "not read",
    why: "too few trades",
  };
}

const JOKE =
  /fart|poop|\bbutt|troll|clown|goof|silly|derp|wojak|\bpepe|\bwif\b|skibidi|\brizz|\bfat\b|pants|\blol\b|lmao|bonk|stonk|\bugly|\bdumb|\bdrunk|brain ?rot|caveman/i;
const HUMOR =
  /\b(lol|lmao|haha|jokes?|funny|silly|goofy|hilarious|parody|prank|straight outta|ridiculous)\b|😂|🤣|🤡/iu;
const CRITTER =
  /\b(cat|dog|frog|duck|goat|monkey|hamster|penguin|otter|raccoon|hippo|capybara|squirrel|shiba|corgi|kitten|puppy)/i;

function funny(p, desc) {
  const base = { key: "funny", icon: "😂", name: "Funny", from: "words" };
  const name = textOf(p);
  const why = [];
  let n = 0;
  if (JOKE.test(name)) ((n += 2), why.push("joke name"));
  if (HUMOR.test(desc || "") || JOKE.test(desc || ""))
    ((n += 1), why.push("jokes in its description"));
  if (CRITTER.test(`${name} ${desc || ""}`))
    ((n += 1), why.push("animal character"));
  if (!n && !desc)
    return {
      ...base,
      state: "unknown",
      value: "can't tell",
      why: "no description to read",
    };
  return {
    ...base,
    state: n >= 2 ? "good" : "weak",
    value: n >= 2 ? "funny" : n ? "a little" : "no joke found",
    why: why.join(", ") || "nothing funny in its words",
  };
}

function narrative(theme, metas) {
  const base = {
    key: "narrative",
    icon: "🧭",
    name: "Narrative",
    from: "themes",
  };
  if (!metas?.length)
    return {
      ...base,
      state: "unknown",
      value: "not read",
      why: "trending themes not loaded",
    };
  if (!theme)
    return {
      ...base,
      state: "weak",
      value: "no hot theme",
      why: "fits none of the trending themes",
    };
  return {
    ...base,
    state: theme.h1 > 0 ? "good" : "weak",
    value: theme.name,
    why: `theme ${signed(theme.h1)} in the last hour`,
  };
}

function craze(p, { j7, takeover, now }) {
  const base = {
    key: "craze",
    icon: "🚀",
    name: "Social craze",
    from: "trades",
  };
  const m5 = (p?.txns?.m5?.buys || 0) + (p?.txns?.m5?.sells || 0);
  const h1 = (p?.txns?.h1?.buys || 0) + (p?.txns?.h1?.sells || 0);
  const why = [];
  if (j7?.named) why.push(`${j7.named} accounts J7 watches posted it`);
  if (takeover) why.push("community took it over");
  if (p?.boosts) why.push("has paid ads (not counted)");
  if (Math.max(m5, h1) < RULE.minTrades && !j7?.named)
    return {
      ...base,
      state: "unknown",
      value: "not read",
      why: ["too few trades", ...why].join(", "),
    };
  // Trades a minute: these 5 minutes against the rest of the hour, or of the
  // coin's life when it is younger.
  const age = (now - Date.parse(p.createdAt)) / 60_000;
  const before = (age > 0 ? Math.min(60, age) : 60) - 5;
  const old = Math.max(0, h1 - m5);
  const pace = before >= 5 && old > 0 ? m5 / 5 / (old / before) : null;
  const wild =
    m5 >= RULE.crazeTrades && (pace === null || pace >= RULE.crazePace);
  why.unshift(
    pace === null
      ? `${m5} trade${m5 === 1 ? "" : "s"} in 5 min`
      : `${m5} trade${m5 === 1 ? "" : "s"} in 5 min, ${pace.toFixed(1)}× the pace before`,
  );
  return {
    ...base,
    state: wild || j7?.named >= 3 ? "good" : "weak",
    value: wild
      ? "piling in"
      : j7?.named >= 3
        ? "being posted"
        : pace !== null && pace < 0.7
          ? "cooling off"
          : m5 >= RULE.minTrades && pace >= RULE.crazePace
            ? "warming up"
            : "calm",
    why: why.join(", "),
  };
}

const X_STATE = {
  early: "good",
  talk: "good",
  spam: "bad",
  few: "weak",
  quiet: "weak",
  name: "unknown",
  thin: "unknown",
};
function xSays(x, xOff) {
  const base = { key: "x", icon: "𝕏", name: "X says", from: "posts" };
  if (!x)
    return {
      ...base,
      state: "unknown",
      value: xOff ? "needs X key" : "not read",
      why: xOff || "no posts read for this coin yet",
    };
  return {
    ...base,
    state: X_STATE[x.key] || "unknown",
    value: FLAGS[x.key]?.word || "not read",
    why: x.why.slice(0, 2).join(", "),
  };
}

// p: the pool; desc: the coin's own text; flow: { buys, sells } of the last
// minute; metas: [{ slug, name, h1 }], or null when not read; theme: overrides
// the match (the simulator knows its own); x: xFlag() result or null;
// xOff: why X can't be read; j7: j7Read(); takeover: true when DEX Screener
// lists a community takeover.
// -> { list, read, good, need, ok, why, stop }
export function crowdCheck({
  pool: p,
  desc = "",
  flow = null,
  metas = null,
  theme = themeOf(p, desc, metas),
  x = null,
  xOff = "",
  j7 = null,
  takeover = false,
  now = Date.now(),
} = {}) {
  const list = [
    sentiment(p, flow),
    funny(p, desc),
    narrative(theme, metas),
    craze(p, { j7, takeover, now }),
    xSays(x, xOff),
  ];
  const known = list.filter((q) => q.state !== "unknown");
  const good = known.filter((q) => q.state === "good").length;
  const bad = known.find((q) => q.state === "bad");
  const need = RULE.minGood;
  const why = bad
    ? bad.key === "x"
      ? "bot-like posts on X"
      : `mostly sellers (${bad.value})`
    : good < need
      ? `${good} of ${known.length} checks good, needs ${need}`
      : "";
  // `stop`: only a warning (mostly sellers, bot-like posts), for a buy that
  // looks for a calm dip, where a crowd piling in is not expected.
  return {
    list,
    read: known.length,
    good,
    need,
    ok: !why,
    why,
    stop: bad ? why : "",
  };
}
