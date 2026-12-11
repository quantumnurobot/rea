// The desk wires the feed, Meme Scout, the paper broker, Trade ERP, JEV and Eugenius.
import {
  ltRank,
  ltLaunchPlan,
  LT_WEIGHTS,
  LT_ENTRY,
} from "./engine/ltSelect.mjs";
import { DEFAULTS, BRAND } from "./config.mjs";
import { StalkHub } from "./engine/stalk.mjs";
import {
  Hermes,
  buildPlan,
  playHeat,
  simDeep,
  freeChecks,
  deepScore,
  PLAYS,
} from "./engine/hermes.mjs";
import { PaperBroker } from "./broker/paperBroker.mjs";
import { TradeErp } from "./engine/tradeErp.mjs";
import { Jev, ALL_STRATEGIES } from "./engine/jev.mjs";
import { toBars } from "./engine/bars.mjs";
import { FOLDER } from "./engine/strategyFolder.mjs";
import { analyze, narrativeOf } from "./engine/pakwoneCode.mjs";
import { memeSentiment } from "./engine/sentiment.mjs";
import { AutoLab } from "./engine/autoLab.mjs";
import { rng } from "./util.mjs";
import { NARRATIVES } from "./engine/pakwoneCode.mjs";
import {
  scoreToken,
  trenchChecks,
  FEE_RATIO_MIN,
} from "./engine/memeScout.mjs";
import { fmtUsd, round, changePct } from "./util.mjs";
import { protocolScore, marketStats } from "./engine/sidekick.mjs";
import { LaunchRadar } from "./engine/launchRadar.mjs";

function deepMerge(base, over) {
  if (!over) return structuredClone(base);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over)) {
    out[k] =
      v && typeof v === "object" && !Array.isArray(v)
        ? deepMerge(base[k] ?? {}, v)
        : v;
  }
  return out;
}

export class Desk {
  constructor({ feed, config = {} } = {}) {
    this.cfg = deepMerge(DEFAULTS, config);
    this.feed = feed;
    this.broker = new PaperBroker({
      ...this.cfg.paper,
      solUsd: this.cfg.solUsd,
      name: "Main",
    });
    this.broker.clock = () => this.now();
    this.accounts = [this.broker]; // paper accounts; this.broker is the active one
    this.erp = new TradeErp(this.cfg.erp);
    this.log = [];
    this.announced = new Set();
    this.jev = new Jev(this.cfg.auto, {
      announce: (text, kind) => this.say(text, kind),
    });
    this.presetIdx = 1;
    this.sessionStartEquity = this.broker.equity();
    this.tape = new Map(); // tokenId -> recorded 1-second ticks and every fill
    this.watchlist = new Set(); // coins the user starred
    this.hiddenCoins = new Map(); // id -> symbol, hidden from Pulse and never auto-traded
    this.devBlacklist = new Map(); // dev wallet -> note
    this.devSeen = new Map(); // dev wallet -> what this session saw of it
    // revenge-trade guard: 3 auto losses in a row -> pause new entries, then trade smaller
    this.guard = {
      on: true,
      until: 0,
      sizeLeft: 0,
      trips: 0,
      lastTrip: -1,
      losses: 3,
      pauseSec: 180,
      halfTrades: 5,
    };
    this.lab = new AutoLab(rng((this.cfg.seed ?? 42) * 31 + 7).next);
    this.sentiment = {
      score: 50,
      label: "Neutral",
      mood: "neutral",
      parts: [],
    };
    this.devCoins = []; // coins you launched (Developer tab)
    this.news = []; // newsbreaks (sim newswire; live feeds have none yet)
    this.lt = []; // LT ranking, refreshed every engine pass
    this.fx = []; // trade events for sounds, toasts and the Quantum Node view
    this.fxSeq = 0;
    // HERMES: launch research agent (plays, free checks, budgeted deep checks, ERP plans)
    this.hermes = new Hermes({ simulated: feed.kind === "sim" });
    this.hermesPlans = new Map();
    this.hermesPlaysOn = new Set(["vamp", "tweet", "tech", "tiktok"]); // plays Hermes may trade
    // EYES OPEN: watch the New Pairs category, scan it first, alert when to buy
    this.eyes = {
      on: true,
      auto: false,
      alerted: new Set(),
      alerts: [],
      buys: new Set(),
    };
    // LAUNCH RADAR: every new launch from every launchpad, fast-read, 🔔 sign on A grades
    this.radar = new LaunchRadar({ live: feed.kind !== "sim" });
    // PWE Stalk: KOL / whale / insider / smart-money trades (sim traders, or the PWE Stalk server)
    this.stalk = new StalkHub({
      simulated: feed.kind === "sim",
      solUsd: this.cfg.solUsd,
      rand: rng((this.cfg.seed ?? 42) * 17 + 3).next,
    });
    this.say(
      `${BRAND.product} online. Paper mode, ${this.broker.cash} SOL. Feed: ${feed.kind}.`,
      "eugenius",
    );
  }

  now() {
    return this.feed.now();
  }

  /** Eugenius: every announcement goes through here; `onceKey` stops repeats. */
  say(text, kind = "info", onceKey = null) {
    if (onceKey) {
      if (this.announced.has(onceKey)) return;
      this.announced.add(onceKey);
    }
    this.log.push({ t: this.feed.now(), kind, text });
    if (this.log.length > 300) this.log.splice(0, this.log.length - 300);
  }

  scout(tok) {
    return scoreToken(tok, this.now());
  }

  /** Simulation: advance `dt` seconds, one engine pass per second. */
  simTick(dt = 1) {
    for (let i = 0; i < dt; i++) this.process(this.feed.tick(1));
  }

  /** Live: poll the feed once, then run one engine pass. */
  async livePoll() {
    this.process(await this.feed.poll());
  }

  process(events) {
    const now = this.now();
    const tokens = this.feed.tokens;
    for (const e of events) this.announceEvent(e);
    if (this.feed.kind === "sim") this.onStalk(this.stalk.simStep(tokens, now));
    this.recordTicks(now);
    // every paper account keeps running its orders and exits, active or not
    const active = this.broker;
    for (const acct of this.accounts) {
      this.broker = acct;
      this.manageAccount(tokens, events, now);
    }
    this.broker = active;
    this.afterCloses();
    this.pakwone = analyze(tokens, now, this.feed.macroSnapshot?.() ?? null);
    // JEV Strategy Lab: read the mood, write strategies, shadow-test, promote or retire
    this.sentiment = memeSentiment(tokens, now, {
      rugTimes: this.rugTimes ?? [],
      migrateTimes: this.migTimes ?? [],
    });
    const before = this.lab.log.length;
    this.lab.generate(now, this.pakwone.narratives, this.sentiment);
    this.lab.step(tokens, now, this.sentiment);
    for (const l of this.lab.log.slice(before))
      this.say(`JEV Lab: ${l.text}`, l.kind === "retire" ? "risk" : "jev");
    this.jev.extraStrategies = this.lab.liveStrategies(() => this.sentiment);
    this.lt = ltRank({
      tokens,
      now,
      sentiment: this.sentiment,
      narratives: this.pakwone.narratives,
      news: this.news,
      scout: (t) => this.scout(t),
    });
    this.sidekickStep(tokens, now);
    this.hermesStep(tokens, now);
    this.devMilestones(now);
    this.guardCheck(now);
    const paused = this.guard.on && now < this.guard.until;
    const picks = paused
      ? []
      : this.jev.decide({
          tokens: this.tradeable(tokens),
          broker: this.broker,
          scout: (t) => this.scout(t),
          erp: this.erp,
          now,
          sessionStartEquity: this.sessionStartEquity,
          selector: this.pakwone.picks,
          lt: this.lt.slice(0, 10),
          hermesPlans: this.hermesPlans,
          hermesPlays: this.hermesPlaysOn,
          eyes: this.eyes,
          rugsRecent: (this.rugTimes ?? []).filter((t) => t >= now - 120)
            .length,
          // normal rugs per 2 minutes over the last 15 minutes
          rugsBaseline:
            ((this.rugTimes ?? []).filter((t) => t >= now - 900).length /
              Math.min(900, Math.max(120, now))) *
            120,
          narrativeRank: (tok) =>
            (this.pakwone?.narratives ?? []).findIndex(
              (n) => n.name === narrativeOf(tok),
            ) + 1,
        });
    for (const p of picks) {
      const half = this.guard.on && this.guard.sizeLeft > 0;
      if (half) this.guard.sizeLeft--;
      const res = this.broker.buy({
        token: p.token,
        amountSol:
          Math.round(
            this.cfg.auto.tradeSol *
              (p.sizeMult ?? 1) *
              (half ? 0.5 : 1) *
              1000,
          ) / 1000,
        slippagePct: this.cfg.auto.slippagePct,
        now,
        strategy: p.strategy.name,
        reason: p.why,
      });
      this.jev.markTraded(p.strategy.id, p.token.id);
      if (res.ok && p.strong)
        this.pushFx({
          kind: "strong",
          symbol: p.token.symbol,
          tokenId: p.token.id,
          strategy: p.strategy.name,
          votes: p.votes ?? [],
        });
      if (res.ok) {
        const pos = res.position;
        pos.managed = true;
        pos.strategyId = p.strategy.id;
        pos.entryScore = this.scoreOf(p.token.id);
        if (p.plan) pos.plan = this.makePlan(p.plan, pos.entryPrice);
        if (p.voters) pos.voters = p.voters;
        if (p.zoneKey) this.jev.hbZones.add(p.zoneKey);
      }
      this.announceFill(
        res,
        null,
        `JEV · ${p.strategy.name}: ${p.why} · risk ${p.risk.grade}${p.skillNotes?.length ? ` · skill: ${p.skillNotes.join(", ")}` : ""}`,
      );
    }

    const keep = (id) =>
      this.isRecording(id, now) ||
      this.watchlist.has(id) ||
      this.accounts.some(
        (a) =>
          a.positions.has(id) ||
          a.orders.some((o) => o.status === "open" && o.tokenId === id),
      );
    this.feed.prune(keep);
  }

  announceEvent(e) {
    const tok = this.feed.tokens.get(e.tokenId);
    if (e.type === "launch" && tok?.dev && tok.dev.wallet !== "you") {
      const d = this.devSeen.get(tok.dev.wallet) ?? {
        wallet: tok.dev.wallet,
        funder: tok.dev.funder,
        history: tok.dev.history,
        coins: [],
      };
      d.coins.push(tok.symbol);
      if (d.coins.length > 6) d.coins.shift();
      this.devSeen.set(tok.dev.wallet, d);
      if (this.devBlacklist.has(tok.dev.wallet))
        this.say(
          `🚫 Blacklisted dev ${tok.dev.wallet} launched ${tok.symbol}; hidden and never auto-traded.`,
          "risk",
        );
    }
    if (e.type === "news") {
      this.news.push(e);
      if (this.news.length > 120) this.news.splice(0, this.news.length - 120);
      this.say(
        `📰 ${e.impact > 0 ? "Bullish" : "Bearish"} newsbreak (${e.narrative}): ${e.headline}`,
        "news",
      );
      return;
    }
    switch (e.type) {
      case "launch": {
        if (!tok) return;
        const r = this.scout(tok);
        this.say(
          `New pair ${tok.symbol} · ${fmtUsd(tok.mcapUsd)} mcap · risk ${r.grade}${r.flags.length ? ` (${r.flags.slice(0, 2).join(", ")})` : ""}`,
          "scout",
          `launch:${e.tokenId}`,
        );
        // Narrative Watch: call out new coins in the top 3 narratives
        const n = narrativeOf(tok);
        const rank =
          (this.pakwone?.narratives ?? []).findIndex((x) => x.name === n) + 1;
        if (rank >= 1 && rank <= 3)
          this.say(
            `Narrative Watch: new ${n} coin ${tok.symbol} (narrative #${rank}) · risk ${r.grade}`,
            "watch",
            `nw:${e.tokenId}`,
          );
        break;
      }
      case "migrate":
        (this.migTimes ??= []).push(e.t);
        if (this.migTimes.length > 200) this.migTimes.shift();
        this.say(
          `${e.symbol} migrated to full DEX liquidity.`,
          "migrate",
          `migrate:${e.tokenId}`,
        );
        break;
      case "rug":
        (this.rugTimes ??= []).push(e.t);
        if (this.rugTimes.length > 400) this.rugTimes.shift();
        this.say(
          `${e.symbol} RUGGED — liquidity pulled.`,
          "risk",
          `rug:${e.tokenId}`,
        );
        break;
      case "smartBuy":
        this.say(
          `Tracker: ${e.wallet} bought ${e.symbol} for ${fmtUsd(e.usd)}.`,
          "tracker",
        );
        break;
      case "feedError":
        this.say(`Feed error: ${e.message}`, "risk", `feedErr:${e.message}`);
        break;
      default:
    }
  }

