// JEV: the autonomous PWE engine. Picks strategies, arms proven ones, blocks losers,
// and enforces the desk's risk caps. All orders it makes go to the paper broker.
import { gradeRank } from "../config.mjs";
import { ltEntryOk } from "./ltSelect.mjs";
import { activeSignal, ACTIVE_DEFAULTS } from "./activeDetector.mjs";
import { newPairsFastSignal } from "./newPairsFast.mjs";
import { changePct } from "../util.mjs";
import { SKILL_RULES, reviewEntry } from "./memeSkill.mjs";
import {
  ribbonSignal,
  hummingbirdSignal,
  pakwoneOnlySignal,
  fiveMinuteSignal,
  sessionBoxSignal,
  erpStrategySignal,
  atrMaxSignal,
} from "./pweStrategies.mjs";

export const STRATEGIES = [
  {
    id: "sniper",
    name: "Migration Sniper",
    signal(tok, ctx) {
      if (tok.stage !== "migrated" || tok.migratedAt == null) return null;
      const since = ctx.now - tok.migratedAt;
      if (since > 15) return null;
      return { score: 70 - since, why: `migrated ${since}s ago` };
    },
  },
  {
    id: "stretch",
    name: "Final Stretch Momentum",
    signal(tok, ctx) {
      if (tok.stage !== "final" || tok.curvePct < 70 || tok.curvePct > 97)
        return null;
      const ratio = tok.buys5m / Math.max(1, tok.sells5m);
      const ch30 = changePct(tok, ctx.now, 30);
      if (ratio < 1.4 || ch30 < ctx.fastEntryMin) return null;
      return {
        score: 40 + ch30 + ratio * 5,
        why: `curve ${tok.curvePct.toFixed(0)}%, B/S ${ratio.toFixed(1)}, +${ch30.toFixed(1)}%/30s`,
      };
    },
  },
  {
    id: "follow",
    name: "Smart Wallet Follow",
    signal(tok, ctx) {
      const recent = tok.smartBuys.filter((b) => b.t >= ctx.now - 60);
      const wallets = new Set(recent.map((b) => b.wallet));
      if (wallets.size < 2) return null;
      return {
        score: 50 + wallets.size * 10,
        why: `${wallets.size} smart wallets bought in 60s`,
      };
    },
  },
  {
    id: "surge",
    name: "Volume Surge",
    signal(tok, ctx) {
      if (tok.liquidityUsd < 12000 || tok.volume5mUsd < 15000) return null;
      const ch30 = changePct(tok, ctx.now, 30);
      if (ch30 < Math.max(12, ctx.fastEntryMin)) return null;
      return {
        score: 30 + ch30,
        why: `+${ch30.toFixed(1)}%/30s on ${Math.round(tok.volume5mUsd / 1000)}K 5m vol`,
      };
    },
  },
  {
    id: "ribbon",
    name: "Ribbon Pullback · MTF",
    signal(tok, ctx) {
      return ribbonSignal(tok, ctx.now, ctx.ribbonMode);
    },
  },
];

