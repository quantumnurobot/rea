// 🖨 Practice report: what happened in the practice journal over the last N
// days, by strategy, by day and by book (simulator vs live-data practice),
// as a printable page. It reads the journal rows only; it predicts nothing.

import { positions, presetStats, journalStats, PROOF_TRADES } from "./paper.js?v=52bb0a10";

export const BOOK_LABEL = {
  "pwe.paper": "Live data practice · Base",
  "pwe.paper.solana": "Live data practice · Solana",
  "pwe.paper.sim.solana": "Simulator · Solana",
  "pwe.paper.sim.base": "Simulator · Base",
};

const dayKey = (iso, tz) => {
  try {
    return new Date(iso).toLocaleDateString("en-CA", { timeZone: tz });
  } catch {
    return String(iso).slice(0, 10);
  }
};

// rows: journal rows with .book (paper.closedFrom). Returns plain numbers.
export function buildReport(rows, { now = Date.now(), days = 3, tz } = {}) {
  const from = now - days * 86400000;
  const inRange = rows.filter((t) => {
    const ms = Date.parse(t.closedAt || "");
    return Number.isFinite(ms) && ms >= from && ms <= now;
  });
  const done = positions(inRange).filter((g) => !g.open);
  const all = journalStats(inRange);
  const books = new Map();
  for (const t of inRange) {
    const k = t.book || "pwe.paper";
    const list = books.get(k) || [];
    list.push(t);
    books.set(k, list);
  }
  const byBook = [...books.entries()].map(([k, list]) => {
    const s = journalStats(list);
    const [base, name] = k.split(/\.(?=pwe\d+$)/);
    const label =
      (BOOK_LABEL[base] || base) + (name ? ` · ${name.toUpperCase()}` : "");
    return { book: k, label, ...s };
  });
  const daysMap = new Map();
  for (const g of done) {
    const d = dayKey(g.closedAt, tz);
    const x = daysMap.get(d) || { day: d, trades: 0, wins: 0, pnlUsd: 0 };
    x.trades += 1;
    if (g.pnlUsd > 0) x.wins += 1;
    x.pnlUsd += g.pnlUsd;
    daysMap.set(d, x);
  }
  const byDay = [...daysMap.values()].sort((a, b) =>
    a.day.localeCompare(b.day),
  );
  const patterns = new Map();
  for (const g of done) {
    if (!g.pattern) continue;
    const x = patterns.get(g.pattern) || {
      pattern: g.pattern,
      trades: 0,
      wins: 0,
      pnlUsd: 0,
    };
    x.trades += 1;
    if (g.pnlUsd > 0) x.wins += 1;
    x.pnlUsd += g.pnlUsd;
    patterns.set(g.pattern, x);
  }
  const sorted = [...done].sort((a, b) => b.pnlUsd - a.pnlUsd);
  const rs = done.filter((g) => Number.isFinite(g.r));
  const grossWin = done
    .filter((g) => g.pnlUsd > 0)
    .reduce((s, g) => s + g.pnlUsd, 0);
  const grossLoss = -done
    .filter((g) => g.pnlUsd < 0)
    .reduce((s, g) => s + g.pnlUsd, 0);
  return {
    from: new Date(from).toISOString(),
    to: new Date(now).toISOString(),
    days,
    trades: all.count,
    sells: all.sells,
    wins: all.wins,
    losses: all.losses,
    winRate: all.winRate,
    realized: all.realized,
    avgR: rs.length ? rs.reduce((s, g) => s + g.r, 0) / rs.length : null,
    rCount: rs.length,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : null,
    shorts: done.filter((g) => g.side === "short").length,
    byStrategy: presetStats(inRange),
    byDay,
    byBook,
    byPattern: [...patterns.values()].sort((a, b) => b.trades - a.trades),
    best: sorted.slice(0, 5).filter((g) => g.pnlUsd > 0),
    worst: sorted
      .slice(-5)
      .reverse()
      .filter((g) => g.pnlUsd < 0),
  };
}

const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const usd = (n) =>
  !Number.isFinite(n)
    ? "–"
    : `${n < 0 ? "−" : n > 0 ? "+" : ""}$${Math.abs(n).toFixed(2)}`;
const pct = (n) => (Number.isFinite(n) ? `${n.toFixed(0)}%` : "–");
const rr = (n) =>
  Number.isFinite(n) ? `${n >= 0 ? "+" : ""}${n.toFixed(2)}R` : "–";
