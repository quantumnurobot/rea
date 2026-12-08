// Seeded memecoin market simulator: bonding-curve launches, final stretch, migration,
// rugs, fades and runners, plus a set of "smart" wallets that buy into tokens.
import { rng, round } from "../util.mjs";
import { makeToken, recordPrice } from "./token.mjs";
import { MacroSim } from "./macro.mjs";
import { narrativeOf, NARRATIVES } from "../engine/pakwoneCode.mjs";

const SUPPLY = 1e9;
const LAUNCH_MCAP = [4500, 6500];
const MIGRATE_MCAP = 69000;

const A = [
  "DOGE",
  "PEPE",
  "BONK",
  "CAT",
  "FROG",
  "MOON",
  "APE",
  "SHIB",
  "WIF",
  "GIGA",
  "CHAD",
  "BIRD",
  "HUM",
  "ROCKET",
  "BASED",
  "TURBO",
  "NEON",
  "QUANT",
  "ZAP",
  "LUCKY",
];
const B = [
  "",
  "INU",
  "KING",
  "AI",
  "X",
  "COIN",
  "MAX",
  "BRO",
  "LORD",
  "PUP",
  "2",
  "SOL",
  "DAO",
  "CAT",
  "GOD",
];

export const SMART_WALLETS = [
  "Smart·7xQe",
  "Smart·Bh4n",
  "Smart·Fq9t",
  "Smart·Kd2w",
  "Smart·Mz8r",
  "Smart·Pv3c",
  "Smart·Ty6u",
  "Smart·Wn1a",
];

const FATES = [
  ["rug", 0.4],
  ["fade", 0.43],
  ["runner", 0.14],
  ["mega", 0.03],
];

export class SimFeed {
  constructor({ seed = 42, launchEverySec = 6 } = {}) {
    this.r = rng(seed);
    this.kind = "sim";
    this.t = 0;
    this.seq = 0;
    this.launchEverySec = launchEverySec;
    this.tokens = new Map();
    this.hidden = new Map(); // id -> fate params, never shown to strategies
    this.wallets = SMART_WALLETS.slice();
    // cross-market context and narrative heat, separate random streams
    this.macro = new MacroSim(seed);
    this.devR = rng(seed * 17 + 11); // separate stream for coins you launch
    this.pending = []; // events from your own launches, delivered on the next tick
    this.nr = rng(seed * 13 + 5);
    this.wr = rng(seed * 19 + 3); // simulated newswire, its own random stream
    this.newsEverySec = 35;
    // trench checks: dev wallets with a history, funders, launchpads (own random stream)
    this.cr = rng(seed * 23 + 7);
    // Hermes plays (vamp / tweet / tech / TikTok): own random stream, so nothing else changes
    this.pr = rng(seed * 29 + 13);
    this.devs = makeDevPool(this.cr);
    this.symCount = {};
    this.heat = Object.fromEntries(
      [...NARRATIVES.map(([n]) => n), "Other"].map((n) => [n, 0]),
    );
  }

  now() {
    return this.t;
  }

  pickFate() {
    let x = this.r.next();
    for (const [f, p] of FATES) {
      if (x < p) return f;
      x -= p;
    }
    return "fade";
  }