STRATEGIES.push(
  {
    id: "selector",
    name: "PAKWONE Selector",
    signal(tok, ctx) {
      const p = ctx.selector.get(tok.id);
      if (!p || p.rank > 3 || p.score < 70 || p.coinDoor !== "GR") return null;
      return {
        score: 40 + p.score / 2,
        why: `PAKWONE pick #${p.rank} (${p.score}): ${p.why}`,
      };
    },
  },
  {
    id: "npfast",
    name: "New Pairs Fast Consensus",
    signal: (tok, ctx) => newPairsFastSignal(tok, ctx),
  },
  {
    id: "atrmax",
    name: "ATR Max Long",
    signal: (tok, ctx) => atrMaxSignal(tok, ctx.now),
  },
  {
    id: "active",
    name: "Active Coin Detector",
    signal: (tok, ctx) =>
      activeSignal(tok, ctx.now, ctx.scout(tok).grade, ctx.activeParams),
  },
  {
    id: "lt",
    name: "JEV LT Selector",
    signal(tok, ctx) {
      const r = ctx.lt?.get(tok.id);
      if (!ltEntryOk(r)) return null;
      return {
        score: 45 + r.score / 2,
        why: `LT pick #${r.rank} (LT ${r.score}: sentiment ${r.parts.sentiment}, narrative ${r.parts.narrative}, news ${r.parts.news}, flow ${r.parts.flow}, safety ${r.parts.safety}) · ${r.why}`,
      };
    },
  },
  {
    // EYES OPEN: the New Pairs category scanned via StalkChain. Alerts always; buys only
    // when its auto-buy switch is on.
    id: "eyesopen",
    name: "Eyes Open",
    signal(tok, ctx) {
      if (!ctx.eyes?.on || !ctx.eyes.auto || !ctx.eyes.buys?.has(tok.id))
        return null;
      const pl = ctx.hermesPlans?.get(tok.id);
      if (!pl) return null;
      return {
        score: 60 + pl.score / 4,
        why: `👁 Eyes Open: new pair, ${pl.playLabel} play, StalkChain ${pl.research?.score ?? "–"}/100`,
        plan: {
          kind: "R",
          label: "Eyes Open",
          stopPct: pl.stopPct,
          tp1Pct: pl.tp1Pct,
          tp2Pct: pl.tp2Pct,
          maxHoldSec: 900,
        },
      };
    },
  },
  {
    // Buys only an ERP plan marked BUY ZONE (Hermes research + JEV + Eugenius +
    // PAKWONE agree) while the price sits inside the plan's entry zone.
    id: "hermes",
    name: "Hermes Launch Plays",
    signal(tok, ctx) {
      const pl = ctx.hermesPlans?.get(tok.id);
      if (!pl || pl.action !== "BUY ZONE") return null;
      if (ctx.hermesPlays && !ctx.hermesPlays.has(pl.play)) return null;
      const px = tok.priceUsd;
      if (px < pl.zone[0] || px > pl.zone[1]) return null;
      return {
        score: 50 + pl.score / 3,
        why: `${pl.playLabel} play · Hermes ${pl.research?.score ?? "–"}/100 · ${pl.votes
          .filter((v) => v.vote === "BUY")
          .map((v) => v.agent)
          .join(" + ")} say buy`,
        plan: {
          kind: "R",
          label: "Hermes",
          stopPct: pl.stopPct,
          tp1Pct: pl.tp1Pct,
          tp2Pct: pl.tp2Pct,
          maxHoldSec: 1800,
        },
      };
    },
  },
  {
    id: "pakwone",
    name: "PAKWONE Only",
    signal: (tok, ctx) => pakwoneOnlySignal(tok, ctx.now),
  },
  {
    id: "five",
    name: "5-Minute Strategy",
    signal: (tok, ctx) => fiveMinuteSignal(tok, ctx.now),
  },
  {
    id: "orb",
    name: "Session Boxes · ORB",
    signal: (tok, ctx) => sessionBoxSignal(tok, ctx.now),
  },
  {
    id: "erpstrat",
    name: "PWE ERP Strategy",
    signal: (tok, ctx) => erpStrategySignal(tok, ctx.now, ctx.erp),
  },
);

/** PWE HUMMINGBIRD: a confirmation strategy that needs the others to vote. */
export const HUMMINGBIRD = { id: "hummingbird", name: "PWE Hummingbird" };
/** Consensus: 3 or more strategies on the same coin within 30 s. */
export const CONSENSUS = { id: "consensus", name: "Consensus" };
export const ALL_STRATEGIES = [...STRATEGIES, HUMMINGBIRD, CONSENSUS];

