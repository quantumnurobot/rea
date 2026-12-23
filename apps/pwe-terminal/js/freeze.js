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
