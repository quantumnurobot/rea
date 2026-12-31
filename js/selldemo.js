// 🌊 Wave demo: the sell plans of sellplan.js played on a chart of made-up
// prices, for your own PWE coins. Everything on this panel is simulated: it
// reads no market, holds no wallet and can't place an order.

import {
  DEFAULT_PLAN,
  SPEEDS,
  STEP_S,
  bestPlan,
  candlesOf,
  cleanPlan,
  compare,
  demoWallet,
  launchPath,
  lessonPath,
  poolFor,
  runPlan,
  speedWave,
  waveScore,
  waveStrategy,
} from "./sellplan.js?v=32ddcc49";
import { PWE_POOL_SOL, PWE_SIM_COINS, NATIVE } from "./sim.js?v=32ddcc49";
import { esc, fmtAmount, fmtPrice, fmtUsd } from "./format.js?v=32ddcc49";
import { shortWallet } from "./holders.js?v=32ddcc49";

export const POOL_USD = PWE_POOL_SOL * NATIVE.solana.usd * 2;
const SCORE_COINS = 200;
const SHOWN = 90; // candles on screen
const COLORS = {
  up: "#22c55e",
  down: "#ef4444",
  wave: "#60a5fa",
  buy: "#22c55e",
  target: "#f472b6",
  stop: "#f5c04a",
};
const LINE = {
  buy: "Buy level",
  target: "Wave 3 target",
  stop: "Trailing stop",
};

