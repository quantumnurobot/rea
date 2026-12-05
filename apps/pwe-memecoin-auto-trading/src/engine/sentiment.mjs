// Meme market sentiment, 0 (extreme fear) to 100 (extreme greed), from six readings of
// the whole meme market. Each part is scaled to -1..+1 and weighted.
import { changePct } from "../util.mjs";

const clamp = (x) => Math.max(-1, Math.min(1, x));

export function memeSentiment(
  tokens,
  now,
  { rugTimes = [], migrateTimes = [], launchesPer2m = 20 } = {},
) {
  const live = [...tokens.values()].filter(
    (t) => t.stage !== "dead" && !t.rugged && now - t.createdAt >= 60,
  );
  const moves = live
    .map((t) => changePct(t, now, Math.min(300, now - t.createdAt)))
    .sort((a, b) => a - b);
  const median = moves.length ? moves[Math.floor(moves.length / 2)] : 0;
  const breadth = moves.length
    ? moves.filter((m) => m > 0).length / moves.length
    : 0.5;
  const buys = live.reduce((a, t) => a + t.buys5m, 0);
  const sells = live.reduce((a, t) => a + t.sells5m, 0);
  const rugs = rugTimes.filter((t) => t >= now - 120).length;
  const migs = migrateTimes.filter((t) => t >= now - 300).length;
  const smart = live.reduce(
    (a, t) => a + t.smartBuys.filter((b) => b.t >= now - 300).length,
    0,
  );
  const parts = [
    [
      "Median coin move (5m)",
      clamp(median / 40),
      0.25,
      `${median >= 0 ? "+" : ""}${median.toFixed(1)}%`,
    ],
    [
      "Breadth (coins up)",
      clamp((breadth - 0.5) * 2.5),
      0.2,
      `${Math.round(breadth * 100)}%`,
    ],
    [
      "Buy / sell pressure",
      clamp((buys / Math.max(1, sells) - 1) * 3),
      0.2,
      `${(buys / Math.max(1, sells)).toFixed(2)}x`,
    ],
    [
      "Rug rate (2m)",
      clamp(0.5 - rugs / Math.max(1, launchesPer2m * 0.5)),
      0.15,
      `${rugs} rugs`,
    ],
    ["Migrations (5m)", clamp(migs / 3 - 0.5), 0.1, `${migs}`],
    ["Smart-wallet buys (5m)", clamp(smart / 4 - 0.5), 0.1, `${smart}`],
  ];
  const raw = parts.reduce((a, [, v, w]) => a + v * w, 0);
  const score = Math.round(50 + raw * 50);
  const label =
    score >= 75
      ? "Extreme Greed"
      : score >= 58
        ? "Greed"
        : score > 42
          ? "Neutral"
          : score > 25
            ? "Fear"
            : "Extreme Fear";
  const mood = score >= 58 ? "greed" : score <= 42 ? "fear" : "neutral";
  return {
    score,
    label,
    mood,
    parts: parts.map(([name, v, w, shown]) => ({
      name,
      value: Math.round(v * 100) / 100,
      weight: w,
      shown,
    })),
  };
}
