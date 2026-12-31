// 🖥 Chart window (Eugenius, 2026-12-31: "show the chart on the second display
// ... so i can drag it to the second screen"). The main window opens this same
// terminal with ?chartwin=1 in a window of its own. That window only shows the
// chart of the coin picked in the main window. It never trades and never
// saves: every write to this browser's storage is dropped there, so the main
// window keeps the only practice books, settings and Live mode.
//
// Imported first in main.js, so the block is in place before anything runs.

export const CHART_WIN = /[?&]chartwin=1\b/.test(
  globalThis.location?.search || "",
);
export const CHANNEL = "pwe-chart";

if (CHART_WIN && globalThis.Storage) {
  Storage.prototype.setItem = function () {};
  Storage.prototype.removeItem = function () {};
  Storage.prototype.clear = function () {};
  // The main window already speaks and plays the sounds.
  try {
    if (globalThis.speechSynthesis) globalThis.speechSynthesis.speak = () => {};
    HTMLMediaElement.prototype.play = function () {
      return Promise.resolve();
    };
    const AC = globalThis.AudioContext;
    if (AC)
      globalThis.AudioContext = class extends AC {
        constructor(...a) {
          super(...a);
          this.suspend().catch(() => {});
        }
        resume() {
          return Promise.resolve();
        }
      };
  } catch {
    /* sound stays as it is */
  }
}

// A coin as it can cross to the other window (plain data only).
export function coinMessage(p, chain) {
  if (!p?.pool) return null;
  try {
    return { type: "coin", chain, pool: JSON.parse(JSON.stringify(p)) };
  } catch {
    return null;
  }
}

// Where the window opens: as wide as this screen allows, next to this window.
export function windowFeatures(scr = globalThis.screen, win = globalThis) {
  const w = Math.max(800, Math.min(1600, (scr?.availWidth || 1600) - 40));
  const h = Math.max(600, Math.min(1000, (scr?.availHeight || 1000) - 40));
  const left = Math.round((win?.screenX || 0) + 40);
  const top = Math.round((win?.screenY || 0) + 40);
  return `popup,width=${w},height=${h},left=${left},top=${top}`;
}
