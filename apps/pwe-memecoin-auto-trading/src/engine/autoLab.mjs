// JEV Strategy Lab: JEV writes its own strategies from the narratives and the market's
// sentiment, shadow-tests each one on paper (no SOL spent), promotes winners into the
// live line-up and retires losers.
import { changePct } from "../util.mjs";
import { narrativeOf } from "./pakwoneCode.mjs";

const TRIGGERS = [
  {
    id: "mom",
    name: "momentum",
    test: (t, now) => changePct(t, now, 30) >= 10,
  },
  {
    id: "bs",
    name: "buy pressure",
    test: (t) => t.buys5m >= t.sells5m * 1.5 && t.buys5m >= 20,
  },
  {
    id: "smart",
    name: "smart money",
    test: (t, now) => t.smartBuys.some((b) => b.t >= now - 120),
  },
  {
    id: "dip",
    name: "dip buy",
    test: (t, now) => changePct(t, now, 60) <= -15 && changePct(t, now, 10) > 2,
  },
];
const STAGES = ["new", "final", "migrated"];
const SHADOW = { tpPct: 30, slPct: -15, maxHoldSec: 180, feePct: 2 };

export class AutoLab {
  constructor(seedRng) {
    this.r = seedRng;
    this.seq = 0;
    this.candidates = [];
    this.lastGen = -Infinity;
    this.log = [];
  }

  /** Write new candidate strategies from the top narratives and the current mood. */
  generate(now, narratives, sentiment, force = false) {
    if (!force && now - this.lastGen < 120) return [];
    this.lastGen = now;
    const active = this.candidates.filter((c) => c.state !== "retired");
    const made = [];
    const top = narratives.slice(0, 3).map((n) => n.name);
    for (const narr of top) {
      if (active.length + made.length >= 12) break;
      const trig = TRIGGERS[Math.floor(this.r() * TRIGGERS.length)];
      const stage = STAGES[Math.floor(this.r() * STAGES.length)];
      const key = `${narr}|${sentiment.mood}|${stage}|${trig.id}`;
      if (this.candidates.some((c) => c.key === key && c.state !== "retired"))
        continue;
      const c = {
        id: `auto${++this.seq}`,
        key,
        narrative: narr,
        mood: sentiment.mood,
        stage,
        trigger: trig.id,
        name: `JEV Auto · ${narr} · ${sentiment.mood} · ${stage} · ${trig.name}`,
        rules: `Buy ${stage === "final" ? "final-stretch" : stage} ${narr} coins on ${trig.name} while the market mood is ${sentiment.mood}.`,
        born: now,
        state: "testing",
        shadowOpen: new Map(),
        shadow: [],
        seen: new Set(),
      };
      made.push(c);
      this.candidates.push(c);
      this.note(now, `wrote ${c.name}`);
    }
    return made;
  }

  matches(c, tok, now, sentiment) {
    if (tok.rugged || tok.stage === "dead" || tok.stage !== c.stage)
      return false;
    if (narrativeOf(tok) !== c.narrative) return false;
    if (sentiment.mood !== c.mood) return false;
    return TRIGGERS.find((x) => x.id === c.trigger).test(tok, now);
  }

