// Strategies carried over from the PWE Auto Trading desk, adapted for memecoins.
// Memecoins live for minutes and can only be bought on a DEX (no shorting), so both
// run long-only on short bars built from 1-second prices. Each returns a trade plan
// (stop and targets) that the desk manages instead of the generic ERP exits.
import { toBars, ema, atr, supertrend } from "./bars.mjs";

// ---- Ribbon Pullback · MTF Trend -------------------------------------------------
// Concept credit: PhenLabs' Ribbon Pullback indicator (MPL-2.0), as ported to the PWE
// desk. This is an independent re-implementation of the rules, not their code.
//   Side: Supertrend "frontier" on a 4x higher timeframe (last finished bar only).
//   Trend: EMA ribbon fast > mid > slow (and > EMA 100) and sloping up; else CHOP LOCKED.
//   Entry: a pullback into the fast EMA arms the setup for 10 bars; a strong candle that
//          closes back above the fast EMA fires.
//   Exits: stop beyond the pullback (1.3-2.8x ATR); TP1 at 1R takes half and moves the
//          stop to break-even; the rest rides to TP2 at 2.4R.
export const RIBBON_MODES = {
  FAST: { tf: 3, emas: [8, 18, 30] },
  BALANCED: { tf: 5, emas: [9, 21, 34] },
  SWING: { tf: 10, emas: [12, 26, 42] },
};

export function ribbonSignal(tok, now, mode = "BALANCED") {
  // the signal only reads closed bars, so it can change only when a bar closes
  const key = `${mode}:${Math.floor(now / RIBBON_MODES[mode].tf)}:${tok.history.length > 0}`;
  const c = (tok._ribbon ??= { key: null, v: null });
  if (c.key === key) return c.v;
  c.key = key;
  c.v = ribbonCompute(tok, now, mode);
  return c.v;
}

function ribbonCompute(tok, now, mode) {
  const m = RIBBON_MODES[mode];
  const pts = tok.history.filter((h) => h.t <= now);
  const bars = toBars(pts, m.tf).slice(0, -1); // closed bars only
  if (bars.length < 40) return null; // warm-up
  const closes = bars.map((b) => b.c);
  const [f, mi, s] = m.emas.map((n) => ema(closes, n));
  const e100 = ema(closes, Math.min(100, bars.length));
  const i = bars.length - 1;
  const htf = toBars(pts, m.tf * 4).slice(0, -1);
  if (htf.length < 6) return null;
  const frontier = supertrend(htf, 6, 2.5);
  if (frontier[frontier.length - 1] !== 1) return null;
  const stacked = f[i] > mi[i] && mi[i] > s[i] && s[i] > e100[i] * 0.98;
  const sloping = f[i] > f[i - 3] && mi[i] > mi[i - 3];
  if (!stacked || !sloping) return null; // CHOP LOCKED
  // pullback into the fast EMA within the last 10 bars
  let pullIdx = -1;
  for (let j = i - 1; j >= Math.max(1, i - 10); j--) {
    if (bars[j].l <= f[j]) {
      pullIdx = j;
      break;
    }
  }
  if (pullIdx < 0) return null;
  const b = bars[i];
  const a = atr(bars, 14)[i];
  const strong =
    b.c > f[i] &&
    b.c > b.o &&
    b.c - b.o >= 0.5 * (b.h - b.l) &&
    b.c - b.o > 0.3 * a;
  if (!strong) return null;
  const pullLow = Math.min(...bars.slice(pullIdx, i + 1).map((x) => x.l));
  const risk = Math.min(Math.max(b.c - pullLow + 0.3 * a, 1.3 * a), 2.8 * a);
  if (risk <= 0) return null;
  const riskPct = (risk / b.c) * 100;
  if (riskPct > 18) return null; // too wide for a memecoin stop
  return {
    score: 55 + Math.min(20, ((b.c - b.o) / a) * 5),
    why: `ribbon ${mode.toLowerCase()} pullback, frontier up, 1R = ${riskPct.toFixed(1)}%`,
    plan: {
      kind: "R",
      stopPct: -riskPct,
      tp1Pct: riskPct,
      tp2Pct: riskPct * 2.4,
      maxHoldSec: 600,
    },
  };
}

