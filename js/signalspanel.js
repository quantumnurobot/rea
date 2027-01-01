// 📡 Signals: the read-only sources behind a coin's flags, in one panel.
// DEX Screener is always on; X posts (xpulse.js) and J7 Tracker (j7.js) each
// need your own small server. None of them can buy, sell or sign.

import { esc } from "./format.js?v=10b6c9e6";
import * as j7 from "./j7.js?v=10b6c9e6";
import { connect, disconnect, xStatus } from "./xpulse.js?v=10b6c9e6";

const $ = (id) => document.getElementById(id);
const row = (name, state, cls, text) =>
  `<li><b>${name}</b><i class="sg-state ${cls}">${state}</i><p>${text}</p></li>`;

// What the button and the panel say about X.
export function xLine(st, sim) {
  if (sim)
    return {
      state: "simulated",
      cls: "sim",
      text: "Made-up posts for made-up coins, to practise reading the flags. They don't hint at how a coin will do.",
    };
  if (!st.on)
    return {
      state: "off · needs a key",
      cls: "off",
      text: "Posts can't be read yet. X charges for its API and its key can't sit in a web page, so this needs your own small server (setup steps: apps/pwe-x-server/README.md).",
    };
  if (st.problem)
    return { state: "paused", cls: "bad", text: `Paused: ${st.problem}.` };
  return {
    state: "connected",
    cls: "on",
    text: `Reads the coin on screen, then other coins under a day old, one a minute.${st.left === null ? "" : ` $${st.left.toFixed(2)} of today's X budget left.`}`,
  };
}

export function initSignals({ isSim, onChange }) {
  const box = $("signals-box");
  const paint = () => {
    const x = xLine(xStatus(), isSim());
    const j = j7.j7Line();
    $("signals-btn").innerHTML =
      `📡 Signals <small class="sg-state ${x.cls}">𝕏 ${esc(x.state.split(" ·")[0])}</small>` +
      (j.on
        ? ` <small class="sg-state ${j.cls}">J7 ${esc(j.state.split(" ·")[0])}</small>`
        : "");
    if (box.hidden) return;
    $("signals-list").innerHTML =
      row(
        "DEX Screener",
        isSim() ? "simulated" : "on · no key",
        isSim() ? "sim" : "on",
        "Price, trades, links and paid boosts. It says whether a coin has an X account, not what people post.",
      ) +
      row("𝕏 X posts", esc(x.state), x.cls, esc(x.text)) +
      row(
        "J7 Tracker",
        esc(j.state),
        j.cls,
        `Counts the accounts J7 watches that posted a coin's contract address in the last hour. ${esc(j.text)}`,
      );
    $("sg-off").hidden = !xStatus().on;
    $("sj-off").hidden = $("sj-stop").hidden = !j.on;
    $("sj-stop").textContent = j7.j7Stopped() ? "Start reader" : "Stop reader";
  };
  const toggle = (open) => {
    box.hidden = !open;
    $("signals-btn").setAttribute("aria-expanded", String(open));
    if (open) {
      $("sg-url").value = xStatus().url;
      $("sj-url").value = j7.j7Server();
    }
    paint();
  };
  $("signals-btn").addEventListener("click", () => toggle(box.hidden));
  $("signals-x").addEventListener("click", () => toggle(false));
  $("signals-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = connect($("sg-url").value, $("sg-code").value.trim());
    $("sg-msg").textContent = ok
      ? "Saved in this browser. The first reading shows whether it works."
      : "Enter the server's https://….workers.dev address and your access code.";
    if (ok) $("sg-code").value = "";
    paint();
    onChange();
  });
  $("sg-off").addEventListener("click", () => {
    disconnect();
    $("sg-url").value = "";
    $("sg-msg").textContent = "X posts are off and the code is forgotten.";
    paint();
    onChange();
  });
  const changed = (msg) => {
    if (msg) $("sj-msg").textContent = msg;
    paint();
    onChange();
  };
  $("j7-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = j7.connect($("sj-url").value, $("sj-code").value.trim());
    if (ok) $("sj-code").value = "";
    changed(
      ok
        ? "Saved in this browser. The J7 line above shows whether it works."
        : "Enter the server's https://….workers.dev address and your access code.",
    );
  });
  $("sj-off").addEventListener("click", () => {
    j7.disconnect();
    $("sj-url").value = "";
    changed(
      "This page forgot the server. The server itself keeps running: use Stop reader first to stop it.",
    );
  });
  $("sj-stop").addEventListener("click", async () => {
    await j7.j7Switch(j7.j7Stopped());
    changed();
  });
  paint();
  return paint;
}
