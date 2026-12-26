// The PWE hummingbird, hovering beside the latest price on the chart.
// It reads momentum: two birds are stacked, a green one and a red one, and
// they crossfade smoothly as momentum moves from strong (green, flying high,
// nose up, fast wings) to weak (red, drooping below the price, nose down).
// Every so often it flies an "analysis lap" along the recent candles, turning
// green on rising stretches and red on falling ones, then returns home.
// On a Dart signal it darts to the entry line and back.
// Purely decorative: pointer events pass through, and it can be turned off.

// Momentum −1 … +1 → how red the bird is (0 green … 1 red).
export function redness(m) {
  if (!Number.isFinite(m)) return 0.5;
  return Math.max(0, Math.min(1, 0.5 - m * 2.5));
}

// From candles: momentum −1 … +1 (last 5 closes against 3× ATR-ish range) and
// whether it is building or fading versus 5 candles earlier.
export function birdMomentum(rows) {
  if (!rows || rows.length < 6) return null;
  const c = rows.map((r) => r.close);
  const n = c.length;
  const k = Math.min(5, Math.floor((n - 1) / 2));
  const range = (i) => {
    let s = 0;
    let cnt = 0;
    for (let j = Math.max(0, i - 9); j <= i; j++, cnt++)
      s += rows[j].high - rows[j].low;
    return s / cnt || c[i] * 0.01;
  };
  const mAt = (i) =>
    Math.max(-1, Math.min(1, (c[i] - c[i - k]) / (range(i) * 3)));
  const now = mAt(n - 1);
  const before = n - 1 - k >= k ? mAt(n - 1 - k) : now;
  const delta = now - before;
  let label;
  if (now >= 0.2)
    label = delta < -0.15 ? "↗ momentum fading" : "▲ momentum strong";
  else if (now <= -0.2)
    label = delta > 0.15 ? "↘ selling easing" : "▼ weakness";
  else label = delta >= 0 ? "• building" : "• cooling";
  return { m: now, delta, label };
}

export class Bird {
  constructor(container, getTarget) {
    this.container = container;
    this.getTarget = getTarget; // () => { x, y } in container pixels, or null
    this.getPath = null; // () => [{ x, y }] along recent candles, or null
    this.el = document.createElement("div");
    this.el.className = "hb-sprite";
    this.el.setAttribute("aria-hidden", "true");
    this.el.innerHTML =
      '<span class="hb-body"><i class="wing w1"></i><i class="wing w2"></i>' +
      // Eugenius's own Quantum hummingbird (photo), cut into body + two wings;
      // the wings beat in a figure 8 like a real hummingbird's.
      '<span class="hb-photo">' +
      '<img class="hb-wing-r" src="assets/hb-photo-wing-r.png" alt="" />' +
      '<img class="hb-wing-l" src="assets/hb-photo-wing-l.png" alt="" />' +
      '<img class="hb-pbody" src="assets/hb-photo-body.png" alt="" />' +
      "</span></span>" +
      '<b class="hb-tag"></b><b class="hb-pnl" hidden></b><span class="hb-say" hidden></span>';
    container.append(this.el);
    this.body = this.el.querySelector(".hb-body");
    this.photo = this.el.querySelector(".hb-photo");
    this.tag = this.el.querySelector(".hb-tag");
    this.pnlTag = this.el.querySelector(".hb-pnl");
    this.sayEl = this.el.querySelector(".hb-say");
    this.sayTimer = null;
    this.pos = { x: 0, y: 0 };
    this.placed = false;
    this.phase = Math.random() * 10;
    this.override = null; // { x, y, until }
    this.path = null; // analysis lap: { pts, i, next }
    this.nextLap = performance.now() + 12_000;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.enabled = true;
    this.facing = 1;
    this.mood = { m: 0, label: "" };
    this.shownRed = -1; // forces the first paint
  }

  setEnabled(on) {
    this.enabled = on;
    this.el.hidden = !on;
    if (on) this.start();
  }

  // 💬 A speech bubble by the bird for ms milliseconds ("" hides it).
  say(text, ms = 9000) {
    clearTimeout(this.sayTimer);
    this.sayEl.textContent = text || "";
    this.sayEl.hidden = !text;
    if (text) this.sayTimer = setTimeout(() => (this.sayEl.hidden = true), ms);
  }

  // Live profit of the open trade beside the bird: { usd, pct } or null.
  setPnl(v, fmtUsd) {
    const t = this.pnlTag;
    if (!v) {
      t.hidden = true;
      return;
    }
    const sign = v.usd > 0 ? "+" : v.usd < 0 ? "−" : "";
    t.textContent = `${sign}${fmtUsd(Math.abs(v.usd))} (${v.pct >= 0 ? "+" : "−"}${Math.abs(v.pct).toFixed(1)}%)`;
    t.className = `hb-pnl ${v.usd > 0 ? "up" : v.usd < 0 ? "down" : ""}`;
    t.hidden = false;
  }

