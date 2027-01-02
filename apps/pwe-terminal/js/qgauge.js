// ⚛ Quantum position gauge: where the price sits in the trade. A glowing
// particle is the current price; its probability cloud is as wide as the
// recent candle range (volatility); it travels along an axis of levels: stop,
// entry, TP1, TP2, TP3. Orbits spin faster and a wave swells with momentum.
// With no open trade it shows the strategy plan's levels, or the recent
// range. It shows position only: no forecast, not advice.

// Map a price onto the axis (y from top to bottom of the drawing area).
export function makeScale(prices, top, bottom) {
  const ok = prices.filter((p) => Number.isFinite(p) && p > 0);
  if (!ok.length) return () => (top + bottom) / 2;
  let lo = Math.min(...ok);
  let hi = Math.max(...ok);
  if (hi === lo) {
    hi *= 1.05;
    lo *= 0.95;
  }
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  return (p) => bottom - ((p - lo) / (hi - lo)) * (bottom - top);
}

// Progress from entry to the next target not yet reached, 0..1 (negative
// when below entry, toward the stop: −1 = at the stop).
export function progress({ px, entry, stop, targets = [] }) {
  if (!(px > 0) || !(entry > 0)) return null;
  if (px < entry && stop > 0 && stop < entry)
    return { to: "stop", f: -Math.min(1, (entry - px) / (entry - stop)) };
  const next = targets.filter((t) => t > 0).find((t) => t > px);
  if (!next) return { to: "beyond targets", f: 1 };
  const i = targets.indexOf(next);
  const from = i > 0 ? targets[i - 1] : entry;
  return {
    to: `TP${i + 1}`,
    f: Math.max(0, Math.min(1, (px - from) / (next - from))),
  };
}

const COL = {
  TP3: "#22c55e",
  TP2: "#4ade80",
  TP1: "#86efac",
  Entry: "#facc15",
  Stop: "#ef4444",
  "Trail stop": "#f97316",
  "Stop (BE)": "#fb923c",
  High: "#64748b",
  Low: "#64748b",
};

export class QuantumGauge {
  constructor(canvas) {
    this.cv = canvas;
    this.data = null; // {px, levels:[{k,v}], pct, mom, spread, title}
    this.y = null;
    this.t = 0;
    this.last = performance.now();
    this.raf = null;
  }
  set(data) {
    this.data = data;
  }
  start() {
    if (this.raf) return;
    const tick = (now) => {
      this.raf = requestAnimationFrame(tick);
      this.t += Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (this.cv.offsetParent !== null) this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = null;
  }
  draw() {
    const cv = this.cv;
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr);
    if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
    const c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const d = this.data;
    c.font = "bold 11px system-ui, sans-serif";
    if (!d || !(d.px > 0)) {
      c.fillStyle = "#94a3b8";
      c.fillText("⚛ Waiting for a price…", 8, 14);
      return;
    }
    const top = 26;
    const bottom = H - 18;
    const axisX = W * 0.36;
    const scale = makeScale([d.px, ...d.levels.map((l) => l.v)], top, bottom);
    const target = scale(d.px);
    this.y = this.y === null ? target : this.y + (target - this.y) * 0.12;
    const y = this.y;
    const mom = Math.max(-1, Math.min(1, d.mom || 0));
    const up = d.pct != null ? d.pct >= 0 : mom >= 0;
    const hue = up ? "34, 197, 94" : "239, 68, 68";
    // Axis.
    const grad = c.createLinearGradient(0, top, 0, bottom);
    grad.addColorStop(0, "#22c55e55");
    grad.addColorStop(1, "#ef444455");
    c.strokeStyle = grad;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(axisX, top - 4);
    c.lineTo(axisX, bottom + 4);
    c.stroke();
    // Levels: ticks and labels on the right.
    c.font = "10px system-ui, sans-serif";
    let lastLabelY = -99;
    for (const l of [...d.levels].sort((a, b) => b.v - a.v)) {
      const ly = scale(l.v);
      const col = COL[l.k] || "#94a3b8";
      c.strokeStyle = col;
      c.globalAlpha = l.hit ? 0.45 : 0.9;
      c.setLineDash(l.k === "Entry" ? [] : [3, 3]);
      c.beginPath();
      c.moveTo(axisX - 14, ly);
      c.lineTo(W - 8, ly);
      c.stroke();
      c.setLineDash([]);
      if (Math.abs(ly - lastLabelY) > 11) {
        c.fillStyle = col;
        const label = `${l.hit ? "✓ " : ""}${l.k}`;
        c.fillText(label, W - 8 - c.measureText(label).width, ly - 3);
        lastLabelY = ly;
      }
    }
    c.globalAlpha = 1;
    // Wave across the particle: amplitude and speed from momentum.
    c.strokeStyle = `rgba(${hue}, 0.55)`;
    c.lineWidth = 1.2;
    c.beginPath();
    for (let x = 6; x <= W - 6; x += 3) {
      const env = Math.exp(-(((x - axisX) / (W * 0.28)) ** 2));
      const yy =
        y +
        Math.sin((x - axisX) / 7 - this.t * (2 + Math.abs(mom) * 6)) *
          (3 + Math.abs(mom) * 9) *
          env;
      if (x === 6) c.moveTo(x, yy);
      else c.lineTo(x, yy);
    }
    c.stroke();
    // Probability cloud: as tall as the recent volatility.
    const spread = Math.max(
      6,
      Math.min(
        40,
        d.spread ? Math.abs(scale(d.px) - scale(d.px * (1 + d.spread))) : 10,
      ),
    );
    const cloud = c.createRadialGradient(axisX, y, 0, axisX, y, spread * 1.6);
    cloud.addColorStop(0, `rgba(${hue}, 0.55)`);
    cloud.addColorStop(1, `rgba(${hue}, 0)`);
    c.fillStyle = cloud;
    c.beginPath();
    c.ellipse(axisX, y, spread * 1.3, spread * 1.6, 0, 0, Math.PI * 2);
    c.fill();
    // Orbits: two tilted rings with electrons, faster with momentum.
    for (const [i, tilt] of [0.5, -0.5].entries()) {
      c.save();
      c.translate(axisX, y);
      c.rotate(tilt);
      c.strokeStyle = `rgba(${hue}, 0.6)`;
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
      c.stroke();
      const a = this.t * (1.5 + Math.abs(mom) * 5) * (i ? -1 : 1);
      c.fillStyle = "#e0f2fe";
      c.beginPath();
      c.arc(22 * Math.cos(a), 8 * Math.sin(a), 2.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // The particle itself.
    c.shadowColor = `rgb(${hue})`;
    c.shadowBlur = 14;
    c.fillStyle = `rgb(${hue})`;
    c.beginPath();
    c.arc(axisX, y, 5 + Math.sin(this.t * 4) * 0.8, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    // Header and footer.
    c.font = "bold 11px system-ui, sans-serif";
    c.fillStyle = `rgb(${hue})`;
    c.fillText(d.title || "⚛ Quantum position", 8, 14);
    if (d.foot) {
      c.font = "10px system-ui, sans-serif";
      c.fillStyle = "#cbd5e1";
      c.fillText(d.foot, 8, H - 5);
    }
  }
}