// ---- PAKWONE door ----------------------------------------------------------------
// GR = coin green against a red US dollar (long); RG = short; same letter = no trade.
// The dollar is the quote here, so the door reads the coin's own short and longer
// momentum against it: both up = G vs R (long). Memecoins are long-only.
export function pakwoneDoor(tok, now) {
  const p = (sec) => {
    const target = now - sec;
    let v = tok.history[0]?.price ?? tok.priceUsd;
    for (const h of tok.history) {
      if (h.t <= target) v = h.price;
      else break;
    }
    return v;
  };
  const short = tok.priceUsd / p(30) - 1;
  const long = tok.priceUsd / p(120) - 1;
  if (short > 0 && long > 0) return "GR";
  if (short < 0 && long < 0) return "RG";
  return short > 0 ? "GG" : "RR";
}

// ---- PWE HUMMINGBIRD ---------------------------------------------------------------
// 1. Direction: PAKWONE door (GR = long; anything else = no trade on a memecoin).
// 2. Entry (MOTB): trade the middle of the move from zone to zone. The zones are the
//    low and high of the recent range; entry is a bounce off the lower zone that
//    crosses the midpoint with room left to the upper zone. Each zone is traded once.
// 3. Confirm: the other strategies vote, weighted by how often each was right on
//    Hummingbird's past trades; benched (blocked) strategies get no vote.
//    NORMAL needs 2 or more agreeing, STRICT 3 or more.
// 4. Exits: break-even halfway to target, then the stop steps up behind each new
//    swing low; maximum hold per style.
export const HUMMINGBIRD_STYLES = {
  SCALP: { tf: 5, rangeSec: 120, maxHoldSec: 180 },
  MEDIUM: { tf: 5, rangeSec: 240, maxHoldSec: 360, trendTf: 15 },
  SWING: { tf: 15, rangeSec: 480, maxHoldSec: 720 },
};

export function hummingbirdSignal(
  tok,
  now,
  { style = "MEDIUM", confirm = "NORMAL", votes = [], zonesUsed },
) {
  const st = HUMMINGBIRD_STYLES[style];
  const door = pakwoneDoor(tok, now);
  if (door !== "GR") return null;
  const pts = tok.history.filter((h) => h.t >= now - st.rangeSec && h.t <= now);
  const bars = toBars(pts, st.tf);
  if (bars.length < 8) return null;
  if (st.trendTf) {
    const t = toBars(pts, st.trendTf);
    if (t.length < 3 || t[t.length - 1].c <= t[t.length - 3].c) return null; // 15s trend must agree
  }
  const lo = Math.min(...bars.slice(0, -1).map((b) => b.l));
  const hi = Math.max(...bars.slice(0, -1).map((b) => b.h));
  const mid = (lo + hi) / 2;
  const last = bars[bars.length - 1];
  const prev = bars[bars.length - 2];
  const zoneKey = `${tok.id}:${lo.toPrecision(3)}`;
  if (zonesUsed?.has(zoneKey)) return null;
  const crossedMid = prev.c <= mid && last.c > mid;
  const bouncedLow = bars.slice(-6).some((b) => b.l <= lo + (hi - lo) * 0.25);
  if (!crossedMid || !bouncedLow) return null;
  const targetPct = (hi / last.c - 1) * 100;
  const swingLow = Math.min(...bars.slice(-6).map((b) => b.l)); // the bounce's low
  const stopPct = (swingLow * 0.99) / last.c - 1;
  if (targetPct < Math.abs(stopPct * 100)) return null; // not enough room to target
  const weight = votes.reduce((a, v) => a + v.weight, 0);
  const need = confirm === "STRICT" ? 3 : 2;
  if (votes.length < need) return null;
  return {
    score: 60 + weight * 10,
    why: `door GR · MOTB mid-cross · ${votes.length} votes (${votes.map((v) => v.name).join(", ")})`,
    zoneKey,
    plan: {
      kind: "swing",
      stopPct: stopPct * 100,
      targetPct,
      beAtPct: targetPct / 2,
      trailTf: st.tf,
      maxHoldSec: st.maxHoldSec,
    },
  };
}

