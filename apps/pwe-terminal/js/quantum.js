// Quantum node view: an animated picture of what the candles hide.
// - The core node is the coin. It glows teal when buyers lead and red when
//   sellers lead, and pulses faster as momentum rises.
// - Six satellite nodes are the last six 10-second windows of trading; their
//   size is volume and their colour is net flow. Links to the core carry it.
// - Every live trade fires a particle: buys stream into the core, sells out.
// - The ring around the core shows the pullback signal state.

const TEAL = "#2dd4bf";
const RED = "#f2545b";
const GOLD = "#f5c04a";
const MUTED = "#86a19d";

export class QuantumView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.particles = [];
    this.seen = new Set();
    this.buckets = [];
    this.momentum = 0;
    this.state = { status: "idle" };
    this.signals = []; // buy/sell signals, newest last
    this.buyOnly = false; // 🟢 Buy zone only: sells are not drawn
    this.flow = { buys: 0, sells: 0, buyUsd: 0, sellUsd: 0 };
    this.phase = 0;
    this.orbit = 0;
    this.shock = 0;
    this.symbol = "";
    this.key = "";
    // 🧠 Each coin keeps its own picture (Eugenius, 2027-01-01: Quantum is
    // "an important indicator"): Auto's scan hops coins every few seconds,
    // and a hop used to wipe the picture. Coming back restores it.
    this.kept = new Map(); // coin key -> saved picture, newest last
    this.running = false;
    this.reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!this.running) this.draw(0);
  }

  reset(symbol, key = symbol) {
    if (this.key) {
      this.kept.delete(this.key);
      this.kept.set(this.key, {
        particles: this.particles,
        seen: this.seen,
        buckets: this.buckets,
        flow: this.flow,
        symbol: this.symbol,
        state: this.state,
        signals: this.signals,
        momentum: this.momentum,
        at: Date.now(),
      });
      while (this.kept.size > 40) this.kept.delete(this.kept.keys().next().value);
    }
    this.key = key || "";
    const back = this.kept.get(this.key);
    // A picture older than 10 minutes says nothing about now.
    if (back && Date.now() - back.at < 600_000) {
      Object.assign(this, back);
      delete this.at;
      this.symbol = symbol || back.symbol;
      if (this.reduced || !this.running) this.draw(0);
      return;
    }
    this.particles = [];
    this.seen = new Set();
    this.buckets = [];
    this.flow = { buys: 0, sells: 0, buyUsd: 0, sellUsd: 0 };
    this.symbol = symbol || "";
    this.state = { status: "idle" };
    this.signals = [];
  }

  // Buy and sell signals to show: [{ side: "buy"|"sell", label, price, time }]
  // (time in unix seconds). The newest is drawn large, the rest as a list.
  setSignals(list, fmtPrice = (v) => String(v)) {
    this.signals = list;
    this.fmtPrice = fmtPrice;
    if (this.reduced || !this.running) this.draw(0);
  }

  // trades: [{ id, time, kind, usd }]; momentum: % change over 5 min;
  // state: { status, movePct, zoneTop, zoneBottom, signalPrice }
  update({ trades = [], momentum = 0, state }) {
    const now = Date.now();
    const first = this.seen.size === 0;
    // A coin seen for the first time starts from its last minute, at most 40
    // trades, so the picture isn't empty; older history is never animated.
    const startFrom = first
      ? new Set(
          trades
            .filter((t) => now - Date.parse(t.time) < 60_000)
            .slice(-40)
            .map((t) => t.id),
        )
      : null;
    for (const t of trades) {
      if (this.seen.has(t.id)) continue;
      this.seen.add(t.id);
      // Only animate trades from the last two minutes, not old history.
      if (first ? startFrom.has(t.id) : now - Date.parse(t.time) < 120_000)
        this.spawn(t);
    }
    const recent = trades.filter((t) => now - Date.parse(t.time) < 60_000);
    this.flow = {
      buys: recent.filter((t) => t.kind === "buy").length,
      sells: recent.filter((t) => t.kind !== "buy").length,
      buyUsd: recent
        .filter((t) => t.kind === "buy")
        .reduce((a, t) => a + (t.usd || 0), 0),
      sellUsd: recent
        .filter((t) => t.kind !== "buy")
        .reduce((a, t) => a + (t.usd || 0), 0),
    };
    this.buckets = Array.from({ length: 6 }, (_, i) => {
      const inB = trades.filter((t) => {
        const age = now - Date.parse(t.time);
        return age >= i * 10_000 && age < (i + 1) * 10_000;
      });
      const buy = inB
        .filter((t) => t.kind === "buy")
        .reduce((a, t) => a + (t.usd || 0), 0);
      const sell = inB
        .filter((t) => t.kind !== "buy")
        .reduce((a, t) => a + (t.usd || 0), 0);
      return { buy, sell, n: inB.length };
    });
    this.momentum = Number.isFinite(momentum) ? momentum : 0;
    if (state) {
      if (state.status === "signal" && this.state.status !== "signal")
        this.shock = 1;
      this.state = state;
    }
    if (this.reduced) this.draw(0);
  }

  setBuyOnly(on) {
    this.buyOnly = on;
    if (on && this.flashColor === RED) this.flashT = 0;
    if (this.reduced || !this.running) this.draw(0);
  }

  // A bright burst for a Quantum flash signal ("buy" teal, "sell" red).
  flash(side, label = "") {
    if (this.buyOnly && side === "sell") return;
    this.flashT = 1;
    this.flashColor = side === "sell" ? "#f2545b" : "#2dd4bf";
    this.flashLabel = label;
    this.shock = 1;
    if (this.reduced) this.draw(0);
  }

  spawn(t) {
    const angle = Math.random() * Math.PI * 2;
    const size = Math.min(9, 2 + Math.log10(Math.max(1, t.usd || 1)) * 1.6);
    this.particles.push({
      angle,
      t: 0,
      buy: t.kind === "buy",
      size,
      speed: 0.008 + Math.random() * 0.01,
    });
    if (this.particles.length > 400)
      this.particles.splice(0, this.particles.length - 400);
  }

  start() {
    if (this.running || this.reduced) return;
    this.running = true;
    let last = performance.now();
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(64, ts - last) / 16.7;
      last = ts;
      if (!document.hidden && this.canvas.offsetParent !== null) this.draw(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }

  draw(dt) {
    const { ctx, w, h } = this;
    const cx = w / 2;
    const cy = h / 2 + 8;
    const R = Math.max(40, Math.min(w, h) / 2 - 34);
    const net = this.flow.buyUsd - this.flow.sellUsd;
    // Buy zone only: no red, and no green either while sellers lead.
    const down = this.buyOnly ? MUTED : RED;
    const lead = net >= 0 ? TEAL : down;
    const buckets = this.buyOnly
      ? this.buckets.map((b) => ({ buy: b.buy, sell: 0, n: b.buy > 0 ? 1 : 0 }))
      : this.buckets;
    const mom = Math.min(1, Math.abs(this.momentum) / 25);
    this.phase += dt * (0.04 + mom * 0.18);
    this.orbit += dt * (0.002 + mom * 0.01) * (this.momentum >= 0 ? 1 : -1);

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6);
    bg.addColorStop(0, "#0f2523");
    bg.addColorStop(1, "#0b1414");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Orbit guides.
    ctx.lineWidth = 1;
    for (const f of [0.35, 0.62, 1]) {
      ctx.strokeStyle = "#16302d";
      ctx.beginPath();
      ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Satellites: last six 10-second windows.
    const maxV = Math.max(1, ...buckets.map((b) => b.buy + b.sell));
    buckets.forEach((b, i) => {
      const a = this.orbit + (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * R * 0.62;
      const y = cy + Math.sin(a) * R * 0.62;
      const v = (b.buy + b.sell) / maxV;
      const color = b.n === 0 ? "#284240" : b.buy >= b.sell ? TEAL : RED;
      ctx.strokeStyle = color + (b.n ? "88" : "33");
      ctx.lineWidth = 1 + v * 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.globalAlpha = b.n ? 0.9 - i * 0.1 : 0.4;
      ctx.beginPath();
      ctx.arc(x, y, 5 + v * 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = MUTED;
      ctx.font = "10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(i === 0 ? "now" : `-${i * 10}s`, x, y + 22 + v * 10);
    });

    // Particles: buys flow in, sells flow out.
    this.particles = this.particles.filter((p) => p.t < 1);
    for (const p of this.particles) {
      p.t += p.speed * dt * 1.4;
      if (this.buyOnly && !p.buy) continue;
      const d = p.buy ? R * (1 - p.t) : R * 0.12 + R * 0.88 * p.t;
      const x = cx + Math.cos(p.angle + p.t * 0.6) * d;
      const y = cy + Math.sin(p.angle + p.t * 0.6) * d;
      ctx.fillStyle = p.buy ? TEAL : RED;
      ctx.globalAlpha = 1 - p.t * 0.6;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Signal ring.
    const st = this.state.status;
    const ringR = R * 0.3;
    ctx.lineWidth = 3;
    if (st === "building") {
      ctx.strokeStyle = GOLD;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -this.phase * 20;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (st === "waiting") {
      ctx.strokeStyle = GOLD;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        ringR,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * (0.5 + 0.5 * Math.sin(this.phase)),
      );
      ctx.stroke();
    } else if (st === "signal") {
      ctx.strokeStyle = TEAL;
      ctx.shadowColor = TEAL;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (this.flashT > 0) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.2);
      g.addColorStop(0, this.flashColor);
      g.addColorStop(1, "transparent");
      ctx.globalAlpha = this.flashT * 0.45;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.globalAlpha = Math.min(1, this.flashT * 1.5);
      ctx.fillStyle = this.flashColor;
      ctx.font = "700 15px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.flashLabel, cx, cy - R * 0.45);
      ctx.globalAlpha = 1;
      this.flashT = Math.max(0, this.flashT - 0.006 * (dt || 16));
    }
    if (this.shock > 0) {
      ctx.strokeStyle = this.flashT > 0 ? this.flashColor : TEAL;
      ctx.globalAlpha = this.shock;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR + (1 - this.shock) * R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      this.shock = Math.max(0, this.shock - 0.012 * dt);
    }

    // Core node: the coin.
    const pulse = 1 + Math.sin(this.phase * 2) * 0.06 * (0.3 + mom);
    const coreR = (16 + mom * 10) * pulse;
    const glow = ctx.createRadialGradient(
      cx,
      cy,
      coreR * 0.2,
      cx,
      cy,
      coreR * 2.4,
    );
    glow.addColorStop(0, lead + "cc");
    glow.addColorStop(1, lead + "00");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f766e";
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e6f2f0";
    ctx.font = "600 11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((this.symbol || "").slice(0, 6), cx, cy);
    if (st === "signal") {
      ctx.fillStyle = TEAL;
      ctx.font = "700 13px Inter, system-ui, sans-serif";
      ctx.fillText("▲ BUY ZONE", cx, cy + ringR + 16);
    }
    ctx.textBaseline = "alphabetic";

    // Readout.
    ctx.textAlign = "left";
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.fillStyle = MUTED;
    ctx.fillText("Last 60 s", 12, 18);
    ctx.fillStyle = TEAL;
    ctx.fillText(`${this.flow.buys} buys · $${fmt(this.flow.buyUsd)}`, 12, 34);
    if (!this.buyOnly) {
      ctx.fillStyle = RED;
      ctx.fillText(
        `${this.flow.sells} sells · $${fmt(this.flow.sellUsd)}`,
        12,
        50,
      );
    }
    ctx.textAlign = "right";
    ctx.fillStyle = MUTED;
    ctx.fillText("Momentum 5m", w - 12, 18);
    ctx.fillStyle = this.momentum >= 0 ? TEAL : down;
    ctx.font = "600 13px Inter, system-ui, sans-serif";
    ctx.fillText(
      `${this.momentum >= 0 ? "+" : ""}${this.momentum.toFixed(1)}%`,
      w - 12,
      35,
    );
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.fillStyle =
      st === "signal"
        ? TEAL
        : st === "idle" || st === "cancelled"
          ? MUTED
          : GOLD;
    ctx.textAlign = "center";
    const label =
      {
        idle: "No impulse yet",
        building: "Impulse building",
        waiting: "Waiting for pullback",
        signal: "Pullback buy signal",
        cancelled: "Setup cancelled",
      }[st] || "";
    ctx.fillText(label, cx, h - 10);
    this.drawSignals();
  }

  // Newest signal as a big badge (bottom left), earlier ones listed above it.
  drawSignals() {
    const { ctx, h } = this;
    const signals = this.signals
      .filter((s) => !this.buyOnly || s.side === "buy")
      .slice(-4);
    if (!signals.length) return;
    const fp = this.fmtPrice || String;
    const time = (t) =>
      new Date(t * 1000).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      });
    const newest = signals[signals.length - 1];
    const buy = newest.side === "buy";
    const color = buy ? "#22c55e" : "#ef4444";
    const text = `${buy ? "▲" : "▼"} ${newest.label}`;
    ctx.font = "800 18px Inter, system-ui, sans-serif";
    const tw = Math.max(ctx.measureText(text).width, 110) + 20;
    const x = 10;
    const y = h - 76;
    ctx.globalAlpha = 0.85 + 0.15 * Math.sin(this.phase * 3);
    ctx.fillStyle = color + "33";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect?.(x, y, tw, 50, 8) ?? ctx.rect(x, y, tw, 50);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.fillStyle = color;
    ctx.fillText(text, x + 10, y + 22);
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#e6f2f0";
    ctx.fillText(`${fp(newest.price)} · ${time(newest.time)}`, x + 10, y + 40);
    // Earlier signals, on a dark backing so they read over the nodes.
    ctx.font = "11px Inter, system-ui, sans-serif";
    const earlier = signals.length - 1;
    if (earlier > 0) {
      ctx.fillStyle = "#0b1414d9";
      ctx.fillRect(x - 2, y - 6 - earlier * 15 - 6, 230, earlier * 15 + 6);
    }
    signals
      .slice(0, -1)
      .reverse()
      .forEach((sg, k) => {
        ctx.fillStyle = sg.side === "buy" ? "#22c55e" : "#ef4444";
        ctx.fillText(
          `${sg.side === "buy" ? "▲" : "▼"} ${sg.label} ${fp(sg.price)} · ${time(sg.time)}`,
          x + 2,
          y - 8 - k * 15,
        );
      });
  }
}

function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toFixed(0);
}