const clock = (s) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// store: { get, set }. wallet: { on(), toggle() }, the switch that shows the
// wallet address on simulated trades, shared with the chart.
export function initSellDemo(root, { store, wallet }) {
  const $ = (id) => root.querySelector(`#wd-${id}`);
  const saved = store.get("pwe.wavedemo", {});
  const cfg = {
    coin: "PWE3D",
    plan: "wave", // wave | steps
    speed: "quick",
    step: 2,
    back: 38.2,
    path: "lesson", // lesson | random
    share: 5,
    seed: 1,
    steps: DEFAULT_PLAN,
    ...saved,
  };
  cfg.steps = cleanPlan(cfg.steps);
  let price = []; // one a second
  let pool = null;
  let start = 0;
  let orders = [];
  let candleS = 2;
  let now = 0; // seconds into the coin
  let playing = false;
  let raf = 0;
  let lastFrame = 0;
  let scoreKey = "";
  const save = () => store.set("pwe.wavedemo", cfg);
  const waveOpts = () => ({ back: cfg.back, step: cfg.step });

  function load() {
    const wave = cfg.plan === "wave";
    if (cfg.path === "lesson") {
      const raw = lessonPath(wave ? cfg.speed : "swing", cfg.seed, cfg.back);
      const k = POOL_USD / 2 / 8e8 / raw[0];
      price = raw.map((v) => v * k);
    } else
      price = launchPath(cfg.seed, { liquidity: POOL_USD, supply: 1e9 }, 1);
    pool = poolFor(price[0], POOL_USD, cfg.share);
    candleS = wave && cfg.speed === "quick" ? cfg.step : 15;
    now = 0;
    controls();
    paint();
  }

  // What is known `now` seconds in; later prices are never read.
  function read() {
    const known = price.slice(0, Math.floor(now) + 1);
    if (cfg.plan === "wave") {
      const s = waveStrategy({
        price: known,
        start,
        speed: cfg.speed,
        ...waveOpts(),
        pool,
      });
      return { ...s, run: s.run };
    }
    const path = known.filter((_, i) => i % STEP_S === 0);
    const run = runPlan(path, cfg.steps, pool);
    const list = [];
    for (const s of run.sales) {
      const text = `SELL ${s.why.toUpperCase()}`;
      const prev = list.at(-1);
      if (prev?.text === text) {
        prev.usd += s.usd;
        prev.tokens += s.tokens;
      } else
        list.push({ ...s, ts: s.t * STEP_S, side: "sell", text, round: 1 });
    }
    const stop = run.track.at(-1).stop;
    return {
      title: run.left < 1 ? "🪜 Everything sold" : "🪜 Following the steps",
      note: stop
        ? "The trailing stop is on and follows the top."
        : `The trailing stop starts at +${cfg.steps.trailFrom}%.`,
      steps: [
        ...cfg.steps.tps.map((t, i) => ({
          label: `TP${i + 1}: sell ${t.pct}% at +${t.gain}%`,
          state: run.sales.some((s) => s.why === `TP${i + 1}`)
            ? "done"
            : "wait",
        })),
        {
          label: `Trailing stop: sell the rest ${cfg.steps.trail}% under the top`,
          state: run.sales.some((s) => s.why === "Trailing stop")
            ? "done"
            : stop
              ? "wait"
              : "todo",
        },
      ],
      orders: list,
      waves: [],
      lines: stop ? [{ kind: "stop", price: stop }] : [],
      run,
    };
  }

  function draw(s) {
    const cv = $("chart");
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (!W) return;
    if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr);
    if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
    const g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const all = candlesOf(price.slice(0, Math.floor(now) + 1), candleS);
    const rows = all.slice(-SHOWN);
    const from = rows[0].time;
    const right = 74;
    const pad = 44;
    const ends = rows.flatMap((r) => [r.high, r.low]);
    for (const l of s.lines) ends.push(l.price);
    const lo = Math.min(...ends);
    const hi = Math.max(...ends);
    const y = (p) => pad + ((hi - p) / (hi - lo || hi)) * (H - pad * 2 - 14);
    const cw = (W - right) / SHOWN;
    const x = (t) => (Math.floor(t / candleS) - from / candleS + 0.5) * cw;
    g.font = "11px ui-monospace, monospace";
    g.textBaseline = "middle";
    for (const r of rows) {
      g.fillStyle = g.strokeStyle = r.close >= r.open ? COLORS.up : COLORS.down;
      const cx = x(r.time);
      g.beginPath();
      g.moveTo(cx, y(r.high));
      g.lineTo(cx, y(r.low));
      g.stroke();
      const a = y(Math.max(r.open, r.close));
      const b = y(Math.min(r.open, r.close));
      g.fillRect(cx - cw * 0.35, a, cw * 0.7, Math.max(1, b - a));
    }
    // Levels.
    for (const l of s.lines) {
      g.strokeStyle = g.fillStyle = COLORS[l.kind];
      g.setLineDash([5, 4]);
      g.beginPath();
      g.moveTo(0, y(l.price));
      g.lineTo(W - right, y(l.price));
      g.stroke();
      g.setLineDash([]);
      g.textAlign = "left";
      g.fillText(LINE[l.kind], 6, y(l.price) - 8);
      g.fillText(fmtPrice(l.price), W - right + 4, y(l.price));
    }
    // The wave line and its numbers.
    const pts = s.waves.filter((p) => p.time >= from);
    g.strokeStyle = COLORS.wave;
    g.lineWidth = 1.5;
    g.beginPath();
    pts.forEach((p, i) =>
      i && p.n !== "0"
        ? g.lineTo(x(p.time), y(p.price))
        : g.moveTo(x(p.time), y(p.price)),
    );
    g.stroke();
    g.lineWidth = 1;
    g.textAlign = "center";
    for (const p of pts) {
      const py = y(p.price) + (p.low ? 14 : -14);
      g.fillStyle = "#0b1414";
      g.beginPath();
      g.arc(x(p.time), py, 9, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = COLORS.wave;
      g.fillText(p.n, x(p.time), py + 0.5);
    }
    // Orders: an arrow at the price, the text on a free row above or below.
    const taken = pts.map((p) => ({
      left: x(p.time) - 10,
      tw: 20,
      ty: y(p.price) + (p.low ? 14 : -14),
    }));
    for (const o of s.orders.filter((q) => q.ts >= from).slice(-12)) {
      const buy = o.side === "buy";
      const ox = x(o.ts);
      const text = orderText(o);
      const tw = g.measureText(text).width + 10;
      const left = Math.max(2, Math.min(W - right - tw, ox - tw / 2));
      let ty = y(o.px) + (buy ? 34 : -34);
      const hit = () =>
        taken.some(
          (b) =>
            left < b.left + b.tw &&
            b.left < left + tw &&
            Math.abs(b.ty - ty) < 17,
        );
      for (let i = 0; i < 12 && hit(); i++) ty += buy ? 17 : -17;
      ty = Math.max(9, Math.min(H - 24, ty));
      for (let i = 0; i < 12 && hit(); i++) ty += ty < H / 2 ? 17 : -17;
      taken.push({ left, tw, ty });
      const color = buy ? COLORS.up : COLORS.down;
      g.strokeStyle = color;
      g.beginPath();
      g.moveTo(ox, y(o.px));
      g.lineTo(ox, ty);
      g.stroke();
      g.fillStyle = buy ? "#0c3b22" : "#4a1218";
      g.fillRect(left, ty - 8, tw, 16);
      g.strokeRect(left + 0.5, ty - 7.5, tw - 1, 15);
      g.fillStyle = "#fff";
      g.fillText(text, left + tw / 2, ty + 0.5);
    }
    // Last price and the clock.
    const px = rows.at(-1).close;
    g.fillStyle = "#e6f2f0";
    g.textAlign = "left";
    g.fillText(fmtPrice(px), W - right + 4, y(px));
    g.fillStyle = "#86a19d";
    g.textAlign = "center";
    for (let i = 10; i < rows.length; i += 20)
      g.fillText(clock(rows[i].time), x(rows[i].time), H - 8);
  }

  const orderText = (o) =>
    `${wallet.on() ? `${shortWallet(demoWallet(cfg.coin))} ` : ""}${o.text} ${fmtUsd(o.usd)}`;

  function paint() {
    const s = read();
    orders = s.orders;
    draw(s);
    $("title").textContent = s.title;
    $("note").textContent = s.note;
    const icon = { done: "✅", wait: "⏳", fail: "❌", todo: "○" };
    $("steps").innerHTML = s.steps
      .map(
        (st) =>
          `<li class="${st.state}"><span>${icon[st.state]}</span><span>${esc(st.label)}${st.note ? ` <small>· ${esc(st.note)}</small>` : ""}</span></li>`,
      )
      .join("");
    const r = s.run;
    $("nums").innerHTML = r
      ? [
          ["Taken in", fmtUsd(r.proceeds)],
          ["Coins left", `${fmtAmount((r.left / pool.holding) * 100)}%`],
          ["Left would sell for", fmtUsd(r.leftUsd)],
          ["Total", fmtUsd(r.total)],
          [
            "Your orders moved the price",
            `${r.pushed > 0 ? "−" : "+"}${Math.abs(r.pushed).toFixed(1)}%`,
          ],
        ]
          .map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`)
          .join("")
      : "";
    const w = demoWallet(cfg.coin);
    $("orders").innerHTML = orders.length
      ? orders
          .map(
            (o) =>
              `<tr class="${o.side}"><td>${clock(o.ts - start)}</td><td>${esc(o.text)}</td><td>${fmtUsd(o.usd)}</td><td>${fmtPrice(o.px)}</td>${wallet.on() ? `<td title="${w} (made up)">${shortWallet(w)}</td>` : ""}</tr>`,
          )
          .reverse()
          .join("")
      : `<tr><td class="muted">No order yet.</td></tr>`;
    $("time").textContent =
      `${clock(now)} of ${clock(price.length - 1)} · ${candleS}-second candles`;
    $("scrub").value = String(Math.floor(now));
    $("play").textContent = playing ? "⏸ Pause" : "▶ Play";
  }

  function controls() {
    for (const b of root.querySelectorAll("[data-wd]")) {
      const [k, v] = b.dataset.wd.split(":");
      const on = String(cfg[k]) === v;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    }
    const wave = cfg.plan === "wave";
    for (const el of root.querySelectorAll("[data-only]"))
      el.hidden = !el.dataset.only
        .split(" ")
        .every((k) =>
          k === "wave"
            ? wave
            : k === "steps"
              ? !wave
              : k === "quick"
                ? cfg.speed === "quick"
                : cfg.path === "random",
        );
    $("speednote").textContent = SPEEDS[cfg.speed].note;
    $("coin").value = cfg.coin;
    $("share").value = String(cfg.share);
    $("scrub").max = String(price.length - 1);
    const p = cfg.steps;
    for (let i = 0; i < 3; i++) {
      $(`gain${i}`).value = p.tps[i]?.gain ?? "";
      $(`pct${i}`).value = p.tps[i]?.pct ?? "";
    }
    $("trail").value = p.trail;
    $("trailfrom").value = p.trailFrom;
    $("wallet").setAttribute("aria-pressed", String(wallet.on()));
    $("wallet").classList.toggle("active", wallet.on());
    $("wallet").textContent = `👛 Wallet address ${wallet.on() ? "on" : "off"}`;
    const key = JSON.stringify([
      cfg.plan,
      cfg.speed,
      cfg.step,
      cfg.back,
      cfg.share,
      cfg.steps,
    ]);
    if (key !== scoreKey) $("score").innerHTML = "";
    scoreKey = key;
  }

  function score() {
    const seeds = Array.from({ length: SCORE_COINS }, (_, i) => 90_000 + i);
    const base = { liquidity: POOL_USD, supply: 1e9 };
    const p = { ...base, holding: (1e9 * cfg.share) / 100 };
    const row = (k, v) =>
      `<tr><td>${k}</td><td>${fmtUsd(v.average)}</td><td>${fmtUsd(v.middle)}</td><td>${fmtUsd(v.worst)}</td></tr>`;
    const table = (first, v) =>
      `<table class="wd-table"><thead><tr><th>Way to sell</th><th>Average</th><th>Middle</th><th>Worst</th></tr></thead><tbody>${row(first, v.plan)}${row("Keep to the end", v.hold)}${row("All at once at +50%", v.once)}</tbody></table>`;
    let html;
    if (cfg.plan === "wave") {
      const r = waveScore(speedWave(cfg.speed, waveOpts()), p, seeds);
      const pc = (k) => Math.round(((r.ends[k] || 0) / r.counts) * 100);
      html =
        `<p>On ${r.coins} random made-up coins, ${r.counts} first waves were sold. ${pc("Wave 3")}% of them went on to the wave 3 target, ${pc("Trailing stop")}% ended at the trailing stop, ${pc("Wave count failed")}% fell under point 0, ${pc("Time up") + pc("No pullback")}% ran out of time.</p>` +
        table("This wave plan", { plan: r.wave, hold: r.hold, once: r.once });
    } else {
      const r = compare(cfg.steps, p, seeds);
      html =
        `<p>On ${r.coins} random made-up coins, dollars received for the same coins:</p>` +
        table("These steps", r);
    }
    $("score").innerHTML =
      `${html}<p class="muted small">Made-up coins follow the simulator's own rules. This says nothing about what a real coin will do.</p>`;
  }

  async function best() {
    const b = $("best");
    b.disabled = true;
    try {
      const p = {
        liquidity: POOL_USD,
        supply: 1e9,
        holding: (1e9 * cfg.share) / 100,
      };
      const r = await bestPlan(p, {
        onStep: (x) => (b.textContent = `Trying… ${Math.round(x * 100)}%`),
      });
      cfg.steps = r.plan;
      save();
      load();
      score();
      $("score").insertAdjacentHTML(
        "afterbegin",
        `<p>Tried ${r.tried} settings on ${r.trainSeeds.length} made-up coins and kept the one that brought in most. The table scores it on other coins.</p>`,
      );
    } finally {
      b.disabled = false;
      b.textContent = "🔎 Find the best settings";
    }
  }

  function frame(t) {
    raf = 0;
    if (!playing || root.hidden) return;
    const dt = Math.max(0, Math.min(0.25, (t - lastFrame) / 1000));
    lastFrame = t;
    const before = Math.floor(now);
    now = Math.min(price.length - 1, now + dt * Number($("rate").value));
    if (now >= price.length - 1) playing = false;
    if (Math.floor(now) !== before || !playing) paint();
    if (playing) raf = requestAnimationFrame(frame);
  }
  function play(on) {
    playing = on;
    if (on && now >= price.length - 1) now = 0;
    lastFrame = performance.now();
    if (on && !raf) raf = requestAnimationFrame(frame);
    paint();
  }

  $("coin").innerHTML = PWE_SIM_COINS.map(
    ([s]) => `<option value="${esc(s)}">$${esc(s)}</option>`,
  ).join("");
  root.addEventListener("click", (e) => {
    if (e.target === root) return close();
    const b = e.target.closest("[data-wd]");
    if (!b) return;
    const [k, v] = b.dataset.wd.split(":");
    cfg[k] = Number.isFinite(Number(v)) ? Number(v) : v;
    if (k === "path") cfg.seed = 1;
    save();
    load();
    play(true);
  });
  $("coin").addEventListener("change", () => {
    cfg.coin = $("coin").value;
    save();
    paint();
  });
  $("share").addEventListener("change", () => {
    cfg.share = Math.max(0.1, Math.min(20, Number($("share").value) || 5));
    save();
    load();
  });
  for (const el of root.querySelectorAll("[data-stepset]"))
    el.addEventListener("change", () => {
      cfg.steps = cleanPlan({
        ...cfg.steps,
        tps: [0, 1, 2].map((i) => ({
          gain: $(`gain${i}`).value,
          pct: $(`pct${i}`).value,
        })),
        trail: $("trail").value,
        trailFrom: $("trailfrom").value,
      });
      save();
      load();
    });
  $("another").addEventListener("click", () => {
    cfg.seed++;
    save();
    load();
    play(true);
  });
  $("play").addEventListener("click", () => play(!playing));
  $("scrub").addEventListener("input", () => {
    now = Number($("scrub").value);
    paint();
  });
  $("next").addEventListener("click", () => {
    // Straight to the next order, found by playing on without drawing.
    playing = false;
    const seen = orders.length;
    const from = now;
    while (now < price.length - 1) {
      now = Math.min(price.length - 1, now + 5);
      if (read().orders.length > seen) break;
    }
    if (
      read().orders.length === seen &&
      now >= price.length - 1 &&
      from === now
    )
      now = 0;
    paint();
  });
  $("wallet").addEventListener("click", () => {
    wallet.toggle();
    controls();
    paint();
  });
  $("scorebtn").addEventListener("click", score);
  $("best").addEventListener("click", best);
  $("close").addEventListener("click", () => close());
  // While it is open the page's trading hotkeys rest, also when the focus is
  // outside it (a button that switched itself off gives the focus back).
  window.addEventListener(
    "keydown",
    (e) => {
      if (root.hidden) return;
      if (e.key === "Escape") close();
      e.stopPropagation();
    },
    true,
  );
  window.addEventListener("resize", () => !root.hidden && paint());

  let opener = null;
  function open(o = {}) {
    opener = document.activeElement;
    Object.assign(cfg, o);
    root.hidden = false;
    load();
    play(true);
    $("close").focus();
  }
  function close() {
    playing = false;
    root.hidden = true;
    opener?.focus?.();
  }
  return {
    open,
    close,
    refresh: () => {
      if (root.hidden) return;
      controls();
      paint();
    },
  };
}