// ---- PAKWONE Only -------------------------------------------------------------------
// The PAKWONE Code door on its own: enter when the door turns GR (it was not GR 5 s ago).
// Exits are left to Trade ERP.
export function pakwoneOnlySignal(tok, now) {
  if (pakwoneDoor(tok, now) !== "GR") return null;
  if (pakwoneDoor(tok, now - 5) === "GR") return null; // only the turn
  return { score: 45, why: "PAKWONE door turned GR" };
}

// ---- 5-Minute Strategy (scaled for memecoins) ---------------------------------------
// Desk rules: at each 5-minute close, the AIQV flip, the EMA 34/89/200 trend and a clean
// PAKWONE door must agree; 1:2 and 1:3 targets; max hold 45 minutes.
// Memecoins move ~10x faster, so it runs on closed 5-second bars with a 4.5-minute hold.
// The AIQV flip is not in the notes, so the flip here is the close crossing back over EMA 34.
export function fiveMinuteSignal(tok, now) {
  const bars = toBars(
    tok.history.filter((h) => h.t <= now),
    5,
  ).slice(0, -1);
  if (bars.length < 60) return null; // warm-up
  const c = bars.map((b) => b.c);
  const e34 = ema(c, 34),
    e89 = ema(c, 89),
    e200 = ema(c, 200);
  const i = bars.length - 1;
  const flip = c[i - 1] <= e34[i - 1] && c[i] > e34[i];
  const trend = e34[i] > e89[i] && e89[i] > e200[i];
  if (!flip || !trend || pakwoneDoor(tok, now) !== "GR") return null;
  const a = atr(bars, 14)[i];
  const riskPct = Math.min(15, Math.max(4, ((1.2 * a) / c[i]) * 100));
  return {
    score: 58,
    why: `5-min rules on 5s bars: EMA34 flip, 34>89>200, door GR, 1R = ${riskPct.toFixed(1)}%`,
    plan: {
      kind: "R",
      stopPct: -riskPct,
      tp1Pct: riskPct * 2,
      tp2Pct: riskPct * 3,
      maxHoldSec: 270,
    },
  };
}

// ---- Session Boxes / Opening Range Breakout ---------------------------------------------
// Desk rules: the opening range box is the high and low of a session's first 15 minutes;
// a break above the high is long; strongest near the box edge (retest); 3-hour window.
// A memecoin's "sessions" are its launch and its migration, so the box is the first
// 60 s of each, and the window is 3 minutes.
export function sessionBoxSignal(tok, now) {
  const opens = [tok.createdAt];
  if (tok.migratedAt != null) opens.push(tok.migratedAt);
  for (const open of opens.reverse()) {
    const boxEnd = open + 60;
    if (now <= boxEnd || now > open + 240) continue;
    const box = tok.history.filter((h) => h.t >= open && h.t <= boxEnd);
    if (box.length < 30) continue;
    const hi = Math.max(...box.map((h) => h.price));
    const lo = Math.min(...box.map((h) => h.price));
    const prev =
      tok.history.filter((h) => h.t < now).at(-1)?.price ?? tok.priceUsd;
    if (!(prev <= hi && tok.priceUsd > hi)) continue; // fresh break above the box
    const height = (hi - lo) / hi;
    if (height <= 0) continue;
    const ext = (tok.priceUsd / hi - 1) / height; // how far past the edge
    const strength = Math.max(50, 90 - ext * 100);
    return {
      score: strength * 0.7,
      why: `${open === tok.createdAt ? "launch" : "migration"} box break, strength ${strength.toFixed(0)}%`,
      plan: {
        kind: "swing",
        stopPct: ((lo + hi) / 2 / tok.priceUsd - 1) * 100,
        targetPct: height * 200,
        beAtPct: height * 100,
        trailTf: 5,
        maxHoldSec: 300,
      },
    };
  }
  return null;
}