  /** The strategy folder with each live strategy's current state and record. */
  folderView() {
    const stats = Object.fromEntries(
      this.jev
        .stats(this.broker.closed.filter((c) => c.managed))
        .map((x) => [x.id, x]),
    );
    return FOLDER.map((f) => ({
      ...f,
      state:
        f.status === "live"
          ? (stats[f.id]?.state ?? "OFF")
          : f.status.toUpperCase(),
      trades: stats[f.id]?.n ?? 0,
      winRate: stats[f.id] ? Math.round(stats[f.id].winRate) : 0,
      pnlSol: stats[f.id] ? round(stats[f.id].pnlSol, 4) : 0,
    }));
  }

  /** Mark, fire orders and run exits for the account in this.broker. */
  manageAccount(tokens, events, now) {
    this.broker.mark(tokens, now);
    for (const r of this.broker.processOrders(tokens, events, now))
      this.announceFill(r.result, r.order);

    for (const pos of [...this.broker.positions.values()]) {
      const tok = tokens.get(pos.tokenId);
      if (!tok) continue;
      if (pos.dev) continue; // your dev bag: you decide when to sell it
      // Hard Stop always applies; a strategy with its own plan manages the rest.
      const hard = this.erp.exitFor(pos, tok, now, pos.managed && !pos.plan);
      let exit = hard
        ? { reason: hard.startsWith("ERP") ? hard : `ERP ${hard}`, fraction: 1 }
        : pos.plan
          ? this.planExit(pos, tok, now)
          : null;
      // Memecoin Skill: take initials — at +100% sell half once, the rest rides free
      if (
        !exit &&
        pos.managed &&
        this.jev.skill.initials &&
        !pos.initialsTaken &&
        pos.pnlPct >= 100
      ) {
        pos.initialsTaken = true;
        this.jev.skillCounts.initials++;
        exit = {
          reason: "Skill: take initials at 2x (half off)",
          fraction: 0.5,
        };
      }
      if (!exit) continue;
      const voters = pos.voters;
      const res = this.broker.sell({
        token: tok,
        now,
        fraction: exit.fraction,
        reason: exit.reason,
      });
      this.announceFill(res);
      if (
        res.ok &&
        pos.strategyId === "hummingbird" &&
        !this.broker.positions.has(pos.tokenId)
      ) {
        const all = this.broker.closed.filter(
          (c) =>
            c.tokenId === pos.tokenId &&
            c.strategyId === "hummingbird" &&
            c.entryT === pos.entryT,
        );
        this.jev.noteHummingbirdClose(
          voters,
          all.reduce((a, c) => a + c.pnlSol, 0) > 0,
        );
      }
    }
  }

  afterCloses() {
    const n = this.broker.closed.length;
    if (n === this.lastCloseCount) return;
    this.lastCloseCount = n;
    this.erp.learn(this.broker.closed, this.strategyNames());
    this.jev.maybeOptimize(this.broker.closed.filter((c) => c.managed));
  }

  // ---- JEV odds: a % on every coin ----------------------------------------------------

  scoreOf(tokenId) {
    const all = this.pakwone?.picks?.all ?? this.pakwone?.picks ?? [];
    return all.find((p) => p.id === tokenId)?.score ?? null;
  }

  /**
   * JEV's odds for a coin, 0–100%.
   * Not held: the chance a buy now ends in profit. A prior from the PAKWONE score
   * (doors, narrative, market, risk, liquidity, momentum), corrected by what JEV's own
   * closed auto trades won at that score, then nudged by the market's mood.
   * Held: the chance it's time to sell, from how far the trade has run against the
   * learned win peak (Trade ERP) and whether its path looks like a loser.
   */
  jevOdds(tok) {
    const now = this.now();
    const pos = this.broker.positions.get(tok.id);
    if (pos) {
      const peak = this.erp.sig?.peak ?? { sec: 60, pct: 20 };
      const held = now - pos.entryT;
      let p =
        0.15 +
        0.4 * Math.min(1.2, held / Math.max(5, peak.sec)) +
        0.35 *
          Math.max(-0.5, Math.min(1.2, pos.pnlPct / Math.max(1, peak.pct)));
      if (pos.erp === "LOSER-LIKE") p += 0.2;
      if (tok.rugged) p = 0.98;
      p = Math.max(0.03, Math.min(0.97, p));
      return { jevPct: Math.round(p * 100), jevSide: "sell" };
    }
    const score = this.scoreOf(tok.id);
    if (score == null) return { jevPct: null, jevSide: "buy" };
    const prior = 1 / (1 + Math.exp(-(score - 55) / 12));
    // what JEV's closed auto trades won at a similar score
    const near = this.broker.closed.filter(
      (c) =>
        c.managed &&
        c.entryScore != null &&
        Math.abs(c.entryScore - score) <= 10,
    );
    const wins = near.filter((c) => c.pnlSol > 0).length;
    let p = (wins + 4 * prior) / (near.length + 4);
    p +=
      this.sentiment?.mood === "greed"
        ? 0.04
        : this.sentiment?.mood === "fear"
          ? -0.04
          : 0;
    p = Math.max(0.03, Math.min(0.95, p));
    return { jevPct: Math.round(p * 100), jevSide: "buy" };
  }

  // ---- Narrative Watch --------------------------------------------------------------

  // ---- Developer: design and launch your own memecoin (simulated) --------------------

  /** Pre-flight checklist and quality score for a coin you plan to launch. */
  devCheck(p = {}) {
    const sym = String(p.symbol ?? "").toUpperCase();
    const narratives = this.pakwone?.narratives ?? [];
    const narr = p.narrative && p.narrative !== "Auto" ? p.narrative : null;
    const rank = narr ? narratives.findIndex((n) => n.name === narr) + 1 : 0;
    const devBuy = Number(p.devBuySol) || 0;
    const devPct = ((devBuy * this.cfg.solUsd) / 5500) * 100; // share of a ~$5.5K launch curve
    const taken = [...this.feed.tokens.values()].some(
      (t) => t.symbol === sym && t.stage !== "dead",
    );
    const items = [
      [
        "Symbol is 2–10 letters/numbers",
        /^[A-Z0-9]{2,10}$/.test(sym),
        0,
        "required",
      ],
      [
        "Symbol not already trading",
        sym && !taken,
        0.1,
        taken ? `${sym} is already live` : "unique",
      ],
      ["Name given", String(p.name ?? "").trim().length >= 2, 0, "required"],
      [
        "X (Twitter) account",
        Boolean(p.x),
        0.15,
        "coins without socials get flagged",
      ],
      ["Telegram group", Boolean(p.telegram), 0.1, "community channel"],
      ["Website", Boolean(p.website), 0.1, "basic legitimacy signal"],
      [
        "Clear description (40+ characters)",
        String(p.description ?? "").trim().length >= 40,
        0.1,
        "what the coin is about",
      ],
      [
        "Narrative in today's top 3",
        rank >= 1 && rank <= 3,
        0.2,
        rank
          ? `#${rank} narrative right now`
          : narr
            ? "not in the top 3 now"
            : "pick a narrative",
      ],
      [
        "Dev buy at or under 3% of supply",
        devPct <= 3,
        0.15,
        `dev buy ≈ ${devPct.toFixed(1)}% of the curve`,
      ],
      [
        "Dev buy shown openly (no bundles or hidden wallets)",
        true,
        0.1,
        "this platform never bundles or hides dev wallets",
      ],
    ];
    const required = items.filter(([, , w]) => w === 0).every(([, ok]) => ok);
    const quality =
      Math.round(items.reduce((a, [, ok, w]) => a + (ok ? w : 0), 0) * 100) /
      100;
    const mock = {
      rugged: false,
      devSold: false,
      liquidityUsd: 1400,
      top10Pct: 22,
      devPct,
      sniperPct: 5,
      bundlePct: 0,
      insiderPct: 0,
      socials: {
        x: Boolean(p.x),
        telegram: Boolean(p.telegram),
        website: Boolean(p.website),
      },
      createdAt: this.now() - 120,
    };
    const grade = scoreToken(mock, this.now()).grade;
    return {
      ok: required,
      quality,
      grade,
      devPct: Math.round(devPct * 10) / 10,
      items: items.map(([name, ok, w, note]) => ({
        name,
        ok: Boolean(ok),
        weight: w,
        note,
      })),
      narratives: ["Auto", ...NARRATIVES.map(([n]) => n)],
    };
  }

  /** Launch your coin into the simulated market (paper only). */
  launchCoin(p = {}) {
    if (!this.feed.launchCustom)
      return {
        ok: false,
        error: "launching is only available on the simulated market",
      };
    const chk = this.devCheck(p);
    if (!chk.ok)
      return {
        ok: false,
        error: "finish the required checklist items first",
        check: chk,
      };
    const devBuy = Math.max(0, Math.min(5, Number(p.devBuySol) || 0));
    if (devBuy + 0.01 > this.broker.cash)
      return { ok: false, error: "not enough paper SOL for the dev buy" };
    const sym = String(p.symbol).toUpperCase();
    const tok = this.feed.launchCustom({
      symbol: sym,
      name: String(p.name).trim().slice(0, 32),
      description: String(p.description ?? "")
        .trim()
        .slice(0, 280),
      socials: {
        x: Boolean(p.x),
        telegram: Boolean(p.telegram),
        website: Boolean(p.website),
      },
      quality: chk.quality,
      narrative: p.narrative && p.narrative !== "Auto" ? p.narrative : null,
    });
    const coin = {
      id: tok.id,
      symbol: sym,
      launchedAt: this.now(),
      devBuySol: devBuy,
      quality: chk.quality,
      milestones: new Set(),
    };
    this.devCoins.push(coin);
    if (devBuy > 0) {
      const res = this.broker.buy({
        token: tok,
        amountSol: devBuy,
        slippagePct: 100,
        now: this.now(),
        strategy: "Dev buy",
        reason: "dev buy at launch",
      });
      if (res.ok) {
        res.position.managed = false;
        res.position.dev = true;
        tok.devPct = Math.round((res.position.qty / 1e9) * 1000) / 10;
      }
      this.announceFill(res, null, `Dev buy ${sym}`);
    }
    this.watchlist.add(tok.id);
    this.say(
      `🚀 You launched ${sym} (${tok.name}) on the bonding curve · launch quality ${Math.round(chk.quality * 100)}% · paper only.`,
      "eugenius",
    );
    this.pushFx({
      kind: "dev",
      symbol: sym,
      text: `launched on the bonding curve`,
      milestone: "launch",
    });
    return { ok: true, tokenId: tok.id, symbol: sym };
  }

