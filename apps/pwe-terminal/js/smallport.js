// 🎒 PWE Small Fry (Eugenius, 2026-12-22: "learn from this url and apply it to
// right areas", a memecoin video on trading a small account). Its rules, as
// adapted here:
//   1. Size by market cap: small coins get small buys.
//   2. Nothing under $20K market cap.
//   3. Never chase: wait for a spike out of a quiet stretch, then buy the dip.
//   4. No single holder with 10%+ of the supply.
//   5. "Never sell everything, never sell nothing": sell a slice on each push
//      up and let the rest ride on the stop.
// Pure functions, unit tested. For study and practice, not advice.

export const SMALL_PORT = {
  minMc: 20_000,
  // Share of the normal trade size, by market cap (0.25 / 0.5 / 1 SOL in the
  // video's 1 SOL account).
  tiers: [
    { under: 50_000, mult: 0.25 },
    { under: 100_000, mult: 0.5 },
    { under: Infinity, mult: 1 },
  ],
  hotMult: 0.5, // under $50K, when the coin's story has attention
  maxHolderPct: 10,
  lookback: 60, // candles (5 minutes of 5s candles)
  minBase: 4, // quiet candles needed before the spike
  maxBaseShare: 0.5, // the quiet stretch moves at most half as much as the spike
  minSpikePct: 10,
  retraceMin: 38.2,
  retraceMax: 78.6,
  // Sell 15% of the original position at each step; the last 25% rides.
  rungs: [20, 40, 70, 110, 150],
  rungPct: 15,
};

