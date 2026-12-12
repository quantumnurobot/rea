// The PWE hummingbird, hovering beside the latest price on the chart. It bobs
// gently, its wings beat as a blur, now and then it takes a slow lap across
// the chart, and on a Dart signal it darts to the entry line and back.
// Purely decorative: pointer events pass through, and it can be turned off.

export class Bird {
  constructor(container, getTarget) {
    this.container = container;
    this.getTarget = getTarget; // () => { x, y } in container pixels, or null
    this.el = document.createElement("div");
    this.el.className = "hb-sprite";
    this.el.setAttribute("aria-hidden", "true");
    this.el.innerHTML =
      '<i class="wing w1"></i><i class="wing w2"></i><img src="assets/hummingbird.png" alt="" width="52" height="40" />';
    container.append(this.el);
    this.pos = { x: 0, y: 0 };
    this.placed = false;
    this.phase = Math.random() * 10;
    this.override = null; // { x, y, until }
    this.nextLap = performance.now() + 15_000;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.enabled = true;
    this.facing = 1;
  }

  setEnabled(on) {
    this.enabled = on;
    this.el.hidden = !on;
    if (on) this.start();
  }

  // Fly to a point (container pixels) for a moment, then come back.
  dart(y) {
    if (!this.enabled) return;
    const w = this.container.clientWidth;
    this.override = { x: w * 0.55, y, until: performance.now() + 1800 };
    this.el.classList.add("darting");
    setTimeout(() => this.el.classList.remove("darting"), 1800);
  }

  home() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const t = this.getTarget?.();
    const y = Number.isFinite(t?.y) ? t.y - 34 : h * 0.25;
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
        this.container.offsetParent !== null
      )
        this.step(now, dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  step(now, dt) {
    const h = this.home();
    let target = h;
    if (this.override && now < this.override.until) target = this.override;
    else this.override = null;
    // A slow lap across the chart every so often.
    if (!this.override && !this.reduced && now > this.nextLap) {
      const w = this.container.clientWidth;
      this.override = {
        x: w * (0.15 + Math.random() * 0.3),
        y: this.container.clientHeight * (0.15 + Math.random() * 0.3),
        until: now + 4000,
      };
      this.nextLap = now + 25_000 + Math.random() * 20_000;
    }
    if (!this.placed || this.reduced) {
      this.pos = { ...target };
      this.placed = true;
    } else {
      const k = this.override ? 0.06 : 0.035;
      const dx = target.x - this.pos.x;
      this.pos.x += dx * k * dt;
      this.pos.y += (target.y - this.pos.y) * k * dt;
      if (Math.abs(dx) > 4) this.facing = dx < 0 ? -1 : 1;
    }
    this.phase += 0.05 * dt;
    const bob = this.reduced ? 0 : Math.sin(this.phase) * 4;
    const tilt = this.reduced ? 0 : Math.sin(this.phase * 0.7) * 3;
    // The art faces right; mirror it when flying left.
    this.el.style.transform = `translate(${this.pos.x}px, ${this.pos.y + bob}px) rotate(${tilt}deg) scaleX(${this.facing})`;
  }
}