export class Jev {
  constructor(cfg, { announce = () => {} } = {}) {
    this.cfg = cfg;
    this.announce = announce;
    this.armed = new Set(ALL_STRATEGIES.map((s) => s.id));
    this.only = null; // Set of strategy ids when a selection mode (LT) is on
    this.activeParams = { ...ACTIVE_DEFAULTS }; // Active Coin Detector settings
    this.ribbonMode = cfg.ribbonMode ?? "BALANCED";
    this.hbStyle = cfg.hummingbirdStyle ?? "MEDIUM";
    this.hbConfirm = cfg.hummingbirdConfirm ?? "NORMAL";
    this.hbVotes = {}; // strategyId -> {n, right} on Hummingbird's past trades
    this.hbZones = new Set();
    // Memecoin Skill: every rule on by default; counts of what each rule did
    this.skill = Object.fromEntries(SKILL_RULES.map(([k]) => [k, true]));
    this.skillCounts = Object.fromEntries(SKILL_RULES.map(([k]) => [k, 0]));
    this.skillSeen = new Set(); // rule:token pairs already counted
    this.extraStrategies = []; // JEV Strategy Lab's promoted strategies
    this.recentVotes = new Map(); // tokenId -> Map(strategyId -> last signal time)
    this.blocked = new Set();
    this.locked = new Set();
    this.traded = new Set();
    this.halted = false;
    this.lastOptimizedAt = 0;
    this.runs = 0;
  }

  strategyName(id) {
    return (
      [...ALL_STRATEGIES, ...this.extraStrategies].find((s) => s.id === id)
        ?.name ?? id
    );
  }