const usdK = (v) =>
  v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`;

// Market cap -> { mult, why }. An unknown market cap gets the smallest size.
export function sizeByCap(mc, { hot = false, cfg = SMALL_PORT } = {}) {
  const v = Number(mc);
  const small = cfg.tiers[0];
  if (!(v > 0)) return { mult: small.mult, why: "market cap unknown" };
  const tier = cfg.tiers.find((t) => v < t.under);
  if (tier === small && hot && v >= cfg.minMc)
    return { mult: cfg.hotMult, why: `${usdK(v)} market cap, strong story` };
  return { mult: tier.mult, why: `${usdK(v)} market cap` };
}

export const ladderPrices = (entry, cfg = SMALL_PORT) =>
  cfg.rungs.map((r) => entry * (1 + r / 100));

// Part of what is still held to sell at step n (0-based), in basis points, so
// that every step sells rungPct of the original position.
export function ladderBps(n, cfg = SMALL_PORT) {
  const left = 100 - n * cfg.rungPct;
  return left > cfg.rungPct
    ? BigInt(Math.round((cfg.rungPct / left) * 10_000))
    : 10_000n;
}

// Finds the last quiet stretch -> spike -> dip on the chart.
export function readDip(rows = [], cfg = SMALL_PORT) {
  const win = rows.slice(-cfg.lookback).filter((r) => r.close > 0);
  if (win.length < cfg.minBase + 3) return null;
  let hi = 0;
  for (let i = 1; i < win.length; i++) if (win[i].high >= win[hi].high) hi = i;
  let lo = 0;
  for (let i = 1; i <= hi; i++) if (win[i].low <= win[lo].low) lo = i;
  const L = win[lo].low;
  const H = win[hi].high;
  const range = H - L;
  const spikePct = L > 0 && hi > lo ? (H / L - 1) * 100 : 0;
  // The quiet stretch: the candles up to the spike's start.
  const base = win.slice(Math.max(0, lo - cfg.minBase + 1), lo + 1);
  const baseRange =
    Math.max(...base.map((r) => r.high)) - Math.min(...base.map((r) => r.low));
  const after = win.slice(hi + 1);
  const trough = after.length ? Math.min(...after.map((r) => r.low)) : H;
  const last = win.at(-1);
  const at = (px) => (range > 0 ? ((H - px) / range) * 100 : 0);
  return {
    L,
    H,
    range,
    spikePct,
    quiet:
      base.length >= cfg.minBase &&
      range > 0 &&
      baseRange <= cfg.maxBaseShare * range,
    dipped: after.length > 0,
    retrace: at(trough),
    nowRetrace: at(last.close),
    green: after.length > 0 && last.close > last.open,
    highTime: win[hi].time,
    last,
  };
}

export function smallPortStrategy({
  rows = [],
  mc = null,
  safety = null, // rug gate result, or null while checking
  name = "🎒 PWE Small Fry",
  cfg = SMALL_PORT,
} = {}) {
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const cap = Number(mc) > 0 ? Number(mc) : null;
  const capOk = cap === null ? null : cap >= cfg.minMc;
  step(
    `Market cap ${usdK(cfg.minMc)} or more`,
    capOk === null ? "wait" : capOk ? "done" : "fail",
    cap === null ? "not known yet" : usdK(cap),
  );
  const top = safety?.topHolder ?? null;
  const holderOk = top === null ? null : top < cfg.maxHolderPct;
  const safe = safety ? !!safety.pass : null;
  step(
    "Safety check (rug gate)",
    safe === null ? "todo" : safe ? "done" : "fail",
    safe === false ? (safety.fails || []).slice(0, 2).join(", ") : "",
  );
  step(
    `No single holder with ${cfg.maxHolderPct}%+`,
    holderOk === null ? "todo" : holderOk ? "done" : "fail",
    top === null
      ? "not in the free data: look at the holders yourself"
      : `biggest holds ${top.toFixed(1)}%`,
  );
  const d = readDip(rows, cfg);
  const spiked = !!d && d.quiet && d.spikePct >= cfg.minSpikePct;
  step(
    `Spike of ${cfg.minSpikePct}%+ out of a quiet stretch`,
    spiked ? "done" : "wait",
    !d
      ? "not enough candles yet"
      : `+${d.spikePct.toFixed(0)}%${d.quiet ? "" : ", no quiet stretch before it"}`,
  );
  const broke = spiked && d.retrace > cfg.retraceMax;
  const inDip =
    spiked &&
    d.dipped &&
    !broke &&
    d.retrace >= cfg.retraceMin &&
    d.nowRetrace >= cfg.retraceMin / 2;
  step(
    `Dip: ${cfg.retraceMin}% to ${cfg.retraceMax}% of the spike given back`,
    broke ? "fail" : inDip ? "done" : spiked ? "wait" : "todo",
    spiked && d.dipped ? `gave back ${d.retrace.toFixed(0)}%` : "",
  );
  const turned = inDip && d.green;
  step("A green candle in the dip", turned ? "done" : inDip ? "wait" : "todo");
  const blocked = capOk === false || safe === false || holderOk === false;
  const buy = turned && capOk === true && safe === true && !blocked;
  let plan = null;
  if (spiked && !broke) {
    // One fixed entry per spike, so a setup is announced once.
    const entry = d.H - d.range * 0.5;
    const p = ladderPrices(entry, cfg);
    plan = {
      entry,
      entryTime: buy ? d.last.time : null,
      stop: d.L,
      tp1: p[0],
      tp2: p[1],
      tp3: p[2],
      low: d.L,
      high: d.H,
    };
    step(
      `Plan: stop where the spike began, sell ${cfg.rungPct}% at +${cfg.rungs.join("/+")}%, let the rest ride`,
      buy ? "done" : "todo",
    );
  }
  const [phase, title, note] = blocked
    ? [
        "skip",
        "⛔ Skip",
        capOk === false
          ? `Under ${usdK(cfg.minMc)} market cap.`
          : safe === false
            ? "The safety check failed."
            : "One holder has too much of the supply.",
      ]
    : buy
      ? ["dart", "🎒 Dip: BUY", "Quiet, spike, dip, and price is turning up."]
      : broke
        ? ["skip", "⛔ Skip", "The spike was given back."]
        : inDip
          ? [
              "hover-zone",
              "🎒 In the dip",
              turned
                ? "Waiting for the market cap or the safety check."
                : "Waiting for a green candle.",
            ]
          : spiked
            ? ["hover", "🎒 Spiked, waiting for the dip", "No chasing the top."]
            : [
                "scout",
                "🔭 Looking for a spike",
                "Quiet stretch, then a spike.",
              ];
  return { name, phase, title, note, steps, plan, buy };
}