  // Momentum from the chart: { m: −1 … +1, label }.
  setMood(mood) {
    if (!mood) return;
    this.mood = mood;
    if (!this.path) this.paint(mood.m, mood.label);
  }

  paint(m, label) {
    const r = redness(m);
    if (Math.abs(r - this.shownRed) > 0.01) {
      this.shownRed = r;
      // Two designs: the green bird (beak up) for up moves, the red bird
      // (diving) for down moves. It switches at the midpoint; CSS crossfades.
      const down = r > 0.5;
      this.photo.classList.toggle("red", down);
      this.el.style.setProperty("--wing", r > 0.5 ? "#f2545b" : "#22e39a");
    }
    if (label !== undefined && this.tag.textContent !== label) {
      this.tag.textContent = label;
      this.tag.className = `hb-tag ${r > 0.6 ? "down" : r < 0.4 ? "up" : ""}`;
    }
  }

  // Fly to a point (container pixels) for a moment, then come back.
  dart(y) {
    if (!this.enabled) return;
    const w = this.container.clientWidth;
    this.path = null;
    this.override = { x: w * 0.55, y, until: performance.now() + 1800 };
    this.el.classList.add("darting");
    setTimeout(() => this.el.classList.remove("darting"), 1800);
  }

  home() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const t = this.getTarget?.();
    // Strong momentum: hover higher above the price; weakness: droop below it.
    const lift = (this.mood.m || 0) * 30;
    const y = Number.isFinite(t?.y) ? t.y - 34 - lift : h * 0.25;
    const x = Number.isFinite(t?.x) ? t.x : w - 120;
    return {
      x: Math.min(Math.max(10, x), w - 60),
      y: Math.min(Math.max(6, y), h - 50),
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(64, now - last) / 16.7;
      last = now;
      if (
        this.enabled &&
        !document.hidden &&
        // offsetParent is null for a position:fixed (full page) chart too,
        // so check for a rendered box instead.
        this.container.getClientRects().length > 0
      )
        this.step(now, dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Analysis lap: follow the recent candles left to right.
  startLap(now) {
    const pts = this.getPath?.() || null;
    if (!pts || pts.length < 4) return false;
    this.path = { pts, i: 0, next: now };
    return true;
  }

  step(now, dt) {
    let target = this.home();
    if (this.path) {
      const P = this.path;
      if (now >= P.next) {
        P.i++;
        P.next = now + 260;
        if (P.i >= P.pts.length) {
          this.path = null;
          this.paint(this.mood.m, this.mood.label);
        } else {
          // Colour by the stretch being flown: rising green, falling red.
          const a = P.pts[P.i - 1];
          const b = P.pts[P.i];
          const slope = (a.y - b.y) / Math.max(20, Math.abs(b.x - a.x));
          this.paint(
            Math.max(-1, Math.min(1, slope * 2)),
            "🔍 reading the trend",
          );
        }
      }
      if (this.path) {
        const p = P.pts[Math.min(P.i, P.pts.length - 1)];
        target = { x: p.x - 26, y: p.y - 44 };
      }
    } else if (this.override && now < this.override.until)
      target = this.override;
    else this.override = null;
    if (!this.path && !this.override && !this.reduced && now > this.nextLap) {
      this.startLap(now);
      this.nextLap = now + 22_000 + Math.random() * 15_000;
    }
    const chasing = this.path || this.override;
    if (!this.placed || this.reduced) {
      this.pos = { ...target };
      this.placed = true;
    } else {
      const k = this.path ? 0.12 : chasing ? 0.06 : 0.035;
      const dx = target.x - this.pos.x;
      this.pos.x += dx * k * dt;
      this.pos.y += (target.y - this.pos.y) * k * dt;
      if (Math.abs(dx) > 4) this.facing = dx < 0 ? -1 : 1;
    }
    const m = this.mood.m || 0;
    // Strong: quick, lively bob and nose up. Weak: slow sag and nose down.
    this.phase += (0.04 + Math.max(0, m) * 0.05) * dt;
    const bob = this.reduced ? 0 : Math.sin(this.phase) * (3 + Math.abs(m) * 3);
    const tilt = this.reduced ? 0 : -m * 12 + Math.sin(this.phase * 0.7) * 3;
    this.el.style.setProperty(
      "--wing-speed",
      `${(0.12 - Math.max(0, m) * 0.06).toFixed(3)}s`,
    );
    // The art faces right; mirror it when flying left.
    this.el.style.transform = `translate(${this.pos.x}px, ${this.pos.y + bob}px)`;
    this.body.style.transform = `rotate(${tilt * this.facing}deg) scaleX(${this.facing})`;
  }
}
