// 🔒 Chart timeframe lock (Eugenius, 2026-12-23: "I want a TF to be selected
// for me to visualize the chart until I want you to show the TF I selected"):
// the timeframe he picks stays on the chart until he picks another one.
export const CHART_TFS = [
  "1s",
  "2s",
  "3s",
  "5s",
  "15s",
  "30s",
  "1m",
  "2m",
  "5m",
  "15m",
  "30m",
  "1h",
  "4h",
  "1d",
];

// Charts too slow for Auto to trade from. Memecoins fire in seconds, so while
// one of these is on screen Auto reads 1s candles underneath.
const SLOW = new Set(["15m", "30m", "1h", "4h", "1d"]);
export const isSlowTf = (tf) => SLOW.has(tf);

// The saved lock: a timeframe, "" when he switched it off, 1s by default.
export const savedLock = (v) => (v === "" || CHART_TFS.includes(v) ? v : "1s");

// The tag on the chart.
export const tfTag = ({ tf, tfLock }) => `${tfLock ? "🔒 " : ""}${tf}`;