  launch() {
    const r = this.r;
    const fate = this.pickFate();
    const symbol = `${r.pick(A)}${r.pick(B)}`.slice(0, 10);
    const id = `sim${++this.seq}`;
    const mcap = r.range(...LAUNCH_MCAP);
    const bad = fate === "rug" ? 1 : 0;
    const tok = makeToken({
      id,
      symbol,
      name: `${symbol} (${id})`,
      source: "sim",
      createdAt: this.t,
      priceUsd: mcap / SUPPLY,
      mcapUsd: mcap,
      liquidityUsd: mcap * 0.25,
      holders: r.int(5, 25),
      top10Pct: round(r.range(18, 34) + bad * r.range(5, 25), 1),
      devPct: round(r.range(0, 7) + bad * r.range(3, 15), 1),
      sniperPct: round(r.range(2, 18) + bad * r.range(0, 15), 1),
      bundlePct: round(r.range(0, 15) + bad * r.range(5, 30), 1),
      insiderPct: round(r.range(0, 10) + bad * r.range(0, 15), 1),
      socials: {
        x: r.chance(bad ? 0.4 : 0.75),
        telegram: r.chance(bad ? 0.3 : 0.6),
        website: r.chance(bad ? 0.2 : 0.5),
      },
    });
    recordPrice(tok, this.t);
    tok.origin = this.playOrigin(tok);
    this.tokens.set(id, tok);
    const h = {
      fate,
      mu:
        { rug: 0.004, fade: 0.003, runner: 0.0075, mega: 0.0095 }[fate] *
        r.range(0.6, 1.4),
      vol: r.range(0.04, 0.07),
      dumpP: r.range(0.004, 0.012), // chance per second of a holder dump
      rugAt: fate === "rug" ? r.range(30, 300) : Infinity,
      fadeAt: fate === "fade" ? r.range(20, 150) : Infinity,
      postMu: fate === "mega" ? r.range(0.002, 0.005) : r.range(-0.004, 0.0015),
      smartBias: { rug: 0.15, fade: 0.25, runner: 0.7, mega: 0.9 }[fate],
    };
    h.narrative = narrativeOf(tok);
    this.addChecks(tok, fate, h);
    this.hidden.set(id, h);
    return { type: "launch", tokenId: id, symbol, t: this.t };
  }

  /**
   * Trench-check data for a sim coin: its dev wallet (with that dev's real launch
   * history in this simulation), the dev's funder, the launchpad, earlier coins with the
   * same name, and how concentrated the holders are. Scam devs launch more of the rugs,
   * so a dev's history means something, as it does in a real market.
   */
  addChecks(tok, fate, h) {
    const c = this.cr;
    const w = {
      rug: { scammer: 0.7, flipper: 0.25, builder: 0.05 },
      fade: { scammer: 0.15, flipper: 0.6, builder: 0.25 },
      runner: { scammer: 0.05, flipper: 0.35, builder: 0.6 },
      mega: { scammer: 0.03, flipper: 0.27, builder: 0.7 },
    }[fate];
    const x = c.next();
    const type =
      x < w.scammer
        ? "scammer"
        : x < w.scammer + w.flipper
          ? "flipper"
          : "builder";
    const dev = c.pick(this.devs.filter((d) => d.type === type));
    dev.hist.launches++;
    h.dev = dev;
    tok.dev = { wallet: dev.wallet, funder: dev.funder, history: dev.hist };
    const pads = [
      ["pump.fun", 0.8],
      ["LaunchLab", 0.08],
      ["Meteora", 0.07],
      ["Raydium", 0.05],
    ];
    let y = c.next();
    tok.launchpad = pads.find(([, p]) => (y -= p) < 0)?.[0] ?? "pump.fun";
    tok.priorDeploys = this.symCount[tok.symbol] ?? 0;
    this.symCount[tok.symbol] = tok.priorDeploys + 1;
    const bad = fate === "rug";
    tok.sameFunderPct = round(
      bad ? c.range(15, 45) : fate === "fade" ? c.range(3, 20) : c.range(0, 10),
      1,
    );
    tok.topHolderPct = round(
      Math.max(tok.devPct ?? 0, c.range(1.5, 4) + (bad ? c.range(2, 8) : 0)),
      1,
    );
    tok.feesPaidSol = 0;
    tok.earlySoldPct = 0;
    h.earlyRate =
      { rug: 0.9, fade: 0.45, runner: 0.08, mega: 0.04 }[fate] *
      c.range(0.5, 1.5);
    h.feeShare = bad ? c.range(0.2, 0.4) : 1; // fake charts: volume without real fees
  }

