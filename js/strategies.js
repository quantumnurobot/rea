// More strategy choices beside PWE Hummingbird Hover. Each returns the same
// shape as strategy.hummingbird(): { name, phase, title, note, steps, plan, buy }
// so the Strategy panel, PWE Call, targets and Auto treat them the same way.
// Pure functions, unit tested. For study and practice, not advice.
//
// 🌊 PWE Elliott Wave (Eugenius's plan): wave 1 is a strong push; wave 2 pulls
//   back. Buy wave 3 at the 50% retrace once price turns up again.
//   Stop 78.6%, TP1 halfway back to the roof, TP2 the roof, TP3 161.8%
//   extension, trail 20% after TP1. If price falls below where wave 1 began,
//   the count is wrong: skip.
// 📏 PWE ATR Breakout: price breaks the highest high of the last 20 candles
//   while ATR expands (swings getting bigger). Stop 2×ATR below entry,
//   targets +2, +4 and +6 ATR.

import { atr } from "./signals.js?v=0385df45";
import { detect as detectPatterns } from "./patterns.js?v=0385df45";

export const STRATEGIES = {
  hummingbird: { label: "🐦 PWE Hummingbird Hover", buyLabel: "Dart" },
  elliott: {
    label: "🌊 PWE Elliott Wave",
    buyLabel: "Wave 3",
    stops: { on: true, stopPct: 25, trailPct: 20 },
  },
  breakout: {
    label: "📏 PWE ATR Breakout",
    buyLabel: "Breakout",
    stops: { on: true, stopPct: 20, trailPct: 12 },
  },
  pattern: {
    label: "🔷 Pattern",
    buyLabel: "Pattern",
    stops: { on: true, stopPct: 20, trailPct: 12 },
  },
  micro: {
    label: "🔬 Micro Strategy",
    buyLabel: "Micro",
    stops: { on: true, stopPct: 12, trailPct: 8 },
  },
  // 🎒 Rules in smallport.js.
  smallport: {
    label: "🎒 PWE Small Fry",
    buyLabel: "Dip",
    stops: { on: true, stopPct: 20, trailPct: 20 },
  },
  // 🏔 Rules in highcap.js. Its trades carry their own stop, so picking it
  // leaves the stop settings alone.
  highcap: { label: "🏔 High-Cap Dip", buyLabel: "Floor" },
  // 🔱 Rules in primeswing.js.
  primeswing: {
    label: "🔱 Prime Swing Pro",
    buyLabel: "Band break",
    stops: { on: true, stopPct: 20, trailPct: 20 },
  },
  // 🟢 Rules in greenonly.js.
  greenonly: {
    label: "🟢 Green Only",
    buyLabel: "White candle",
    stops: { on: true, stopPct: 20, trailPct: 12 },
  },
};

// 🔷 Pattern (Eugenius, 2026-12-19: "add a pattern recognition to the
// strategy and call it Pattern"): the chart-pattern lens (patterns.js) finds
// double bottoms, inverse head & shoulders, ascending triangles, falling
// wedges and bull flags. BUY when one breaks out on a green candle, not too
// far past the breakout. Stop at the pattern's invalidation level, TP1
// halfway to the measured-move target, TP2 the target, TP3 1.618× the move.
// A bearish pattern on the chart blocks it, and so does a past hit rate under
// a coin flip on this chart (3+ cases). Past results don't predict future ones.
export const PATTERN = {
  maxChase: 0.5, // skip if price already ran past half the way to the target
  minCases: 3, // past cases on this chart before the hit rate counts
};

export const ELLIOTT = {
  lookback: 80, // candles to look back for wave 1
  minWave1Pct: 30, // wave 1 must rise at least this much
  retraceMin: 50, // buy zone: 50% …
  retraceMax: 78.6, // … to 78.6% of wave 1
};

// 🌊 Wave-1 mode (Eugenius, 2026-12-19: "when Elliott wave A starts is the
// buying area so make it close to 0 ... when it hits end of wave one is when
// sale should be displayed"): buy close to point 0 (a fresh swing low) when
// a green candle turns up; SELL at the end of wave 1 (a push of endMinPct+
// from 0, then a red candle closing under the last candle's low).
export const ELLIOTT_W1 = {
  zeroLookback: 30, // candles to look back for point 0
  nearPct: 6, // buy only within this % above point 0
  endMinPct: 8, // wave 1 must push at least this % before a SELL counts
  stopBelowPct: 3, // stop this % under point 0 (below 0 the count is wrong)
};

