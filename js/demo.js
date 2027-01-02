// ⏱ PWE Demo Auto Trading inside the terminal. Opening the terminal with
// ?demo starts a demo in this browser, on simulated coins (?sim=1) unless
// the demo desk's Data pick says a free real feed; after that every visit in
// this browser is the demo until its time is up. In the demo: practice money only
// (🔴 Live and the bot wallet are locked), a bar shows the time left with one
// Extend to 1 day button, and when time is up an end screen covers the
// terminal and points to the sign-up. Rest-to-click on its buttons.

import { begin, beginTrial, canExtend, clock, extend, isTrial, left, read, trialDays } from "./democore.js?v=c2509e49";
import { nameOf, picks } from "./demodata.js?v=c2509e49";

const wants = /[?&]demo\b/.test(location.search);
const trial = trialDays(location.search);
let rec = read();
if (trial) rec = beginTrial(trial);
else if (wants && !rec) rec = begin();

if (rec) {
  document.documentElement.classList.add("pwe-demo");
  // The demo runs on simulated coins (?sim=1 picks them in main.js), unless
  // the demo desk's Data pick for memecoins is a free real feed.
  const memeData = picks().meme;
  try {
    localStorage.setItem("pwe.practice", "true"); // practice money in the demo
  } catch {
    // private browsing
  }
  if (memeData !== "sim") {
    try {
      localStorage.setItem("pwe.source", JSON.stringify(memeData));
    } catch {
      // private browsing
    }
    if (/[?&]sim=1\b/.test(location.search)) {
      const q = new URLSearchParams(location.search);
      q.delete("sim");
      history.replaceState(null, "", `${location.pathname}?${q}${location.hash}`);
    }
  } else if (!/[?&#]sim(=1)?\b/.test(location.search + location.hash) || /[#&]chain=/.test(location.hash)) {
    const q = new URLSearchParams(location.search);
    q.set("demo", "1");
    q.set("sim", "1");
    history.replaceState(null, "", `${location.pathname}?${q}`);
  }
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const bar = el("div", { id: "demo-bar", className: "demo-bar", role: "status" });
  const text = el("span", { id: "demo-left" });
  const ext = el("button", {
    type: "button",
    id: "demo-extend",
    className: "btn small-btn",
    textContent: "⏩ Extend to 1 day",
  });
  ext.dataset.dwell = "";
  const said = el("span", { className: "demo-said", id: "demo-said" });
  const other = el("a", {
    className: "btn small-btn",
    id: "demo-markets",
    href: "demodesk.html#forex",
    textContent: "🌐 Forex, crypto, futures",
  });
  other.dataset.dwell = "";
  bar.append(
    el("b", { textContent: isTrial(rec) ? "🎁 PWE free trial" : "⏱ PWE Demo Auto Trading" }),
    el("b", {
      className: "demo-sim",
      textContent: memeData === "sim" ? "🧪 Simulated data" : `📡 ${nameOf("meme", memeData)}, practice money`,
    }),
    text,
    ext,
    other,
    said,
  );

  const end = el(
    "div",
    { id: "demo-end", className: "demo-end", hidden: true, role: "dialog" },
    el(
      "div",
      { className: "demo-end-card" },
      el("h2", { textContent: isTrial(rec) ? "Your PWE free trial has ended" : "Your PWE demo has ended" }),
      el("p", {
        textContent:
          "Thanks for trying PWE Auto Trading with practice money. To keep going, sign up and Pak Won E will be in touch.",
      }),
      Object.assign(el("a", { className: "btn", href: "join.html", textContent: "📝 Sign up" }), {
        id: "demo-signup",
      }),
      Object.assign(el("a", { className: "btn", href: "how.html", textContent: "How it works" }), {
        id: "demo-how",
      }),
    ),
  );
  for (const a of end.querySelectorAll("a")) a.dataset.dwell = "";

  const paint = () => {
    rec = read() || rec;
    const ms = left(rec);
    text.textContent = ms
      ? `Practice money only · ${clock(ms)} left`
      : "Practice money only · time is up";
    ext.hidden = !canExtend(rec) || !ms;
    if (!ms && end.hidden) {
      end.hidden = false;
      // Auto stops trading on its own screen when the demo ends.
      const auto = document.getElementById("auto-btn");
      if (auto?.getAttribute("aria-pressed") === "true") auto.click();
    }
  };
  ext.addEventListener("click", () => {
    rec = extend(rec);
    said.textContent = "Extended to 1 full day from when you started.";
    paint();
  });

  // 🔴 Live stays locked in the demo: every way in goes through this button.
  document.addEventListener(
    "click",
    (e) => {
      if (e.target?.closest?.("#live-btn, #live-yes, #bot-make, #bot-connect")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        said.textContent = "Live trading is off in the demo. It uses practice money only.";
      } else if (e.target?.closest?.("#fxd-btn, [data-offer]")) {
        // Both of these read real prices; the demo stays on simulated data.
        e.preventDefault();
        e.stopImmediatePropagation();
        said.textContent = "The demo uses simulated data. Forex, crypto and futures are under 🌐.";
      }
    },
    true,
  );

  const mount = () => {
    document.body.prepend(bar);
    document.body.append(end);
    paint();
    setInterval(paint, 15_000);
  };
  if (document.body) mount();
  else addEventListener("DOMContentLoaded", mount);
}
