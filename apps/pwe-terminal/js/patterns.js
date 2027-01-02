// 🐦 Hummingbird pattern lens: finds classic chart patterns (the ones forex
// traders use) on the coin's candles, so they can be drawn on the chart, and
// says which PWE strategy fits each one.
//
// Rules kept from the forex data-tools skill: a pattern is described, never
// turned into a "buy now" call. Each one carries its own HISTORICAL hit rate
// (replayed on past candles, compared with a 50/50 coin flip) and, once there
// are practice trades, how practice trades taken during it went. Past results
// don't predict future ones, and replays don't model fees or slippage.

export const PATTERNS = {
  doubleBottom: { name: "Double bottom", bias: "bull" },
  doubleTop: { name: "Double top", bias: "bear" },
  invHeadShoulders: { name: "Inverse head & shoulders", bias: "bull" },
  headShoulders: { name: "Head & shoulders", bias: "bear" },
  ascTriangle: { name: "Ascending triangle", bias: "bull" },
  descTriangle: { name: "Descending triangle", bias: "bear" },
  symTriangle: { name: "Symmetrical triangle", bias: "neutral" },
  risingWedge: { name: "Rising wedge", bias: "bear" },
  fallingWedge: { name: "Falling wedge", bias: "bull" },
  bullFlag: { name: "Bull flag", bias: "bull" },
  bearFlag: { name: "Bear flag", bias: "bear" },
};

// Which PWE strategy fits a pattern. "wait" and "avoid" are not strategies:
// they say the pattern has no long setup yet (shorts are practice only).
export const FITS = {
  doubleBottom: {
    strategy: "hummingbird",
    why: "buy the retest of the neckline, stop under the lows",
  },
  invHeadShoulders: {
    strategy: "hummingbird",
    why: "pullback to the neckline after the break",
  },
  fallingWedge: {
    strategy: "elliott",
    why: "a wedge often ends a wave 2 or 4 correction",
  },
  ascTriangle: {
    strategy: "breakout",
    why: "a close above the flat roof on expanding ATR",
  },
  bullFlag: {
    strategy: "breakout",
    why: "a break of the flag high continues the pole",
  },
  symTriangle: { strategy: "wait", why: "wait for the break, either way" },
  doubleTop: { strategy: "avoid", why: "no long setup: protect profits" },
  headShoulders: { strategy: "avoid", why: "no long setup: protect profits" },
  descTriangle: { strategy: "avoid", why: "sellers lean on a flat floor" },
  risingWedge: { strategy: "avoid", why: "buyers are tiring: tighten stops" },
  bearFlag: { strategy: "avoid", why: "the drop may continue" },
};

// Swing highs and lows: a candle whose high (low) is the highest (lowest)
// of the k candles each side. Returns them oldest first.
export function pivots(rows, k = 3) {
  const out = [];
  for (let i = k; i < rows.length - k; i++) {
    let hi = true;
    let lo = true;
    for (let j = i - k; j <= i + k; j++) {
      if (j === i) continue;
      // Ties: the first of two equal extremes counts.
      if (j < i ? rows[j].high >= rows[i].high : rows[j].high > rows[i].high)
        hi = false;
      if (j < i ? rows[j].low <= rows[i].low : rows[j].low < rows[i].low)
        lo = false;
    }
    if (hi) out.push({ i, price: rows[i].high, type: "H" });
    if (lo) out.push({ i, price: rows[i].low, type: "L" });
  }
  return out;
}

function atr(rows, end, n = 14) {
  let s = 0;
  let c = 0;
  for (let i = Math.max(0, end - n + 1); i <= end; i++, c++)
    s += rows[i].high - rows[i].low;
  return c ? s / c : 0;
}

