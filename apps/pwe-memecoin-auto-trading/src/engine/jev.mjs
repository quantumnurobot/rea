// JEV: the autonomous PWE engine. Picks strategies, arms proven ones, blocks losers,
// and enforces the desk's risk caps. All orders it makes go to the paper broker.
import { gradeRank } from "../config.mjs";
import { changePct } from "../util.mjs";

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
];

export class Jev {
  constructor(cfg, { announce = () => {} } = {}) {
    this.cfg = cfg;
    this.announce = announce;
    this.armed = new Set(STRATEGIES.map((s) => s.id));
    this.blocked = new Set();
    this.locked = new Set();
    this.traded = new Set();
    this.halted = false;
    this.lastOptimizedAt = 0;
    this.runs = 0;
  }

  strategyName(id) {
    return STRATEGIES.find((s) => s.id === id)?.name ?? id;
  }

  /** Candidate buys for this tick, best first, already filtered by every cap. */
  decide({ tokens, broker, scout, erp, now, sessionStartEquity }) {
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
    const ctx = { now, fastEntryMin: erp.fastEntryMinPct() };
    const picks = [];
    for (const tok of tokens.values()) {
      if (tok.stage === "dead" || tok.rugged || broker.positions.has(tok.id))
        continue;
      const risk = scout(tok);
      if (gradeRank(risk.grade) > gradeRank(a.maxGrade)) continue;
      for (const s of STRATEGIES) {
        if (!this.armed.has(s.id) || this.traded.has(`${s.id}:${tok.id}`))
          continue;
        const sig = s.signal(tok, ctx);
        if (sig) picks.push({ token: tok, strategy: s, risk, ...sig });
      }
    }
    picks.sort((x, y) => y.score - x.score);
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

  /** One entry per strategy per token, so a strategy never re-buys the same coin. */
  markTraded(strategyId, tokenId) {
    this.traded.add(`${strategyId}:${tokenId}`);
  }

  stats(closed) {
    const by = {};
    for (const s of STRATEGIES)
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

  toggle(id) {
    if (this.armed.has(id)) this.armed.delete(id);
    else {
      this.blocked.delete(id);
      this.armed.add(id);
    }
  }
}