export const BREAKOUT = {
  channel: 20, // candles in the range
  atrPeriod: 14,
  atrRise: 1.2, // ATR now vs 14 candles ago
  stopAtr: 2,
};

function commonChecks(step, { score, reviewScore, reviewed, mtf }) {
  const scoreOk = score === null ? null : score >= reviewScore || reviewed;
  step(
    `Check: project scorecard ${reviewScore}+ or reviewed together`,
    scoreOk === null ? "todo" : scoreOk ? "done" : "fail",
    score === null ? "not scored yet" : `${score}/100`,
  );
  // Blocks only when the longer timeframes agree down (young coins and
  // mixed timeframes may go ahead).
  const mtfOk = mtf ? mtf.agree !== "down" : null;
  if (mtf)
    step(
      "Multi-level: 5m ×1 · 15m ×2 · 30m ×3 · 1h ×4 not trending down",
      mtfOk ? "done" : mtf.info ? "wait" : "fail",
      mtf.total < 2 ? "young coin: 5m only" : `${mtf.up}/${mtf.total} up`,
    );
  return { scoreOk, mtfBlocks: mtf && !mtf.info ? !mtfOk : false };
}

function finish({
  name,
  steps,
  plan,
  ready,
  checks,
  waitTitle,
  waitNote,
  base,
}) {
  let { phase, title, note } = base;
  if (ready && checks.scoreOk === false) {
    phase = "review";
    title = "⏸ Wait – review together";
    note = "The setup is ready but the project scorecard is weak.";
  } else if (ready && checks.mtfBlocks) {
    phase = "hover-zone";
    title = "🪜 Waiting for the longer timeframes";
    note = waitNote;
  } else if (ready) {
    phase = "dart";
    title = waitTitle;
  }
  return { name, phase, title, note, steps, plan, buy: phase === "dart" };
}