// Least-squares slope of points {i, price}, in price per candle.
function fit(pts) {
  const n = pts.length;
  const mx = pts.reduce((a, p) => a + p.i, 0) / n;
  const my = pts.reduce((a, p) => a + p.price, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of pts) {
    num += (p.i - mx) * (p.price - my);
    den += (p.i - mx) ** 2;
  }
  const slope = den ? num / den : 0;
  return { slope, at: (i) => my + slope * (i - mx) };
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;

function make(key, start, end, lines, extra) {
  return { key, ...PATTERNS[key], start, end, lines, ...extra };
}

// Patterns visible at the last candle (newest first). Each has the candle
// range it covers, lines to draw [[{i,price},{i,price}], ...], labelled
// points, the breakout level, a measured-move target and the level that
// invalidates it.
export function detect(rows, { k = 3, maxAge = 40 } = {}) {
  const n = rows.length;
  if (n < 20) return [];
  const last = n - 1;
  const a = atr(rows, last) || rows[last].close * 0.01;
  const tol = a * 0.8;
  const pv = pivots(rows, k).filter((p) => last - p.i <= maxAge + 20);
  const H = pv.filter((p) => p.type === "H");
  const L = pv.filter((p) => p.type === "L");
  const close = rows[last].close;
  const out = [];

  // Double bottom / top: two matching extremes with a clear bounce between.
  const [l1, l2] = L.slice(-2);
  if (l1 && l2 && l2.i - l1.i >= 4 && last - l2.i <= maxAge) {
    const mid = H.filter((h) => h.i > l1.i && h.i < l2.i).at(-1);
    if (
      mid &&
      near(l1.price, l2.price, tol) &&
      mid.price - Math.max(l1.price, l2.price) > 1.5 * tol
    ) {
      const floor = Math.min(l1.price, l2.price);
      out.push(
        make(
          "doubleBottom",
          l1.i,
          last,
          [
            [l1, mid],
            [mid, l2],
            [
              { i: l1.i, price: mid.price },
              { i: last, price: mid.price },
            ],
          ],
          {
            points: [
              { ...l1, label: "B1" },
              { ...l2, label: "B2" },
              { ...mid, label: "neck" },
            ],
            breakout: mid.price,
            target: mid.price + (mid.price - floor),
            invalid: floor,
          },
        ),
      );
    }
  }
  const [h1, h2] = H.slice(-2);
  if (h1 && h2 && h2.i - h1.i >= 4 && last - h2.i <= maxAge) {
    const mid = L.filter((l) => l.i > h1.i && l.i < h2.i).at(-1);
    if (
      mid &&
      near(h1.price, h2.price, tol) &&
      Math.min(h1.price, h2.price) - mid.price > 1.5 * tol
    ) {
      const roof = Math.max(h1.price, h2.price);
      out.push(
        make(
          "doubleTop",
          h1.i,
          last,
          [
            [h1, mid],
            [mid, h2],
            [
              { i: h1.i, price: mid.price },
              { i: last, price: mid.price },
            ],
          ],
          {
            points: [
              { ...h1, label: "T1" },
              { ...h2, label: "T2" },
              { ...mid, label: "neck" },
            ],
            breakout: mid.price,
            target: mid.price - (roof - mid.price),
            invalid: roof,
          },
        ),
      );
    }
  }

  // Head & shoulders (and inverse): three extremes, the middle one furthest.
  const hs = (ext, key, up) => {
    if (ext.length < 3) return;
    const [s1, hd, s2] = ext.slice(-3);
    if (last - s2.i > maxAge) return;
    const beyond = up
      ? hd.price > s1.price && hd.price > s2.price
      : hd.price < s1.price && hd.price < s2.price;
    if (!beyond || !near(s1.price, s2.price, tol * 1.5)) return;
    if (Math.abs(hd.price - (s1.price + s2.price) / 2) < 1.5 * tol) return;
    const opp = up ? L : H;
    const n1 = opp.filter((p) => p.i > s1.i && p.i < hd.i).at(-1);
    const n2 = opp.filter((p) => p.i > hd.i && p.i < s2.i).at(-1);
    if (!n1 || !n2) return;
    const neck = fit([n1, n2]);
    const neckNow = neck.at(last);
    const depth = Math.abs(hd.price - neck.at(hd.i));
    out.push(
      make(
        key,
        s1.i,
        last,
        [
          [s1, n1],
          [n1, hd],
          [hd, n2],
          [n2, s2],
          [
            { i: s1.i, price: neck.at(s1.i) },
            { i: last, price: neckNow },
          ],
        ],
        {
          points: [
            { ...s1, label: "S" },
            { ...hd, label: "H" },
            { ...s2, label: "S" },
          ],
          breakout: neckNow,
          target: up ? neckNow - depth : neckNow + depth,
          invalid: hd.price,
        },
      ),
    );
  };
  hs(H, "headShoulders", true);
  hs(L, "invHeadShoulders", false);

  // Triangles and wedges: the last three swing highs and lows converge.
  const th = H.slice(-3);
  const tl = L.slice(-3);
  if (th.length === 3 && tl.length === 3) {
    const start = Math.min(th[0].i, tl[0].i);
    const span = last - start;
    if (span >= 8 && last - Math.max(th[2].i, tl[2].i) <= maxAge / 2) {
      const fh = fit(th);
      const fl = fit(tl);
      const flat = a * 0.05; // price per candle that still counts as flat
      const wNow = fh.at(last) - fl.at(last);
      const wStart = fh.at(start) - fl.at(start);
      const converging = wNow > 0 && wNow < wStart * 0.8;
      let key = null;
      if (converging) {
        if (Math.abs(fh.slope) <= flat && fl.slope > flat) key = "ascTriangle";
        else if (Math.abs(fl.slope) <= flat && fh.slope < -flat)
          key = "descTriangle";
        else if (fh.slope < -flat && fl.slope > flat) key = "symTriangle";
        else if (fh.slope > flat && fl.slope > flat) key = "risingWedge";
        else if (fh.slope < -flat && fl.slope < -flat) key = "fallingWedge";
      }
      if (key) {
        const bull = PATTERNS[key].bias !== "bear";
        out.push(
          make(
            key,
            start,
            last,
            [
              [
                { i: start, price: fh.at(start) },
                { i: last, price: fh.at(last) },
              ],
              [
                { i: start, price: fl.at(start) },
                { i: last, price: fl.at(last) },
              ],
            ],
            {
              points: [],
              breakout: bull ? fh.at(last) : fl.at(last),
              target: bull ? fh.at(last) + wStart : fl.at(last) - wStart,
              invalid: bull ? fl.at(last) : fh.at(last),
            },
          ),
        );
      }
    }
  }

  // Flags: a fast pole (3+ ATR in up to 8 candles), then a small drift
  // against it lasting 3-12 candles that gives back under half the pole.
  for (let len = 3; len <= 12; len++) {
    const fs = last - len + 1; // flag start
    if (fs < 9) break;
    let fHi = -Infinity;
    let fLo = Infinity;
    for (let i = fs; i <= last; i++) {
      fHi = Math.max(fHi, rows[i].high);
      fLo = Math.min(fLo, rows[i].low);
    }
    for (let pl = 3; pl <= 8; pl++) {
      const ps = fs - pl;
      if (ps < 0) break;
      const move = rows[fs - 1].close - rows[ps].open;
      if (Math.abs(move) < 3 * a) continue;
      const up = move > 0;
      const range = fHi - fLo;
      const drift = rows[last].close - rows[fs].open;
      if (range > Math.abs(move) * 0.5) continue;
      if (up ? drift > a * 0.5 : drift < -a * 0.5) continue;
      const key = up ? "bullFlag" : "bearFlag";
      out.push(
        make(
          key,
          ps,
          last,
          [
            [
              { i: ps, price: rows[ps].open },
              { i: fs - 1, price: rows[fs - 1].close },
            ],
            [
              { i: fs, price: fHi },
              { i: last, price: fHi },
            ],
            [
              { i: fs, price: fLo },
              { i: last, price: fLo },
            ],
          ],
          {
            points: [],
            breakout: up ? fHi : fLo,
            target: up ? fHi + Math.abs(move) : fLo - Math.abs(move),
            invalid: up ? fLo : fHi,
          },
        ),
      );
      len = 99;
      break;
    }
  }

  // The live state of each: still forming, broken out, or failed.
  for (const p of out) {
    const bull = p.bias !== "bear";
    p.state = bull
      ? close > p.breakout
        ? "broke out"
        : close < p.invalid
          ? "failed"
          : "forming"
      : close < p.breakout
        ? "broke down"
        : close > p.invalid
          ? "failed"
          : "forming";
  }
  return out.filter((p) => p.state !== "failed");
}

// Historical hit rate of each pattern on these candles: replay the candles
// one at a time; when a pattern first appears, see whether price reached its
// target before its invalidation level within `horizon` candles. Bearish
// patterns count a hit when price falls to the target. Past only.
export function replay(rows, { horizon = 20, step = 1 } = {}) {
  const stats = {};
  const seen = new Set();
  for (let t = 20; t < rows.length - 1; t += step) {
    for (const p of detect(rows.slice(0, t + 1))) {
      const id = `${p.key}:${p.start}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const bull = p.bias !== "bear";
      let res = null;
      for (let j = t + 1; j <= Math.min(rows.length - 1, t + horizon); j++) {
        const hit = bull ? rows[j].high >= p.target : rows[j].low <= p.target;
        const bad = bull ? rows[j].low <= p.invalid : rows[j].high >= p.invalid;
        if (bad) {
          res = false;
          break;
        }
        if (hit) {
          res = true;
          break;
        }
      }
      if (res === null) continue; // not decided in time: left out
      const s = (stats[p.key] ||= { n: 0, hits: 0 });
      s.n += 1;
      if (res) s.hits += 1;
    }
  }
  for (const s of Object.values(stats)) s.rate = s.n ? s.hits / s.n : null;
  return stats;
}

// "Learning": how practice trades went when they were bought while a
// pattern was on the chart (positions from paper.positions, tagged with it).
export function learned(positions) {
  const out = {};
  for (const g of positions) {
    if (!g.pattern || g.open) continue;
    const s = (out[g.pattern] ||= { n: 0, wins: 0, pnlUsd: 0 });
    s.n += 1;
    if (g.pnlUsd > 0) s.wins += 1;
    s.pnlUsd += g.pnlUsd;
  }
  for (const s of Object.values(out)) s.rate = s.n ? s.wins / s.n : null;
  return out;
}

// One line for a pattern: its fit and its evidence, never a call.
export function describe(p, hist = {}, learnt = {}) {
  const fit = FITS[p.key];
  const h = hist[p.key];
  const l = learnt[p.key];
  const pct = (x) => `${Math.round(x * 100)}%`;
  return {
    fit,
    history: h?.n
      ? `${h.hits}/${h.n} reached target on past candles (${pct(h.rate)} vs 50% coin flip)`
      : "no past cases on this chart yet",
    practice: l?.n
      ? `${l.wins}/${l.n} practice trades won during it (${pct(l.rate)})`
      : "",
  };
}
