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

// Entry, stop and targets from a move's low/high and the entry price.
export function planFor({ low, high, entry }) {
  const range = high - low;
  if (!(range > 0) || !(entry > 0)) return null;
  return {
    entry,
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
  }
  step(
    "Dart: buyers confirm (⚡ flash, green Heikin Ashi or volume injection)",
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

  // Plan from the active move.
  let plan = null;
  if (launchSig)
    plan = planFor({
      low: launch.floor,
      high: launch.roof,
      entry: launchSig.injection.price,
    });
  else if (last && (last.status === "signal" || last.status === "waiting"))
    plan = planFor({
      low: last.low,
      high: last.high,
      entry: last.signal?.price ?? (last.zoneTop + last.zoneBottom) / 2,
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