  /**
   * Launch your own coin onto the simulated bonding curve. `quality` (0..1) is the
   * launch checklist score; it tilts the odds of the coin running, but nothing is
   * guaranteed, and a coin you launch never rugs (you are the dev).
   */
  launchCustom({
    symbol,
    name,
    description = "",
    socials,
    quality = 0.5,
    narrative = null,
  }) {
    const r = this.devR;
    const x = r.next();
    const mega = 0.04 + 0.1 * quality;
    const runner = 0.12 + 0.35 * quality;
    const fate = x < mega ? "mega" : x < mega + runner ? "runner" : "fade";
    const id = `dev${++this.seq}`;
    const mcap = r.range(...LAUNCH_MCAP);
    const tok = makeToken({
      id,
      symbol,
      name,
      source: "you",
      createdAt: this.t,
      priceUsd: mcap / SUPPLY,
      mcapUsd: mcap,
      liquidityUsd: mcap * 0.25,
      holders: 1,
      top10Pct: round(r.range(15, 28), 1),
      devPct: 0,
      sniperPct: round(r.range(1, 10), 1),
      bundlePct: 0,
      insiderPct: 0,
      socials,
    });
    tok.dev = true;
    if (narrative) tok.narrative = narrative;
    tok.description = description;
    recordPrice(tok, this.t);
    this.tokens.set(id, tok);
    const h = {
      fate,
      mu:
        { fade: 0.003, runner: 0.0075, mega: 0.0095 }[fate] * r.range(0.6, 1.4),
      vol: r.range(0.04, 0.07),
      dumpP: r.range(0.004, 0.01),
      rugAt: Infinity,
      fadeAt: fate === "fade" ? r.range(40, 200) : Infinity,
      postMu: fate === "mega" ? r.range(0.002, 0.005) : r.range(-0.004, 0.0015),
      smartBias: { fade: 0.25, runner: 0.7, mega: 0.9 }[fate],
      narrative: narrative ?? narrativeOf(tok),
    };
    this.hidden.set(id, h);
    tok.dev = {
      wallet: "you",
      funder: "you",
      history: { launches: 1, migrated: 0, rugged: 0 },
    };
    tok.launchpad = "pump.fun";
    tok.priorDeploys = this.symCount[symbol] ?? 0;
    this.symCount[symbol] = tok.priorDeploys + 1;
    tok.sameFunderPct = 0;
    tok.topHolderPct = tok.devPct ?? 0;
    tok.feesPaidSol = 0;
    tok.earlySoldPct = 0;
    const ev = { type: "launch", tokenId: id, symbol, t: this.t, dev: true };
    this.pending.push(ev);
    return tok;
  }

  /**
   * Simulated newsbreak. It nudges a narrative's heat, or one coin's price drift, and
   * returns a "news" event. Headlines are generic and invented by the simulator; they are
   * not real news.
   */
  newsbreak() {
    const w = this.wr;
    const narratives = Object.keys(this.heat).filter((n) => n !== "Other");
    const live = [...this.tokens.values()].filter(
      (t) => !t.rugged && t.stage !== "dead" && this.t - t.createdAt > 20,
    );
    const good = w.chance(0.62);
    const impact =
      ((good ? 1 : -1) * Math.round(w.range(0.4, 1.2) * 100)) / 100;
    if (live.length && w.chance(0.4)) {
      const tok = w.pick(live);
      const h = this.hidden.get(tok.id);
      if (h) h.news = (h.news ?? 0) + impact;
      const tpl = good
        ? [
            "{S} trends on crypto social feeds",
            "A top KOL posts a {S} chart",
            "{S} community raid goes viral",
            "Whale wallet opens a {S} bag",
          ]
        : [
            "{S} dev wallet flagged moving tokens",
            "Holders report {S} sell walls",
            "{S} chart called out as a pump",
            "Large {S} holder starts selling",
          ];
      return {
        type: "news",
        t: this.t,
        tokenId: tok.id,
        symbol: tok.symbol,
        narrative: h?.narrative ?? narrativeOf(tok),
        impact,
        headline: w.pick(tpl).replaceAll("{S}", tok.symbol),
        source: "sim newswire",
      };
    }
    const narrative = w.pick(narratives);
    this.heat[narrative] = Math.max(
      -1.5,
      Math.min(1.5, (this.heat[narrative] ?? 0) + impact * 0.8),
    );
    const tpl = good
      ? [
          "{N} memes trend across crypto social",
          "Big wallets rotate into {N} coins",
          "Viral {N} meme video passes 5M views",
          "{N} leader breaks to a new high",
        ]
      : [
          "Rug wave hits {N} coins; traders cautious",
          "{N} leader dumps 40% as whales exit",
          "Crypto social cools on {N} memes",
          "Copycat {N} launches flood the curve",
        ];
    return {
      type: "news",
      t: this.t,
      tokenId: null,
      narrative,
      impact,
      headline: w.pick(tpl).replaceAll("{N}", narrative),
      source: "sim newswire",
    };
  }

