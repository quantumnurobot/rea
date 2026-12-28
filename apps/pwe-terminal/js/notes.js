// 🔕 Hide notifications (Eugenius, 2026-12-23: "add notification to hide on the
// right side"): the cards at the bottom right stay out of the way and a button
// counts what came in. Errors still show: rug alarms, failed sells and failed
// orders all use that kind. So do notices from 🔴 Live mode ("real"), since
// they are about real money. Pure helpers; main.js does the rest.

export const RESTORE = 4; // cards brought back when they are shown again

// Shift+N, next to Shift+F (freeze) and Shift+S (SELL NOW).
export const isNotesKey = (e) =>
  !!e.shiftKey &&
  !e.ctrlKey &&
  !e.metaKey &&
  !e.altKey &&
  String(e.key).toLowerCase() === "n";

export const showsWhileHidden = (kind) => /\b(error|real)\b/.test(kind);

export function notesLabel(hidden, missed) {
  if (!hidden) return "🔕 Hide notifications";
  return missed ? `🔔 ${missed > 99 ? "99+" : missed} hidden` : "🔔 Hidden";
}
