// 🏔 High-Cap Dip (Eugenius, 2026-12-22: "study the YouTube channel from the
// video link ... and add that strategy to our PWE Terminal strategies"). The
// method the channel's trader says he now uses most, as adapted here:
//   1. Ignore brand-new pairs. Only coins that survived: $100K+ market cap
//      (better $500K+), $50K+ liquidity, at least a few hours old.
//   2. Never buy the high. Wait until price is 40%+ below it.
//   3. Wait for a floor: the low holds for a while, then a green candle.
//   4. Buy in two halves: one at the floor, one if price dips again.
//   5. Sell half at +150%, hold the rest, out at entry if it comes all the
//      way back. Cut the loss at 35%.
// Pure functions, unit tested. For study and practice, not advice.

export const HIGH_CAP = {
  minMc: 100_000,
  goodMc: 500_000, // under this the trade is half size
  minLiq: 50_000,
  minAgeH: 3,
  tf: "5m",
  minRows: 24, // two hours of 5m candles
  dipMin: 40, // % below the high
  dipMax: 85, // deeper than this is a dead coin, not a pullback
  floorBars: 3, // closed candles the low has to hold (15 minutes)
  maxOffFloor: 20, // % above the floor: later than this is chasing
  maxCandleDrop: 50, // a single candle this big is a dump, not a pullback
  stopPct: 35,
  addPct: 15, // the second half is bought this far under the first
  targetPct: 150,
  targetShare: 50,
};

