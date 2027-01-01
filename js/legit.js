// ⚖ Legit cause (Eugenius, 2026-12-29: "fake coins can still be great because
// the wallets that is buying as developers are good as long as there offering
// is legitimate with standings in the market place").
// A FAKE signal or a developer's buy doesn't write a coin off by itself. Three
// groups of evidence say what stands behind it:
//   Offering   its own website and its own X account, or Jupiter verified
//   Market     money in the pool, holders, age, organic trading, sells work
//   Developer  earlier coins of the wallet and how many of them graduated
// LEGIT CAUSE needs a good offering and a good market standing, and nothing
// bad anywhere. A developer without a record is unknown, which is said and
// never counted as good. Evidence of today, not proof of honesty and not a
// forecast. Pure functions, unit tested.
// The limits are Claude's choice; they were not fitted to any result.

import { hostOf, isLinkPage } from "./research.js?v=10b6c9e6";
import { fmtUsd } from "./format.js?v=10b6c9e6";

export const LEGIT = {
  liquidity: 50_000, // good from here
  thinLiquidity: 10_000, // bad below
  holders: 1_000,
  fewHolders: 100,
  ageH: 24,
  organic: 30, // Jupiter's organic score, 0-100
  devShare: 1 / 3, // of the wallet's earlier coins that graduated
  manyCoins: 10, // same limit as the 🛡 rug gate
  serviceCoins: 1_000,
  devPct: 10, // same limit as the 🛡 rug gate
};

const num = (v) =>
  v === null || v === undefined || v === "" || !Number.isFinite(Number(v))
    ? null
    : Number(v);
const count = (n) => n.toLocaleString("en-US");
const coins = (n) => `${count(n)} ${n === 1 ? "coin" : "coins"}`;

// Pages that belong to somebody else, whoever links them.
const OTHERS =
  /(^|\.)(youtube\.com|youtu\.be|tiktok\.com|instagram\.com|facebook\.com|reddit\.com|wikipedia\.org|fandom\.com|github\.com|bitcointalk\.org|medium\.com|google\.com|gov|gov\.uk)$/;
// A project's own site is the front of a domain. A link deep into a site is
// mostly a news story or a page about something else.
export function ownSite(urls = []) {
  return (
    urls.find((u) => {
      if (!u || isLinkPage(u) || OTHERS.test(hostOf(u))) return false;
      try {
        const { pathname } = new URL(/^https?:/i.test(u) ? u : `https://${u}`);
        return pathname.split("/").filter(Boolean).length <= 1;
      } catch {
        return false;
      }
    }) || null
  );
}

