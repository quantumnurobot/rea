// 🔜 Up next: the next few coins the Auto scan will visit, with a mini chart
// and a readiness tag. Pure helpers here; main.js owns the DOM and data.

// Readiness for Auto, from data the coin list already has. Not advice.
// ready: rising, enough liquidity, research not gibberish
// watch: missing one of those
// skip:  gibberish research or too little liquidity
export function readiness(p, verdict = null, minLiq = 5_000) {
  const why = [];
  const liq = p?.liquidity ?? 0;
  const m5 = p?.change?.m5 ?? 0;
  if (verdict === "gibberish")
    return { level: "skip", why: ["research says gibberish"] };
  if (liq < minLiq) return { level: "skip", why: ["liquidity too thin"] };
  if (m5 > 0) why.push(`rising +${m5.toFixed(1)}% in 5m`);
  else why.push(`flat or falling (${m5.toFixed(1)}% in 5m)`);
  if (verdict === "real") why.push("research looks real");
  else if (verdict === "mixed") why.push("research mixed");
  else why.push("research not run yet");
  const ready = m5 > 0 && verdict !== "mixed" && verdict !== null;
  return { level: ready ? "ready" : "watch", why };
}

// Points for the mini chart: candle closes when we have them, otherwise a
// rough path rebuilt from the 24h, 6h, 1h and 5m changes (labelled as such).
export function sparkPoints(p, rows = null, n = 36) {
  if (Array.isArray(rows) && rows.length >= 4)
    return { points: rows.slice(-n).map((r) => r.close), from: "candles" };
  const px = p?.priceUsd;
  if (!(px > 0)) return { points: [], from: "none" };
  const back = (pct) =>
    Number.isFinite(pct) && pct > -100 ? px / (1 + pct / 100) : null;
  const pts = [
    back(p.change?.h24),
    back(p.change?.h6),
    back(p.change?.h1),
    back(p.change?.m5),
    px,
  ].filter((v) => v !== null && v > 0);
  return { points: pts.length >= 2 ? pts : [], from: "changes" };
}

// Draws a small line chart, green when the last point is above the first.
export function drawSpark(canvas, points) {
  const ctx = canvas?.getContext?.("2d");
  if (!ctx) return;
  const dpr = globalThis.devicePixelRatio || 1;
  const w = canvas.clientWidth || 120;
  const h = canvas.clientHeight || 34;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (points.length < 2) return;
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = hi - lo || hi || 1;
  const up = points.at(-1) >= points[0];
  const color = up ? "#22e39a" : "#f2545b";
  const xy = (v, i) => [
    (i / (points.length - 1)) * (w - 2) + 1,
    h - 2 - ((v - lo) / span) * (h - 4),
  ];
  ctx.beginPath();
  points.forEach((v, i) => {
    const [x, y] = xy(v, i);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.lineTo(w - 1, h);
  ctx.lineTo(1, h);
  ctx.closePath();
  ctx.fillStyle = up ? "rgba(34,227,154,0.12)" : "rgba(242,84,91,0.12)";
  ctx.fill();
}
