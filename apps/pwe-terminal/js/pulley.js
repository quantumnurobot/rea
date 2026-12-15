// 🪣 Rope and bucket: a little figure at a well. When buyers push the price
// up it pulls the rope hand over hand and the bucket rises; when sellers take
// over it lets go and the bucket drops back toward the water. It only shows
// the direction of the recent move (momentum), like the hummingbird's mood.

// Bucket height 0 (in the water) … 1 (at the pulley) from momentum −1 … +1.
export function bucketTarget(m) {
  const v = Number.isFinite(m) ? m : 0;
  return Math.max(0.05, Math.min(0.95, 0.5 + v * 0.45));
}

// What the figure is doing, from the bucket's speed (height per second).
export function pullState(speed) {
  if (speed > 0.02) return "pull";
  if (speed < -0.02) return "release";
  return "hold";
}

export const PULL_LABEL = {
  pull: "▲ Buyers pulling",
  release: "▼ Letting go",
  hold: "• Holding the rope",
};

export class Pulley {
  constructor(canvas) {
    this.cv = canvas;
    this.level = 0.5;
    this.target = 0.5;
    this.speed = 0;
    this.phase = 0;
    this.splash = 0;
    this.state = "hold";
    this.last = performance.now();
    this.raf = null;
  }
  setMomentum(m) {
    this.target = bucketTarget(m);
  }
  start() {
    if (this.raf) return;
    const tick = (now) => {
      this.raf = requestAnimationFrame(tick);
      this.step(Math.min(0.1, (now - this.last) / 1000));
      this.last = now;
      if (this.cv.offsetParent !== null) this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = null;
  }
  step(dt) {
    const before = this.level;
    const diff = this.target - this.level;
    // Pulling is hand over hand (steady); letting go drops faster.
    const rate = diff > 0 ? 0.35 : 0.9;
    this.level += Math.sign(diff) * Math.min(Math.abs(diff), rate * dt);
    const v = dt > 0 ? (this.level - before) / dt : 0;
    this.speed = this.speed * 0.8 + v * 0.2;
    this.state = pullState(this.speed);
    if (this.state === "pull") this.phase += dt * 6;
    if (before > 0.08 && this.level <= 0.08) this.splash = 1;
    this.splash = Math.max(0, this.splash - dt * 1.5);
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
    const col =
      this.state === "pull"
        ? "#22c55e"
        : this.state === "release"
          ? "#ef4444"
          : "#94a3b8";
    // Well: water, stone rim, two posts, beam and pulley wheel.
    const wellX = W * 0.68;
    const top = 16;
    const waterY = H - 22;
    const wheel = { x: wellX, y: top + 8, r: 8 };
    c.fillStyle = "#0e3a4a";
    c.fillRect(wellX - 26, waterY, 52, 14);
    if (this.splash > 0) {
      c.strokeStyle = `rgba(125, 211, 252, ${this.splash})`;
      c.lineWidth = 1.5;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(
          wellX + s * 6,
          waterY - 2,
          6 + (1 - this.splash) * 10,
          Math.PI,
          Math.PI * 1.5,
        );
        c.stroke();
      }
    }
    c.fillStyle = "#475569";
    c.fillRect(wellX - 30, waterY - 10, 8, 24);
    c.fillRect(wellX + 22, waterY - 10, 8, 24);
    c.strokeStyle = "#8b5e34";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(wellX - 26, waterY - 10);
    c.lineTo(wellX - 26, top);
    c.lineTo(wellX + 26, top);
    c.lineTo(wellX + 26, waterY - 10);
    c.stroke();
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(wheel.x, wheel.y, wheel.r, 0, Math.PI * 2);
    c.stroke();
    c.save();
    c.translate(wheel.x, wheel.y);
    c.rotate(this.level * 12);
    c.beginPath();
    c.moveTo(-wheel.r, 0);
    c.lineTo(wheel.r, 0);
    c.moveTo(0, -wheel.r);
    c.lineTo(0, wheel.r);
    c.stroke();
    c.restore();
    // Bucket hangs on the right of the wheel.
    const bx = wheel.x + wheel.r;
    const lowest = waterY - 4;
    const highest = wheel.y + wheel.r + 14;
    const by = lowest - (lowest - highest) * this.level;
    c.strokeStyle = "#e2e8f0";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(bx, wheel.y);
    c.lineTo(bx, by - 10);
    c.stroke();
    c.fillStyle = "#a16207";
    c.beginPath();
    c.moveTo(bx - 9, by - 10);
    c.lineTo(bx + 9, by - 10);
    c.lineTo(bx + 6, by + 4);
    c.lineTo(bx - 6, by + 4);
    c.closePath();
    c.fill();
    c.fillStyle = "#38bdf8";
    c.fillRect(bx - 8, by - 10, 16, 3);
    // Figure on the left, holding the rope that runs off the wheel.
    const fx = W * 0.25;
    const ground = H - 8;
    const lean =
      this.state === "pull" ? -0.25 : this.state === "release" ? 0.18 : 0;
    const hipY = ground - 22;
    const shoulder = { x: fx + Math.sin(lean) * 20, y: hipY - 20 };
    const head = { x: shoulder.x + Math.sin(lean) * 6, y: shoulder.y - 9 };
    const hand =
      this.state === "release"
        ? { x: shoulder.x + 14, y: shoulder.y - 12 } // hands open, up
        : {
            x: shoulder.x + 16,
            y:
              shoulder.y +
              2 +
              Math.sin(this.phase) * (this.state === "pull" ? 5 : 0),
          };
    // Rope: from the wheel's left side down to the hands (slack when let go).
    c.strokeStyle = "#e2e8f0";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(wheel.x - wheel.r, wheel.y);
    if (this.state === "release") {
      c.quadraticCurveTo(hand.x + 30, hand.y + 30, hand.x + 4, hand.y + 18);
    } else c.lineTo(hand.x, hand.y);
    c.stroke();
    c.strokeStyle = col;
    c.fillStyle = col;
    c.lineWidth = 2.5;
    c.lineCap = "round";
    c.beginPath();
    c.arc(head.x, head.y, 6, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(shoulder.x, shoulder.y);
    c.lineTo(fx, hipY); // body
    c.moveTo(fx, hipY);
    c.lineTo(fx - 8, ground); // legs
    c.moveTo(fx, hipY);
    c.lineTo(fx + 8 + lean * -10, ground);
    c.moveTo(shoulder.x, shoulder.y + 2);
    c.lineTo(hand.x, hand.y); // arms
    c.moveTo(shoulder.x, shoulder.y + 4);
    c.lineTo(
      hand.x - 3,
      hand.y + (this.state === "pull" ? -Math.sin(this.phase) * 5 : 4),
    );
    c.stroke();
    c.lineCap = "butt";
    c.font = "bold 11px system-ui, sans-serif";
    c.fillStyle = col;
    c.fillText(PULL_LABEL[this.state], 6, 12);
  }
}