const cls = (n) => (n > 0 ? "up" : n < 0 ? "down" : "");

// One-line plain reading of the period, from the numbers only.
export function verdict(r) {
  if (!r.trades) return "No finished practice trades in this period.";
  const lead = r.byStrategy[0];
  const side =
    r.realized > 0 ? "ended up" : r.realized < 0 ? "ended down" : "ended flat";
  return (
    `${r.trades} finished practice trade${r.trades === 1 ? "" : "s"} ${side} ${usd(r.realized)}` +
    (r.winRate === null ? "" : `, ${pct(r.winRate)} winners`) +
    (lead ? `. Most trades came from ${lead.label} (${lead.count}).` : ".") +
    (r.trades < 30
      ? " That is a small sample: it shows what happened, not whether a strategy has an edge."
      : "")
  );
}

export function reportHtml(
  r,
  { title = "PWE Terminal · practice report", tz, generated = new Date() } = {},
) {
  const when = (iso) =>
    new Date(iso).toLocaleString([], {
      timeZone: tz,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  const table = (head, rows, empty) =>
    rows.length
      ? `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`
      : `<p class="muted">${empty}</p>`;
  const trade = (g) =>
    `<tr><td>${esc(g.symbol)}${g.side === "short" ? " <small>SHORT</small>" : ""}</td><td>${esc(g.presetLabel || g.preset || "–")}</td><td>${g.openedAt ? when(g.openedAt) : "–"}</td><td>${when(g.closedAt)}</td><td class="${cls(g.pnlUsd)}">${usd(g.pnlUsd)}</td><td>${rr(g.r)}</td></tr>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
body{font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:#0f172a;margin:32px auto;max-width:900px;padding:0 20px}
h1{font-size:22px;margin:0}h2{font-size:16px;margin:26px 0 8px;border-bottom:2px solid #2dd4bf;padding-bottom:4px}
.sub{color:#475569;margin:4px 0 16px}.muted{color:#64748b}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.kpis div{border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px}.kpis small{display:block;color:#64748b}.kpis b{font-size:18px}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:5px 8px;border-bottom:1px solid #e2e8f0}th{background:#f1f5f9}
.up{color:#15803d}.down{color:#b91c1c}.verdict{background:#f0fdfa;border-left:4px solid #2dd4bf;padding:10px 12px;margin:14px 0}
.bar{display:inline-block;height:8px;background:#2dd4bf;border-radius:4px;vertical-align:middle}
footer{margin-top:28px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px}
.noprint{margin:0 0 14px}@media print{.noprint{display:none}body{margin:0}}
</style></head><body>
<div class="noprint"><button onclick="print()">🖨 Print / save as PDF</button></div>
<h1>🐦 ${esc(title)}</h1>
<p class="sub">Last ${r.days} days · ${when(r.from)} → ${when(r.to)} · made ${when(generated.toISOString())}</p>
<div class="kpis">
<div><small>Finished trades</small><b>${r.trades}</b></div>
<div><small>Win rate</small><b>${pct(r.winRate)}</b> <small>${r.wins} won · ${r.losses} lost</small></div>
<div><small>Realized P&amp;L</small><b class="${cls(r.realized)}">${usd(r.realized)}</b></div>
<div><small>Average R · profit factor</small><b>${rr(r.avgR)}</b> <small>PF ${Number.isFinite(r.profitFactor) ? r.profitFactor.toFixed(2) : "–"} · ${r.rCount} trades had a planned stop</small></div>
</div>
<p class="verdict">${esc(verdict(r))}</p>
<h2>Strategies used</h2>
${table(
  [
    "Strategy",
    "Trades",
    "Win rate",
    "Avg R",
    "Total P&amp;L",
    `Toward ${PROOF_TRADES}-trade proof`,
  ],
  r.byStrategy.map(
    (s) =>
      `<tr><td>${esc(s.label)}</td><td>${s.count}</td><td>${pct(s.winRate)} <small>(${s.wins}/${s.count})</small></td><td class="${cls(s.avgR)}">${rr(s.avgR)}</td><td class="${cls(s.pnlUsd)}">${usd(s.pnlUsd)}</td><td><span class="bar" style="width:${Math.max(2, s.progress * 120).toFixed(0)}px"></span> ${s.count}/${PROOF_TRADES}</td></tr>`,
  ),
  "No finished trades in this period.",
)}
<h2>Day by day</h2>
${table(
  ["Day", "Trades", "Winners", "P&amp;L"],
  r.byDay.map(
    (d) =>
      `<tr><td>${esc(d.day)}</td><td>${d.trades}</td><td>${d.wins} (${pct((d.wins / d.trades) * 100)})</td><td class="${cls(d.pnlUsd)}">${usd(d.pnlUsd)}</td></tr>`,
  ),
  "No trades closed in this period.",
)}
<h2>Where the trades ran</h2>
${table(
  ["Book", "Trades", "Win rate", "Realized"],
  r.byBook.map(
    (b) =>
      `<tr><td>${esc(b.label)}</td><td>${b.count}</td><td>${pct(b.winRate)}</td><td class="${cls(b.realized)}">${usd(b.realized)}</td></tr>`,
  ),
  "No practice books had activity.",
)}
${
  r.byPattern.length
    ? `<h2>Chart patterns at entry</h2>${table(
        ["Pattern", "Trades", "Winners", "P&amp;L"],
        r.byPattern.map(
          (p) =>
            `<tr><td>${esc(p.pattern)}</td><td>${p.trades}</td><td>${p.wins}</td><td class="${cls(p.pnlUsd)}">${usd(p.pnlUsd)}</td></tr>`,
        ),
        "",
      )}`
    : ""
}
<h2>Best trades</h2>
${table(["Coin", "Strategy", "Opened", "Closed", "P&amp;L", "R"], r.best.map(trade), "No winning trades in this period.")}
<h2>Worst trades</h2>
${table(["Coin", "Strategy", "Opened", "Closed", "P&amp;L", "R"], r.worst.map(trade), "No losing trades in this period.")}
<footer>Practice trades only: paper money, nothing was sent to any chain. A trade = one position with all its partial sells (TP1–TP3) together. R = P&amp;L ÷ money at risk at the planned stop. Simulator results come from made-up launches and are not evidence for real markets. Live-data practice fills skip some real costs. A strategy shows an edge only after ${PROOF_TRADES}+ trades with average R above +0.1 after costs. Past results don't predict future ones. Not financial advice.</footer>
</body></html>`;
}

// ⏱ What worked in the last N hours (Eugenius, 2026-12-21: "analyze last 3
// hours of trading and improve the auto trading"): trades, win rate, average
// win and loss, and the same split by how the trade opened and what closed
// it. Past practice only; it predicts nothing.
export function entryType(why) {
  const w = String(why || "");
  if (!w) return "not recorded";
  if (/Flow/.test(w)) return "⚡ Flow";
  if (/pump\.fun live/.test(w)) return "🔴 pump.fun burst";
  if (/Agents snipe/.test(w)) return "🎯 Agents snipe";
  if (/PWE CALL/.test(w)) return "📣 CALL +3";
  if (/[Ww]ave[- ]?0|🌊/.test(w)) return "🌊 Wave 0";
  if (/0\.786|📐/.test(w)) return "📐 0.786 Fib";
  if (/EMA/.test(w)) return "📈 EMA";
  if (/Micro|🔬/.test(w)) return "🔬 Micro";
  if (/PWE Small Fry|🎒/.test(w)) return "🎒 PWE Small Fry";
  if (/High-Cap Dip|🏔/.test(w)) return "🏔 High-Cap Dip";
  if (/Prime Swing Pro|🔱/.test(w)) return "🔱 Prime Swing Pro";
  if (/Green Only/.test(w)) return "🟢 Green Only";
  if (/DEV|[Dd]ev injection|💉/.test(w)) return "💉 Dev";
  if (/^Voice/.test(w)) return "🎙 Voice";
  if (/^Manual|✋/.test(w)) return "✋ Manual";
  return "🤖 Strategy signal";
}
export function exitType(why) {
  const w = String(why || "");
  if (!w) return "not recorded";
  if (/^manual|SELL NOW|💰/i.test(w)) return "✋ Manual sell";
  if (/RUG|rug|🚨/.test(w)) return "🚨 Rug alarm";
  if (/^🔴 Red candle/u.test(w)) return "🔴 Red candle";
  if (/[Tt]railing/.test(w)) return "🎯 Trailing stop";
  if (/Stop-loss|🛑|SL/.test(w)) return "🛑 Stop-loss";
  if (/TP|[Tt]arget|take|🪜/.test(w)) return "💰 Take profit";
  if (/[Dd]rawdown/.test(w)) return "📉 Drawdown";
  if (/max hold|[Tt]ime/.test(w)) return "⏱ Max hold";
  return (
    w
      .replace(/[:(].*$/, "")
      .trim()
      .slice(0, 30) || "other"
  );
}
function groupStats(list, keyOf) {
  const m = new Map();
  for (const g of list) {
    const k = keyOf(g);
    const x = m.get(k) || { key: k, trades: 0, wins: 0, pnlUsd: 0 };
    x.trades += 1;
    if (g.pnlUsd > 0) x.wins += 1;
    x.pnlUsd += g.pnlUsd;
    m.set(k, x);
  }
  return [...m.values()]
    .map((x) => ({ ...x, winRate: x.trades ? x.wins / x.trades : null }))
    .sort((a, b) => a.pnlUsd - b.pnlUsd);
}
export function analyzeHours(rows, { now = Date.now(), hours = 3 } = {}) {
  const from = now - hours * 3600000;
  const inRange = rows.filter((t) => {
    const ms = Date.parse(t.closedAt || "");
    return Number.isFinite(ms) && ms >= from && ms <= now;
  });
  const done = positions(inRange).filter((g) => !g.open);
  const wins = done.filter((g) => g.pnlUsd > 0);
  const losses = done.filter((g) => g.pnlUsd <= 0);
  const avg = (l) =>
    l.length ? l.reduce((a, g) => a + g.pnlUsd, 0) / l.length : null;
  const holdMin = (g) =>
    g.openedAt
      ? (Date.parse(g.closedAt) - Date.parse(g.openedAt)) / 60000
      : null;
  const holds = (l) => {
    const h = l.map(holdMin).filter((x) => x != null);
    return h.length ? h.reduce((a, b) => a + b, 0) / h.length : null;
  };
  return {
    hours,
    trades: done.length,
    wins: wins.length,
    winRate: done.length ? wins.length / done.length : null,
    pnlUsd: done.reduce((a, g) => a + g.pnlUsd, 0),
    avgWin: avg(wins),
    avgLoss: avg(losses),
    holdWinMin: holds(wins),
    holdLossMin: holds(losses),
    byEntry: groupStats(done, (g) => entryType(g.entryWhy)),
    byExit: groupStats(done, (g) => exitType(g.exitWhy)),
    byCoin: groupStats(done, (g) => g.symbol || "?").slice(0, 8),
    list: done
      .sort((a, b) => Date.parse(b.closedAt) - Date.parse(a.closedAt))
      .map((g) => ({
        symbol: g.symbol,
        pnlUsd: g.pnlUsd,
        pct: g.costUsd > 0 ? (g.pnlUsd / g.costUsd) * 100 : null,
        entry: entryType(g.entryWhy),
        exit: exitType(g.exitWhy),
        holdMin: holdMin(g),
        closedAt: g.closedAt,
      })),
  };
}
export function analysisText(a) {
  const $ = (v) =>
    v == null ? "–" : `${v < 0 ? "−" : "+"}$${Math.abs(v).toFixed(2)}`;
  const pct = (v) => (v == null ? "–" : `${Math.round(v * 100)}%`);
  const min = (v) => (v == null ? "–" : `${v.toFixed(1)} min`);
  const grp = (l) =>
    l
      .map(
        (x) =>
          `  ${x.key}: ${x.trades} trades, ${x.wins} wins (${pct(x.winRate)}), ${$(x.pnlUsd)}`,
      )
      .join("\n") || "  –";
  return [
    `PWE practice · last ${a.hours} h · ${a.trades} closed trades`,
    `Wins ${a.wins} (${pct(a.winRate)} vs a 50% coin flip) · total ${$(a.pnlUsd)}`,
    `Average win ${$(a.avgWin)} held ${min(a.holdWinMin)} · average loss ${$(a.avgLoss)} held ${min(a.holdLossMin)}`,
    `By how it opened:`,
    grp(a.byEntry),
    `By what closed it:`,
    grp(a.byExit),
    `Worst coins:`,
    grp(a.byCoin),
    `Trades (newest first):`,
    ...a.list
      .slice(0, 40)
      .map(
        (t) =>
          `  ${t.symbol} ${$(t.pnlUsd)} (${t.pct == null ? "–" : t.pct.toFixed(1) + "%"}) · ${t.entry} → ${t.exit} · ${min(t.holdMin)}`,
      ),
    `Past practice only, not a forecast.`,
  ].join("\n");
}
