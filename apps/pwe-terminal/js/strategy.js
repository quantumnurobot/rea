// PWE Hummingbird Hover: everything on the chart combined into one named strategy.
//
// A hummingbird scouts, waits while hovering, then darts in at the right moment:
//   1. Scout  - find a first push: price up at least 50% (impulse) or, on a new
//               launch, a first push of 100%+ from the launch price.
//   2. Top    - the top is fixed when ATR stops rising.
//   3. Hover  - wait patiently for the pullback into the 32.8%-62.6% zone of the
//               move (the 50% line is the key resistance/support).
//   4. Dart   - buy only when other buyers confirm: a Quantum flash (Renko
//               reversal + Heikin Ashi), a green Heikin Ashi candle, or a buyer
//               volume injection.
//   5. Check  - the project scorecard must pass, or be reviewed together.
//   6. Nectar - targets TP1 (halfway back to the top), TP2 (the top) and TP3
//               (the 161.8% extension); stop at the 78.6% level, moved to break
//               even after TP1, then trailed.
//
// Pure function, unit tested. For study and practice, not advice.

export const NAME = "PWE Hummingbird Hover";

export const PRESET = {
  signals: {
    impulsePct: 50,
    impulseWindow: 12,
    atrPeriod: 3,
    retraceMin: 32.8,
    retraceMax: 62.6,
    flash: true,
    brickPct: 3,
  },
  stops: { on: true, stopPct: 15, trailPct: 10 },
  confirmCandles: 6, // a buy flash this many candles around the signal counts
};

// Three one-click setting profiles. They trade how often the strategy fires
// against how much it asks for first; none is promised to win more often.
export const PROFILES = {
  low: {
    label: "Low",
    note: "Conservative: bigger first push, tighter zone, smaller size, tighter stop. Needs Multi-level and Sophonics confluence. Fewer trades, each with more confirmation; it can miss fast moves.",
    signals: {
      impulsePct: 80,
      impulseWindow: 12,
      atrPeriod: 3,
      retraceMin: 38.2,
      retraceMax: 61.8,
      size: "0.005",
      sizeSol: "0.1",
      maxOpen: 2,
    },
    stops: { on: true, stopPct: 10, trailPct: 8 },
    mtf: "multi",
    sophoRequire: true,
  },
  mid: {
    label: "Mid",
    note: "Balanced: the PWE Hummingbird Hover defaults. 50% push, 32.8%-62.6% zone, Multi-level on, Sophonics optional.",
    signals: {
      impulsePct: 50,
      impulseWindow: 12,
      atrPeriod: 3,
      retraceMin: 32.8,
      retraceMax: 62.6,
      size: "0.01",
      sizeSol: "0.2",
      maxOpen: 3,
    },
    stops: { on: true, stopPct: 15, trailPct: 10 },
    mtf: "multi",
    sophoRequire: false,
  },
  advanced: {
    label: "Advanced",
    note: "Aggressive: smaller push, wider zone, bigger size, wider stop, this chart's timeframe only. More trades and earlier entries, with less confirmation and bigger swings.",
    signals: {
      impulsePct: 30,
      impulseWindow: 12,
      atrPeriod: 3,
      retraceMin: 23.6,
      retraceMax: 70.6,
      size: "0.02",
      sizeSol: "0.4",
      maxOpen: 10,
    },
    stops: { on: true, stopPct: 20, trailPct: 12 },
    mtf: "single",
    sophoRequire: false,
  },
};

// Entry, stop and targets from a move's low/high and the entry price.
export function planFor({ low, high, entry, time = null }) {
  const range = high - low;
  if (!(range > 0) || !(entry > 0)) return null;
  return {
    entry,
    entryTime: time, // candle time (unix seconds) of the entry signal, or null while waiting
    stop: high - range * 0.786,
    tp1: entry + (high - entry) / 2,
    tp2: high,
    tp3: high + range * 0.618,
    low,
    high,
  };
}

