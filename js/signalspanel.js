// 📡 Signals: the read-only sources behind a coin's flags, in one panel.
// DEX Screener is always on, X posts need your own server (xpulse.js), and J7
// Tracker is a labelled empty slot. None of them can buy, sell or sign.
//
// J7 (docs.j7tracker.io, read 2026-12-24): it documents a feed of posts, but
// only for a signed-in J7 user, it refuses requests from other websites, and
// the feed's login token is also accepted by J7's trading calls. So this page
// neither asks for nor stores a J7 key, and calls nothing at J7. A reader
// would belong on a server, like the one for X.

import { esc } from "./format.js?v=d9c4326";
import { connect, disconnect, xStatus } from "./xpulse.js?v=d9c4326";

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
    $("signals-btn").innerHTML =
      `📡 Signals <small class="sg-state ${x.cls}">𝕏 ${esc(x.state.split(" ·")[0])}</small>`;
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
        "planned · off",
        "off",
        "No public feed or alerts: J7's feed needs a J7 login and refuses other websites, so nothing is read from J7 here.",
      );
    $("sg-off").hidden = !xStatus().on;
  };
  const toggle = (open) => {
    box.hidden = !open;
    $("signals-btn").setAttribute("aria-expanded", String(open));
    if (open) $("sg-url").value = xStatus().url;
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
  paint();
  return paint;
}