  /** Advance the market by `dt` whole seconds. Returns events. */
  tick(dt = 1) {
    const events = this.pending.splice(0);
    for (let s = 0; s < dt; s++) {
      this.t += 1;
      this.macro.step(this.t);
      for (const n of Object.keys(this.heat))
        this.heat[n] = 0.997 * this.heat[n] + 0.05 * this.nr.normal();
      if (this.r.chance(1 / this.launchEverySec)) events.push(this.launch());
      if (this.wr.chance(1 / this.newsEverySec)) events.push(this.newsbreak());
      for (const tok of this.tokens.values()) events.push(...this.step(tok));
    }
    return events;
  }

  step(tok) {
    const r = this.r;
    const h = this.hidden.get(tok.id);
    const ev = [];
    if (!h || tok.stage === "dead") return ev;
    const age = this.t - tok.createdAt;

    // rug pull
    if (!tok.rugged && age >= h.rugAt) {
      tok.rugged = true;
      tok.devSold = true;
      tok.priceUsd *= r.range(0.04, 0.15);
      tok.liquidityUsd *= 0.05;
      tok.devPct = 0;
      if (h.dev) h.dev.hist.rugged++;
      ev.push({ type: "rug", tokenId: tok.id, symbol: tok.symbol, t: this.t });
    }

    let mu;
    if (tok.rugged) mu = -0.01;
    else if (tok.stage === "migrated") mu = h.postMu;
    else if (age >= h.fadeAt) mu = -0.007;
    else mu = h.mu;
    let ret = mu + h.vol * r.normal();
    if (!tok.rugged) {
      // memes feel the wider market's risk mood and their narrative's heat
      const heat = Math.max(-1.5, Math.min(1.5, this.heat[h.narrative] ?? 0));
      ret += 0.0015 * this.macro.riskTilt() + 0.002 * heat;
      if (h.news) {
        ret += 0.004 * h.news; // a newsbreak about this coin moves it for a while
        h.news *= 0.985;
        if (Math.abs(h.news) < 0.02) h.news = 0;
      }
    }
    if (!tok.rugged && r.chance(h.dumpP)) ret += Math.log(r.range(0.6, 0.88)); // a holder dumps
    const prev = tok.priceUsd;
    tok.priceUsd = Math.max(prev * Math.exp(ret), 1e-12);
    tok.mcapUsd = tok.priceUsd * SUPPLY;

    if (tok.stage === "new" || tok.stage === "final") {
      tok.curvePct = round(
        Math.min(
          100,
          Math.max(0, ((tok.mcapUsd - 5000) / (MIGRATE_MCAP - 5000)) * 100),
        ),
        1,
      );
      if (!tok.rugged) tok.liquidityUsd = tok.mcapUsd * 0.25;
      tok.stage = tok.curvePct >= 70 ? "final" : "new";
      if (tok.curvePct >= 100 && !tok.rugged) {
        tok.stage = "migrated";
        tok.migratedAt = this.t;
        if (h.dev) h.dev.hist.migrated++;
        tok.liquidityUsd = tok.mcapUsd * 0.3;
        ev.push({
          type: "migrate",
          tokenId: tok.id,
          symbol: tok.symbol,
          t: this.t,
        });
      }
    } else if (!tok.rugged) {
      tok.liquidityUsd = tok.mcapUsd * 0.3;
    } else {
      tok.liquidityUsd *= 0.99;
    }

    // order flow
    const activity = Math.max(
      1,
      Math.sqrt(tok.mcapUsd / 8000) * (1 + Math.abs(ret) * 20),
    );
    const buys = Math.round(
      activity * (ret > 0 ? r.range(0.6, 1) : r.range(0.2, 0.5)),
    );
    const sells = Math.round(
      activity * (ret > 0 ? r.range(0.2, 0.5) : r.range(0.6, 1)),
    );
    const vol = (buys + sells) * r.range(15, 60);
    tok.flow.push({ t: this.t, buys, sells, vol });
    if (tok.feesPaidSol != null)
      tok.feesPaidSol = round(
        tok.feesPaidSol + (vol * 0.01 * (h.feeShare ?? 1)) / 150,
        4,
      );
    if (tok.earlySoldPct != null && age > 15)
      tok.earlySoldPct = round(
        Math.min(
          100,
          tok.earlySoldPct + (h.earlyRate ?? 0.1) * (ret < 0 ? 1.6 : 0.6),
        ),
        1,
      );
    while (tok.flow.length && tok.flow[0].t <= this.t - 300) tok.flow.shift();
    tok.buys5m = tok.flow.reduce((a, f) => a + f.buys, 0);
    tok.sells5m = tok.flow.reduce((a, f) => a + f.sells, 0);
    tok.volume5mUsd = round(
      tok.flow.reduce((a, f) => a + f.vol, 0),
      0,
    );
    if (tok.holders != null)
      tok.holders = Math.max(tok.holders, Math.round(tok.mcapUsd / 400));

    // smart wallets
    if (!tok.rugged && tok.stage !== "dead" && r.chance(0.004 * h.smartBias)) {
      const wallet = r.pick(this.wallets);
      const usd = round(r.range(200, 3000), 0);
      tok.smartBuys.push({ t: this.t, wallet, usd });
      ev.push({
        type: "smartBuy",
        tokenId: tok.id,
        symbol: tok.symbol,
        wallet,
        usd,
        t: this.t,
      });
    }
    while (tok.smartBuys.length && tok.smartBuys[0].t < this.t - 600)
      tok.smartBuys.shift();

    recordPrice(tok, this.t);

    // death: collapsed or stale
    const collapsed = tok.priceUsd < tok.athUsd * 0.03;
    const stale = tok.stage !== "migrated" && age > 900;
    if (collapsed || stale || (tok.stage === "migrated" && age > 2400)) {
      tok.stage = "dead";
      ev.push({ type: "dead", tokenId: tok.id, symbol: tok.symbol, t: this.t });
    }
    return ev;
  }

