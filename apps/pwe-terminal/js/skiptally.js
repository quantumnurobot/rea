// 📊 Skipped since start (Eugenius, 2026-12-31: yes to "a running tally that
// counts how many coins each gate skipped, so we can see which one to
// loosen"). Every reason Auto gives for leaving a coin alone is sorted into a
// gate by its leading mark or words, and each coin and reason is counted once.
// Scans that found no launch young enough count apart. Pure functions, tested.

// [key, label, test]. First match wins, so the narrow ones come first.
export const GATES = [
  [
    "trip",
    "💸 cost of a quick buy and sell",
    (w) => /^🧯/.test(w) && /buying and selling|both ways/.test(w),
  ],
  ["tiny", "🧯 pool too small", (w) => /^🧯/.test(w)],
  ["ema", "📈 EMA 20/50 close", (w) => /^📈/.test(w)],
  ["shade", "🟢 green candle", (w) => /^(🟢|🎨|🟩)/u.test(w)],
  ["poc", "🧲 POC", (w) => /^🧲/.test(w)],
  ["crowd", "🧠 crowd checks", (w) => /^🧠/.test(w)],
  ["crash", "🔮 crash chance", (w) => /^🔮/.test(w)],
  ["pak", "🧭 Pakwone check", (w) => /^🧭/.test(w)],
  ["mood", "🧊 cold market", (w) => /^🧊/.test(w)],
  ["fees", "💸 move too small for fees", (w) => /^💸/.test(w)],
  ["bundle", "📦 bundle check", (w) => /^📦/.test(w)],
  ["safety", "🛡 safety and daily stop", (w) => /^🛡/.test(w)],
  ["rug", "🚨 rug check", (w) => /^(🚨|🗑)/u.test(w) || /\brug\b/i.test(w)],
  ["dev", "👨‍💻 dev wallet", (w) => /^👨/u.test(w) || /\bdev\b/i.test(w)],
  [
    "strategy",
    "🎯 strategy rules",
    (w) => /^(🏁|🌊|🎒|🐦|🧱|📋|🎯|🔴|⚡)/u.test(w),
  ],
];
export const OTHER = ["other", "… other reasons"];
export const SCANS = ["scan", "⏱ scans with no launch young enough"];

export function gateOf(why) {
  const w = String(why || "").trim();
  for (const [key, label, test] of GATES) if (test(w)) return { key, label };
  return { key: OTHER[0], label: OTHER[1] };
}

export function newTally(now = Date.now()) {
  return { since: now, seen: new Map(), scans: 0 };
}
// One reason; the same coin and reason again doesn't count twice.
export function note(t, why) {
  if (!why) return;
  const g = gateOf(why);
  if (!t.seen.has(g.key))
    t.seen.set(g.key, { label: g.label, whys: new Set() });
  t.seen.get(g.key).whys.add(String(why));
}
export const noteScan = (t) => void (t.scans += 1);

// [{ key, label, n }], most first; scans last when there are any.
export function rows(t) {
  const out = [...t.seen.entries()]
    .map(([key, v]) => ({ key, label: v.label, n: v.whys.size }))
    .sort((a, b) => b.n - a.n);
  if (t.scans) out.push({ key: SCANS[0], label: SCANS[1], n: t.scans });
  return out;
}
export const topGate = (t) => rows(t).find((r) => r.key !== SCANS[0]) || null;