  /** Candidate buys for this tick, best first, already filtered by every cap. */
  decide({
    tokens,
    broker,
    scout,
    erp,
    now,
    sessionStartEquity,
    selector = [],
    rugsRecent = 0,
    rugsBaseline = 0,
    narrativeRank = () => 0,
    lt = [],
    hermesPlans = new Map(),
    hermesPlays = null,
    eyes = null,
  }) {
    const a = this.cfg;
    if (!a.enabled) return [];
    if (
      !this.halted &&
      broker.equity() - sessionStartEquity <= -a.dailyLossSol
    ) {
      this.halted = true;
      this.announce(
        `JEV halted auto-trading: session loss reached ${a.dailyLossSol} SOL.`,
        "risk",
      );
    }
    if (this.halted) return [];
    const room =
      a.maxOpen -
      [...broker.positions.values()].filter((p) => p.managed).length;
    if (room <= 0) return [];
    const ctx = {
      now,
      fastEntryMin: erp.fastEntryMinPct(),
      ribbonMode: this.ribbonMode,
      erp,
      selector: new Map(selector.map((p) => [p.id, p])),
      lt: new Map(lt.map((r) => [r.id, r])),
      hermesPlans,
      hermesPlays,
      eyes,
      scout,
      activeParams: this.activeParams,
      narrativeRank,
    };
    const allowed = (id) => !this.only || this.only.has(id);
    const picks = [];
    for (const tok of tokens.values()) {
      if (tok.stage === "dead" || tok.rugged || broker.positions.has(tok.id))
        continue;
      const risk = scout(tok);
      if (gradeRank(risk.grade) > gradeRank(a.maxGrade)) continue;
      const votes = [];
      for (const s of [...STRATEGIES, ...this.extraStrategies]) {
        if (s.auto && !this.armed.has(s.id) && !this.blocked.has(s.id))
          this.armed.add(s.id);
        if (this.blocked.has(s.id)) continue; // benched strategies get no vote
        if (!allowed(s.id)) continue; // a selection mode (LT) trades only its own picks
        const sig = s.signal(tok, ctx);
        if (!sig) continue;
        let rv = this.recentVotes.get(tok.id);
        if (!rv) this.recentVotes.set(tok.id, (rv = new Map()));
        rv.set(s.id, now);
        if (
          !this.armed.has(s.id) ||
          erp.gateBlocks(s.id) ||
          this.traded.has(`${s.id}:${tok.id}`)
        )
          continue;
        picks.push({ token: tok, strategy: s, risk, ...sig });
      }
      // votes = strategies that signalled this coin in the last 30 seconds
      for (const [id, t] of this.recentVotes.get(tok.id) ?? []) {
        if (now - t > 30 || this.blocked.has(id)) continue;
        const w = this.voteWeight(id);
        if (w > 0) votes.push({ id, name: this.strategyName(id), weight: w });
      }
      if (
        allowed("consensus") &&
        this.armed.has("consensus") &&
        !erp.gateBlocks("consensus") &&
        votes.length >= 3 &&
        !this.traded.has(`consensus:${tok.id}`)
      )
        picks.push({
          token: tok,
          strategy: CONSENSUS,
          risk,
          score: 50 + votes.length * 8,
          why: `${votes.length} strategies agree: ${votes.map((v) => v.name).join(", ")}`,
        });
      if (
        allowed("hummingbird") &&
        this.armed.has("hummingbird") &&
        !erp.gateBlocks("hummingbird")
      ) {
        const sig = hummingbirdSignal(tok, now, {
          style: this.hbStyle,
          confirm: this.hbConfirm,
          votes,
          zonesUsed: this.hbZones,
        });
        if (sig)
          picks.push({
            token: tok,
            strategy: HUMMINGBIRD,
            risk,
            voters: votes.map((v) => v.id),
            ...sig,
          });
      }
    }
    for (const id of this.recentVotes.keys())
      if (!tokens.has(id)) this.recentVotes.delete(id);
    picks.sort((x, y) => y.score - x.score);
    // Memecoin Skill review: veto or size every candidate
    const reviewed = [];
    const skillCtx = { now, rugsRecent, rugsBaseline, narrativeRank };
    for (const p of picks) {
      const r = reviewEntry(p.token, p, skillCtx, this.skill);
      if (!r.ok) {
        const key = `${r.veto}:${p.token.id}`;
        if (!this.skillSeen.has(key)) {
          this.skillSeen.add(key);
          this.skillCounts[r.veto]++;
        }
        this.lastVeto = {
          t: now,
          symbol: p.token.symbol,
          rule: r.veto,
          why: r.why,
        };
        continue;
      }
      const sk = `sizing:${p.token.id}`;
      if (r.sizeMult !== 1 && !this.skillSeen.has(sk)) {
        this.skillSeen.add(sk);
        this.skillCounts.sizing++;
      }
      reviewed.push({ ...p, sizeMult: r.sizeMult, skillNotes: r.notes });
    }
    picks.length = 0;
    picks.push(...reviewed);
    const out = [];
    const seen = new Set();
    for (const p of picks) {
      if (out.length >= Math.min(room, 2)) break;
      if (seen.has(p.token.id)) continue;
      seen.add(p.token.id);
      out.push(p);
    }
    return out;
  }

  /** A strategy's vote weight: how often it was right on Hummingbird's trades. */
  voteWeight(id) {
    const v = this.hbVotes[id] ?? { n: 0, right: 0 };
    if (v.n >= 8 && v.right / v.n < 0.35) return 0; // keeps being wrong: dropped
    return (v.right + 1) / (v.n + 2);
  }

  /** Score each voter when a Hummingbird trade closes. */
  noteHummingbirdClose(voters, won) {
    for (const id of voters ?? []) {
      const v = (this.hbVotes[id] ??= { n: 0, right: 0 });
      v.n++;
      if (won) v.right++;
    }
  }

  /** One entry per strategy per token, so a strategy never re-buys the same coin. */
  markTraded(strategyId, tokenId) {
    this.traded.add(`${strategyId}:${tokenId}`);
  }

