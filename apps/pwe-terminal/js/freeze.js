// ❄️ Freeze (Eugenius, 2026-12-23: "put a freeze auto trading button somewhere
// so i can read the terminal"): Auto stays on the coin on screen and makes no
// new buys, and the lists stop moving. Open trades keep their exits and rug
// alarm. Never saved: a reload starts unfrozen. Pure helpers; main.js does the
// rest.

// Shift+F, next to Shift+S (SELL NOW). Plain F stays the full-page chart.
export const isFreezeKey = (e) =>
  !!e.shiftKey &&
  !e.ctrlKey &&
  !e.metaKey &&
  !e.altKey &&
  !e.repeat &&
  String(e.key).toLowerCase() === "f";

export function frozenFor(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function frozenText({ auto, open }) {
  const held = auto
    ? "Auto stays on this coin, no new buys"
    : "Auto is off, the lists stay still";
  if (!open) return held;
  return `${held} · ${open} open ${open === 1 ? "trade keeps its" : "trades keep their"} exits and rug alarm`;
}

// 🏔 What the chart says about High-Cap hold (Eugenius, 2026-12-23: "I need to
// see the freeze or hold visual on the chart so I can read"). `trade` is the
// open practice trade on the coin on screen: a trade keeps the hold it was
// bought with, so it counts before the switch does. The switch is on by default
// and only acts on High-Cap Dip buys, so it shows only with that strategy.
export function holdState({ trade, strategy, highHold, stopPct, cfg }) {
  if (trade?.hold)
    return {
      on: true,
      title: "🏔 HOLDING",
      text:
        trade.tpHit > 0
          ? "Half is sold, the rest sells if price falls back to your entry"
          : `Sells half at +${cfg.targetPct}%, stop at −${stopPct}%`,
    };
  if (!trade && strategy === "highcap" && highHold)
    return {
      on: false,
      title: "🏔 HOLD ON",
      text: "The next High-Cap Dip trade will be held",
    };
  return null;
}

// Which banners the ✕ has hidden (Eugenius, 2026-12-23, on 🏔 HOLD ON: "can you
// remove it"): ❄️ FROZEN and the 🏔 hold banners separately, both shown at first.
export const readHidden = (saved) => ({
  freeze: saved?.freeze === true,
  hold: saved?.hold === true,
});
