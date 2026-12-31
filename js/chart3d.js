// 🧊 3D chart: the same candles in three dimensions. X is time, Y is price
// (log scale, so a 2× move is the same height anywhere), and each candle's
// depth is its volume, with a volume tower behind it. The active strategy's
// plan floats through the scene as glowing planes (TP3 … stop, ceiling,
// floor, 50%), with a red risk box from entry to stop and a green reward box
// from entry to TP1. Signal and practice-trade markers sit on their candles.
// It shows the same data as the 2D chart; it adds no signals of its own.
// three.js loads only the first time the 3D view opens.

import { chartTrades, TagLayer } from "./tradetags.js?v=289f7384";

const H = 12; // scene height of the price range
const STEP = 0.62; // x distance between candles
export const MAX_CANDLES = 120;
const MAX_BUYS = 200; // beads

// Price → height. Log scale when every price is positive, linear otherwise.
export function priceScale(prices, height = H) {
  const ok = prices.filter((p) => Number.isFinite(p) && p > 0);
  if (!ok.length) return { min: 0, max: 1, y: () => 0, log: false };
  let min = Math.min(...ok);
  let max = Math.max(...ok);
  if (max === min) {
    min *= 0.99;
    max *= 1.01;
  }
  const lmin = Math.log(min);
  const span = Math.log(max) - lmin;
  return {
    min,
    max,
    log: true,
    y: (p) =>
      Number.isFinite(p) && p > 0 ? ((Math.log(p) - lmin) / span) * height : 0,
  };
}

// 🟢 Buy zone only (Eugenius, 2026-12-26: "show only the buy zone area and
// only the buy trades (buy tokens), hiding everything else"): the green zone
// with its entry, a bead on every buy, and nothing else.
const hasZone = (plan) => plan?.entry > 0 && plan.stop > 0 && plan.tp1 > 0;
// Sells, tops and "YOU SELL" all sit above their candle; buys sit below. The
// textless dot under a swing low is no buy.
export const buyMarks = (markers) =>
  markers.filter((m) => m.position !== "aboveBar" && m.text);
// Size of a buy's bead: $1 small, $1,000 or more large.
export const beadSize = (usd) =>
  0.13 + 0.08 * Math.min(3, Math.log10(Math.max(1, Number(usd) || 1)));

// The plan's levels, top to bottom, with the colors the 2D overlay uses.
export function planLevels(plan, { buyOnly = false } = {}) {
  if (!plan) return [];
  const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 1e-6;
  const mid = (plan.high + plan.low) / 2;
  const out = [
    { key: "tp4", label: "TP4 ext", price: plan.tp4, color: "#a3e635" },
    { key: "tp3", label: "TP3", price: plan.tp3, color: "#ec4899" },
    { key: "tp2", label: "TP2", price: plan.tp2, color: "#f472b6" },
    { key: "high", label: "Ceiling", price: plan.high, color: "#f2545b" },
    { key: "tp1", label: "TP1", price: plan.tp1, color: "#f9a8d4" },
    { key: "mid", label: "50%", price: mid, color: "#e6f2f0" },
    { key: "entry", label: "ENTRY", price: plan.entry, color: "#2dd4bf" },
    { key: "stop", label: "Stop", price: plan.stop, color: "#f2545b" },
    { key: "low", label: "Floor", price: plan.low, color: "#22e39a" },
  ].filter(
    (l) =>
      Number.isFinite(l.price) &&
      l.price > 0 &&
      (!buyOnly || (l.key === "entry" && hasZone(plan))),
  );
  if (buyOnly && out.length) out[0].label = "🟢 BUY ZONE · Entry";
  // Merge levels that sit on the same price (e.g. TP2 = ceiling).
  const merged = [];
  for (const l of out) {
    const m = merged.find((x) => near(x.price, l.price));
    if (m) m.label += ` · ${l.label}`;
    else merged.push({ ...l });
  }
  return merged;
}

// Candle geometry in scene units. Volume sets depth (0.25 … 1.6) and the
// tower height (0 … 3), relative to the busiest candle shown.
export function layoutCandles(rows, scale, colors = []) {
  const n = rows.length;
  const vmax = Math.max(1e-12, ...rows.map((r) => Number(r.volume) || 0));
  return rows.map((r, i) => {
    const v = (Number(r.volume) || 0) / vmax;
    const up = r.close >= r.open;
    return {
      i,
      time: r.time,
      x: (i - (n - 1) / 2) * STEP,
      open: scale.y(r.open),
      close: scale.y(r.close),
      high: scale.y(r.high),
      low: scale.y(r.low),
      vol: v,
      depth: 0.25 + v * 1.35,
      tower: v * 3,
      up,
      color: colors[i]?.color || (up ? "#22c55e" : "#ef4444"),
    };
  });
}