export function elliottWave1({
  rows = [],
  score = null,
  reviewScore = 60,
  reviewed = false,
  mtf = null,
  cfg = ELLIOTT_W1,
} = {}) {
  const name = STRATEGIES.elliott.label;
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const win = rows.slice(-cfg.zeroLookback);
  if (win.length < 6) {
    step("Point 0: a fresh swing low", "wait", "not enough candles yet");
    return {
      name,
      phase: "scout",
      title: "🔭 Counting waves",
      note: "Waiting for more candles.",
      steps,
      plan: null,
      buy: false,
      sell: null,
      buyLabel: "Wave 1",
    };
  }
  // Point 0: the lowest low in the window (the latest one on a tie).
  let lo = 0;
  for (let i = 1; i < win.length; i++) if (win[i].low <= win[lo].low) lo = i;
  const L = win[lo].low;
  const last = win[win.length - 1];
  const prev = win[win.length - 2];
  const after = win.slice(lo + 1);
  let pk = -1;
  for (let i = 0; i < after.length; i++)
    if (pk < 0 || after[i].high > after[pk].high) pk = i;
  const H1 = pk >= 0 ? after[pk].high : last.high;
  const rise = L > 0 ? (last.close / L - 1) * 100 : 0;
  const peakRise = L > 0 ? (H1 / L - 1) * 100 : 0;
  // A low at the very edge of the window may be lower further back.
  const fresh = lo >= 2 && L > 0;
  step(
    "Point 0: a fresh swing low",
    fresh ? "done" : "wait",
    fresh ? `${win.length - 1 - lo} candles ago` : "still falling or too new",
  );
  const near = fresh && rise <= cfg.nearPct;
  step(
    `Price close to 0 (within ${cfg.nearPct}%)`,
    near ? "done" : fresh ? "wait" : "todo",
    fresh ? `+${rise.toFixed(1)}% above 0` : "",
  );
  const ended =
    fresh &&
    peakRise >= cfg.endMinPct &&
    pk >= 0 &&
    after[pk] !== last &&
    last.close < last.open &&
    last.close < prev.low;
  // Seconds candles rarely close above the last high, so the turn is a
  // green candle closing above the last close, off the low.
  const turned =
    near &&
    !ended &&
    last.close >= last.open &&
    last.close > prev.close &&
    rise >= 0.3;
  step(
    "Wave 1 starts: a green candle closes above the last close",
    turned ? "done" : near ? "wait" : "todo",
  );
  step(
    `End of wave 1: +${cfg.endMinPct}% push, then a red candle closes under the last low → SELL`,
    ended ? "done" : peakRise >= cfg.endMinPct ? "wait" : "todo",
    peakRise > 0 ? `top +${peakRise.toFixed(1)}% above 0` : "",
  );
  const checks = commonChecks(step, { score, reviewScore, reviewed, mtf });
  let plan = null;
  if (fresh) {
    const before = win.slice(0, lo);
    const priorHigh = before.length
      ? Math.max(...before.map((r) => r.high))
      : 0;
    const entry = Math.max(L, last.close);
    const target = Math.max(priorHigh, entry * (1 + (2 * cfg.endMinPct) / 100));
    plan = {
      entry,
      entryTime: turned ? last.time : null,
      stop: L * (1 - cfg.stopBelowPct / 100),
      tp1: entry + (target - entry) / 2,
      tp2: target,
      tp3: L + (target - L) * 1.618,
      low: L,
      high: Math.max(H1, target),
      trailPct: 20,
    };
    const waves = [{ n: "0", time: win[lo].time, price: L, low: true }];
    if (pk >= 0 && peakRise >= cfg.endMinPct)
      waves.push({ n: "1", time: after[pk].time, price: H1, low: false });
    plan.waves = waves;
  }
  const sell = ended
    ? {
        time: last.time,
        price: last.close,
        label: "🌊 END OF WAVE 1 · SELL",
      }
    : null;
  const base = ended
    ? {
        phase: "skip",
        title: "🌊 End of wave 1: SELL",
        note: `Wave 1 topped +${peakRise.toFixed(1)}% above 0 and a red candle closed under the last low.`,
      }
    : near
      ? {
          phase: "hover-zone",
          title: "🌊 Close to point 0: buy area",
          note: "Waiting for a green candle to start wave 1.",
        }
      : fresh && peakRise >= cfg.endMinPct
        ? {
            phase: "push",
            title: "⏫ Riding wave 1",
            note: `Top +${peakRise.toFixed(1)}% above 0; SELL when a red candle closes under the last low.`,
          }
        : {
            phase: fresh ? "hover" : "scout",
            title: fresh ? "🌊 Waiting near 0" : "🔭 Looking for point 0",
            note: fresh
              ? `Price is +${rise.toFixed(1)}% above 0; the buy area is within ${cfg.nearPct}%.`
              : "Looking for a fresh swing low.",
          };
  const out = finish({
    name,
    steps,
    plan,
    ready: turned,
    checks,
    waitTitle: "🌊 Wave 1 starting at 0: BUY",
    waitNote: "Wave 1 is starting, but the longer timeframes don't agree yet.",
    base,
  });
  return { ...out, sell, buyLabel: "Wave 1" };
}

