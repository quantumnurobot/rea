// ⚑ The winning flag (Eugenius, 2026-12-29: "save the beginners strategy as
// the best % gained and put a winning flag on it thus far of auto trading").
// A saved tally of every finished Auto trade per strategy. The strategy with
// the best average gain per trade wears the flag, until another one beats it.
// The journal keeps only its newest sells and Reset clears it; the tally
// stays. Simulated and real prices are never mixed. Past practice, not a
// forecast. Pure functions, unit tested.

import { SNIPE_WHY } from "./agents.js?v=c6790072";
import { evidence, returnsOf, EXTRA_COST_PCT, NEED } from "./proof.js?v=c6790072";

export const MIN_TRADES = NEED.start; // fewer could be one lucky coin
export const BEGIN = "agents"; // the tag 🏁 Begin's snipes carry
const BEGIN_LABEL = "🏁 Begin · AI Agents snipe";

export const emptyTally = () => ({ sim: null, real: null });
const isKind = (k) =>
  k && typeof k.upto === "string" && k.by && typeof k.by === "object";
export const readTally = (v) => ({
  sim: isKind(v?.sim) ? v.sim : null,
  real: isKind(v?.real) ? v.real : null,
});

// Begin's snipes beside the coin on the chart were saved without a strategy
// until 2026-12-29; the reason for the buy still names them.
export const named = (row) =>
  row.preset === BEGIN ||
  (!row.preset && String(row.entryWhy || "").startsWith(SNIPE_WHY))
    ? { ...row, preset: BEGIN, presetLabel: BEGIN_LABEL }
    : row;

// Adds the trades that closed since the last look, each one once. `trades`
// are whole trades (paper.positions) of one kind.
export function addTrades(kind, trades, { rules, sim }) {
  const upto = kind?.upto || "";
  const fresh = trades.filter((t) => !t.open && String(t.closedAt) > upto);
  if (!fresh.length) return kind;
  const by = { ...kind?.by };
  const { list } = evidence(fresh, { rules });
  const rets = returnsOf(list, sim ? 0 : EXTRA_COST_PCT);
  list.forEach((t, i) => {
    if (!t.preset) return; // nobody knows what bought it
    const s = by[t.preset] || { n: 0, wins: 0, pct: 0, usd: 0 };
    by[t.preset] = {
      label: t.presetLabel || t.preset,
      n: s.n + 1,
      wins: s.wins + (rets[i].pct > 0 ? 1 : 0),
      pct: s.pct + rets[i].pct,
      usd: s.usd + t.pnlUsd,
    };
  });
  const last = fresh.reduce(
    (m, t) => (String(t.closedAt) > m ? String(t.closedAt) : m),
    upto,
  );
  return { upto: last, by };
}

// Every strategy with its average gain per trade, best first.
export const standings = (kind) =>
  Object.entries(kind?.by || {})
    .map(([key, s]) => ({ key, ...s, avg: s.pct / s.n }))
    .sort((a, b) => b.avg - a.avg);

// The flag goes to the best one with enough trades that is ahead at all.
export const winnerOf = (kind) =>
  standings(kind).find((s) => s.n >= MIN_TRADES && s.avg > 0) || null;