// ---- PWE ERP Strategy ---------------------------------------------------------------------
// The ERP entry rule (Fast Entry): fire once the coin already shows 60% of the winner
// curve's gain, on a GR door. Exits are Trade ERP's.
export function erpStrategySignal(tok, now, erp) {
  if (pakwoneDoor(tok, now) !== "GR") return null;
  const p = (sec) => {
    let v = tok.history[0]?.price ?? tok.priceUsd;
    for (const h of tok.history) {
      if (h.t <= now - sec) v = h.price;
      else break;
    }
    return v;
  };
  const g15 = (tok.priceUsd / p(15) - 1) * 100;
  const g30 = (tok.priceUsd / p(30) - 1) * 100;
  const need15 = Math.max(2, 0.6 * erp.winnerAt(15));
  const need30 = Math.max(3, 0.6 * erp.winnerAt(30));
  if (g15 < need15 || g30 < need30) return null;
  return {
    score: 50 + g15,
    why: `ERP fast entry: +${g15.toFixed(1)}%/15s ≥ 60% of winner curve (${need15.toFixed(1)}%)`,
  };
}

// ---- ATR Max Long: buy-signal acceptance, ride to 3 ATR --------------------------
//
// 1. Buy signal: a strong green 5 s bar in an uptrend (EMA9 above EMA21), body at least
//    half an ATR, closing in the top 30% of its range.
// 2. Acceptance: within the next 3 bars, a bar closes ABOVE the signal bar's high and its
//    low holds the signal bar's midpoint. No acceptance, no trade.
// 3. Max out the ATR: target entry + 3 ATR. Stop under the signal bar (never wider than
//    1.5 ATR). At +1 ATR the stop goes to break-even; from +2 ATR it trails 1 ATR under
//    the highest price, so a run past the target zone is not given back. Long only.
export const ATR_MAX = {
  tf: 5,
  atrN: 14,
  bodyAtr: 0.5,
  closeTop: 0.7,
  acceptWithin: 3,
  stopBufferAtr: 0.25,
  maxStopAtr: 1.5,
  targetAtr: 3,
  beAtr: 1,
  trailStartAtr: 2,
  trailAtr: 1,
  maxHoldSec: 300,
  maxRiskPct: 20,
};

export function atrMaxSignal(tok, now, p = ATR_MAX) {
  if ((tok.history?.length ?? 0) < 40) return null;
  const bars = toBars(tok.history, p.tf).slice(0, -1); // closed bars only
  if (bars.length < 25) return null;
  const closes = bars.map((b) => b.c);
  const e9 = ema(closes, 9);
  const e21 = ema(closes, 21);
  const a = atr(bars, p.atrN);
  const i = bars.length - 1; // the bar that may be the acceptance
  if (!(e9[i] > e21[i])) return null;
  for (let k = i - 1; k >= Math.max(1, i - p.acceptWithin); k--) {
    const s = bars[k];
    const range = s.h - s.l;
    const isSignal =
      s.c > s.o &&
      range > 0 &&
      s.c - s.o >= p.bodyAtr * a[k] &&
      (s.c - s.l) / range >= p.closeTop &&
      e9[k] > e21[k];
    if (!isSignal) continue;
    const acc = bars[i];
    const mid = (s.h + s.l) / 2;
    const already = bars.slice(k + 1, i).some((b) => b.c > s.h);
    if (already || !(acc.c > s.h && acc.l >= mid)) return null;
    const entry = tok.priceUsd;
    const atrAbs = a[i];
    if (!(atrAbs > 0) || !(entry > 0)) return null;
    const stop = Math.max(
      s.l - p.stopBufferAtr * atrAbs,
      entry - p.maxStopAtr * atrAbs,
    );
    const stopPct = (stop / entry - 1) * 100;
    if (stopPct >= 0 || -stopPct > p.maxRiskPct) return null;
    const atrPct = (atrAbs / entry) * 100;
    return {
      score: 60 + Math.min(20, ((s.c - s.o) / a[k]) * 5),
      why: `buy signal accepted: closed above the signal bar's high, ATR ${atrPct.toFixed(1)}%, target +${(p.targetAtr * atrPct).toFixed(1)}% (${p.targetAtr} ATR), stop ${stopPct.toFixed(1)}%`,
      plan: {
        kind: "A",
        stopPct,
        atrPct,
        targetPct: p.targetAtr * atrPct,
        beAtPct: p.beAtr * atrPct,
        trailStartPct: p.trailStartAtr * atrPct,
        trailAtr: p.trailAtr,
        maxHoldSec: p.maxHoldSec,
        signalT: s.t,
        acceptT: acc.t,
      },
    };
  }
  return null;
}