export function elliottWave({
  rows = [],
  score = null,
  reviewScore = 60,
  reviewed = false,
  mtf = null,
  cfg = ELLIOTT,
  mode = "w3",
} = {}) {
  if (mode === "w1")
    return elliottWave1({ rows, score, reviewScore, reviewed, mtf });
  const name = STRATEGIES.elliott.label;
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const win = rows.slice(-cfg.lookback);
  if (win.length < 10) {
    step("Wave 1: a strong first push", "wait", "not enough candles yet");
    return {
      name,
      phase: "scout",
      title: "🔭 Counting waves",
      note: "Waiting for more candles.",
      steps,
      plan: null,
      buy: false,
    };
  }
  // Wave 1 top: highest high in the window; its start: the lowest low before it.
  let hi = 0;
  for (let i = 1; i < win.length; i++) if (win[i].high > win[hi].high) hi = i;
  let lo = 0;
  for (let i = 0; i < hi; i++) if (win[i].low < win[lo].low) lo = i;
  const L = win[lo].low;
  const H = win[hi].high;
  const w1 = hi > lo && L > 0 ? (H / L - 1) * 100 : 0;
  const range = H - L;
  const hasW1 = w1 >= cfg.minWave1Pct;
  step(
    `Wave 1: push of ${cfg.minWave1Pct}%+`,
    hasW1 ? "done" : "wait",
    w1 > 0 ? `+${w1.toFixed(0)}%` : "",
  );
  const after = win.slice(hi + 1);
  const last = win[win.length - 1];
  const prev = win[win.length - 2];
  const trough = after.length ? Math.min(...after.map((r) => r.low)) : H;
  const retr = range > 0 ? ((H - trough) / range) * 100 : 0;
  const broke = hasW1 && trough < L;
  const inZone =
    hasW1 && !broke && retr >= cfg.retraceMin && retr <= cfg.retraceMax + 5;
  step(
    `Wave 2: pullback into ${cfg.retraceMin}%-${cfg.retraceMax}% of wave 1`,
    broke ? "fail" : inZone ? "done" : hasW1 ? "wait" : "todo",
    broke
      ? "fell below the start of wave 1: count is wrong, skip"
      : hasW1 && after.length
        ? `retraced ${retr.toFixed(0)}%`
        : "",
  );
  const turned =
    inZone &&
    after.length >= 2 &&
    last.close > prev.high &&
    last.close > last.open;
  step(
    "Wave 3 starts: a green candle closes above the last candle's high",
    turned ? "done" : inZone ? "wait" : "todo",
  );
  const checks = commonChecks(step, { score, reviewScore, reviewed, mtf });
  let plan = null;
  if (hasW1 && !broke) {
    const entry = H - range * 0.5;
    plan = {
      entry,
      entryTime: turned ? last.time : null,
      stop: H - range * 0.786,
      tp1: entry + (H - entry) / 2,
      tp2: H,
      tp3: H + range * 0.618,
      low: L,
      high: H,
      trailPct: 20,
    };
    // Wave count points for the chart: 0 start, 1 top, 2 pullback low, 3 turn.
    const waves = [
      { n: "0", time: win[lo].time, price: L, low: true },
      { n: "1", time: win[hi].time, price: H, low: false },
    ];
    if (after.length) {
      const t = after.reduce((m, r) => (r.low < m.low ? r : m), after[0]);
      waves.push({ n: "2", time: t.time, price: t.low, low: true });
    }
    if (turned)
      waves.push({ n: "3", time: last.time, price: last.high, low: false });
    plan.waves = waves;
    step(
      "Plan: entry 50%, stop 78.6%, TP1 halfway to the roof, TP2 the roof, TP3 161.8%; trail 20% after TP1",
      turned ? "done" : "todo",
    );
  }
  const base = broke
    ? {
        phase: "skip",
        title: "⛔ Skip",
        note: "Wave 2 broke below wave 1's start.",
      }
    : inZone
      ? {
          phase: "hover-zone",
          title: "🌊 Wave 2 in the buy zone",
          note: "Waiting for price to turn up (wave 3).",
        }
      : hasW1
        ? {
            phase: after.length ? "hover" : "push",
            title: after.length
              ? "🌊 Wave 2 pulling back"
              : "⏫ Wave 1 still rising",
            note: after.length
              ? `Retraced ${retr.toFixed(0)}% so far; the buy zone starts at ${cfg.retraceMin}%.`
              : "Wave 1 is still making new highs.",
          }
        : {
            phase: "scout",
            title: "🔭 Counting waves",
            note: "Looking for a strong wave 1.",
          };
  return finish({
    name,
    steps,
    plan,
    ready: turned,
    checks,
    waitTitle: "🌊 Wave 3: BUY",
    waitNote: "Wave 3 started on this chart, but 5m to 1h don't agree yet.",
    base: turned
      ? { ...base, note: "Wave 2 held and price turned up: wave 3." }
      : base,
  });
}