  stats(closed) {
    const by = {};
    for (const s of [...ALL_STRATEGIES, ...this.extraStrategies])
      by[s.id] = { id: s.id, name: s.name, n: 0, wins: 0, pnlSol: 0 };
    for (const t of closed) {
      const s = by[t.strategyId];
      if (!s) continue;
      s.n++;
      if (t.pnlSol > 0) s.wins++;
      s.pnlSol += t.pnlSol;
    }
    for (const s of Object.values(by)) {
      s.winRate = s.n ? (s.wins / s.n) * 100 : 0;
      s.expectancy = s.n ? s.pnlSol / s.n : 0;
      s.state = this.blocked.has(s.id)
        ? "BLOCKED"
        : this.locked.has(s.id)
          ? "LOCKED"
          : this.armed.has(s.id)
            ? "ARMED"
            : "OFF";
    }
    return Object.values(by);
  }

  /** Optimizer: call after closes; re-scores every `optimizeEvery` auto closes. */
  maybeOptimize(closedAuto, force = false) {
    const a = this.cfg;
    if (!force && closedAuto.length - this.lastOptimizedAt < a.optimizeEvery)
      return null;
    this.lastOptimizedAt = closedAuto.length;
    this.runs++;
    const changes = [];
    for (const s of this.stats(closedAuto)) {
      if (
        s.n >= a.minSampleBlock &&
        s.expectancy < 0 &&
        !this.blocked.has(s.id)
      ) {
        this.blocked.add(s.id);
        this.armed.delete(s.id);
        this.locked.delete(s.id);
        changes.push(
          `blocked ${s.name} (${s.n} trades, ${s.expectancy.toFixed(4)} SOL/trade)`,
        );
      } else if (
        s.n >= a.minSampleArm &&
        s.expectancy > 0 &&
        !this.blocked.has(s.id) &&
        !this.locked.has(s.id)
      ) {
        this.locked.add(s.id);
        this.armed.add(s.id);
        changes.push(
          `locked in ${s.name} (${s.n} trades, +${s.expectancy.toFixed(4)} SOL/trade)`,
        );
      }
    }
    if (this.armed.size === 0) {
      const best = this.stats(closedAuto).sort(
        (x, y) => y.expectancy - x.expectancy,
      )[0];
      this.blocked.delete(best.id);
      this.armed.add(best.id);
      changes.push(
        `re-armed ${best.name} on probation (no strategy left armed)`,
      );
    }
    this.announce(
      `Optimizer run ${this.runs} on ${closedAuto.length} auto closes: ${changes.length ? changes.join("; ") : "no changes"}.`,
      "jev",
    );
    return changes;
  }

  toggleSkill(rule) {
    if (rule in this.skill) this.skill[rule] = !this.skill[rule];
    return this.skill[rule];
  }

  skillView() {
    return SKILL_RULES.map(([k, name, rule]) => ({
      id: k,
      name,
      rule,
      on: this.skill[k],
      count: this.skillCounts[k],
    }));
  }

  /** Trade only these strategy ids (null = every armed strategy). */
  setOnly(ids, label) {
    this.only = ids?.length ? new Set(ids) : null;
    for (const id of ids ?? []) {
      this.blocked.delete(id);
      this.armed.add(id);
    }
    this.announce(
      this.only
        ? `JEV ${label ?? "selection"} mode ON: auto-trading only ${[...this.only].map((i) => this.strategyName(i)).join(", ")}.`
        : "JEV selection mode OFF: every armed strategy trades again.",
      "jev",
    );
    return { only: this.only ? [...this.only] : null };
  }

  /** LT mode: when on, JEV auto-trades only the LT Selector's picks. */
  setLtMode(on) {
    if (on) {
      this.only = new Set(["lt"]);
      this.blocked.delete("lt");
      this.armed.add("lt");
      this.announce(
        "JEV LT mode ON: auto-trading only LT picks (sentiment, narrative, news, flow, safety).",
        "jev",
      );
    } else {
      this.only = null;
      this.announce(
        "JEV LT mode OFF: every armed strategy trades again.",
        "jev",
      );
    }
    return { ltMode: Boolean(this.only) };
  }

  toggle(id) {
    if (this.armed.has(id)) this.armed.delete(id);
    else {
      this.blocked.delete(id);
      this.armed.add(id);
    }
  }
}