  /** Simulated launch "play" for Hermes: vamp, tweet, tech, TikTok / meme or other. */
  playOrigin(tok) {
    const r = this.pr;
    const x = r.next();
    if (x < 0.25) {
      const big = [...this.tokens.values()]
        .filter((t) => !t.rugged && t.stage !== "dead")
        .sort((a, b) => b.mcapUsd - a.mcapUsd)[0];
      if (big)
        return {
          play: "vamp",
          why: `simulated vamp of ${big.symbol}`,
          ref: big.id,
        };
    }
    if (x < 0.45)
      return { play: "tweet", why: "simulated: launched off a viral post" };
    if (x < 0.65)
      return { play: "tech", why: "simulated: claims an AI / tech product" };
    if (x < 0.9)
      return { play: "tiktok", why: "simulated: viral video / meme trend" };
    return { play: "other", why: "simulated: no clear play" };
  }

  macroSnapshot() {
    return this.macro.snapshot();
  }

  /** Forget dead tokens the app no longer needs. */
  prune(keep = () => false) {
    for (const [id, tok] of this.tokens) {
      if (tok.stage === "dead" && !keep(id)) {
        this.tokens.delete(id);
        this.hidden.delete(id);
      }
    }
  }
}

/** The sim's dev wallets: builders, flippers and scammers, each with a past record. */
function makeDevPool(c) {
  const addr = () => {
    const a = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    let s = "";
    for (let i = 0; i < 6; i++) s += a[Math.floor(c.next() * a.length)];
    return `${s.slice(0, 4)}…${s.slice(4)}`;
  };
  const scamFunders = [addr(), addr(), addr(), addr()];
  const devs = [];
  const add = (type, n, make) => {
    for (let i = 0; i < n; i++) devs.push({ type, wallet: addr(), ...make() });
  };
  add("builder", 25, () => {
    const launches = c.int(2, 40);
    return {
      funder: addr(),
      hist: {
        launches,
        migrated: Math.round(launches * c.range(0.15, 0.4)),
        rugged: c.int(0, 1),
      },
    };
  });
  add("flipper", 35, () => {
    const launches = c.int(20, 400);
    return {
      funder: addr(),
      hist: {
        launches,
        migrated: Math.round(launches * c.range(0.005, 0.05)),
        rugged: c.int(0, 3),
      },
    };
  });
  add("scammer", 20, () => {
    const launches = c.int(50, 3500);
    return {
      funder: c.pick(scamFunders),
      hist: {
        launches,
        migrated: Math.round(launches * c.range(0, 0.003)),
        rugged: c.int(3, 60),
      },
    };
  });
  return devs;
}
