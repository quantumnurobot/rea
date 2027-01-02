// ⏱ PWE Demo Auto Trading inside the terminal. Opening the terminal with
// ?demo starts a demo in this browser; after that every visit in this
// browser is the demo until its time is up. In the demo: practice money only
// (🔴 Live and the bot wallet are locked), a bar shows the time left with one
// Extend to 1 day button, and when time is up an end screen covers the
// terminal and points to the sign-up. Rest-to-click on its buttons.

import { begin, canExtend, clock, extend, left, read } from "./democore.js";

const wants = /[?&]demo\b/.test(location.search);
let rec = read();
if (wants && !rec) rec = begin();

if (rec) {
  document.documentElement.classList.add("pwe-demo");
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
  bar.append(el("b", { textContent: "⏱ PWE Demo Auto Trading" }), text, ext, said);

  const end = el(
    "div",
    { id: "demo-end", className: "demo-end", hidden: true, role: "dialog" },
    el(
      "div",
      { className: "demo-end-card" },
      el("h2", { textContent: "Your PWE demo has ended" }),
      el("p", {
        textContent:
          "Thanks for trying PWE Auto Trading with practice money. To keep going, sign up and Pak Won E will be in touch.",
      }),
      Object.assign(el("a", { className: "btn", href: "start.html", textContent: "📝 Sign up" }), {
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