// rows: candles (oldest first). setups: signals.detect(rows). launch: the
// launch check result or null. flashes: Quantum flash events. ha: Heikin Ashi
// candles. score: scorecard total or null. reviewed: ticked as reviewed.
// Confluence score JEV Sophonics needs to tick its step.
export const SOPHO_MIN = 50;

export function hummingbird({
  rows = [],
  setups = [],
  launch = null,
  flashes = [],
  ha = [],
  score = null,
  reviewScore = 60,
  reviewed = false,
  confirmCandles = PRESET.confirmCandles,
  sopho = null, // JEV Sophonics: { score, hits, require } or null when off
  mtf = null, // multi-level: { agree, up, total, doubles, score } or null when off
}) {
  const last = setups[setups.length - 1] || null;
  const launchSig = launch?.state === "signal" ? launch : null;
  const launchActive =
    launch && ["pushing", "waiting", "zone", "signal"].includes(launch.state);

  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });

  // 1-2. Push and top.
  const pushed = !!last || launchActive;
  step(
    "Scout: first push (50%+ impulse, or 100%+ on a new launch)",
    pushed ? "done" : "wait",
    last
      ? `+${last.movePct.toFixed(0)}%`
      : launchActive
        ? `+${launch.pushPct.toFixed(0)}% launch`
        : "",
  );
  const topFixed =
    (last && last.status !== "building") ||
    (launchActive && launch.state !== "pushing");
  step(
    "Top fixed: ATR stopped rising",
    topFixed ? "done" : pushed ? "wait" : "todo",
  );

  // 3. Hover in the zone.
  const cancelled =
    (last?.status === "cancelled" && !launchActive) ||
    launch?.state === "broke-floor";
  const inZone =
    last?.status === "signal" || launchSig || launch?.state === "zone";
  step(
    "Hover: pullback into the 32.8%-62.6% zone",
    cancelled ? "fail" : inZone ? "done" : topFixed ? "wait" : "todo",
    cancelled ? "closed below the zone: skip" : "",
  );

  // 4. Dart: buyer confirmation.
  let confirm = null;
  if (inZone) {
    const sigTime = last?.signal?.time ?? launchSig?.injection?.time ?? null;
    const times = rows.map((r) => r.time);
    const sigIdx = sigTime === null ? rows.length - 1 : times.indexOf(sigTime);
    const near = (t) => {
      const k = times.indexOf(t);
      return (
        k >= 0 && sigIdx >= 0 && k >= sigIdx - 1 && k <= sigIdx + confirmCandles
      );
    };
    const flash = [...flashes]
      .reverse()
      .find((f) => f.side === "buy" && near(f.time));
    const lastHa = ha[ha.length - 1];
    if (launchSig) confirm = "buyer volume injection";
    else if (flash) confirm = "⚡ Quantum buy flash";
    else if (
      lastHa &&
      lastHa.close > lastHa.open &&
      lastHa.low >= Math.min(lastHa.open, lastHa.close) * 0.999
    )
      confirm = "green Heikin Ashi candle with no lower wick";
    else {
      // Buyers stepping back in: the last candle is green, closes above the
      // one before and holds the zone floor.
      const c1 = rows[rows.length - 1];
      const c0 = rows[rows.length - 2];
      if (
        c1 &&
        c0 &&
        c1.close > c1.open &&
        c1.close > c0.close &&
        (last?.zoneBottom ? c1.low >= last.zoneBottom * 0.995 : true)
      )
        confirm = "green candle closing higher in the zone";
    }
  }
  step(
    "Dart: buyers confirm (⚡ flash, green Heikin Ashi, a green candle closing higher, or volume injection)",
    confirm ? "done" : inZone ? "wait" : "todo",
    confirm || "",
  );

  // 5. Scorecard.
  const scoreOk = score === null ? null : score >= reviewScore || reviewed;
  step(
    `Check: project scorecard ${reviewScore}+ or reviewed together`,
    scoreOk === null ? "todo" : scoreOk ? "done" : "fail",
    score === null
      ? "not scored yet"
      : `${score}/100${reviewed && score < reviewScore ? ", reviewed" : ""}`,
  );

  // 6. Optional: JEV Sophonics geometric confluence.
  const sophoOk = sopho ? sopho.score >= SOPHO_MIN : null;
  const sophoBlocks = !!sopho?.require && sophoOk === false;
  if (sopho)
    step(
      `JEV Sophonics: geometric confluence ${SOPHO_MIN}+${sopho.require ? "" : " (optional)"}`,
      sophoOk ? "done" : sophoBlocks ? "wait" : "todo",
      `${sopho.score}/100${sopho.hits.length ? ` · ${sopho.hits.join(", ")}` : ""}`,
    );

  // 7. Multi-level: the longer timeframes must not agree DOWN (only when
  // that mode is on). Young coins without longer history, and mixed
  // timeframes (a 5m pullback inside a 15m+ uptrend), may go ahead.
  // mtf.info: shown for reading only, never blocks (memecoins fire in
  // seconds, Eugenius 2026-12-19).
  const mtfOk = mtf ? mtf.agree !== "down" : null;
  const mtfBlocks = mtf && !mtf.info ? !mtfOk : false;
  if (mtf)
    step(
      `Multi-level: 5m ×1 · 15m ×2 · 30m ×3 · 1h ×4 not trending down${mtf.info ? " (info only)" : ""}`,
      mtfOk ? "done" : mtf.info ? "wait" : "fail",
      mtf.total < 2
        ? "young coin: not enough longer history, 5m only"
        : `${mtf.up}/${mtf.total} up${mtf.doubles ? ` · ${mtf.doubles} double solution${mtf.doubles === 1 ? "" : "s"}` : ""}`,
    );

  // Plan from the active move.
  let plan = null;
  if (launchSig)
    plan = planFor({
      low: launch.floor,
      high: launch.roof,
      entry: launchSig.injection.price,
      time: launchSig.injection.time ?? null,
    });
  else if (last && (last.status === "signal" || last.status === "waiting"))
    plan = planFor({
      low: last.low,
      high: last.high,
      entry: last.signal?.price ?? (last.zoneTop + last.zoneBottom) / 2,
      time: last.signal?.time ?? null,
    });
  else if (launchActive && launch.state !== "pushing")
    plan = planFor({
      low: launch.floor,
      high: launch.roof,
      entry: (launch.zoneTop + launch.zoneBottom) / 2,
    });

  // Phase.
  let phase = "scout";
  let title = "🔭 Scouting";
  let note = "Waiting for a first push.";
  if (cancelled) {
    phase = "skip";
    title = "⛔ Skip";
    note = "Price closed below the zone. Wait for the next push.";
  } else if (inZone && confirm && scoreOk === false) {
    phase = "review";
    title = "⏸ Wait – review together";
    note =
      "The setup is ready but the project scorecard is weak. Look it over together first.";
  } else if (inZone && confirm && mtfBlocks) {
    phase = "hover-zone";
    title = "🪜 Waiting for the longer timeframes";
    note =
      "Confirmed on this chart, but 5m to 1h don't agree yet. Multi-level mode waits for them.";
  } else if (inZone && confirm && sophoBlocks) {
    phase = "hover-zone";
    title = "📐 Waiting for geometry";
    note =
      "Confirmed, but JEV Sophonics is set to require geometric confluence at this price.";
  } else if (inZone && confirm) {
    phase = "dart";
    title = "🐦 Dart: BUY";
    note = `In the zone and confirmed by a ${confirm}.`;
  } else if (inZone) {
    phase = "hover-zone";
    title = "🌀 Hovering in the zone";
    note = "Price is in the zone. Waiting for buyers to confirm.";
  } else if (topFixed) {
    phase = "hover";
    title = "🌀 Hovering";
    note = "Top is in. Waiting patiently for the pullback into the zone.";
  } else if (pushed) {
    phase = "push";
    title = "⏫ Push building";
    note = "Momentum is still rising. Stay patient.";
  }
  if (plan)
    step(
      "Nectar: TP1 halfway to the top, TP2 the top, TP3 the 161.8% extension; stop at 78.6%, break even after TP1, then trail",
      phase === "dart" ? "done" : "todo",
    );

  return { name: NAME, phase, title, note, steps, plan, buy: phase === "dart" };
}