  /** Shadow-test every candidate, then promote or retire. */
  step(tokens, now, sentiment) {
    for (const c of this.candidates) {
      if (c.state === "retired") continue;
      // shadow exits
      for (const [id, s] of c.shadowOpen) {
        const tok = tokens.get(id);
        const px = tok?.priceUsd ?? 0;
        const pnl =
          s.entry > 0 ? (px / s.entry - 1) * 100 - SHADOW.feePct : -100;
        const hold = now - s.t;
        if (
          !tok ||
          tok.rugged ||
          pnl >= SHADOW.tpPct ||
          pnl <= SHADOW.slPct ||
          hold >= SHADOW.maxHoldSec
        ) {
          c.shadow.push({
            symbol: s.symbol,
            pnlPct: Math.round(pnl * 10) / 10,
            holdSec: hold,
          });
          c.shadowOpen.delete(id);
        }
      }
      // shadow entries
      if (c.shadowOpen.size < 3)
        for (const tok of tokens.values()) {
          if (c.seen.has(tok.id) || !this.matches(c, tok, now, sentiment))
            continue;
          c.seen.add(tok.id);
          c.shadowOpen.set(tok.id, {
            entry: tok.priceUsd,
            t: now,
            symbol: tok.symbol,
          });
          if (c.shadowOpen.size >= 3) break;
        }
      // verdict
      const st = this.stats(c);
      if (c.state === "testing" && st.n >= 8) {
        if (st.avgPct > 2 && st.winRate >= 45) {
          c.state = "live";
          c.promotedAt = now;
          this.note(
            now,
            `promoted ${c.name} (${st.n} shadow trades, ${st.winRate}% win, avg ${st.avgPct}%)`,
            "promote",
          );
        } else if (st.avgPct < -2 || (st.n >= 16 && st.avgPct <= 2)) {
          c.state = "retired";
          this.note(
            now,
            `retired ${c.name} (avg ${st.avgPct}% over ${st.n} shadow trades)`,
            "retire",
          );
        }
      } else if (c.state === "live" && st.n >= 20 && st.recentAvg < -3) {
        c.state = "retired";
        this.note(
          now,
          `retired live ${c.name}: last 10 shadow trades average ${st.recentAvg}%`,
          "retire",
        );
      }
    }
  }

  stats(c) {
    const n = c.shadow.length;
    const wins = c.shadow.filter((x) => x.pnlPct > 0).length;
    const avg = n ? c.shadow.reduce((a, x) => a + x.pnlPct, 0) / n : 0;
    const last = c.shadow.slice(-10);
    const recentAvg = last.length
      ? last.reduce((a, x) => a + x.pnlPct, 0) / last.length
      : 0;
    return {
      n,
      winRate: n ? Math.round((wins / n) * 100) : 0,
      avgPct: Math.round(avg * 10) / 10,
      recentAvg: Math.round(recentAvg * 10) / 10,
      open: c.shadowOpen.size,
    };
  }

  note(t, text, kind = "lab") {
    this.log.push({ t, text, kind });
    if (this.log.length > 60) this.log.shift();
  }

  /** Live candidates as JEV strategies. */
  liveStrategies(getSentiment) {
    return this.candidates
      .filter((c) => c.state === "live")
      .map((c) => ({
        id: c.id,
        name: c.name.replace("JEV Auto · ", "Auto · "),
        auto: true,
        signal: (tok, ctx) =>
          this.matches(c, tok, ctx.now, getSentiment())
            ? { score: 55, why: `${c.rules} (shadow-proven)` }
            : null,
      }));
  }

  promote(id) {
    const c = this.candidates.find((x) => x.id === id);
    if (c && c.state !== "live") {
      c.state = "live";
      this.note(c.born, `promoted ${c.name} by hand`, "promote");
    }
    return Boolean(c);
  }

  retire(id) {
    const c = this.candidates.find((x) => x.id === id);
    if (c) c.state = "retired";
    return Boolean(c);
  }

  view() {
    return {
      candidates: this.candidates
        .slice()
        .sort(
          (a, b) =>
            ({ live: 0, testing: 1, retired: 2 })[a.state] -
              { live: 0, testing: 1, retired: 2 }[b.state] || b.born - a.born,
        )
        .slice(0, 30)
        .map((c) => ({
          id: c.id,
          name: c.name,
          rules: c.rules,
          narrative: c.narrative,
          mood: c.mood,
          stage: c.stage,
          trigger: c.trigger,
          state: c.state,
          born: c.born,
          ...this.stats(c),
        })),
      log: this.log.slice(-20).reverse(),
      shadowRules: SHADOW,
    };
  }
}
