// 🌊 Elliott wave count: the numbers 0 to 5 on the swings of a chart.
// 0 is a low; 1, 3 and 5 are tops, 2 and 4 the pullbacks between them.
// The count keeps the three usual rules, and starts again from the newest low
// when one breaks: 2 holds above 0, 3 goes above 1, and 4 holds above 1.
// (The rule that 3 is never the shortest wave ends the count before a 5.)
//
// A number appears only once the price has turned away from it, so it comes a
// little late and never moves. A count of what happened, not a forecast.
import { swings } from "./sophonics.js?v=4d98d802";

// rows: candles, oldest first; pct: how far a swing must turn to count.
// -> [{ time, price, n, low }], n is 0-5, or null where the count broke down.
export function countWaves(rows, pct = 5) {
  const out = [];
  let w = []; // the prices of the running count, w[0] is point 0
  const add = (p, n) =>
    out.push({ time: p.time, price: p.price, n, low: p.kind === "low" });
  for (const p of swings(rows, pct).filter((q) => !q.open)) {
    const n = w.length;
    const low = p.kind === "low";
    const ok =
      n === 1 ||
      (n === 2 && p.price > w[0]) ||
      (n === 3 && p.price > w[1]) ||
      (n === 4 && p.price > w[1]) ||
      (n === 5 && p.price > w[3] && !shortest3(w, p.price));
    if (n && ok) {
      add(p, n);
      w = n === 5 ? [] : [...w, p.price];
    } else if (low) {
      add(p, 0);
      w = [p.price];
    } else {
      add(p, null);
      w = [];
    }
  }
  return out;
}
const shortest3 = (w, top5) => {
  const three = w[3] / w[2];
  return three < w[1] / w[0] && three < top5 / w[4];
};