export function atrBreakout({
  rows = [],
  score = null,
  reviewScore = 60,
  reviewed = false,
  mtf = null,
  cfg = BREAKOUT,
} = {}) {
  const name = STRATEGIES.breakout.label;
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const need = Math.max(cfg.channel + 1, cfg.atrPeriod * 2 + 1);
  if (rows.length < need) {
    step(
      `Range: ${cfg.channel} candles`,
      "wait",
      `${rows.length}/${need} candles`,
    );
    return {
      name,
      phase: "scout",
      title: "🔭 Building the range",
      note: "Waiting for more candles.",
      steps,
      plan: null,
      buy: false,
    };
  }
  const last = rows[rows.length - 1];
  const box = rows.slice(-cfg.channel - 1, -1);
  const roof = Math.max(...box.map((r) => r.high));
  const floor = Math.min(...box.map((r) => r.low));
  step(
    `Range: last ${cfg.channel} candles`,
    "done",
    `${floor.toPrecision(4)} – ${roof.toPrecision(4)}`,
  );
  const a = atr(rows, cfg.atrPeriod);
  const now = a[a.length - 1];
  const before = a[a.length - 1 - cfg.atrPeriod];
  const ratio = now && before ? now / before : null;
  const expanding = ratio !== null && ratio >= cfg.atrRise;
  step(
    `ATR expanding: ${cfg.atrRise}× vs ${cfg.atrPeriod} candles ago`,
    expanding ? "done" : "wait",
    ratio === null ? "" : `${ratio.toFixed(2)}×`,
  );
  const broke = last.close > roof;
  step(
    "Breakout: a candle closes above the range's high",
    broke ? "done" : "wait",
    broke ? `closed ${((last.close / roof - 1) * 100).toFixed(1)}% above` : "",
  );
  const vols = box.map((r) => r.volume).filter((v) => Number.isFinite(v));
  const avgVol = vols.length
    ? vols.reduce((s, v) => s + v, 0) / vols.length
    : null;
  const volOk =
    avgVol === null || !Number.isFinite(last.volume)
      ? null
      : last.volume > avgVol;
  if (volOk !== null)
    step(
      "Volume above the range's average",
      volOk ? "done" : broke ? "fail" : "todo",
      `${(last.volume / (avgVol || 1)).toFixed(1)}× average`,
    );
  const checks = commonChecks(step, { score, reviewScore, reviewed, mtf });
  const ready = broke && expanding && volOk !== false;
  let plan = null;
  if (now) {
    const entry = broke ? last.close : roof;
    plan = {
      entry,
      entryTime: ready ? last.time : null,
      stop: entry - cfg.stopAtr * now,
      tp1: entry + 2 * now,
      tp2: entry + 4 * now,
      tp3: entry + 6 * now,
      low: floor,
      high: roof,
    };
    step(
      "Plan: stop 2×ATR below entry, targets +2, +4 and +6 ATR",
      ready ? "done" : "todo",
    );
  }
  const base = broke
    ? {
        phase: "hover-zone",
        title: "📏 Broke out, not confirmed",
        note: expanding
          ? "Volume is light: waiting."
          : "ATR isn't expanding yet: could be a fake-out.",
      }
    : {
        phase: expanding ? "hover" : "scout",
        title: expanding
          ? "📏 Swings growing, watching the roof"
          : "🔭 Quiet range",
        note: `Waiting for a close above ${roof.toPrecision(4)}.`,
      };
  return finish({
    name,
    steps,
    plan,
    ready,
    checks,
    waitTitle: "📏 Breakout: BUY",
    waitNote: "Breakout on this chart, but 5m to 1h don't agree yet.",
    base: ready
      ? { ...base, note: "Closed above the range with expanding ATR." }
      : base,
  });
}