// One overall call from every signal on screen: LONG, WAIT or SELL, with the
// reasons behind it. Each input adds or takes away points:
//   strategy phase (dart +3, hovering in the zone +1, skip -2),
//   the latest ⚡ flash within the last 3 candles (LONG +2, SHORT -2),
//   the last two Heikin Ashi candles (green +1 each, red -1 each),
//   5-minute momentum (over +5% +1, under -5% -1),
//   JEV Sophonics confluence 50+ (+1), volume rising with a green candle (+1).
// 3 or more is LONG, -2 or less is SELL, anything else WAIT. A weak project
// scorecard turns a LONG into REVIEW. Not advice.
export function overallCall({
  phase = "scout",
  flashes = [],
  rows = [],
  ha = [],
  momentum = 0,
  sophoScore = null,
  volumeRising = false,
  mtf = null, // multi-level result, or null when off
}) {
  const reasons = [];
  let pts = 0;
  const add = (n, why) => {
    pts += n;
    reasons.push({ n, why });
  };
  if (phase === "dart") add(3, "🐦 Hummingbird dart");
  else if (phase === "hover-zone") add(1, "🌀 hovering in the buy zone");
  else if (phase === "skip") add(-2, "⛔ closed below the zone");
  const recent = new Set(rows.slice(-3).map((r) => r.time));
  const flash = [...flashes].reverse().find((f) => recent.has(f.time));
  if (flash)
    add(
      flash.side === "buy" ? 2 : -2,
      flash.side === "buy" ? "⚡ LONG flash" : "⚡ SHORT flash",
    );
  for (const c of ha.slice(-2)) {
    if (c.close > c.open) add(1, "green Heikin Ashi");
    else if (c.close < c.open) add(-1, "red Heikin Ashi");
  }
  if (momentum > 5) add(1, `momentum +${momentum.toFixed(1)}%`);
  else if (momentum < -5) add(-1, `momentum ${momentum.toFixed(1)}%`);
  if (sophoScore !== null && sophoScore >= SOPHO_MIN)
    add(1, `📐 confluence ${sophoScore}`);
  const last = rows[rows.length - 1];
  if (volumeRising && last && last.close > last.open)
    add(1, "volume rising on a green candle");
  if (mtf?.agree === "up")
    add(2, `🪜 longer timeframes up ${mtf.up}/${mtf.total}`);
  else if (mtf?.agree === "down")
    add(-2, `🪜 longer timeframes down ${mtf.down}/${mtf.total}`);
  if (mtf?.nearDoubles) add(1, "📐 double solution at this price");
  let call = pts >= 3 ? "long" : pts <= -2 ? "sell" : "wait";
  // In multi-level mode a LONG waits while the longer timeframes agree down.
  if (call === "long" && mtf && !mtf.info && mtf.agree === "down")
    call = "wait";
  if (call === "long" && phase === "review") call = "review";
  // Merge repeated reasons ("green Heikin Ashi" twice) and order by weight.
  const merged = new Map();
  for (const r of reasons) merged.set(r.why, (merged.get(r.why) || 0) + r.n);
  const list = [...merged]
    .map(([why, n]) => ({ why, n }))
    .sort((a, b) => Math.abs(b.n) - Math.abs(a.n));
  return { call, points: pts, reasons: list };
}
