// 📷 The AI camera's panel: the picture, the call, and the same picture in the
// PWE3D Studio (vendor/pwe3d), which is only there to watch.

import * as cam from "./aicam.js?v=e363210a";
import { esc } from "./format.js?v=e363210a";

const $ = (id) => document.getElementById(id);
const LOOK_MS = 15_000; // between looks while "keep looking" is on
const STUDIO_MS = 5_000;
const KEPT = 50;
const CALLS = { buy: "🟢 BUY", wait: "🟡 WAIT", skip: "🔴 SKIP" };

// Only the picture stays of the studio's page: no menus, demos or uploads.
const STUDIO_CSS = `
  body > *:not(:has(#studioStage)) { display: none !important; }
  #studioStage { position: fixed !important; inset: 0; z-index: 99999;
    margin: 0 !important; border: 0 !important; border-radius: 0 !important;
    width: 100vw !important; height: 100vh !important; max-width: none !important;
    max-height: none !important; }
  #view3d { position: absolute; inset: 0; width: 100% !important;
    height: 100% !important; }
  #studioStage > *:not(canvas) { display: none !important; }`;

// opts: { read() -> { pool, symbol, tf, rows } | null, frozen() }
export function initAiCam({ read, frozen }) {
  const box = $("aicam-box");
  const canvas = $("aicam-shot");
  const calls = []; // this visit's looks, newest first
  let looking = false;
  let keep = false; // costs money, so it always starts off
  let lastLook = 0;
  let lastKey = "";
  let note = "";
  let left = null;
  let studio = null;
  let studioKey = "";
  let studioAt = 0;

  // -> { coin, shot, key } of the chart on screen, drawn, or null
  function shoot() {
    const coin = read();
    const shot = coin && cam.shotOf(coin.rows);
    $("aicam-empty").hidden = !!shot;
    canvas.hidden = !shot;
    if (!shot) return null;
    cam.drawShot(canvas, shot, coin.tf);
    return { coin, shot, key: `${coin.pool}|${coin.tf}|${shot.time}` };
  }

  function paint() {
    const on = !!cam.camServer();
    const c = calls[0];
    $("aicam-look").disabled = !on || looking;
    $("aicam-look").textContent = looking ? "👁 Looking…" : "👁 Look now";
    $("aicam-keep").disabled = !on;
    $("aicam-keep").setAttribute("aria-pressed", String(keep));
    $("aicam-keep").textContent = keep
      ? frozen()
        ? "⏸ Waiting: frozen"
        : "⏹ Stop looking"
      : "🔁 Keep looking";
    $("aicam-off").hidden = !on;
    $("aicam-form").open ||= !on && !$("aicam-form").dataset.seen;
    $("aicam-form").dataset.seen = "1";
    $("aicam-note").textContent =
      note ||
      (on
        ? ""
        : "The picture works. For the AI's call, connect your own small server below.");
    if (c) {
      const wave = c.wave === "none" ? "no wave" : `wave ${c.wave}`;
      $("aicam-call").innerHTML =
        `<b class="aicam-${c.call}">${CALLS[c.call]}</b> <span>${esc(c.symbol)} · ${esc(c.tf)} · ${wave}</span>` +
        `<p>${esc(c.reason)}</p>` +
        `<small class="${c.wrong.length ? "aicam-wrong" : "muted"}">${
          c.wrong.length
            ? `⚠️ It misread the ${c.wrong.join(" and ")}. Don't trust this call.`
            : "✓ Price and EMA side match the chart's real numbers"
        } · took ${(c.ms / 1000).toFixed(1)} s · $${c.usd.toFixed(4)}</small>`;
    }
    $("aicam-call").hidden = !c;
    const s = cam.scoreOf(calls);
    $("aicam-score").textContent = [
      calls.length && `${calls.length} look${calls.length === 1 ? "" : "s"}`,
      s.buys && `${s.up} of ${s.buys} buy calls were higher a minute later`,
      Number.isFinite(left) && `$${left.toFixed(2)} of today's AI budget left`,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  async function look() {
    if (looking || !cam.camServer()) return;
    const now = shoot();
    if (!now) return;
    looking = true;
    lastLook = Date.now();
    lastKey = now.key;
    note = "";
    paint();
    const at = lastLook;
    const jpeg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    const a = jpeg ? await cam.askAi(jpeg, now.coin.tf) : { error: "picture" };
    looking = false;
    if (Number.isFinite(a.left)) left = a.left;
    if (a.error) {
      note = cam.PROBLEMS[a.error];
      if (!cam.PASSING.includes(a.error)) keep = false;
    } else {
      calls.unshift({
        ...a,
        at,
        ms: Date.now() - at,
        pool: now.coin.pool,
        symbol: now.coin.symbol,
        tf: now.coin.tf,
        price: now.shot.price, // the real one, for the score
        wrong: cam.checkRead(a, now.shot),
        change: null,
      });
      calls.length = Math.min(calls.length, KEPT);
    }
    paint();
  }

  // The studio opens the picture the way it opens a chosen file.
  async function feedStudio(key) {
    const doc = studio.contentDocument;
    if (doc?.documentElement.dataset.pwe3dReady !== "1") return;
    const input = doc.getElementById("fileIn");
    studioKey = key;
    studioAt = Date.now();
    const jpeg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.92));
    if (!studio || !jpeg) return;
    if (!doc.getElementById("aicam-css")) {
      const css = doc.createElement("style");
      css.id = "aicam-css";
      css.textContent = STUDIO_CSS;
      doc.head.append(css);
      // It measures its canvas on a resize.
      studio.contentWindow.dispatchEvent(new Event("resize"));
      doc.querySelector("[data-view='motion']")?.click();
    }
    const files = new DataTransfer();
    files.items.add(new File([jpeg], "chart.jpg", { type: "image/jpeg" }));
    input.files = files.files;
    input.dispatchEvent(new Event("change"));
  }

  function showStudio(on) {
    $("aicam-3d").setAttribute("aria-pressed", String(on));
    $("aicam-3d").textContent = on ? "🧊 Hide PWE3D" : "🧊 Watch in PWE3D";
    studio?.remove();
    studio = null;
    studioKey = "";
    studioAt = 0;
    if (!on) return;
    studio = document.createElement("iframe");
    studio.title = "The chart in the PWE3D Studio";
    studio.src = "vendor/pwe3d/index.html";
    $("aicam-studio").append(studio);
  }

  function tick() {
    const coin = read();
    if (cam.scoreCalls(calls, coin?.pool, coin?.rows.at(-1)?.close, Date.now()))
      paint();
    if (box.hidden || document.hidden || looking) return;
    const now = shoot();
    if (!now) return;
    if (studio && now.key !== studioKey && Date.now() - studioAt >= STUDIO_MS)
      feedStudio(now.key);
    if (!keep) return;
    if (frozen()) return paint();
    if (now.key !== lastKey && Date.now() - lastLook >= LOOK_MS) look();
  }

  function toggle(open) {
    box.hidden = !open;
    $("aicam-btn").setAttribute("aria-expanded", String(open));
    if (!open) {
      keep = false; // a closed camera never spends
      showStudio(false);
      return;
    }
    $("aicam-url").value = cam.camServer();
    shoot();
    paint();
  }

  $("aicam-btn").addEventListener("click", () => toggle(box.hidden));
  $("aicam-x").addEventListener("click", () => toggle(false));
  $("aicam-look").addEventListener("click", look);
  $("aicam-keep").addEventListener("click", () => {
    keep = !keep;
    paint();
    if (keep && !frozen()) look();
  });
  $("aicam-3d").addEventListener("click", () => showStudio(!studio));
  $("aicam-connect").addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = cam.connect($("aicam-url").value, $("aicam-code").value.trim());
    if (ok) $("aicam-code").value = "";
    note = ok
      ? "Saved in this browser. Press 👁 Look now to try it."
      : "Enter the server's https://….workers.dev address and your access code.";
    paint();
  });
  $("aicam-off").addEventListener("click", () => {
    cam.disconnect();
    keep = false;
    $("aicam-url").value = "";
    note = "The AI is off and the code is forgotten.";
    paint();
  });
  setInterval(tick, 1000);
}