export function patternStrategy({
  rows = [],
  score = null,
  reviewScore = 60,
  reviewed = false,
  mtf = null,
  hist = {},
  cfg = PATTERN,
} = {}) {
  const name = STRATEGIES.pattern.label;
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  if (rows.length < 20) {
    step("Pattern: needs 20+ candles", "wait", `${rows.length}/20 candles`);
    return {
      name,
      phase: "scout",
      title: "🔭 Looking for patterns",
      note: "Waiting for more candles.",
      steps,
      plan: null,
      buy: false,
    };
  }
  const found = detectPatterns(rows);
  const last = rows[rows.length - 1];
  const bears = found.filter((p) => p.bias === "bear");
  const bulls = found.filter((p) => p.bias === "bull");
  const rateOf = (p) => {
    const h = hist?.[p.key];
    return h && h.n >= cfg.minCases && Number.isFinite(h.rate) ? h : null;
  };
  // Prefer one that has broken out, then the newest.
  const pick = bulls.find((p) => p.state === "broke out") || bulls[0] || null;
  step(
    "Pattern: a bullish chart pattern on this chart",
    pick ? "done" : "wait",
    pick
      ? pick.name
      : found.length
        ? found.map((p) => p.name).join(", ")
        : "none yet",
  );
  if (!pick) {
    return {
      name,
      phase: bears.length ? "hover" : "scout",
      title: bears.length
        ? `🔷 ${bears[0].name}: no long setup`
        : "🔭 Looking for patterns",
      note: bears.length
        ? "Bearish pattern on the chart: waiting."
        : "Waiting for a double bottom, inverse H&S, ascending triangle, falling wedge or bull flag.",
      steps,
      plan: null,
      buy: false,
    };
  }
  step(
    "No bearish pattern on the chart",
    bears.length ? "fail" : "done",
    bears.map((p) => p.name).join(", "),
  );
  const broke = pick.state === "broke out";
  step(
    `Breakout: a close above ${pick.breakout.toPrecision(4)}`,
    broke ? "done" : "wait",
    broke
      ? `closed ${((last.close / pick.breakout - 1) * 100).toFixed(1)}% above`
      : "forming",
  );
  const move = pick.target - pick.breakout;
  const chased =
    broke && move > 0 && last.close - pick.breakout > cfg.maxChase * move;
  if (broke)
    step("Not chasing: under half way to the target", chased ? "fail" : "done");
  const green = last.close >= last.open;
  step("Candle: the last candle is green", green ? "done" : "wait");
  const h = rateOf(pick);
  if (h)
    step(
      `Past hit rate on this chart vs a 50% coin flip (${h.n} cases)`,
      h.rate >= 0.5 ? "done" : "fail",
      `${Math.round(h.rate * 100)}%: past only, not a forecast`,
    );
  else step("Past hit rate on this chart", "todo", "fewer than 3 past cases");
  const checks = commonChecks(step, { score, reviewScore, reviewed, mtf });
  const ready =
    broke &&
    !chased &&
    green &&
    !bears.length &&
    !(h && h.rate < 0.5) &&
    move > 0;
  const entry = broke ? last.close : pick.breakout;
  const reach = Math.max(pick.target - entry, move, entry * 0.01);
  const plan = {
    entry,
    entryTime: ready ? last.time : null,
    stop: Math.min(pick.invalid, entry * 0.995),
    tp1: entry + reach / 2,
    tp2: entry + reach,
    tp3: entry + reach * 1.618,
    low: pick.invalid,
    high: pick.breakout,
    pattern: pick.key,
  };
  step(
    "Plan: stop at the pattern's low, TP1 half way, TP2 target, TP3 1.618×",
    ready ? "done" : "todo",
  );
  const base = broke
    ? {
        phase: "hover-zone",
        title: `🔷 ${pick.name} broke out, not confirmed`,
        note: chased
          ? "Price already ran too far past the breakout."
          : bears.length
            ? "A bearish pattern is also on the chart."
            : !green
              ? "Waiting for a green candle."
              : "Past hit rate on this chart is under a coin flip.",
      }
    : {
        phase: "hover",
        title: `🔷 ${pick.name} forming`,
        note: `Waiting for a close above ${pick.breakout.toPrecision(4)}.`,
      };
  return finish({
    name,
    steps,
    plan,
    ready,
    checks,
    waitTitle: `🔷 ${pick.name}: BUY`,
    waitNote: "Pattern broke out, but the longer timeframes don't agree yet.",
    base: ready
      ? { ...base, note: `${pick.name} broke out on a green candle.` }
      : base,
  });
}

// 🔬 Micro Strategy (Eugenius, 2026-12-20: early-launch buying, "yes and you
// name it Micro Strategy"). For the first minutes after a launch, read from
// the live trades: safety first (rug gate), the dev hasn't sold, a burst of
// buyers and buy volume in the last 30 s, and a micro breakout over the
// 3-minute high. Fast exits: stop 12%, trail 8%, TPs +15/+30/+60% (25/25/50).
// A reading of live trades, not a forecast.
export const MICRO = {
  maxAgeMin: 30, // launch window
  burstSec: 30, // the "now" window
  baseSec: 150, // the window before it
  minBuyers: 5, // unique buyers in the burst
  buySellRatio: 2, // buy $ vs sell $ in the burst
  rateX: 2, // buy $ per second vs the window before
  rangeSec: 180, // micro range: high of the 3 min before the burst
  maxChasePct: 15, // skip when already 15% over the range high
  stopPct: 12,
  tps: [15, 30, 60],
};