  devMilestones(now) {
    for (const c of this.devCoins) {
      const tok = this.feed.tokens.get(c.id);
      if (!tok) continue;
      const hit = (key, text) => {
        if (c.milestones.has(key)) return;
        c.milestones.add(key);
        this.say(`Your coin ${c.symbol}: ${text}`, "eugenius");
        this.pushFx({ kind: "dev", symbol: c.symbol, text, milestone: key });
      };
      for (const pc of [25, 50, 75])
        if (tok.curvePct >= pc && tok.stage !== "migrated")
          hit(`curve${pc}`, `bonding curve ${pc}% full`);
      if (tok.stage === "migrated")
        hit("migrated", "migrated to full DEX liquidity");
      if (tok.holders >= 100) hit("holders100", "100 holders");
      const first = tok.history[0]?.price ?? tok.priceUsd;
      if (tok.priceUsd >= first * 2)
        hit("x2", "market cap doubled since launch");
      if (tok.priceUsd >= first * 10) hit("x10", "10x since launch");
      if (tok.stage === "dead") hit("dead", "trading has died down");
    }
  }

  // ---- trench checks: hide, blacklist, revenge-trade guard --------------------------

  isBlocked(tok) {
    return (
      this.hiddenCoins.has(tok.id) ||
      (tok.dev && this.devBlacklist.has(tok.dev.wallet))
    );
  }

  /** Tokens JEV may trade: everything except hidden coins and blacklisted devs. */
  tradeable(tokens) {
    if (!this.hiddenCoins.size && !this.devBlacklist.size) return tokens;
    return new Map([...tokens].filter(([, t]) => !this.isBlocked(t)));
  }

  hideCoin({ tokenId, on = true }) {
    const tok = this.feed.tokens.get(tokenId);
    if (on) this.hiddenCoins.set(tokenId, tok?.symbol ?? tokenId);
    else this.hiddenCoins.delete(tokenId);
    return { ok: true, hidden: on };
  }

  blacklistDev({ wallet, on = true, symbol }) {
    if (!wallet || wallet === "you")
      return { ok: false, error: "No dev wallet to blacklist." };
    if (on) {
      this.devBlacklist.set(
        wallet,
        symbol ? `blacklisted from ${symbol}` : "blacklisted",
      );
      this.say(
        `🚫 Dev ${wallet} blacklisted: every coin it launches is hidden and never auto-traded.`,
        "risk",
      );
    } else this.devBlacklist.delete(wallet);
    return { ok: true, blacklisted: on };
  }

  setGuard({ on }) {
    this.guard.on = Boolean(on);
    if (!on) {
      this.guard.until = 0;
      this.guard.sizeLeft = 0;
    }
    return { ok: true, on: this.guard.on };
  }

  /** Three auto losses in a row (within 10 minutes) trip the revenge-trade guard. */
  guardCheck(now) {
    const g = this.guard;
    if (!g.on) return;
    const auto = this.broker.closed.filter((c) => c.managed);
    const last = auto.slice(-g.losses);
    if (last.length < g.losses || auto.length - 1 <= g.lastTrip) return;
    if (last.every((c) => c.pnlSol < 0) && last[0].exitT >= now - 600) {
      g.lastTrip = auto.length - 1;
      g.until = now + g.pauseSec;
      g.sizeLeft = g.halfTrades;
      g.trips++;
      this.say(
        `🧯 Revenge-trade guard: ${g.losses} losses in a row. JEV pauses new trades for ${g.pauseSec / 60} minutes, then trades half size for ${g.halfTrades} trades. Exits keep running.`,
        "risk",
      );
    }
  }