const textCanvas = (text, color, size = 40) => {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const font = `600 ${size}px system-ui, sans-serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  c.width = w;
  c.height = size + 20;
  ctx.font = font;
  ctx.fillStyle = "rgba(6,16,18,0.72)";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, c.width - 3, c.height - 3);
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 12, c.height / 2 + 1);
  return c;
};

// The ruby bird: the same photo hue-rotated like the 2D CSS filter
// (hue-rotate(-115deg) saturate(1.4)). Null where canvas filters are missing.
function rubyTexture(T, img) {
  try {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    if (!("filter" in ctx)) return null;
    ctx.filter = "hue-rotate(-115deg) saturate(1.4)";
    ctx.drawImage(img, 0, 0);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  } catch {
    return null;
  }
}

export class Chart3D {
  constructor(el) {
    this.el = el;
    this.T = null;
    this.loading = null;
    this.on = false;
    this.data = null;
    this.sig = "";
    this.auto = true;
    this.view = { theta: -0.45, phi: 1.28, r: 0 };
    this.hud = el.querySelector(".c3-hud");
    const tags = el.querySelector(".trade-tags");
    this.tags = tags ? new TagLayer(tags) : null;
    this.tagsAt = 0; // last time the tags were laid out
  }

  async load() {
    if (this.T) return true;
    this.loading ||= import("../vendor/three.module.min.js")
      .then((T) => {
        this.T = T;
        this.init();
        return true;
      })
      .catch((e) => {
        this.fail(`3D could not start: ${e.message}`);
        return false;
      });
    return this.loading;
  }

  fail(msg) {
    const p = this.el.querySelector(".c3-msg");
    if (p) {
      p.textContent = msg;
      p.hidden = false;
    }
  }

  init() {
    const T = this.T;
    try {
      this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      this.fail("3D needs WebGL, which this browser has turned off.");
      return;
    }
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.domElement.className = "c3-canvas";
    this.el.prepend(this.renderer.domElement);
    this.scene = new T.Scene();
    this.scene.fog = new T.Fog(0x061012, 60, 140);
    this.camera = new T.PerspectiveCamera(42, 1, 0.1, 400);
    this.scene.add(new T.AmbientLight(0xffffff, 0.55));
    const sun = new T.DirectionalLight(0xffffff, 1.1);
    sun.position.set(-20, 30, 25);
    this.scene.add(sun);
    const rim = new T.DirectionalLight(0x2dd4bf, 0.5);
    rim.position.set(25, 10, -30);
    this.scene.add(rim);
    this.root = new T.Group();
    this.scene.add(this.root);
    this.makeBird();
    this.setLight(this.bg);
    this.bindOrbit();
    new ResizeObserver(() => this.resize()).observe(this.el);
    this.resize();
  }

  bindOrbit() {
    const c = this.renderer.domElement;
    let drag = null;
    c.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY, ...this.view };
      c.setPointerCapture(e.pointerId);
      this.setAuto(false);
    });
    c.addEventListener("pointermove", (e) => {
      if (!drag) return;
      this.view.theta = drag.theta - (e.clientX - drag.x) * 0.008;
      this.view.phi = Math.max(
        0.15,
        Math.min(1.5, drag.phi - (e.clientY - drag.y) * 0.006),
      );
    });
    const end = () => (drag = null);
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    c.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomed = true;
        this.view.r = Math.max(
          8,
          Math.min(160, this.view.r * (1 + Math.sign(e.deltaY) * 0.1)),
        );
      },
      { passive: false },
    );
    c.addEventListener("dblclick", () => {
      this.zoomed = false;
      this.reset();
    });
  }

  setAuto(on) {
    this.auto = on;
    const b = this.el.querySelector("[data-c3='spin']");
    if (b) b.setAttribute("aria-pressed", String(on));
  }

  reset() {
    this.view = { theta: -0.45, phi: 1.28, r: this.fitR() };
  }

  // Distance that fits the whole scene, by height and by width.
  fitR() {
    const n = this.data?.rows.length || 60;
    const t = Math.tan((42 * Math.PI) / 360) * 2;
    const aspect = (this.camera?.aspect || 1.6) * (this.free || 1);
    return Math.max(18, (H + 5) / t, (n * STEP + 18) / (t * aspect));
  }

  resize() {
    if (!this.renderer) return;
    const w = this.el.clientWidth || 1;
    const h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.el.classList.toggle("compact", h < 420);
    this.camera.aspect = w / h;
    // The cards on the right take room: the scene sits in what is left.
    const cards = w > 700 ? 270 : 0;
    this.free = 1 - cards / w;
    this.camera.setViewOffset(w, h, cards / 2, 0, w, h);
    this.camera.updateProjectionMatrix();
    if (!this.zoomed && this.data) this.view.r = this.fitR();
  }

  // bg: "dark" | "white" | "grey" (true/false still mean white/dark).
  setLight(bg) {
    if (bg === true) bg = "white";
    if (!bg) bg = "dark";
    this.bg = bg;
    this.light = bg !== "dark";
    this.el.classList.toggle("light", bg === "white");
    this.el.classList.toggle("grey", bg === "grey");
    const fog = { dark: 0x061012, white: 0xf4f7f8, grey: 0xc3c8ce }[bg];
    if (this.scene) this.scene.fog.color.set(fog ?? 0x061012);
    if (this.on && this.renderer && this.data) this.build();
  }

  async show(on) {
    this.on = on;
    if (!on) return;
    if (!(await this.load()) || !this.renderer) return;
    this.resize();
    if (this.data) this.build();
    if (!this.raf) this.loop();
  }

  loop() {
    if (!this.on) {
      this.raf = 0;
      return;
    }
    this.raf = requestAnimationFrame(() => this.loop());
    if (this.auto) this.view.theta += 0.0018;
    const { theta, phi, r } = this.view;
    const t = this.target || { x: 0, y: H / 2, z: 0 };
    this.camera.position.set(
      t.x + r * Math.sin(phi) * Math.sin(theta),
      t.y + r * Math.cos(phi),
      t.z + r * Math.sin(phi) * Math.cos(theta),
    );
    this.camera.lookAt(t.x, t.y, t.z);
    this.flyBird();
    const pulse = 0.55 + 0.35 * Math.sin(performance.now() / 380);
    if (this.glow) this.glow.material.opacity = pulse;
    this.renderer.render(this.scene, this.camera);
    this.drawTags();
  }

  // Height of a buy: its own price, or its candle's close when unknown.
  buyY(t) {
    return t.priceUsd > 0 && this.scale
      ? this.scale.y(t.priceUsd)
      : this.candles[t.bar].close;
  }

  // 👥 The buyer and seller tags follow their candles on every frame and are
  // laid out again a few times a second, as the scene turns.
  drawTags() {
    if (!this.tags) return;
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    const v = new this.T.Vector3();
    const at = (t) => {
      const c = this.candles?.[t.bar];
      if (!c) return null;
      const y = this.data.buyOnly ? this.buyY(t) : t.buy ? c.low : c.high;
      v.set(c.x, y, 0).project(this.camera);
      if (v.z > 1) return null;
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    };
    const now = performance.now();
    if (now - this.tagsAt < 400) return this.tags.move(at);
    this.tagsAt = now;
    const cards = [this.hud, ...this.el.querySelectorAll(".c3-dock > *")];
    const box = this.el.getBoundingClientRect();
    this.tags.place(at, {
      width: w,
      height: h,
      keep: cards.map((c) => {
        const r = c.getBoundingClientRect();
        return {
          left: r.left - box.left,
          top: r.top - box.top,
          width: r.width,
          height: r.height,
        };
      }),
    });
  }

  // 🐦 The hummingbird: hovers by the latest candle with fast wingbeats and
  // now and then flies a lap over the recent highs. Since 2026-12-19 it is
  // the same photo bird as the 2D chart (Eugenius: "more attractive"): body
  // and two wing layers on a camera-facing card, wings beating in a figure
  // 8 on their hinges. Emerald when momentum is up, ruby when it's down.
  makeBird() {
    const T = this.T;
    const g = new T.Group();
    const W = 3;
    const H = (W * 379) / 502;
    const flip = new T.Group();
    g.add(flip);
    const loader = new T.TextureLoader();
    const layer = (name) => {
      const mat = new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      });
      const tex = { green: null, red: null };
      loader.load(`assets/hb-photo-${name}.png`, (t) => {
        t.colorSpace = T.SRGBColorSpace;
        tex.green = t;
        tex.red = rubyTexture(T, t.image) || t;
        mat.map = this.birdDown ? tex.red : tex.green;
        mat.needsUpdate = true;
      });
      return { mat, tex };
    };
    // Wings hinge where the 2D CSS turns them (transform-origin).
    const wing = (name, ox, oy, z) => {
      const L = layer(name);
      const pivot = new T.Object3D();
      pivot.position.set((ox - 0.5) * W, (0.5 - oy) * H, z);
      const m = new T.Mesh(new T.PlaneGeometry(W, H), L.mat);
      m.position.set(-(ox - 0.5) * W, -(0.5 - oy) * H, 0);
      pivot.add(m);
      flip.add(pivot);
      return { pivot, L };
    };
    const wr = wing("wing-r", 0.629, 0.617, -0.02);
    const wl = wing("wing-l", 0.53, 0.652, -0.01);
    const body = layer("body");
    const bm = new T.Mesh(new T.PlaneGeometry(W, H), body.mat);
    bm.renderOrder = 2;
    flip.add(bm);
    this.birdLayers = [wr.L, wl.L, body];
    this.wings = [
      { o: wl.pivot, amp: 26, lift: 0.04, lag: 0 },
      { o: wr.pivot, amp: -24, lift: 0.035, lag: 0.7 },
    ];
    this.birdFlip = flip;
    g.visible = false;
    this.bird = g;
    this.birdPos = null;
    this.tour = [];
    this.nextTour = performance.now() + 6000;
    this.scene.add(g);
  }

  flyBird() {
    const b = this.bird;
    const C = this.candles;
    if (!b || !C?.length) {
      if (b) b.visible = false;
      return;
    }
    const T = this.T;
    const now = performance.now();
    const t = now / 1000;
    const last = C[C.length - 1];
    // Goal: hover just right of and above the latest candle, drifting in a
    // small figure eight; during a lap, the next recent high.
    if (!this.tour.length && now > this.nextTour) {
      this.tour = C.slice(-12).map(
        (c) => new T.Vector3(c.x, c.high + 0.9, 0.6),
      );
      this.nextTour = now + 14000;
    }
    let goal;
    if (this.tour.length) {
      goal = this.tour[0];
      if (this.birdPos && this.birdPos.distanceTo(goal) < 0.35)
        this.tour.shift();
    } else {
      goal = new T.Vector3(
        last.x + 1.3 + Math.sin(t * 0.9) * 0.35,
        Math.max(last.high, last.close) + 1.1 + Math.sin(t * 1.8) * 0.25,
        0.8 + Math.sin(t * 0.9) * Math.cos(t * 0.9) * 0.6,
      );
    }
    if (!this.birdPos) this.birdPos = goal.clone();
    const prev = this.birdPos.clone();
    this.birdPos.lerp(goal, this.tour.length ? 0.12 : 0.06);
    b.position.copy(this.birdPos);
    b.position.y += Math.sin(t * 6) * 0.04; // hover bob
    // Face the way it flies; in a hover, face the chart's right side.
    // The card always faces the camera; the art faces right, so it is
    // mirrored while flying left.
    b.quaternion.copy(this.camera.quaternion);
    const dx = this.birdPos.x - prev.x;
    if (Math.abs(dx) > 0.01) this.birdLeft = dx < 0;
    const sx = this.birdLeft ? -1 : 1;
    this.birdFlip.scale.x += (sx - this.birdFlip.scale.x) * 0.25;
    this.birdFlip.rotation.z = Math.max(
      -0.35,
      Math.min(0.35, (this.birdPos.y - prev.y) * 3),
    );
    // Figure-8 wingbeat, 0.18 s per beat like the 2D bird.
    const ph = (t / 0.18) * Math.PI * 2;
    for (const w of this.wings) {
      const s = Math.sin(ph - w.lag);
      w.o.rotation.z = -((w.amp * Math.PI) / 180) * s;
      w.o.scale.x = 1 - 0.04 * Math.abs(s);
      w.o.scale.y = 1 + w.lift * Math.sin(2 * (ph - w.lag));
    }
    const m = Number(this.data?.momentum) || 0;
    const down = m < -0.05;
    if (down !== this.birdDown) {
      this.birdDown = down;
      for (const L of this.birdLayers || []) {
        const t2 = down ? L.tex.red : L.tex.green;
        if (t2 && L.mat.map !== t2) {
          L.mat.map = t2;
          L.mat.needsUpdate = true;
        }
      }
    }
    b.visible = true;
  }

  // data: { rows, colors, plan, markers, symbol, strategy, price, tf, momentum,
  //   trades (null = no tags), nameOf, tagOf, tagLink, buyOnly,
  //   buys (every buy seen, for the beads) }
  update(data) {
    const rows = (data.rows || []).slice(-MAX_CANDLES);
    const colors = (data.colors || []).slice(-MAX_CANDLES);
    const p = data.plan;
    const buys = data.buyOnly
      ? chartTrades(data.buys || [], rows, { max: MAX_BUYS })
      : [];
    const sig = [
      data.symbol,
      data.tf,
      rows.length,
      rows.at(-1)?.time,
      rows.at(-1)?.close,
      p
        ? [p.entry, p.stop, p.tp1, p.tp2, p.tp3, p.tp4, p.high, p.low].join()
        : "",
      (data.markers || []).length,
      data.strategy,
      data.buyOnly,
      buys.length,
      Math.max(0, ...buys.map((t) => t.at)),
    ].join("|");
    const fresh = !this.data || this.data.symbol !== data.symbol;
    this.data = { ...data, rows, colors, buys };
    this.el.classList.toggle("buy-only", !!data.buyOnly);
    if (data.trades)
      this.tags?.set(
        chartTrades(
          data.buyOnly
            ? data.trades.filter((t) => t.kind === "buy")
            : data.trades,
          rows,
          data,
        ).map(data.tagOf || ((t) => t)),
        data.tagLink,
      );
    else this.tags?.clear();
    this.renderHud();
    if (sig === this.sig) return;
    this.sig = sig;
    if (fresh) {
      this.view.r = 0;
      this.birdPos = null;
      this.tour = [];
    }
    if (this.on && this.renderer) this.build();
  }

  renderHud() {
    if (!this.hud) return;
    const d = this.data;
    const ol = this.hud.querySelector(".c3-steps");
    if (ol) {
      const si = d.buyOnly ? null : d.stratInfo;
      const icon = { done: "✅", wait: "⏳", fail: "❌", todo: "○" };
      const html = si
        ? `<li class="c3-phase">${esc(si.title)}</li>` +
          si.steps
            .map(
              (st) =>
                `<li class="${esc(st.state)}">${icon[st.state] || "○"} ${esc(st.label)}</li>`,
            )
            .join("")
        : "";
      if (ol.innerHTML !== html) ol.innerHTML = html;
      ol.hidden = !si;
    }
    const n = d.rows.length;
    this.hud.querySelector(".c3-title").textContent = n
      ? `🧊 ${d.symbol || ""} · ${d.tf || ""} · ${n} candles`
      : "🧊 Pick a coin to see it in 3D";
    if (d.buyOnly) {
      this.hud.querySelector(".c3-strat").textContent = hasZone(d.plan)
        ? `🟢 Buy zone on · ${d.buys.length} buys`
        : `No buy zone yet: waiting for a setup · ${d.buys.length} buys`;
      return;
    }
    this.hud.querySelector(".c3-strat").textContent = !d.plan
      ? `Strategy: ${d.strategy || "—"} · no plan yet (waiting for a setup)`
      : d.planFrom === "strategy"
        ? `Strategy: ${d.strategy || "—"} · plan planes on`
        : `Strategy: ${d.strategy || "—"} · planes from your practice ${d.planFrom}`;
  }

  clear() {
    const kill = (o) => {
      o.geometry?.dispose();
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m) continue;
        m.map?.dispose();
        m.dispose();
      }
    };
    this.root.traverse(kill);
    this.root.clear();
    this.candles = [];
    this.glow = null;
  }

  build() {
    const T = this.T;
    this.clear();
    const { rows, colors, plan, price, buyOnly } = this.data;
    const markers = buyOnly
      ? buyMarks(this.data.markers || [])
      : this.data.markers || [];
    if (!rows.length) return;
    const levels = planLevels(plan, { buyOnly });
    const scale = priceScale([
      ...rows.flatMap((r) => [r.high, r.low]),
      ...levels.map((l) => l.price),
      hasZone(plan) ? plan.tp1 : null, // the top of the green box
      price,
    ]);
    this.scale = scale;
    const C = layoutCandles(rows, scale, colors);
    this.candles = C;
    const n = C.length;
    const W = n * STEP;
    const x0 = C[0].x - STEP;
    const x1 = C[n - 1].x + STEP * 4;
    const root = this.root;
    const mat = (color, extra = {}) =>
      new T.MeshStandardMaterial({
        color,
        roughness: 0.45,
        metalness: 0.15,
        ...extra,
      });
    const box = (w, h, d, m, x, y, z) => {
      const o = new T.Mesh(new T.BoxGeometry(w, Math.max(h, 0.015), d), m);
      o.position.set(x, y, z);
      root.add(o);
      return o;
    };

    // Floor grid and back wall.
    const grid =
      this.bg === "grey"
        ? new T.GridHelper(Math.max(W, 20) + 8, 24, 0x4b5563, 0x9aa1aa)
        : this.light
          ? new T.GridHelper(Math.max(W, 20) + 8, 24, 0x94a3b8, 0xdbe3e8)
          : new T.GridHelper(Math.max(W, 20) + 8, 24, 0x1f4d48, 0x123230);
    grid.position.set((x0 + x1) / 2, -0.02, 0);
    root.add(grid);

    for (const c of buyOnly ? [] : C) {
      const top = Math.max(c.open, c.close);
      const bot = Math.min(c.open, c.close);
      // On white, the palest shades use a deeper tone so they stay visible.
      const col =
        this.light && /^#f[0-9a-f]f|^#fe/i.test(c.color)
          ? c.up
            ? "#bbf7d0"
            : "#fecaca"
          : c.color;
      const m = mat(col, { emissive: col, emissiveIntensity: 0.12 });
      if (this.light) {
        const edge = new T.LineSegments(
          new T.EdgesGeometry(
            new T.BoxGeometry(STEP * 0.7, Math.max(top - bot, 0.015), c.depth),
          ),
          new T.LineBasicMaterial({ color: c.up ? "#16a34a" : "#dc2626" }),
        );
        edge.position.set(c.x, (top + bot) / 2, 0);
        root.add(edge);
      }
      box(STEP * 0.7, top - bot, c.depth, m, c.x, (top + bot) / 2, 0);
      box(
        0.06,
        c.high - c.low,
        0.06,
        mat(c.color),
        c.x,
        (c.high + c.low) / 2,
        0,
      );
      if (c.tower > 0.01)
        box(
          STEP * 0.55,
          c.tower,
          0.35,
          mat(c.color, { transparent: true, opacity: 0.45 }),
          c.x,
          c.tower / 2,
          -3,
        );
    }

    // 🟢 Every buy trade as a bead at its own price.
    if (buyOnly) {
      const ball = new T.SphereGeometry(1, 14, 10);
      const green = mat("#22e39a", {
        emissive: "#22e39a",
        emissiveIntensity: 0.45,
      });
      for (const t of this.data.buys) {
        const o = new T.Mesh(ball, green);
        o.scale.setScalar(beadSize(t.usd));
        o.position.set(C[t.bar].x, this.buyY(t), 0);
        root.add(o);
      }
    }

    // Strategy plan: translucent planes across the whole chart.
    const depth = 5;
    this.slots = [];
    for (const l of levels) {
      const y = scale.y(l.price);
      const plane = new T.Mesh(
        new T.PlaneGeometry(x1 - x0, depth),
        new T.MeshBasicMaterial({
          color: l.color,
          transparent: true,
          opacity: l.key === "entry" ? 0.2 : 0.1,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set((x0 + x1) / 2, y, 0);
      root.add(plane);
      const edge = new T.Line(
        new T.BufferGeometry().setFromPoints([
          new T.Vector3(x0, y, 0),
          new T.Vector3(x1, y, 0),
        ]),
        new T.LineBasicMaterial({ color: l.color }),
      );
      root.add(edge);
      this.label(
        `${l.label} ${fmt(l.price)}`,
        l.color,
        x1 + 0.4 + this.slot(y),
        y,
        0,
        0.5,
      );
    }
    // No plan yet: show the range the strategy is watching (last 20 candles'
    // high, low and middle) as dashed lines, so you see where it's looking.
    if (!buyOnly && !levels.length && n >= 5) {
      const R20 = rows.slice(-20);
      const hi = Math.max(...R20.map((r) => r.high));
      const lo = Math.min(...R20.map((r) => r.low));
      const xs = C[Math.max(0, n - 20)].x - STEP / 2;
      for (const [v, label, color] of [
        [hi, "Watching · range high", "#f5c04a"],
        [(hi + lo) / 2, "Watching · 50%", "#94a3b8"],
        [lo, "Watching · range low", "#22e39a"],
      ]) {
        const y = scale.y(v);
        const ln = new T.Line(
          new T.BufferGeometry().setFromPoints([
            new T.Vector3(xs, y, 0),
            new T.Vector3(x1, y, 0),
          ]),
          new T.LineDashedMaterial({ color, dashSize: 0.3, gapSize: 0.2 }),
        );
        ln.computeLineDistances();
        root.add(ln);
        this.label(
          `${label} ${fmt(v)}`,
          color,
          x1 + 0.4 + this.slot(y),
          y,
          0,
          0.45,
        );
      }
    }
    // Risk (entry → stop) and reward (entry → TP1) boxes, like a position tool.
    // With buy zone only, the green one stays and the red one goes.
    if (hasZone(plan)) {
      const ye = scale.y(plan.entry);
      const zone = (y2, color, opacity = 0.12) =>
        box(
          STEP * 10,
          Math.abs(y2 - ye),
          depth,
          new T.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            depthWrite: false,
          }),
          x1 - STEP * 5,
          (y2 + ye) / 2,
          0,
        );
      if (!buyOnly) zone(scale.y(plan.stop), "#f2545b");
      zone(scale.y(plan.tp1), "#22e39a", buyOnly ? 0.28 : 0.12);
    }

    // Signal and practice-trade markers on their candles.
    const at = new Map(C.map((c) => [c.time, c]));
    const shown = markers.filter((m) => at.has(m.time)).slice(-60);
    shown.forEach((m, k) => {
      const c = at.get(m.time);
      const above = m.position === "aboveBar";
      const cone = new T.Mesh(
        new T.ConeGeometry(0.22, 0.5, 12),
        mat(m.color || "#2dd4bf", {
          emissive: m.color || "#2dd4bf",
          emissiveIntensity: 0.6,
        }),
      );
      const y = above ? c.high + 0.55 : c.low - 0.55;
      cone.position.set(c.x, y, 0);
      if (above) cone.rotation.z = Math.PI; // points down at the candle
      root.add(cone);
      if (m.text && k >= shown.length - 24)
        this.label(
          m.text,
          m.color || "#2dd4bf",
          c.x,
          above ? y + 0.6 : y - 0.6,
          0,
          0.42,
        );
    });

    this.target = { x: (x0 + x1) / 2 + 2, y: H / 2, z: 0 };
    if (!this.view.r) this.view.r = this.fitR();
    if (buyOnly) return; // the price is on the order card

    // Live price: a pulsing line through the scene.
    const last =
      Number.isFinite(price) && price > 0 ? price : rows[n - 1].close;
    const yp = scale.y(last);
    this.glow = box(
      x1 - x0,
      0.05,
      0.05,
      new T.MeshBasicMaterial({
        color: "#f5c04a",
        transparent: true,
        opacity: 0.8,
      }),
      (x0 + x1) / 2,
      yp,
      0,
    );
    this.label(
      `Now ${fmt(last)}`,
      "#f5c04a",
      x1 + 0.4 + this.slot(yp),
      yp,
      0,
      0.55,
    );
  }

  // Labels at the right edge step sideways when another sits at that height.
  slot(y) {
    let k = 0;
    while (this.slots.some((s) => s.k === k && Math.abs(s.y - y) < 0.55)) k++;
    this.slots.push({ y, k });
    return k * 9;
  }

  label(text, color, x, y, z, h) {
    const T = this.T;
    const c = textCanvas(text, color);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }),
    );
    s.scale.set((h * c.width) / c.height, h, 1);
    s.center.set(0, 0.5);
    s.position.set(x, y, z);
    s.renderOrder = 10;
    this.root.add(s);
  }
}

const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

function fmt(p) {
  if (!Number.isFinite(p)) return "–";
  if (p >= 1000) return `$${p.toFixed(0)}`;
  if (p >= 1) return `$${p.toFixed(3)}`;
  const d = Math.max(2, -Math.floor(Math.log10(p)) + 3);
  return `$${p.toFixed(Math.min(d, 12))}`;
}