export function microRead(trades = [], nowMs = Date.now(), cfg = MICRO) {
  const t = trades
    .map((x) => ({ ...x, ms: Date.parse(x.time) }))
    .filter((x) => Number.isFinite(x.ms) && x.ms <= nowMs + 5000)
    .sort((a, b) => a.ms - b.ms);
  const burstFrom = nowMs - cfg.burstSec * 1000;
  const baseFrom = burstFrom - cfg.baseSec * 1000;
  const rangeFrom = burstFrom - cfg.rangeSec * 1000;
  const burst = t.filter((x) => x.ms >= burstFrom);
  const base = t.filter((x) => x.ms >= baseFrom && x.ms < burstFrom);
  const range = t.filter(
    (x) => x.ms >= rangeFrom && x.ms < burstFrom && x.priceUsd > 0,
  );
  const usd = (list, kind) =>
    list.filter((x) => x.kind === kind).reduce((a, x) => a + (x.usd || 0), 0);
  const buyers = new Set(
    burst.filter((x) => x.kind === "buy").map((x) => x.wallet || x.id),
  ).size;
  const buyUsd = usd(burst, "buy");
  const sellUsd = usd(burst, "sell");
  const prices = (list) =>
    list.filter((x) => x.priceUsd > 0).map((x) => x.priceUsd);
  const rp = prices(range);
  const bp = prices(burst);
  return {
    trades: t.length,
    buyers,
    buyUsd,
    sellUsd,
    rateNow: buyUsd / cfg.burstSec,
    rateBefore: usd(base, "buy") / cfg.baseSec,
    last: prices(t).at(-1) ?? null,
    rangeHigh: rp.length ? Math.max(...rp) : null,
    rangeLow: rp.length ? Math.min(...rp) : null,
    burstHigh: bp.length ? Math.max(...bp) : null,
  };
}