  /** Trench Checks tab. */
  checksView() {
    const now = this.now();
    const live = [...this.feed.tokens.values()]
      .filter((t) => !t.rugged && t.stage !== "dead" && !this.isBlocked(t))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 40)
      .map((t) => {
        const risk = this.scout(t);
        const h = t.dev?.history;
        return {
          id: t.id,
          symbol: t.symbol,
          stage: t.stage,
          ageSec: now - t.createdAt,
          launchpad: t.launchpad ?? "—",
          dev: t.dev?.wallet ?? null,
          funder: t.dev?.funder ?? null,
          devLaunches: h?.launches ?? null,
          devMigratedPct: h?.launches
            ? round((100 * h.migrated) / h.launches, 1)
            : null,
          devRugs: h?.rugged ?? null,
          sameFunderPct: t.sameFunderPct ?? null,
          topHolderPct: t.topHolderPct ?? null,
          feesPaidSol: t.feesPaidSol ?? null,
          feeRatioPct:
            t.feesPaidSol != null && t.mcapUsd
              ? round((t.feesPaidSol * 150 * 100) / t.mcapUsd, 2)
              : null,
          priorDeploys: t.priorDeploys ?? null,
          fromHighPct: t.athUsd
            ? round((t.priceUsd / t.athUsd - 1) * 100, 1)
            : null,
          earlySoldPct: t.earlySoldPct ?? null,
          mcapUsd: t.mcapUsd,
          grade: risk.grade,
          checks: trenchChecks(t, now).filter((c) => c.flag),
          held: this.broker.positions.has(t.id),
        };
      });
    const funders = {};
    for (const d of this.devSeen.values())
      (funders[d.funder] ??= new Set()).add(d.wallet);
    const devs = [...this.devSeen.values()].map((d) => ({
      wallet: d.wallet,
      funder: d.funder,
      launches: d.history.launches,
      migrated: d.history.migrated,
      rugged: d.history.rugged,
      migratedPct: d.history.launches
        ? round((100 * d.history.migrated) / d.history.launches, 1)
        : 0,
      coins: d.coins.slice().reverse(),
      sharedFunder: funders[d.funder].size,
      blacklisted: this.devBlacklist.has(d.wallet),
    }));
    const g = this.guard;
    const auto = this.broker.closed.filter((c) => c.managed);
    let streak = 0;
    for (let i = auto.length - 1; i >= 0 && auto[i].pnlSol < 0; i--) streak++;
    return {
      rules: { feeRatioMinPct: FEE_RATIO_MIN * 100 },
      coins: live,
      worstDevs: devs
        .slice()
        .sort((a, b) => b.rugged - a.rugged || a.migratedPct - b.migratedPct)
        .slice(0, 8),
      bestDevs: devs
        .filter((d) => d.launches >= 3)
        .sort((a, b) => b.migratedPct - a.migratedPct)
        .slice(0, 8),
      hidden: [...this.hiddenCoins].map(([id, symbol]) => ({ id, symbol })),
      blacklist: [...this.devBlacklist].map(([wallet, note]) => ({
        wallet,
        note,
      })),
      guard: {
        on: g.on,
        pausedFor: g.on ? Math.max(0, g.until - now) : 0,
        halfSizeLeft: g.on ? g.sizeLeft : 0,
        trips: g.trips,
        lossStreak: streak,
        rule: `${g.losses} auto losses in a row → pause ${g.pauseSec / 60} min, then half size for ${g.halfTrades} trades`,
      },
      external: [
        "X account history (bio and name changes)",
        "fake replies and bot engagement",
        "website domain age",
        "holder bubble map",
      ],
    };
  }

  /** Turn LT mode on or off (JEV trades only LT picks while it is on). */
  setLtMode(on) {
    return this.jev.setLtMode(on ?? !this.jev.only?.has("lt"));
  }

  /** Focus mode: JEV trades only New Pairs Fast Consensus. */
  setFocus(on) {
    on ??= !this.jev.only?.has("npfast");
    return this.jev.setOnly(on ? ["npfast"] : null, "New Pairs focus");
  }

  /** Active mode: JEV trades only the Active Coin Detector. */
  setActiveMode(on) {
    on ??= !this.jev.only?.has("active");
    return this.jev.setOnly(on ? ["active"] : null, "Active Coin");
  }

  /** Use detector settings (e.g. the Sim Lab's best variant) on the paper desk. */
  applyActive(params = {}) {
    const allowed = Object.keys(this.jev.activeParams);
    const next = { ...this.jev.activeParams };
    for (const k of allowed)
      if (Number.isFinite(Number(params[k]))) next[k] = Number(params[k]);
    this.jev.activeParams = next;
    this.say(
      `JEV: Active Coin Detector now uses ${params.label ?? "new"} settings (burst ${next.minBurst}x, ${next.minTrades}+ trades, ${Math.round(next.minBuyShare * 100)}% buys, max chase ${next.maxChase}%).`,
      "jev",
    );
    return { ok: true, params: next };
  }

  /** LT tab: ranking, newsbreaks, LT auto P&L and the launch plan. */
  ltView() {
    const now = this.now();
    const auto = this.broker.closed.filter(
      (c) => c.managed && c.strategyId === "lt",
    );
    const wins = auto.filter((c) => c.pnlSol > 0).length;
    const taken = new Set([...this.feed.tokens.values()].map((t) => t.symbol));
    const top = this.lt.slice(0, 15).map((r) => {
      const tok = this.feed.tokens.get(r.id);
      return {
        ...r,
        ...(tok ? this.jevOdds(tok) : {}),
        held: this.broker.positions.has(r.id),
        watched: this.watchlist.has(r.id),
      };
    });
    const recent = this.news.filter((n) => now - n.t <= 300);
    return {
      mode: Boolean(this.jev.only?.has("lt")),
      state: this.jev.blocked.has("lt")
        ? "BLOCKED"
        : this.jev.armed.has("lt")
          ? "ARMED"
          : "OFF",
      weights: LT_WEIGHTS,
      entry: LT_ENTRY,
      newsLive: this.feed.kind === "sim",
      mood: { score: this.sentiment.score, label: this.sentiment.label },
      newsCount: {
        total: recent.length,
        bull: recent.filter((n) => n.impact > 0).length,
      },
      top,
      pick:
        top.find(
          (r) =>
            r.score >= LT_ENTRY.minScore &&
            (r.grade === "LOW" || r.grade === "MED"),
        ) ?? null,
      news: this.news.slice(-25).reverse(),
      open: [...this.broker.positions.values()]
        .filter((p) => p.managed && p.strategyId === "lt")
        .map((p) => ({
          symbol: p.symbol,
          pnlPct: round(p.pnlPct, 2),
          valueSol: round(p.valueSol, 4),
        })),
      pnl: {
        trades: auto.length,
        winRate: auto.length ? round((wins / auto.length) * 100, 1) : 0,
        pnlSol: round(
          auto.reduce((a, c) => a + c.pnlSol, 0),
          4,
        ),
        last: auto
          .slice(-8)
          .reverse()
          .map((c) => ({
            symbol: c.symbol,
            pnlPct: c.pnlPct,
            pnlSol: round(c.pnlSol, 4),
            reason: c.reason,
          })),
      },
      fromStalk: [...this.stalk.ltPins.entries()]
        .map(([id, p]) => {
          const i = this.lt.findIndex((r) => r.id === id);
          return {
            id,
            symbol: p.symbol,
            why: p.why,
            ageSec: now - p.t,
            rank: i >= 0 ? i + 1 : null,
            score: i >= 0 ? this.lt[i].score : null,
            live: this.feed.tokens.has(id),
          };
        })
        .reverse(),
      launch: ltLaunchPlan({
        rows: this.lt,
        narratives: this.pakwone?.narratives ?? [],
        news: this.news,
        sentiment: this.sentiment,
        now,
        taken,
      }),
    };
  }

  /**
   * Paper P&L of every auto-trading signal on the active account: one row per closed
   * auto trade (newest first, with running total), open auto positions with
   * unrealised P&L, totals, and a per-signal breakdown.
   */
  autoPnlView() {
    const b = this.broker;
    const auto = b.closed.filter((c) => c.managed);
    let cum = 0;
    const rows = auto.map((c) => {
      cum += c.pnlSol;
      const sizeSol = c.pnlPct ? Math.abs(c.pnlSol / (c.pnlPct / 100)) : 0;
      return {
        t: c.exitT,
        symbol: c.symbol,
        signal: c.strategy,
        signalId: c.strategyId,
        reason: c.reason,
        holdSec: c.holdSec,
        entryPrice: c.entryPrice,
        exitPrice: c.exitPrice,
        sizeSol: round(sizeSol, 4),
        pnlSol: round(c.pnlSol, 5),
        pnlPct: c.pnlPct,
        cumSol: round(cum, 5),
      };
    });
    const open = [...b.positions.values()]
      .filter((p) => p.managed)
      .map((p) => ({
        symbol: p.symbol,
        signal: p.strategy,
        sizeSol: round(p.costSol, 4),
        valueSol: round(p.valueSol, 4),
        pnlSol: round(p.valueSol - p.costSol, 5),
        pnlPct: round(p.pnlPct, 2),
      }));
    const wins = auto.filter((c) => c.pnlSol > 0);
    const losses = auto.filter((c) => c.pnlSol <= 0);
    const sum = (a) => a.reduce((x, c) => x + c.pnlSol, 0);
    const realized = sum(auto);
    const unrealized = open.reduce((x, p) => x + p.pnlSol, 0);
    const bySignal = {};
    for (const c of auto) {
      const k = c.strategy ?? "?";
      const s = (bySignal[k] ??= {
        signal: k,
        n: 0,
        wins: 0,
        pnlSol: 0,
        best: -Infinity,
        worst: Infinity,
      });
      s.n++;
      if (c.pnlSol > 0) s.wins++;
      s.pnlSol += c.pnlSol;
      s.best = Math.max(s.best, c.pnlPct);
      s.worst = Math.min(s.worst, c.pnlPct);
    }
    return {
      account: b.name,
      totals: {
        trades: auto.length,
        wins: wins.length,
        winRate: auto.length ? round((wins.length / auto.length) * 100, 1) : 0,
        realizedSol: round(realized, 4),
        unrealizedSol: round(unrealized, 4),
        totalSol: round(realized + unrealized, 4),
        avgWinSol: wins.length ? round(sum(wins) / wins.length, 5) : 0,
        avgLossSol: losses.length ? round(sum(losses) / losses.length, 5) : 0,
        profitFactor:
          sum(losses) < 0 ? round(sum(wins) / -sum(losses), 2) : null,
        manualSol: round(sum(b.closed.filter((c) => !c.managed)), 4),
      },
      bySignal: Object.values(bySignal)
        .map((s) => ({
          ...s,
          pnlSol: round(s.pnlSol, 4),
          winRate: round((s.wins / s.n) * 100, 1),
        }))
        .sort((a, z) => z.pnlSol - a.pnlSol),
      open,
      rows: rows.slice(-60).reverse(),
    };
  }

  devView() {
    const now = this.now();
    return this.devCoins.map((c) => {
      const tok = this.feed.tokens.get(c.id);
      const pos = this.broker.positions.get(c.id);
      return {
        id: c.id,
        symbol: c.symbol,
        name: tok?.name ?? c.symbol,
        launchedAt: c.launchedAt,
        ageSec: now - c.launchedAt,
        quality: c.quality,
        stage: tok?.stage ?? "gone",
        curvePct: tok?.curvePct ?? 0,
        mcapUsd: tok?.mcapUsd ?? 0,
        liquidityUsd: tok?.liquidityUsd ?? 0,
        holders: tok?.holders ?? 0,
        buys5m: tok?.buys5m ?? 0,
        sells5m: tok?.sells5m ?? 0,
        volume5mUsd: tok?.volume5mUsd ?? 0,
        change1m: tok ? round(changePct(tok, now, 60), 1) : 0,
        sinceLaunch:
          tok && tok.history[0]
            ? round((tok.priceUsd / tok.history[0].price - 1) * 100, 1)
            : 0,
        devPct: tok?.devPct ?? 0,
        devSold: Boolean(tok?.devSold),
        grade: tok ? this.scout(tok).grade : "—",
        smart: tok ? new Set(tok.smartBuys.map((b) => b.wallet)).size : 0,
        bag: pos
          ? {
              valueSol: round(pos.valueSol, 4),
              pnlPct: round(pos.pnlPct, 1),
              costSol: round(pos.costSol, 4),
            }
          : null,
        milestones: [...c.milestones],
      };
    });
  }

  /** Sell your dev bag (all or part). Meme Scout flags the coin "dev sold" afterwards. */
  devSell(tokenId, fraction = 1) {
    const tok = this.feed.tokens.get(tokenId);
    const res = this.sell(tokenId, fraction);
    if (res.ok && tok) tok.devSold = true;
    return res;
  }

  labAction(a) {
    if (a.op === "generate")
      return this.lab.generate(
        this.now(),
        this.pakwone?.narratives ?? [],
        this.sentiment,
        true,
      ).length;
    if (a.op === "promote") return this.lab.promote(a.id);
    if (a.op === "retire") return this.lab.retire(a.id);
    return null;
  }

  toggleWatch(tokenId) {
    if (this.watchlist.has(tokenId)) this.watchlist.delete(tokenId);
    else if (this.feed.tokens.has(tokenId)) this.watchlist.add(tokenId);
    return this.watchlist.has(tokenId);
  }

  /**
   * New coins (under 10 minutes old) in the strongest narratives, newest first, each
   * with a 2-minute sparkline and its PAKWONE score; plus the user's starred coins.
   */
  watchView(now) {
    const pk = this.pakwone;
    if (!pk) return null;
    const top = pk.narratives
      .slice(0, 3)
      .map((n, i) => ({ ...n, rank: i + 1 }));
    const topNames = new Set(top.map((n) => n.name));
    const scored = new Map((pk.picks.all ?? pk.picks).map((p) => [p.id, p]));
    const card = (t) => {
      const p = scored.get(t.id);
      const r = this.scout(t);
      const spark = [];
      for (let sec = 120; sec >= 0; sec -= 5) {
        let v = null;
        for (const h of t.history) {
          if (h.t <= now - sec) v = h.price;
          else break;
        }
        if (v != null) spark.push(v);
      }
      return {
        id: t.id,
        symbol: t.symbol,
        narrative: narrativeOf(t),
        stage: t.stage,
        ageSec: now - t.createdAt,
        mcapUsd: t.mcapUsd,
        liquidityUsd: t.liquidityUsd,
        curvePct: t.curvePct,
        change1m: round(changePct(t, now, 60), 1),
        grade: r.grade,
        flags: r.flags.slice(0, 2),
        coinDoor: p?.coinDoor ?? "—",
        narrativeDoor: p?.narrativeDoor ?? "—",
        score: p?.score ?? null,
        rank: p?.rank ?? null,
        smart: new Set(
          t.smartBuys.filter((b) => b.t >= now - 300).map((b) => b.wallet),
        ).size,
        held: this.broker.positions.has(t.id),
        watched: this.watchlist.has(t.id),
        ...this.jevOdds(t),
        dead: t.stage === "dead" || t.rugged,
        spark,
      };
    };
    const fresh = [...this.feed.tokens.values()]
      .filter(
        (t) =>
          !t.rugged &&
          t.stage !== "dead" &&
          now - t.createdAt <= 600 &&
          topNames.has(narrativeOf(t)),
      )
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 18)
      .map(card);
    for (const id of [...this.watchlist])
      if (!this.feed.tokens.has(id)) this.watchlist.delete(id);
    const watched = [...this.watchlist].map((id) =>
      card(this.feed.tokens.get(id)),
    );
    return { top, fresh, watched };
  }

  // ---- predictive timeline -------------------------------------------------------

  /**
   * When to buy and when to cash out, projected from the learned ERP curves:
   * - open positions: the winner curve's peak is the expected best exit; the ERP Stop,
   *   Hard Stop and Time Exit are the deadlines.
   * - top PAKWONE picks not held: the Fast Entry trigger price, then the same projection
   *   from that entry.
   * A projection, not a forecast guarantee.
   */
  predictView(now) {
    const sig = this.erp.sig;
    const c = this.cfg.erp;
    const step = sig?.step ?? 5;
    const peak = sig?.peak ?? {
      sec: c.checkpoints[2],
      pct: this.erp.winnerAt(c.checkpoints[2]),
    };
    const curve = (arr, fn) =>
      arr && arr.length > 1 ? arr : c.checkpoints.map((x) => fn(x));
    const win = sig?.win?.length > 1 ? sig.win : null;
    const loss = sig?.loss?.length > 1 ? sig.loss : null;
    const positions = [...this.broker.positions.values()].map((p) => {
      const held = now - p.entryT;
      const w =
        p.erp === "WINNER-LIKE" ? 0.7 : p.erp === "LOSER-LIKE" ? 0.3 : 0.5;
      return {
        tokenId: p.tokenId,
        symbol: p.symbol,
        strategy: p.strategy,
        entryT: p.entryT,
        entryPrice: p.entryPrice,
        held,
        erp: p.erp,
        winWeight: w,
        cashOutT: p.entryT + Math.max(peak.sec, held),
        cashOutPrice: p.entryPrice * (1 + peak.pct / 100),
        pastPeak: held > peak.sec,
        stopPrice: p.entryPrice * (1 + c.erpStop.pnlPct / 100),
        hardStopPrice: p.entryPrice * (1 + c.hardStopPct / 100),
        timeExitT: p.entryT + c.peakExit.maxHoldSec,
        plan: p.plan
          ? {
              stop: p.plan.stop,
              target: p.plan.target ?? p.plan.tp2,
              tp1: p.plan.tp1,
            }
          : null,
      };
    });
    const need15 = this.erp.fastEntryMinPct();
    const picks = (this.pakwone?.picks ?? [])
      .filter((p) => !this.broker.positions.has(p.id))
      .slice(0, 5)
      .map((p) => {
        const tok = this.feed.tokens.get(p.id);
        const buyAt = (tok?.priceUsd ?? 0) * (1 + need15 / 100);
        return {
          tokenId: p.id,
          symbol: p.symbol,
          rank: p.rank,
          score: p.score,
          doorsAligned: p.coinDoor === "GR" && p.narrativeDoor === "G",
          buyAt,
          buyBy: now + 15,
          needPct: Math.round(need15 * 10) / 10,
          cashOutT: now + 15 + peak.sec,
          cashOutPrice: buyAt * (1 + peak.pct / 100),
          stopPrice: buyAt * (1 + c.erpStop.pnlPct / 100),
        };
      });
    return {
      step,
      peak,
      learning: !sig || !win,
      win: win ?? curve(null, (x) => this.erp.winnerAt(x)),
      loss: loss ?? curve(null, (x) => this.erp.loserAt(x)),
      curveStep: win ? step : null,
      checkpoints: c.checkpoints,
      erpStopPct: c.erpStop.pnlPct,
      maxHoldSec: c.peakExit.maxHoldSec,
      need15: Math.round(need15 * 10) / 10,
      positions,
      picks,
    };
  }

  // ---- paper accounts ---------------------------------------------------------

  /** Open a new paper account and make it the active one. */
  newAccount({ name, startSol } = {}) {
    const clean =
      String(name ?? "")
        .trim()
        .slice(0, 32) || `Paper ${this.accounts.length + 1}`;
    if (this.accounts.some((a) => a.name === clean))
      return { ok: false, error: `an account named "${clean}" already exists` };
    const sol = Number(startSol);
    if (!(sol > 0 && sol <= 100000))
      return {
        ok: false,
        error: "starting balance must be between 0 and 100,000 SOL",
      };
    const b = new PaperBroker({
      ...this.cfg.paper,
      startSol: sol,
      solUsd: this.cfg.solUsd,
      name: clean,
      createdAt: this.now(),
    });
    b.clock = () => this.now();
    b.log(this.now(), "OPEN ACCOUNT", {
      reason: `new paper account with ${sol} SOL`,
      amountSol: sol,
    });
    this.accounts.push(b);
    this.switchAccount(clean);
    return { ok: true, name: clean };
  }

  switchAccount(name) {
    const b = this.accounts.find((a) => a.name === name);
    if (!b) return { ok: false, error: "no such account" };
    this.broker = b;
    this.sessionStartEquity = b.equity();
    this.jev.halted = false;
    this.lastCloseCount = -1;
    this.afterCloses();
    this.say(
      `Paper account "${name}" active: ${b.equity().toFixed(3)} SOL.`,
      "eugenius",
    );
    return { ok: true, name };
  }

  accountsView() {
    return this.accounts.map((a) => ({
      name: a.name,
      active: a === this.broker,
      startSol: a.startSol,
      equitySol: round(a.equity(), 4),
      pnlSol: round(a.equity() - a.startSol, 4),
      trades: a.closed.length,
      winRate: a.closed.length
        ? Math.round(
            (a.closed.filter((c) => c.pnlSol > 0).length / a.closed.length) *
              100,
          )
        : 0,
      open: a.positions.size,
      entries: a.journal.length,
      createdAt: a.createdAt,
    }));
  }

  /** The active account's journal as CSV (every paper action, oldest first). */
  journalCsv(name = this.broker.name) {
    const b = this.accounts.find((a) => a.name === name) ?? this.broker;
    const cols = [
      "n",
      "t",
      "type",
      "symbol",
      "tokenId",
      "strategy",
      "reason",
      "amountSol",
      "qty",
      "price",
      "feeSol",
      "impactPct",
      "pnlSol",
      "pnlPct",
      "orderId",
      "cashSol",
    ];
    const cell = (v) => {
      if (v == null) return "";
      const x = String(v);
      return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
    };
    return [
      cols.join(","),
      ...b.journal.map((r) => cols.map((c) => cell(r[c])).join(",")),
    ].join("\n");
  }

  // ---- Trade ERP panel ------------------------------------------------------

  strategyNames() {
    return Object.fromEntries(ALL_STRATEGIES.map((s) => [s.id, s.name]));
  }

  erpRule(rule) {
    const on = this.erp.toggle(rule);
    this.say(`Trade ERP: ${rule} ${on ? "ON" : "OFF"}.`, "jev");
    return on;
  }

  /** Arm the strategy whose path looks most like the winners (JEV best pick). */
  armBest() {
    const best = this.erp.sig?.best;
    if (!best) return null;
    this.jev.blocked.delete(best.id);
    this.jev.armed.add(best.id);
    this.say(
      `JEV armed its best pick: ${best.name} (r ${best.r}, ${best.winRate}% win, ${best.trades} trades).`,
      "jev",
    );
    return best.id;
  }

  erpView(now) {
    const sig = this.erp.sig;
    const step = sig?.step ?? 5;
    const race = [...this.broker.positions.values()]
      .filter((p) => p.path.length)
      .map((p) => {
        const sec = now - p.entryT;
        const pts = [];
        for (let t = 0; t <= sec; t += step) {
          let v = 0;
          for (const q of p.path) {
            if (q.sec <= t) v = q.pnlPct;
            else break;
          }
          pts.push(v);
        }
        return {
          tokenId: p.tokenId,
          symbol: p.symbol,
          strategy: p.strategy,
          sec,
          pnlPct: round(p.pnlPct, 2),
          erp: p.erp,
          winAt: round(this.erp.winnerAt(sec), 2),
          lossAt: round(this.erp.loserAt(sec), 2),
          path: pts,
        };
      })
      .sort((a, b) => b.pnlPct - b.winAt - (a.pnlPct - a.winAt));
    const closedAuto = this.broker.closed.filter((c) => c.managed);
    return {
      fired: this.erp.fired,
      rules: this.erp.rules,
      sig: sig && {
        ...sig,
        strategies: sig.strategies.map((x) => ({
          ...x,
          armed: this.jev.armed.has(x.id),
          gated: this.erp.gateBlocks(x.id),
        })),
      },
      race,
      timeline: [
        ...closedAuto.slice(-60).map((c) => ({
          symbol: c.symbol,
          strategy: c.strategy,
          strategyId: c.strategyId,
          entryT: c.entryT,
          exitT: c.exitT,
          holdSec: c.holdSec,
          pnlPct: c.pnlPct,
          reason: c.reason,
        })),
        ...[...this.broker.positions.values()]
          .filter((p) => p.managed)
          .map((p) => ({
            symbol: p.symbol,
            strategy: p.strategy,
            strategyId: p.strategyId,
            entryT: p.entryT,
            exitT: null,
            holdSec: now - p.entryT,
            pnlPct: round(p.pnlPct, 2),
            reason: "open",
          })),
      ],
      cfg: {
        peakExitPct: this.cfg.erp.peakExit.pnlPct,
        erpStopPct: this.cfg.erp.erpStop.pnlPct,
        earlyCutPct: this.cfg.erp.earlyCut.pnlPct,
        hardStopPct: this.cfg.erp.hardStopPct,
        maxHoldSec: this.cfg.erp.peakExit.maxHoldSec,
      },
    };
  }

  // ---- strategy trade plans (Ribbon R-multiples, Hummingbird swing stops) -----

  makePlan(plan, entry) {
    const at = (pct) => entry * (1 + pct / 100);
    if (plan.kind === "T")
      return {
        ...plan,
        entry,
        stop: at(plan.stopPct),
        armAt: at(plan.trailArmPct),
        high: entry,
        trailing: false,
      };
    if (plan.kind === "A")
      return {
        ...plan,
        entry,
        stop: at(plan.stopPct),
        target: at(plan.targetPct),
        beAt: at(plan.beAtPct),
        trailStart: at(plan.trailStartPct),
        atrAbs: (entry * plan.atrPct) / 100,
        high: entry,
        be: false,
        trailing: false,
      };
    if (plan.kind === "R")
      return {
        ...plan,
        stop: at(plan.stopPct),
        tp1: at(plan.tp1Pct),
        tp2: at(plan.tp2Pct),
        tp1Done: false,
      };
    return {
      ...plan,
      stop: at(plan.stopPct),
      target: at(plan.targetPct),
      beAt: at(plan.beAtPct),
      be: false,
    };
  }

  planExit(pos, tok, now) {
    const pl = pos.plan;
    const px = tok.priceUsd;
    const hold = now - pos.entryT;
    if (pl.kind === "T") {
      pl.high = Math.max(pl.high, px);
      if (!pl.trailing && px >= pl.armAt) pl.trailing = true;
      if (pl.trailing) {
        // lock a small win first, then follow the high: tighter early, looser on a runner
        const trail =
          pl.high >= pl.entry * (1 + pl.wideAfterPct / 100)
            ? pl.trailPct
            : pl.trailTightPct;
        pl.stop = Math.max(
          pl.stop,
          pl.entry * (1 + pl.lockPct / 100),
          pl.high * (1 - trail / 100),
        );
        pl.trailNow = trail;
      }
      if (px <= pl.stop)
        return {
          reason: pl.trailing
            ? `Trailing stop: ${pl.trailNow}% off the high (+${((pl.high / pl.entry - 1) * 100).toFixed(0)}% peak)`
            : `New-pair stop ${pl.stopPct}%`,
          fraction: 1,
        };
      if (hold >= pl.maxHoldSec)
        return { reason: "New-pair max hold", fraction: 1 };
      return null;
    }
    if (pl.kind === "A") {
      pl.high = Math.max(pl.high, px);
      if (px >= pl.target)
        return { reason: "ATR max: 3 ATR target hit, win banked", fraction: 1 };
      if (!pl.be && px >= pl.beAt) {
        pl.be = true;
        pl.stop = Math.max(pl.stop, pl.entry);
      }
      if (pl.trailing || px >= pl.trailStart) {
        pl.trailing = true;
        pl.stop = Math.max(pl.stop, pl.high - pl.trailAtr * pl.atrAbs);
      }
      if (px <= pl.stop)
        return {
          reason: pl.trailing
            ? "ATR trail stop: gave back 1 ATR from the high"
            : pl.be
              ? "ATR break-even stop"
              : "ATR stop: acceptance failed",
          fraction: 1,
        };
      if (hold >= pl.maxHoldSec) return { reason: "ATR max hold", fraction: 1 };
      return null;
    }
    if (pl.kind === "R") {
      const lb = pl.label ?? "Ribbon";
      if (px >= pl.tp2)
        return {
          reason: pl.label ? `${lb} TP2` : "Ribbon TP2 (2.4R)",
          fraction: 1,
        };
      if (!pl.tp1Done && px >= pl.tp1) {
        pl.tp1Done = true;
        pl.stop = Math.max(pl.stop, pos.entryPrice);
        return {
          reason: pl.label
            ? `${lb} TP1 · half off, stop to break-even`
            : "Ribbon TP1 (1R) · half off, stop to break-even",
          fraction: 0.5,
        };
      }
      if (px <= pl.stop)
        return {
          reason: pl.tp1Done ? `${lb} break-even stop` : `${lb} stop`,
          fraction: 1,
        };
    } else {
      if (px >= pl.target)
        return { reason: "Hummingbird target zone", fraction: 1 };
      if (!pl.be && px >= pl.beAt) {
        pl.be = true;
        pl.stop = Math.max(pl.stop, pos.entryPrice);
      }
      if (pl.be) {
        // step the stop up behind each new swing low
        const bars = toBars(
          tok.history.filter((h) => h.t >= pos.entryT),
          pl.trailTf,
        ).slice(0, -1);
        if (bars.length >= 3) {
          const swing = Math.min(...bars.slice(-3).map((b) => b.l));
          if (swing > pl.stop) pl.stop = swing;
        }
      }
      if (px <= pl.stop)
        return {
          reason: pl.be ? "Hummingbird trailing stop" : "Hummingbird stop",
          fraction: 1,
        };
    }
    if (hold >= pl.maxHoldSec)
      return {
        reason: `${pl.kind === "R" ? (pl.label ?? "Ribbon") : "Hummingbird"} max hold`,
        fraction: 1,
      };
    return null;
  }

  // ---- execution recorder -------------------------------------------------

  /** Start (or extend) the recording for a filled token and log the fill. */
  recordFill(res) {
    const now = this.now();
    const id = res.side === "buy" ? res.position.tokenId : res.trade.tokenId;
    const tok = this.feed.tokens.get(id);
    let rec = this.tape.get(id);
    if (!rec) {
      rec = {
        tokenId: id,
        symbol: tok?.symbol ?? res.position?.symbol ?? res.trade?.symbol,
        startT: now,
        until: null,
        ticks: [],
        fills: [],
      };
      // seed with the price history the token already had before entry
      for (const h of tok?.history ?? []) {
        if (h.t < now) rec.ticks.push({ t: h.t, p: h.price, v: 0 });
      }
      for (const f of tok?.flow ?? []) {
        const tk = rec.ticks.find((x) => x.t === f.t);
        if (tk) tk.v = f.vol;
      }
      if (rec.ticks.length) rec.startT = rec.ticks[0].t;
      this.tape.set(id, rec);
    }
    this.pushTick(rec, tok, now);
    if (res.side === "buy") {
      const p = res.position;
      rec.until = null;
      rec.fills.push({
        t: now,
        side: "buy",
        price: res.fillPrice,
        strategy: p.managed === false ? "Manual" : p.strategy,
        reason: res.reason ?? "",
        impact: round(res.impact, 2),
      });
    } else {
      const t = res.trade;
      rec.fills.push({
        t: now,
        side: "sell",
        price: res.fillPrice,
        strategy: t.strategy,
        reason: t.reason,
        pnlSol: t.pnlSol,
        pnlPct: t.pnlPct,
      });
      // keep recording 2 minutes after the position is flat
      if (!this.broker.positions.has(id)) rec.until = now + 120;
    }
    // cap the tape: drop the oldest finished recordings
    if (this.tape.size > 80) {
      for (const [k, r] of this.tape) {
        if (r.until != null && r.until < now) {
          this.tape.delete(k);
          if (this.tape.size <= 80) break;
        }
      }
    }
  }

  pushTick(rec, tok, now) {
    if (!tok) return;
    const last = rec.ticks[rec.ticks.length - 1];
    const f = tok.flow?.[tok.flow.length - 1];
    const v = f && f.t === now ? f.vol : 0;
    if (last && last.t === now) {
      last.p = tok.priceUsd;
      last.v = v;
    } else rec.ticks.push({ t: now, p: tok.priceUsd, v });
  }

  isRecording(id, now) {
    const r = this.tape.get(id);
    return Boolean(r) && (r.until == null || now <= r.until);
  }

  recordTicks(now) {
    for (const rec of this.tape.values()) {
      if (rec.until != null && now > rec.until) continue;
      this.pushTick(rec, this.feed.tokens.get(rec.tokenId), now);
    }
  }

  /** Recordings, newest activity first (no ticks; small enough for every snapshot). */
  tapeList() {
    return [...this.tape.values()]
      .map((r) => {
        const last = r.fills[r.fills.length - 1];
        const sells = r.fills.filter((f) => f.side === "sell");
        return {
          tokenId: r.tokenId,
          symbol: r.symbol,
          lastT: last?.t ?? r.startT,
          fills: r.fills.length,
          open: this.broker.positions.has(r.tokenId),
          recording: r.until == null || this.now() <= r.until,
          strategy: r.fills[0]?.strategy ?? "",
          pnlSol: round(
            sells.reduce((a, f) => a + (f.pnlSol ?? 0), 0),
            4,
          ),
        };
      })
      .sort((a, b) => b.lastT - a.lastT);
  }

  /** Price levels of an open position's plan, for the chart (ATR Max Long and others). */
  planLevels(tokenId) {
    const pos = this.broker.positions.get(tokenId);
    const pl = pos?.plan;
    if (!pl) return null;
    return {
      kind: pl.kind,
      strategy: pos.strategy,
      entry: pos.entryPrice,
      stop: pl.stop,
      target: pl.target ?? pl.tp2 ?? null,
      beAt: pl.beAt ?? pl.tp1 ?? null,
      trailStart: pl.trailStart ?? null,
      armAt: pl.armAt ?? null,
      trailPct: pl.trailPct ?? null,
      high: pl.high ?? null,
      be: Boolean(pl.be ?? pl.tp1Done),
      trailing: Boolean(pl.trailing),
      atrPct: pl.atrPct ?? null,
      signalT: pl.signalT ?? null,
      acceptT: pl.acceptT ?? null,
    };
  }

  /** Chart data for any coin, plus the Stalk trades on it (chart markers). */
  chartData(tokenId) {
    const base = this.chartBase(tokenId);
    return base
      ? {
          ...base,
          stalk: this.stalk.markers(tokenId),
          hermesPlan: this.hermesPlans.get(tokenId) ?? null,
          protocol: this.sidekick?.by.get(tokenId) ?? null,
        }
      : null;
  }

  /** Chart data for any coin: its recording if it was traded, else its price history. */
  chartBase(tokenId) {
    const rec = this.tapeGet(tokenId);
    if (rec) return rec;
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) return null;
    const vol = new Map((tok.flow ?? []).map((f) => [f.t, f.vol]));
    return {
      tokenId,
      symbol: tok.symbol,
      startT: tok.history[0]?.t ?? tok.createdAt,
      until: null,
      watchOnly: true,
      createdAt: tok.createdAt,
      migratedAt: tok.migratedAt,
      ticks: tok.history.map((h) => ({
        t: h.t,
        p: h.price,
        v: vol.get(h.t) ?? 0,
      })),
      fills: [],
    };
  }

  /** Search coins by symbol, name or address (live feed also asks DexScreener). */
  async search(q) {
    const query = String(q ?? "")
      .trim()
      .toLowerCase();
    if (!query) return [];
    if (this.feed.search) await this.feed.search(query);
    const now = this.now();
    return [...this.feed.tokens.values()]
      .filter(
        (t) =>
          t.symbol.toLowerCase().includes(query) ||
          String(t.name ?? "")
            .toLowerCase()
            .includes(query) ||
          String(t.id).toLowerCase() === query,
      )
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20)
      .map((t) => {
        const r = this.scout(t);
        return {
          id: t.id,
          symbol: t.symbol,
          name: t.name,
          stage: t.stage,
          ageSec: now - t.createdAt,
          mcapUsd: t.mcapUsd,
          liquidityUsd: t.liquidityUsd,
          change1m: round(changePct(t, now, 60), 1),
          grade: r.grade,
          held: this.broker.positions.has(t.id),
        };
      });
  }

  /** One recording with all its ticks and fills. */
  tapeGet(tokenId) {
    const r = this.tape.get(tokenId);
    const tok = this.feed.tokens.get(tokenId);
    return r
      ? {
          ...r,
          ticks: r.ticks.slice(),
          fills: r.fills.slice(),
          createdAt: tok?.createdAt ?? null,
          migratedAt: tok?.migratedAt ?? null,
          plan: this.planLevels(tokenId),
        }
      : null;
  }

  /** Push one event for the page's sounds, toasts and Quantum Node pulses. */
  pushFx(e) {
    this.fx.push({ id: ++this.fxSeq, t: this.now(), ...e });
    if (this.fx.length > 40) this.fx.shift();
  }

  announceFill(res, order = null, prefix = null) {
    if (!res) return;
    if (res.ok) {
      this.recordFill(res);
      if (res.side === "buy")
        this.pushFx({
          kind: "buy",
          symbol: res.position.symbol,
          strategy: res.position.managed ? res.position.strategy : "Manual",
          strategyId: res.position.strategyId ?? null,
          auto: Boolean(res.position.managed) || /^JEV/.test(prefix ?? ""),
          account: this.broker.name,
        });
      else
        this.pushFx({
          kind: "sell",
          symbol: res.trade.symbol,
          strategy: res.trade.strategy,
          strategyId: res.trade.strategyId,
          auto: res.trade.managed,
          pnlPct: res.trade.pnlPct,
          pnlSol: res.trade.pnlSol,
          reason: res.trade.reason,
          holdSec: res.trade.holdSec,
          entryPrice: res.trade.entryPrice,
          exitPrice: res.trade.exitPrice,
          dev: Boolean(this.feed.tokens.get(res.trade.tokenId)?.dev),
          account: this.broker.name,
        });
    }
    if (!res.ok) {
      this.say(
        `${prefix ? `${prefix} — ` : ""}order rejected: ${res.error}`,
        "reject",
      );
      return;
    }
    if (res.side === "buy") {
      const p = res.position;
      this.say(
        `${prefix ?? `BUY ${p.symbol}`} · filled ${res.fillPrice.toExponential(3)} · impact ${res.impact.toFixed(1)}% · fee ${res.fee.toFixed(4)} SOL${order ? ` (${order.kind} #${order.id})` : ""}`,
        "buy",
      );
    } else {
      const t = res.trade;
      this.say(
        `SELL ${t.symbol} · ${t.reason} · ${t.pnlSol >= 0 ? "+" : ""}${t.pnlSol.toFixed(4)} SOL (${t.pnlPct >= 0 ? "+" : ""}${t.pnlPct.toFixed(1)}%) after ${t.holdSec}s`,
        t.pnlSol >= 0 ? "win" : "loss",
      );
    }
  }

  // ---- user actions ---------------------------------------------------------

  // ---- SIDEKICK: the selection protocol, scored for every live coin every 5 s ---------
  sidekickStep(tokens, now) {
    if (this.sidekick && now - this.sidekick.at < 5) return;
    const ctx = {
      now,
      others: [...tokens.values()],
      heat: playHeat(tokens, now, this.hermes.plays),
      sentiment: this.sentiment,
      market: marketStats(tokens, now),
    };
    const by = new Map();
    for (const t of tokens.values())
      if (!t.rugged && t.stage !== "dead") by.set(t.id, protocolScore(t, ctx));
    this.sidekick = { at: now, by };
  }

  sidekickView() {
    const rows = [...(this.sidekick?.by.values() ?? [])].sort(
      (a, b) => b.total - a.total,
    );
    return {
      top: rows.slice(0, 8).map((r) => ({
        tokenId: r.tokenId,
        symbol: r.symbol,
        total: r.total,
        play: r.play,
        parts: r.parts.map((p) => ({ label: p.label, score: p.score })),
      })),
      count: rows.length,
    };
  }

  // ---- HERMES ------------------------------------------------------------------------
  hermesStep(tokens, now) {
    const before = new Set(
      [...this.hermes.research]
        .filter(([, r]) => r.status === "done")
        .map(([id]) => id),
    );
    const ltBy = new Map((this.lt ?? []).map((r) => [r.id, r]));
    const rows = this.hermes.step(
      tokens,
      now,
      (t) => this.scout(t),
      (t) =>
        (ltBy.get(t.id)?.score ?? 0) +
        (this.eyes.on && this.isNewPair(t, now) ? 15 : 0) +
        // the selection protocol: better story, tech, fun, site, mood and trend go first
        ((this.sidekick?.by.get(t.id)?.total ?? 50) - 50) / 2,
    );
    const plans = new Map();
    for (const { tok, risk, fc } of rows) {
      plans.set(
        tok.id,
        buildPlan(tok, now, {
          research: this.hermes.research.get(tok.id),
          play: this.hermes.plays.get(tok.id),
          risk,
          fc,
          ltRow: ltBy.get(tok.id),
          sentiment: this.sentiment,
          pakwone: this.pakwone,
          held: this.broker.positions.has(tok.id),
        }),
      );
    }
    // keep plans for coins you still hold, even after they age out of "new launches"
    for (const id of this.broker.positions.keys()) {
      if (plans.has(id) || !tokens.has(id) || !this.hermesPlans.has(id))
        continue;
      plans.set(id, { ...this.hermesPlans.get(id), action: "HOLD" });
    }
    this.hermesPlans = plans;
    this.eyesCheck(tokens, now);
    for (const l of this.radar.observe(tokens, now)) {
      this.pushFx({
        kind: "strong",
        symbol: l.symbol,
        tokenId: l.tokenId,
        strategy: `🔔 Launch Radar · ${l.pad}`,
        votes: l.read.checks.filter((c) => c.ok).map((c) => c.label).slice(0, 4),
      });
      this.say(
        `🔔 NEW LAUNCH · ${l.symbol} on ${l.pad}: fast read ${l.read.score}/100 (A). Alert only, paper desk.`,
        "eugenius",
      );
    }
    for (const [id, r] of this.hermes.research) {
      if (r.status !== "done" || before.has(id)) continue;
      const pl = plans.get(id);
      if (!pl) continue;
      this.say(
        `Hermes: ${pl.symbol} (${pl.playLabel} play) researched ${r.score}/100${r.source === "sim" ? " (sim)" : ""} → ${pl.action}.`,
        pl.action === "BUY ZONE" ? "eugenius" : "scout",
      );
    }
  }

  isNewPair(t, now) {
    return t.stage === "new" && now - t.createdAt <= 300 && !t.rugged;
  }

  /** EYES OPEN: a new pair whose plan is BUY ZONE with the price in the entry zone. */
  eyesCheck(tokens, now) {
    const e = this.eyes;
    e.buys = new Set();
    if (!e.on) return;
    for (const pl of this.hermesPlans.values()) {
      const t = tokens.get(pl.tokenId);
      if (!t || !this.isNewPair(t, now) || pl.action !== "BUY ZONE") continue;
      if (t.priceUsd < pl.zone[0] || t.priceUsd > pl.zone[1]) continue;
      e.buys.add(t.id);
      if (e.alerted.has(t.id)) continue;
      e.alerted.add(t.id);
      const why = `${pl.playLabel} play · StalkChain ${pl.research?.score ?? "–"}/100${pl.research?.source === "sim" ? " (sim)" : ""} · ${pl.votes
        .filter((v) => v.vote === "BUY")
        .map((v) => v.agent)
        .join(" + ")} say buy`;
      e.alerts.unshift({
        t: now,
        tokenId: t.id,
        symbol: t.symbol,
        why,
        zone: pl.zone,
        stop: pl.stop,
        tp1: pl.tp1,
      });
      e.alerts.length = Math.min(e.alerts.length, 30);
      this.pushFx({
        kind: "strong",
        symbol: t.symbol,
        tokenId: t.id,
        strategy: "👁 Eyes Open",
        votes: pl.votes.filter((v) => v.vote === "BUY").map((v) => v.agent),
      });
      this.say(
        `👁 EYES OPEN · BUY ${t.symbol}: ${why}.${e.auto ? "" : " (alert only)"}`,
        "eugenius",
      );
    }
    for (const id of e.alerted) if (!tokens.has(id)) e.alerted.delete(id);
  }

  radarOn({ on } = {}) {
    this.radar.on = on == null ? !this.radar.on : Boolean(on);
    this.say(`🔔 Launch Radar ${this.radar.on ? "ON" : "OFF"}.`, "eugenius");
    return { on: this.radar.on };
  }

  eyesOpen({ on, auto } = {}) {
    if (on != null) this.eyes.on = Boolean(on);
    if (auto != null) this.eyes.auto = Boolean(auto);
    this.say(
      `👁 Eyes Open ${this.eyes.on ? "ON" : "OFF"}${this.eyes.on ? (this.eyes.auto ? " · auto-buys its BUY alerts (paper)" : " · alerts only") : ""}.`,
      "eugenius",
    );
    return { on: this.eyes.on, auto: this.eyes.auto };
  }

  /** Live: one queued Hermes deep check finished (or failed) in PWE Stalk. */
  hermesResult(tokenId, data, error = null) {
    if (error) this.hermes.fail(tokenId, this.now(), error);
    else this.hermes.complete(tokenId, data, this.now(), "stalkchain");
  }

  /** Research a coin now (one deep check, outside the hourly budget). */
  hermesResearch({ tokenId }) {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) throw new Error("That coin is not on the desk.");
    const now = this.now();
    if (this.hermes.simulated) {
      this.hermes.complete(tokenId, simDeep(tok, now), now, "sim");
    } else if (this.hermes.source === "stalkchain") {
      if (!this.hermes.queue.includes(tokenId))
        this.hermes.queue.unshift(tokenId);
      this.hermes.research.set(tokenId, {
        t: now,
        status: "pending",
        source: "stalkchain",
      });
    } else
      throw new Error(
        "Deep checks need PWE Stalk (start the platform with --stalk on).",
      );
    return true;
  }

  /**
   * Chart "Analyze": BUY / WAIT / SELL for one coin from a StalkChain coin check (or its
   * simulated twin), the coin's ERP plan and whether you hold it. Advice for paper trading.
   */
  analysisVerdict(tokenId, parts, source) {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) throw new Error("That coin is not on the desk.");
    const now = this.now();
    const ds = deepScore(parts ?? {});
    const risk = this.scout(tok);
    const fc = freeChecks(tok, now, risk);
    const research = { status: "done", score: ds.score, why: ds.why, source };
    const plan = buildPlan(tok, now, {
      research,
      play: this.hermes.plays.get(tokenId) ?? { play: "other", why: "" },
      risk,
      fc,
      ltRow: (this.lt ?? []).find((r) => r.id === tokenId),
      sentiment: this.sentiment,
      pakwone: this.pakwone,
      held: false,
    });
    const pos = this.broker.positions.get(tokenId);
    const selling = parts?.kol_selling?.thresholdCrossed;
    const rugged = tok.rugged || parts?.safety?.risk?.rugged;
    const px = tok.priceUsd;
    const reasons = [];
    let verdict;
    if (pos) {
      const pnl = (px / pos.entryPrice - 1) * 100;
      if (rugged || ds.score < 45 || selling || px <= plan.stop) {
        verdict = "SELL";
        if (rugged) reasons.push("flagged rugged");
        if (ds.score < 45) reasons.push(`research ${ds.score}/100 is weak`);
        if (selling)
          reasons.push(
            `${parts.kol_selling.sellersPct}% of smart money is selling`,
          );
        if (px <= plan.stop) reasons.push("price is at or under the plan stop");
      } else if (px >= plan.tp1) {
        verdict = "SELL";
        reasons.push(`at TP1 (+${plan.tp1Pct.toFixed(0)}%): take part profit`);
      } else {
        verdict = "WAIT";
        reasons.push(
          `holding ${pnl >= 0 ? "+" : ""}${pnl.toFixed(1)}%: research ${ds.score}/100, no exit signal`,
        );
      }
    } else if (rugged || ds.score < 45 || plan.action === "AVOID") {
      verdict = "SELL";
      reasons.push(
        rugged
          ? "flagged rugged"
          : ds.score < 45
            ? `research ${ds.score}/100 is weak`
            : "the agents vote AVOID",
      );
      reasons.push("don't hold this coin");
    } else if (
      plan.action === "BUY ZONE" &&
      px >= plan.zone[0] &&
      px <= plan.zone[1]
    ) {
      verdict = "BUY";
      reasons.push(
        `research ${ds.score}/100 and ${plan.votes.filter((v) => v.vote === "BUY").length} of 4 agents vote buy`,
      );
      reasons.push("price is inside the entry zone");
    } else {
      verdict = "WAIT";
      reasons.push(
        plan.action === "BUY ZONE"
          ? "good coin, but price is outside the entry zone"
          : `not enough agreement yet (${plan.votes.map((v) => `${v.agent} ${v.vote}`).join(", ")})`,
      );
    }
    this.say(
      `Analysis ${tok.symbol}: ${verdict} · ${reasons[0]}`,
      verdict === "BUY" ? "eugenius" : verdict === "SELL" ? "risk" : "scout",
    );
    return {
      tokenId,
      symbol: tok.symbol,
      verdict,
      reasons,
      score: ds.score,
      scoreWhy: ds.why,
      source,
      held: Boolean(pos),
      plan,
      at: now,
    };
  }

  /** Analyze from the simulator (or with research parts already fetched). */
  analyzeCoin({ tokenId, parts = null, source = null }) {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) throw new Error("That coin is not on the desk.");
    if (parts)
      return this.analysisVerdict(tokenId, parts, source ?? "stalkchain");
    if (!this.hermes.simulated)
      throw new Error(
        "Analysis needs PWE Stalk with your StalkChain key (start the platform with --stalk on).",
      );
    return this.analysisVerdict(tokenId, simDeep(tok, this.now()), "sim");
  }

  /** Strategy selection: JEV trades only these strategies (empty = every armed one). */
  strategySelect({ ids = [] } = {}) {
    const known = new Set(
      this.folderView()
        .filter((f) => f.status === "live")
        .map((f) => f.id),
    );
    const pick = (ids ?? []).filter((id) => known.has(id));
    return this.jev.setOnly(pick, "strategy selection");
  }

  /** Which Hermes plays may be traded (vamp, tweet, tech, tiktok, other). */
  hermesPlays({ plays = [] } = {}) {
    const ok = ["vamp", "tweet", "tech", "tiktok", "other"];
    this.hermesPlaysOn = new Set((plays ?? []).filter((p) => ok.includes(p)));
    this.say(
      this.hermesPlaysOn.size
        ? `Hermes trades only these plays: ${[...this.hermesPlaysOn].map((p) => PLAYS[p].label).join(", ")}.`
        : "Hermes trades no plays (it still researches and writes plans).",
      "eugenius",
    );
    return [...this.hermesPlaysOn];
  }

  hermesBudget({ perHour }) {
    const n = Math.round(Number(perHour));
    if (!Number.isFinite(n)) throw new Error("perHour must be a number.");
    this.hermes.budgetPerHour = Math.max(0, Math.min(120, n));
    this.say(
      `Hermes deep checks: up to ${this.hermes.budgetPerHour} an hour.`,
      "eugenius",
    );
    return this.hermes.budgetPerHour;
  }

  hermesView(now) {
    const order = { "BUY ZONE": 0, HOLD: 1, WAIT: 2, AVOID: 3 };
    return {
      source: this.hermes.source,
      simulated: this.hermes.simulated,
      budgetPerHour: this.hermes.budgetPerHour,
      budgetLeft: this.hermes.budgetLeft(now),
      queued: this.hermes.queue.length,
      heat: playHeat(this.feed.tokens, now, this.hermes.plays),
      plays: PLAYS,
      board: [...this.hermesPlans.values()]
        .sort((a, b) => order[a.action] - order[b.action] || b.score - a.score)
        .slice(0, 60),
    };
  }

  // ---- PWE Stalk -------------------------------------------------------------------
  /** Trades from the PWE Stalk server (live). */
  stalkIngest(list) {
    const fresh = this.stalk.ingest(list, this.feed.tokens, this.now());
    this.stalk.source = {
      ...this.stalk.source,
      ok: true,
      error: "",
      lastT: this.now(),
    };
    this.onStalk(fresh);
    return fresh.length;
  }

  stalkError(message) {
    this.stalk.source = { ...this.stalk.source, ok: false, error: message };
    this.say(`Stalk: ${message}`, "risk", `stalkErr:${message}`);
  }

  /** Eugenius call-outs and paper copy trading for new Stalk trades. */
  onStalk(fresh) {
    for (const x of fresh) {
      const name = x.label || x.who;
      const tok = x.tokenId ? this.feed.tokens.get(x.tokenId) : null;
      if (
        tok &&
        x.side === "buy" &&
        (x.category === "kol" || x.category === "whale")
      )
        this.say(
          `Stalk: ${name} (${x.category.toUpperCase()}) bought ${tok.symbol}${x.sizeSol ? ` for ${x.sizeSol} SOL` : x.usd ? ` for ${fmtUsd(x.usd)}` : ""}.`,
          "tracker",
        );
      const f = this.stalk.follows.get(x.who);
      if (!f || !tok) continue;
      const pos = this.broker.positions.get(tok.id);
      if (x.side === "buy" && !pos) {
        const pr = this.cfg.presets[f.presetIdx ?? this.presetIdx];
        const res = this.broker.buy({
          token: tok,
          amountSol: pr.amountSol,
          slippagePct: pr.slippagePct,
          now: this.now(),
          strategy: "Stalk Copy",
          reason: `copied ${name}`,
        });
        if (res.ok) res.position.managed = false;
        this.announceFill(
          res,
          null,
          `Stalk Copy: ${name} bought ${tok.symbol} · paper ${pr.amountSol} SOL`,
        );
      } else if (x.side === "sell" && pos?.strategy === "Stalk Copy") {
        const res = this.broker.sell({
          token: tok,
          fraction: 1,
          now: this.now(),
          reason: `${name} sold`,
        });
        this.announceFill(res, null, `Stalk Copy: ${name} sold ${tok.symbol}`);
      }
    }
  }

  stalkFollow({ who, label = "", on = true, presetIdx = null }) {
    const now = this.now();
    const r = this.stalk.follow({ who, label, on, presetIdx, now });
    this.say(
      on
        ? `Stalk Copy on: the paper account copies ${label || who}'s next buys and sells.`
        : `Stalk Copy off for ${label || who}.`,
      "eugenius",
    );
    return r;
  }

  /** Send a coin from Stalk to LT · JEV Select. */
  stalkLt({ tokenId, why = "" }) {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) throw new Error("That coin is not on the desk.");
    this.stalk.ltPins.set(tokenId, {
      t: this.now(),
      symbol: tok.symbol,
      why: String(why).slice(0, 120),
    });
    this.say(`Stalk → LT: ${tok.symbol}${why ? ` (${why})` : ""}.`, "eugenius");
    return true;
  }

  quickBuy(tokenId, presetIdx = this.presetIdx) {
    const tok = this.feed.tokens.get(tokenId);
    const pr = this.cfg.presets[presetIdx];
    const r = tok ? this.scout(tok) : null;
    const res = this.broker.buy({
      token: tok,
      amountSol: pr.amountSol,
      slippagePct: pr.slippagePct,
      now: this.now(),
      strategy: "Manual",
      reason: `quick buy ${pr.name}`,
    });
    if (res.ok) res.position.managed = false;
    this.announceFill(
      res,
      null,
      tok
        ? `Quick buy ${tok.symbol} ${pr.name} (${pr.amountSol} SOL) · risk ${r.grade}${this.guard.on && this.now() < this.guard.until ? " · 🧯 JEV's guard is on after 3 losses in a row; consider a short break" : ""}`
        : "Quick buy",
    );
    return res;
  }

  /** Quick buy a percentage of paper cash (fee room kept), with the active preset's slippage. */
  buyPct(tokenId, pct) {
    const p = Number(pct);
    if (!(p > 0 && p <= 100))
      throw new Error("Percent must be between 1 and 100.");
    const tok = this.feed.tokens.get(tokenId);
    const pr = this.cfg.presets[this.presetIdx];
    let amountSol =
      Math.floor(this.broker.cash * (p / 100) * 0.98 * 1000) / 1000;
    if (!(amountSol > 0)) throw new Error("Not enough paper cash.");
    // thin pool: shrink the order to the largest size inside the slippage limit
    let sized = "";
    if (tok && tok.liquidityUsd > 0) {
      const reserve = Math.max(tok.liquidityUsd / 2, 1);
      const maxUsd =
        reserve * (Math.sqrt(1 + (pr.slippagePct * 0.95) / 100) - 1);
      const maxSol = Math.floor((maxUsd / this.broker.solUsd) * 1000) / 1000;
      if (maxSol < amountSol) {
        if (!(maxSol > 0))
          throw new Error("Pool too thin for any order inside slippage.");
        sized = ` · cut from ${amountSol} to ${maxSol} SOL to stay inside ${pr.slippagePct}% slippage`;
        amountSol = maxSol;
      }
    }
    const res = this.broker.buy({
      token: tok,
      amountSol,
      slippagePct: pr.slippagePct,
      now: this.now(),
      strategy: "Manual",
      reason: `quick buy ${p}% of cash`,
    });
    if (res.ok) res.position.managed = false;
    if (sized) res.note = sized.slice(3);
    this.announceFill(
      res,
      null,
      tok
        ? `Quick buy ${tok.symbol}: ${p}% of cash (${amountSol} SOL)${sized}`
        : "Quick buy",
    );
    return res;
  }

  sell(tokenId, fraction = 1) {
    const res = this.broker.sell({
      token: this.feed.tokens.get(tokenId),
      fraction,
      now: this.now(),
      reason:
        fraction < 1
          ? `manual sell ${Math.round(fraction * 100)}%`
          : "manual sell",
    });
    this.announceFill(res);
    if (res.ok) {
      this.erp.learn(this.broker.closed, this.strategyNames());
    }
    return res;
  }

  limitBuy(tokenId, { dropPct = 10, tpPct = 50, slPct = 20, amountSol } = {}) {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) return null;
    const trigger = tok.priceUsd * (1 - dropPct / 100);
    const o = this.broker.addLimit({
      tokenId,
      side: "buy",
      triggerPrice: trigger,
      amountSol: amountSol ?? this.cfg.presets[this.presetIdx].amountSol,
      slippagePct: this.cfg.presets[this.presetIdx].slippagePct,
      tp: trigger * (1 + tpPct / 100),
      sl: trigger * (1 - slPct / 100),
    });
    this.say(
      `Limit #${o.id}: buy ${tok.symbol} at −${dropPct}% · TP +${tpPct}% · SL −${slPct}%.`,
      "order",
    );
    return o;
  }

  sniper(tokenId, side = "buy") {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) return null;
    if (tok.stage === "migrated") {
      this.say(`${tok.symbol} has already migrated; sniper not set.`, "reject");
      return null;
    }
    const pr = this.cfg.presets[this.presetIdx];
    const o = this.broker.addSniper({
      tokenId,
      side,
      amountSol: pr.amountSol,
      slippagePct: pr.slippagePct,
    });
    this.say(
      `Migration sniper #${o.id}: ${side} ${tok.symbol} the moment it migrates.`,
      "order",
    );
    return o;
  }

  toggleAuto() {
    this.cfg.auto.enabled = !this.cfg.auto.enabled;
    this.jev.cfg.enabled = this.cfg.auto.enabled;
    if (this.cfg.auto.enabled && this.jev.halted) {
      this.jev.halted = false;
      this.sessionStartEquity = this.broker.equity();
    }
    this.say(`Auto-trading ${this.cfg.auto.enabled ? "ON" : "OFF"}.`, "jev");
    this.pushFx({ kind: "auto", on: this.cfg.auto.enabled });
    return this.cfg.auto.enabled;
  }

  setPreset(i) {
    if (this.cfg.presets[i]) this.presetIdx = i;
    return this.presetIdx;
  }

  // ---- views ----------------------------------------------------------------

  pulse() {
    const now = this.now();
    const p = this.cfg.pulse;
    const rows = (list) =>
      list.slice(0, p.rowsPerColumn).map((t) => {
        const risk = this.scout(t);
        return {
          id: t.id,
          symbol: t.symbol,
          ageSec: now - t.createdAt,
          mcapUsd: t.mcapUsd,
          liquidityUsd: t.liquidityUsd,
          volume5mUsd: t.volume5mUsd,
          buys5m: t.buys5m,
          sells5m: t.sells5m,
          curvePct: t.curvePct,
          change1m: round(changePct(t, now, 60), 1),
          smart: new Set(
            t.smartBuys.filter((b) => b.t >= now - 300).map((b) => b.wallet),
          ).size,
          grade: risk.grade,
          score: risk.score,
          flags: risk.flags,
          held: this.broker.positions.has(t.id),
          url: t.url,
          ...this.jevOdds(t),
        };
      });
    const all = [...this.feed.tokens.values()].filter(
      (t) => !this.isBlocked(t),
    );
    return {
      newPairs: rows(
        all
          .filter(
            (t) => t.stage === "new" && now - t.createdAt <= p.newMaxAgeSec,
          )
          .sort((a, b) => b.createdAt - a.createdAt),
      ),
      finalStretch: rows(
        all
          .filter((t) => t.stage === "final")
          .sort((a, b) => b.createdAt - a.createdAt),
      ),
      migrated: rows(
        all
          .filter(
            (t) =>
              t.stage === "migrated" &&
              now - (t.migratedAt ?? now) <= p.migratedMaxAgeSec,
          )
          .sort((a, b) => (b.migratedAt ?? 0) - (a.migratedAt ?? 0)),
      ),
    };
  }

  snapshot() {
    const b = this.broker;
    const now = this.now();
    const closed = b.closed;
    const wins = closed.filter((c) => c.pnlSol > 0).length;
    const tracker = [];
    for (const t of this.feed.tokens.values())
      for (const s of t.smartBuys)
        tracker.push({ ...s, symbol: t.symbol, tokenId: t.id });
    tracker.sort((x, y) => y.t - x.t);
    return {
      brand: BRAND,
      mode: b.mode,
      feed: this.feed.kind,
      now,
      auto: this.cfg.auto.enabled,
      halted: this.jev.halted,
      preset: this.cfg.presets[this.presetIdx],
      presets: this.cfg.presets,
      cashSol: round(b.cash, 4),
      equitySol: round(b.equity(), 4),
      pnlSol: round(b.equity() - b.startSol, 4),
      realizedSol: round(
        closed.reduce((a, c) => a + c.pnlSol, 0),
        4,
      ),
      trades: closed.length,
      winRate: closed.length ? round((wins / closed.length) * 100, 1) : 0,
      pulse: this.pulse(),
      positions: [...b.positions.values()].map((p) => ({
        tokenId: p.tokenId,
        symbol: p.symbol,
        strategy: p.strategy,
        managed: Boolean(p.managed),
        holdSec: now - p.entryT,
        pnlPct: round(p.pnlPct, 2),
        peakPct: round(p.peakPct, 2),
        valueSol: round(p.valueSol, 4),
        erp: p.erp,
        tp: p.tp,
        sl: p.sl,
      })),
      orders: b.orders
        .filter((o) => o.status === "open")
        .map((o) => ({
          ...o,
          symbol: this.feed.tokens.get(o.tokenId)?.symbol ?? "?",
        })),
      closed: closed.slice(-12).reverse(),
      strategies: this.jev.stats(closed.filter((c) => c.managed)),
      strategyIds: ALL_STRATEGIES.map((s) => s.id),
      erp: this.erpView(now),
      folder: this.folderView(),
      account: this.broker.name,
      accounts: this.accountsView(),
      journal: this.broker.journal.slice(-150).reverse(),
      autoPnl: this.autoPnlView(),
      lt: this.ltView(),
      stalk: this.stalk.view(now, { held: new Set(b.positions.keys()) }),
      hermes: this.hermesView(now),
      sidekick: this.sidekickView(),
      radar: this.radar.view(now),
      eyes: {
        on: this.eyes.on,
        auto: this.eyes.auto,
        alerts: this.eyes.alerts
          .slice(0, 12)
          .map((a) => ({ ...a, ageSec: now - a.t })),
        watching: [...this.feed.tokens.values()].filter((t) =>
          this.isNewPair(t, now),
        ).length,
      },
      selection: {
        only: this.jev.only ? [...this.jev.only] : null,
        hermesPlays: [...this.hermesPlaysOn],
      },
      macroInfo: this.feed.macroInfo?.() ?? null,
      checks: this.checksView(),
      focus: Boolean(this.jev.only?.has("npfast")),
      active: {
        params: this.jev.activeParams,
        mode: Boolean(this.jev.only?.has("active")),
        state: this.jev.blocked.has("active")
          ? "BLOCKED"
          : this.jev.armed.has("active")
            ? "ARMED"
            : "OFF",
      },
      predict: this.predictView(now),
      watch: this.watchView(now),
      fx: this.fx.slice(-20),
      sentiment: this.sentiment,
      dev: this.devView(),
      lab: this.lab.view(),
      skill: {
        rules: this.jev.skillView(),
        lastVeto: this.jev.lastVeto ?? null,
      },
      pakwone: (() => {
        const pk =
          this.pakwone ??
          analyze(this.feed.tokens, now, this.feed.macroSnapshot?.() ?? null);
        return {
          ...pk,
          picks: pk.picks.map((p) => {
            const tok = this.feed.tokens.get(p.id);
            return tok ? { ...p, ...this.jevOdds(tok) } : p;
          }),
        };
      })(),
      tracker: tracker.slice(0, 10),
      log: this.log.slice(-40).reverse(),
      tape: this.tapeList(),
    };
  }

  report() {
    const s = this.snapshot();
    const byReason = {};
    for (const c of this.broker.closed)
      byReason[c.reason] = (byReason[c.reason] ?? 0) + 1;
    return {
      product: BRAND.product,
      mode: s.mode,
      feed: s.feed,
      simSeconds: s.now,
      startSol: this.broker.startSol,
      equitySol: s.equitySol,
      pnlSol: s.pnlSol,
      trades: s.trades,
      winRate: s.winRate,
      openPositions: s.positions.length,
      halted: s.halted,
      exitsByReason: byReason,
      strategies: s.strategies.map((x) => ({
        name: x.name,
        state: x.state,
        trades: x.n,
        winRate: round(x.winRate, 1),
        pnlSol: round(x.pnlSol, 4),
      })),
      optimizerRuns: this.jev.runs,
    };
  }
}
