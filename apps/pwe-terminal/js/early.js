// 🌱 Early coins (Eugenius, 2026-12-25: "the coins listed are already down, so
// we are too late ... find coins that just started rising or are in
// pre-launch"). Reads what the coin lists already know about a coin and says
// where it is in its run, so the lists and Auto can put the start of a rise
// first and leave dead and falling coins out.
// It describes what has happened so far. It can't tell which coin keeps
// rising, it never buys, and every buy check still runs after it.

// Pre-launch = still on a launchpad's bonding curve, so it can be bought
// there but hasn't reached the open market yet. pump.fun moves a coin to
// PumpSwap when its curve fills, so "pumpswap" is not pre-launch.
const CURVES =
  /^(pump-?fun|(meteora-?)?dbc|meteora-?dbc|(raydium-?)?launch-?lab|letsbonk|bonk-?fun|moonshot|moon-?it|boop-?fun)$/i;
export const isPrelaunch = (p) => CURVES.test(p?.dex || "");

export const STAGES = {
  rising: { icon: "🌱", label: "Just rising", rank: 0 },
  floor: { icon: "🧱", label: "Off the floor", rank: 1 },
  ran: { icon: "⏫", label: "Already ran", rank: 2 },
  quiet: { icon: "💤", label: "Quiet", rank: 3 },
  falling: { icon: "🔻", label: "Falling", rank: 4 },
  dead: { icon: "💀", label: "Dead", rank: 5 },
};

export const LIMITS = {
  riseM5: 3, // % up in 5 minutes that counts as a start
  lateM5: 100, // above these the first push is already behind it
  lateH1: 200,
  minTrades: 10, // trades in 5 minutes before a rise counts
  fallM5: -5,
  downH1: -20, // still under water after a drop this hour
  floorH1: -50, // a deeper drop is not a floor to buy from
  offPeak: 30, // % under the highest price seen
  deadPeak: 70,
  dipNow: -8, // % in the last minute
  deadAgeMs: 10 * 60_000, // a new coin gets this long to find traders
};

const n = (v) => (Number.isFinite(Number(v)) && v != null ? Number(v) : null);
const pct = (v) =>
  `${v > 0 ? "+" : ""}${v.toFixed(v > -10 && v < 10 ? 1 : 0)}%`;

// Prices seen on each pass of the lists: what a coin did in the last minute
// and how far it is under its top, which 5-minute figures hide.
export class PriceTrack {
  constructor({ keepMs = 30 * 60_000, max = 400 } = {}) {
    this.keepMs = keepMs;
    this.max = max;
    this.by = new Map(); // pool -> { peak, rows: [{ t, px }], at }
  }
  see(p, now = Date.now()) {
    const px = n(p?.priceUsd);
    if (!p?.pool || !(px > 0)) return;
    const h = this.by.get(p.pool) || { peak: 0, rows: [], at: 0 };
    this.by.delete(p.pool); // re-added last, so the oldest go first
    h.at = now;
    h.peak = Math.max(h.peak, px);
    if (h.rows.at(-1)?.px !== px || now - h.rows.at(-1).t >= 10_000)
      h.rows.push({ t: now, px });
    while (h.rows.length > 1 && now - h.rows[1].t >= 60_000) h.rows.shift();
    this.by.set(p.pool, h);
    for (const [k, v] of this.by) {
      if (this.by.size <= this.max && now - v.at <= this.keepMs) break;
      this.by.delete(k);
    }
  }
  // { last60, offPeak } in %, null where nothing is known yet.
  read(pool, now = Date.now()) {
    const h = this.by.get(pool);
    if (!h) return { last60: null, offPeak: null };
    const last = h.rows.at(-1).px;
    const old = h.rows[0];
    return {
      last60: now - old.t >= 20_000 ? (last / old.px - 1) * 100 : null,
      offPeak: (1 - last / h.peak) * 100,
    };
  }
}

// Where one coin is in its run: { key, icon, label, out, pre, why, score }.
// out: dead or falling, so the lists and Auto leave it out.
export function stageOf(p, track = null, now = Date.now()) {
  const L = LIMITS;
  const m5 = n(p?.change?.m5) ?? 0;
  const h1 = n(p?.change?.h1) ?? 0;
  const buys = n(p?.txns?.m5?.buys) ?? 0;
  const sells = n(p?.txns?.m5?.sells) ?? 0;
  const trades = buys + sells;
  const age = p?.createdAt ? now - Date.parse(p.createdAt) : null;
  const { last60 = null, offPeak = null } = track || {};
  const pre = isPrelaunch(p);
  const share = trades ? buys / trades : 0;
  const flow = `${buys} buys / ${sells} sells in 5 min`;
  const done = (key, why, score = 0) => ({
    key,
    ...STAGES[key],
    // Pre-launch coins come after open-market ones at the same stage: in the
    // live coins recorded on 2026-12-25 far more of them crashed in minutes.
    rank: STAGES[key].rank + (pre ? 0.5 : 0),
    out: key === "dead" || key === "falling",
    pre,
    why,
    score,
  });

  if (offPeak >= L.deadPeak)
    return done("dead", `${pct(-offPeak)} from its top`);
  if (h1 <= -L.deadPeak) return done("dead", `${pct(h1)} this hour`);
  if (trades === 0 && (age == null || age > L.deadAgeMs))
    return done("dead", "no trades in 5 min");
  if (last60 != null && last60 <= L.dipNow)
    return done("falling", `${pct(last60)} in the last minute`);
  if (m5 <= L.fallM5) return done("falling", `${pct(m5)} in 5 min`);
  if (offPeak >= L.offPeak)
    return done("falling", `${pct(-offPeak)} from its top`);

  const up = m5 >= L.riseM5 && trades >= L.minTrades && buys > sells;
  if (h1 <= L.downH1) {
    if (up && h1 > L.floorH1)
      return done("floor", `${pct(h1)} this hour, now ${pct(m5)} · ${flow}`);
    return done("falling", `${pct(h1)} this hour`);
  }
  if (m5 > L.lateM5 || h1 > L.lateH1)
    return done("ran", `already ${pct(Math.max(m5, h1))}`);
  if (!up) return done("quiet", `${pct(m5)} in 5 min · ${flow}`);
  // Earlier, busier and more one-sided buying first; a move that is mostly
  // the last 5 minutes started now, one spread over the hour did not.
  const fresh = h1 > 0 ? Math.min(1, m5 / h1) : 1;
  const crowd = Math.min(1, trades / 100);
  const early = 1 - m5 / (L.lateM5 * 1.25);
  const score =
    fresh * 3 +
    crowd * 3 +
    (share - 0.5) * 4 +
    early * 2 +
    Math.max(0, Math.min(1, (last60 ?? 0) / 5));
  return done("rising", `${pct(m5)} in 5 min · ${flow}`, +score.toFixed(2));
}

// Best first: just rising, off the floor, already ran, quiet. Dead and falling
// coins are dropped. keep(p) is always kept, ahead of the rest.
export function earlyFirst(pools, stage, keep = () => false) {
  const list = [];
  let hidden = 0;
  pools.forEach((p, i) => {
    if (p.placeholder || keep(p)) return list.push({ p, i, r: -1, s: 0 });
    const s = stage(p);
    if (s.out) return hidden++;
    list.push({ p, i, r: s.rank, s: s.score });
  });
  list.sort((a, b) => a.r - b.r || b.s - a.s || a.i - b.i);
  return { list: list.map((x) => x.p), hidden };
}