export function microStrategy({
  trades = [],
  now = Date.now(),
  ageMin = null,
  dev = "unknown", // "bought" | "sold" | "unknown"
  safety = null, // rug gate result { pass, fails, ok } or null while checking
  score = null,
  reviewScore = 60,
  reviewed = false,
  cfg = MICRO,
} = {}) {
  const name = STRATEGIES.micro.label;
  const steps = [];
  const step = (label, st, note = "") => steps.push({ label, state: st, note });
  const r = microRead(trades, now, cfg);
  const fresh = ageMin !== null && ageMin <= cfg.maxAgeMin;
  step(
    `Launch window: coin under ${cfg.maxAgeMin} min old`,
    ageMin === null ? "todo" : fresh ? "done" : "fail",
    ageMin === null ? "age unknown" : `${ageMin.toFixed(0)} min old`,
  );
  const safe = safety ? !!safety.pass : null;
  step(
    "Safety first: LP, mint, freeze, top-10, dev share, tax (rug gate)",
    safe === null ? "todo" : safe ? "done" : "fail",
    !safety
      ? "checking"
      : safe
        ? (safety.ok || []).slice(0, 2).join(", ") || "passed"
        : (safety.fails || []).slice(0, 2).join(", "),
  );
  step(
    "Dev: bought, no dev sell",
    dev === "sold" ? "fail" : dev === "bought" ? "done" : "todo",
    dev === "unknown"
      ? "dev wallet not named by the data yet (no dev trades seen)"
      : `dev ${dev}`,
  );
  const burstOk =
    r.buyers >= cfg.minBuyers &&
    r.buyUsd >= cfg.buySellRatio * Math.max(r.sellUsd, 1e-9) &&
    (r.rateBefore === 0 || r.rateNow >= cfg.rateX * r.rateBefore);
  const pace =
    r.rateBefore > 0 ? `${(r.rateNow / r.rateBefore).toFixed(1)}×` : "new";
  step(
    `Buyer burst: ${cfg.minBuyers}+ buyers in ${cfg.burstSec} s, buys ${cfg.buySellRatio}× sells, pace ${cfg.rateX}× the minutes before`,
    burstOk ? "done" : "wait",
    `${r.buyers} buyers · $${r.buyUsd.toFixed(0)} in / $${r.sellUsd.toFixed(0)} out · pace ${pace}`,
  );
  const broke =
    r.rangeHigh !== null &&
    r.burstHigh !== null &&
    r.burstHigh > r.rangeHigh &&
    r.last >= r.rangeHigh;
  const chasePct = r.rangeHigh && r.last ? (r.last / r.rangeHigh - 1) * 100 : 0;
  const chased = broke && chasePct > cfg.maxChasePct;
  step(
    "Micro breakout: price over the 3-minute high",
    broke ? "done" : "wait",
    r.rangeHigh === null
      ? `range forming: needs ${Math.round(cfg.rangeSec / 60)} min of trades (${r.trades} trades so far)`
      : `${broke ? `+${chasePct.toFixed(1)}% over` : "under"} ${r.rangeHigh.toPrecision(4)}`,
  );
  if (broke)
    step(
      `Not chasing: under +${cfg.maxChasePct}% over the range`,
      chased ? "fail" : "done",
    );
  const scoreOk = score === null ? null : score >= reviewScore || reviewed;
  step(
    `Check: project scorecard ${reviewScore}+ or reviewed together`,
    scoreOk === null ? "todo" : scoreOk ? "done" : "fail",
    score === null ? "scorecard loading (launch check)" : `${score}/100`,
  );
  const ready =
    fresh && safe === true && dev !== "sold" && burstOk && broke && !chased;
  const entry = r.last;
  const plan =
    entry > 0
      ? {
          entry,
          entryTime: ready ? Math.floor(now / 1000) : null,
          // The range low, when it sits under the entry, else a flat stop.
          stop:
            r.rangeLow > 0 && r.rangeLow < entry
              ? Math.max(r.rangeLow, entry * (1 - cfg.stopPct / 100))
              : entry * (1 - cfg.stopPct / 100),
          tp1: entry * (1 + cfg.tps[0] / 100),
          tp2: entry * (1 + cfg.tps[1] / 100),
          tp3: entry * (1 + cfg.tps[2] / 100),
          low: r.rangeLow,
          high: r.rangeHigh,
        }
      : null;
  const px = (v) => (v > 0 ? `$${Number(v.toPrecision(4))}` : "–");
  step(
    `Plan: stop ${cfg.stopPct}% (or the range low), TPs +${cfg.tps.join("/+")}% at 25/25/50, trail 8%`,
    ready ? "done" : "todo",
    plan
      ? `${ready ? "" : "if bought now: "}entry ${px(plan.entry)} · stop ${px(plan.stop)} · TP1 ${px(plan.tp1)} · TP2 ${px(plan.tp2)} · TP3 ${px(plan.tp3)}`
      : "waits for the first trade price",
  );
  let base;
  if (!fresh)
    base = {
      phase: "scout",
      title: "🔬 Not a fresh launch",
      note: `Micro reads only the first ${cfg.maxAgeMin} minutes.`,
    };
  else if (safe === false)
    base = {
      phase: "hover",
      title: "🔬 Safety check failed",
      note: (safety.fails || []).join("; "),
    };
  else if (dev === "sold")
    base = {
      phase: "hover",
      title: "🔬 Dev sold",
      note: "No entry after a dev sell.",
    };
  else if (!burstOk)
    base = {
      phase: "hover",
      title: "🔬 Waiting for a buyer burst",
      note: `${r.buyers} buyers in the last ${cfg.burstSec} s.`,
    };
  else if (!broke)
    base = {
      phase: "hover-zone",
      title: "🔬 Burst, waiting for the micro breakout",
      note: "Buyers are in; price hasn't cleared the 3-minute high.",
    };
  else if (chased)
    base = {
      phase: "hover-zone",
      title: "🔬 Too far past the breakout",
      note: `Already +${chasePct.toFixed(0)}% over the range.`,
    };
  else if (safe === null)
    base = {
      phase: "hover-zone",
      title: "🔬 Checking safety",
      note: "Waiting for the rug gate.",
    };
  else
    base = {
      phase: "hover-zone",
      title: "🔬 Micro setup",
      note: `Buyer burst (${r.buyers} buyers) and a break over the 3-minute high.`,
    };
  return finish({
    name,
    steps,
    plan,
    ready,
    checks: { scoreOk, mtfBlocks: false },
    waitTitle: "🔬 Micro: BUY",
    waitNote: "",
    base,
  });
}