// An X link: "account" for a profile, "post" for somebody's post, a search or
// a community, null without one. -> { kind, name }
export function xLink(x) {
  const s = String(x || "").trim();
  if (!s) return null;
  if (/^@?\w{1,15}$/.test(s)) return { kind: "account", name: s.replace("@", "") };
  const m = /(?:^|\/\/|\.)(?:x|twitter)\.com\/([^?#]*)/i.exec(s);
  if (!m) return null;
  const parts = m[1].split("/").filter(Boolean);
  const own =
    parts.length === 1 &&
    /^\w{1,15}$/.test(parts[0]) &&
    !/^(i|search|home|explore|hashtag|intent)$/i.test(parts[0]);
  return own ? { kind: "account", name: parts[0] } : { kind: "post", name: "" };
}

// What Jupiter's token record says, as plain facts (Solana).
export function jupRecord(t) {
  if (!t) return null;
  const a = t.audit || {};
  return {
    devCoins: num(a.devMints),
    devGraduated: num(a.devMigrations),
    devPct: num(a.devBalancePercentage),
    graduated: !!t.graduatedAt,
    launchpad: !!(t.launchpad || t.graduatedAt),
    organic: num(t.organicScore),
    born: Date.parse(t.firstPool?.createdAt || "") || null,
    mintOn: a.mintAuthorityDisabled === false,
    freezeOn: a.freezeAuthorityDisabled === false,
  };
}

function offering(project, early) {
  const name = "Offering";
  if (!project)
    return { key: "offering", name, state: "unknown", notes: ["not read yet"] };
  const site = ownSite(project.websites);
  const x = xLink(project.x);
  const notes = [];
  if (project.verified) notes.push("verified on Jupiter");
  notes.push(
    site
      ? `own website ${hostOf(site)} (not opened by the terminal)`
      : project.websites?.length
        ? `its link goes to ${hostOf(project.websites[0]) || "another page"}, not an own website`
        : "no website linked",
  );
  notes.push(
    x?.kind === "account"
      ? `X account @${x.name}`
      : x
        ? "its X link is a post or community, not an own account"
        : "no X account linked",
  );
  const account = x?.kind === "account";
  const state =
    project.verified || (site && account)
      ? "good"
      : !site && !account && !project.socials?.some((s) => s !== "x")
        ? early
          ? "unknown"
          : "bad"
        : "mixed";
  if (early && state !== "good") notes.push("one source is still being read");
  return { key: "offering", name, state, notes };
}

function standing(market, rec, verified, now) {
  const name = "Market standing";
  const liq = num(market?.liquidity);
  const holders = num(market?.holders);
  const born = [num(market?.born), rec?.born].filter((v) => v > 0);
  const ageH = born.length ? (now - Math.min(...born)) / 3_600_000 : null;
  const organic = rec?.organic > 0 ? rec.organic : null; // 0 = mostly not rated
  const good = [];
  const bad = [];
  const short = [];
  const missing = [];
  const put = (v, ok, no, text) =>
    (v === null ? missing : no(v) ? bad : ok(v) ? good : short).push(text(v));
  put(
    liq,
    (v) => v >= LEGIT.liquidity,
    (v) => v < LEGIT.thinLiquidity,
    (v) => (v === null ? "pool money not read" : `${fmtUsd(v)} in the pool`),
  );
  put(
    holders,
    (v) => v >= LEGIT.holders,
    (v) => v < LEGIT.fewHolders,
    (v) => (v === null ? "holders not read" : `${count(v)} holders`),
  );
  put(
    ageH,
    (v) => v >= LEGIT.ageH,
    () => false,
    (v) =>
      v === null
        ? "age not read"
        : v >= 48
          ? `trading for ${count(Math.floor(v / 24))} days`
          : v >= 1
            ? `trading for ${Math.floor(v)} h`
            : "trading for under an hour",
  );
  const sells = num(market?.sells);
  if (sells === 0 && num(market?.buys) >= 20)
    bad.push("nobody has sold in the last day");
  if (organic !== null)
    (organic >= LEGIT.organic ? good : short).push(
      `Jupiter organic score ${Math.round(organic)} of 100`,
    );
  if (rec?.mintOn && !verified) bad.push("more coins can still be printed");
  if (rec?.freezeOn && !verified) bad.push("wallets can be frozen");
  return {
    key: "market",
    name,
    state: bad.length
      ? "bad"
      : missing.length === 3
        ? "unknown"
        : short.length || missing.length
          ? "mixed"
          : "good",
    notes: [...bad, ...short, ...good, ...missing],
  };
}

function developer(rec, dev) {
  const name = "Developer record";
  const notes = [];
  let state = "unknown";
  const made = rec?.devCoins ?? null;
  if (made === null) notes.push("no record of this wallet's earlier coins");
  else if (!rec.launchpad)
    notes.push("not from a launchpad, so earlier coins can't be judged");
  else {
    const earlier = Math.max(0, made - 1);
    const grew = Math.max(0, (rec.devGraduated || 0) - (rec.graduated ? 1 : 0));
    if (!earlier) notes.push("first coin from this wallet, so no record yet");
    else {
      const share = grew / earlier;
      state =
        share >= LEGIT.devShare
          ? earlier > LEGIT.manyCoins
            ? "mixed"
            : "good"
          : earlier > LEGIT.manyCoins
            ? "bad"
            : "mixed";
      notes.push(
        `${coins(earlier)} before this one, ${count(grew)} graduated to a full market`,
      );
      if (made > LEGIT.serviceCoins)
        notes.push("so many that it may be a launch service's wallet");
    }
  }
  const pct = num(dev?.pct) ?? rec?.devPct ?? null;
  if (pct !== null) {
    if (pct > LEGIT.devPct) state = "bad";
    notes.push(`the developer holds ${pct < 0.1 ? "under 0.1" : pct.toFixed(1)}%`);
  }
  if (dev?.sells > 0) {
    if (!(dev.buys >= dev.sells)) state = "bad";
    notes.push(
      `developer trades seen now: ${dev.buys || 0} buys, ${dev.sells} sells`,
    );
  } else if (dev?.buys > 0)
    notes.push(`developer trades seen now: ${dev.buys} buys, no sells`);
  return { key: "developer", name, state, notes };
}

// project: research.projectFacts(). rec: jupRecord() or null.
// early: not every source of the project has answered yet, so nothing found
// isn't held against it. market: { liquidity, holders, born (ms), buys, sells }.
// dev: { pct, buys, sells }, what is seen of the developer's wallet now.
// -> { state: "yes" | "no" | "partly" | "unknown", good, short, title, parts }
export function legitCheck(
  { project, early = false, rec = null, market, dev } = {},
  now = Date.now(),
) {
  const parts = [
    offering(project, early),
    standing(market, rec, !!project?.verified, now),
    developer(rec, dev),
  ];
  const [o, m] = parts;
  const good = parts.filter((p) => p.state === "good").length;
  const state = parts.some((p) => p.state === "bad")
    ? "no"
    : o.state === "good" && m.state === "good"
      ? "yes"
      : o.state === "unknown" || m.state === "unknown"
        ? "unknown"
        : "partly";
  return {
    state,
    good,
    parts,
    short: {
      yes: `LEGIT CAUSE ${good} OF 3`,
      no: "CAUSE NOT PROVEN",
      partly: "CAUSE NOT PROVEN YET",
      unknown: "CAUSE UNKNOWN",
    }[state],
    title: {
      yes: `Legit cause: ${good} of 3`,
      no: "Cause not proven",
      partly: "Cause not proven yet",
      unknown: "Cause unknown",
    }[state],
  };
}