const usd = (v) =>
  v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`;

export const targetPrice = (entry, cfg = HIGH_CAP) =>
  entry * (1 + cfg.targetPct / 100);
export const targetBps = (cfg = HIGH_CAP) => BigInt(cfg.targetShare * 100);
export const addPrice = (entry, cfg = HIGH_CAP) =>
  entry * (1 - cfg.addPct / 100);

// Size of the first buy as a share of the normal trade: half now and half
// kept for the second buy; coins under $500K get half of that.
export const firstShare = (mc, cfg = HIGH_CAP) =>
  Number(mc) >= cfg.goodMc ? 0.5 : 0.25;

// The coin itself, before any candles: big enough, liquid enough, old enough.
// A value that is not known is null, never a pass.
export function coinCheck(
  { mc = null, liq = null, createdAt = null } = {},
  now = Date.now(),
  cfg = HIGH_CAP,
) {
  const born = createdAt ? Date.parse(createdAt) : NaN;
  const ageH = Number.isFinite(born) ? (now - born) / 3_600_000 : null;
  const cap = Number(mc) > 0 ? Number(mc) : null;
  const l = Number(liq) > 0 ? Number(liq) : null;
  const capOk = cap === null ? null : cap >= cfg.minMc;
  const liqOk = l === null ? null : l >= cfg.minLiq;
  const ageOk = ageH === null ? null : ageH >= cfg.minAgeH;
  return {
    cap,
    liq: l,
    ageH,
    capOk,
    liqOk,
    ageOk,
    ok: capOk === true && liqOk === true && ageOk === true,
    bad: capOk === false || liqOk === false || ageOk === false,
  };
}

// High -> pullback -> floor on 5-minute candles. The last row is the candle
// still forming.
export function readPullback(rows = [], cfg = HIGH_CAP) {
  const win = rows.filter((r) => r.close > 0 && r.low > 0);
  if (win.length < cfg.minRows) return null;
  let hi = 0;
  for (let i = 1; i < win.length; i++) if (win[i].high >= win[hi].high) hi = i;
  const H = win[hi].high;
  let lo = Math.min(hi + 1, win.length - 1);
  for (let i = lo; i < win.length; i++) if (win[i].low < win[lo].low) lo = i;
  const floor = win[lo].low;
  const last = win.at(-1);
  let drop = 0;
  for (const r of win.slice(hi))
    drop = Math.max(drop, (1 - r.close / r.open) * 100);
  return {
    H,
    floor,
    last,
    highTime: win[hi].time,
    dipPct: (1 - floor / H) * 100,
    nowPct: (1 - last.close / H) * 100,
    held: win.length - 1 - lo, // candles since the low
    offFloor: (last.close / floor - 1) * 100,
    worstCandle: drop,
    green: last.close > last.open,
  };
}

export function highCapStrategy({
  rows = [],
  mc = null,
  liq = null,
  createdAt = null,
  safety = null, // rug gate result, or null while checking
  now = Date.now(),
  name = "🏔 High-Cap Dip",
  cfg = HIGH_CAP,
} = {}) {
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const mark = (ok) => (ok === null ? "wait" : ok ? "done" : "fail");
  const k = coinCheck({ mc, liq, createdAt }, now, cfg);
  step(
    `Market cap ${usd(cfg.minMc)}+ (better ${usd(cfg.goodMc)}+)`,
    mark(k.capOk),
    k.cap === null ? "not known yet" : usd(k.cap),
  );
  step(
    `Liquidity ${usd(cfg.minLiq)}+`,
    mark(k.liqOk),
    k.liq === null ? "not known yet" : usd(k.liq),
  );
  step(
    `Survived ${cfg.minAgeH}+ hours`,
    mark(k.ageOk),
    k.ageH === null
      ? "age not known"
      : k.ageH < 48
        ? `${k.ageH.toFixed(1)} h old`
        : `${Math.floor(k.ageH / 24)} days old`,
  );
  const safe = safety ? !!safety.pass : null;
  step(
    "Safety check (rug gate)",
    safe === null ? "todo" : safe ? "done" : "fail",
    safe === false ? (safety.fails || []).slice(0, 2).join(", ") : "",
  );
  const d = readPullback(rows, cfg);
  const dead = !!d && d.dipPct > cfg.dipMax;
  const dumped = !!d && d.worstCandle >= cfg.maxCandleDrop;
  const dipped =
    !!d && !dead && d.dipPct >= cfg.dipMin && d.nowPct >= cfg.dipMin / 2;
  step(
    `Pullback: ${cfg.dipMin}% to ${cfg.dipMax}% under the high`,
    dead ? "fail" : dipped ? "done" : "wait",
    d ? `${d.nowPct.toFixed(0)}% under it now` : "not enough candles yet",
  );
  step(
    "No single-candle dump on the way down",
    dumped ? "fail" : d ? "done" : "todo",
    dumped ? `one candle fell ${d.worstCandle.toFixed(0)}%` : "",
  );
  const good = dipped && !dumped;
  const held = good && d.held >= cfg.floorBars;
  step(
    `Floor held for ${cfg.floorBars * 5} minutes`,
    held ? "done" : good ? "wait" : "todo",
    good ? `${d.held * 5} min` : "",
  );
  const near = held && d.offFloor <= cfg.maxOffFloor;
  const turned = near && d.green;
  step(
    `Green candle within ${cfg.maxOffFloor}% of the floor`,
    turned ? "done" : held ? "wait" : "todo",
    held ? `${d.offFloor.toFixed(0)}% above it` : "",
  );
  const blocked = k.bad || safe === false || dead || dumped;
  const buy = turned && k.ok && safe === true && !blocked;
  let plan = null;
  if (good && !blocked) {
    // Priced from the floor, so one floor is one setup.
    const entry = d.floor * (1 + cfg.maxOffFloor / 200);
    plan = {
      entry,
      entryTime: buy ? d.last.time : null,
      stop: entry * (1 - cfg.stopPct / 100),
      tp1: targetPrice(entry, cfg),
      tp2: entry * 3.5,
      tp3: entry * 5,
      low: d.floor,
      high: d.H,
    };
    step(
      `Plan: half now, half ${cfg.addPct}% lower, stop −${cfg.stopPct}%, sell ${cfg.targetShare}% at +${cfg.targetPct}%, hold the rest`,
      buy ? "done" : "todo",
    );
  }
  const [phase, title, note] = blocked
    ? [
        "skip",
        "⛔ Skip",
        k.capOk === false
          ? `Under ${usd(cfg.minMc)} market cap.`
          : k.liqOk === false
            ? `Under ${usd(cfg.minLiq)} liquidity.`
            : k.ageOk === false
              ? "Too new for this strategy."
              : safe === false
                ? "The safety check failed."
                : dead
                  ? "Fell too far: more a dead coin than a pullback."
                  : "It was dumped in one candle.",
      ]
    : buy
      ? ["dart", "🏔 Floor: BUY", "Big coin, deep pullback, floor holding."]
      : turned
        ? [
            "hover-zone",
            "🏔 At the floor",
            "Waiting for the coin's data or the safety check.",
          ]
        : near
          ? ["hover-zone", "🏔 At the floor", "Waiting for a green candle."]
          : held
            ? ["hover", "🏔 Already bounced", "No chasing. Wait for a new dip."]
            : good
              ? ["hover", "🏔 Pulling back", "Waiting for the low to hold."]
              : [
                  "scout",
                  "🔭 Waiting for a pullback",
                  `Needs a ${cfg.dipMin}%+ drop from the high.`,
                ];
  return { name, phase, title, note, steps, plan, buy };
}

// The 5-minute candles come once a minute at most, so the price on screen is
// written into the last one (or opens the next one).
export function withLive(rows = [], px, nowSec) {
  if (!rows.length || !(px > 0)) return rows;
  const last = rows.at(-1);
  const t = Math.floor(nowSec / 300) * 300;
  if (t > last.time)
    return [
      ...rows,
      {
        time: t,
        open: last.close,
        high: Math.max(last.close, px),
        low: Math.min(last.close, px),
        close: px,
      },
    ];
  return [
    ...rows.slice(0, -1),
    {
      ...last,
      high: Math.max(last.high, px),
      low: Math.min(last.low, px),
      close: px,
    },
  ];
}
