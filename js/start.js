// 🌱 The invite page (start.html): four questions, a risk notice, one button.
// Nothing leaves this browser. Rules and set-ups: onboard.js.

import { LOSS, QUESTIONS, apply, describe, planFor } from "./onboard.js?v=4d98d802";

const box = document.getElementById("step");
const problem = document.getElementById("problem");
const sim = /[?&]sim=1\b/.test(location.search);
const answers = {};
let step = -1; // -1 welcome, 0..3 questions, 4 review

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const go = (n) => {
  step = n;
  problem.hidden = true;
  paint();
  const h = box.querySelector("h1");
  h.tabIndex = -1;
  h.focus();
  scrollTo(0, 0);
};
const back = () =>
  el("button", {
    type: "button",
    className: "back",
    textContent: "Back",
    onclick: () => go(step - 1),
  });

// No answers, no Auto: whoever skips gets the video instead.
const skip = () =>
  el("a", {
    id: "skip",
    href: "watch.html",
    textContent: "Skip and watch the video",
  });

function welcome() {
  return [
    el("h1", { textContent: "You're invited to try PWE Auto" }),
    el("p", {
      className: "lead",
      textContent:
        "PWE Auto looks for memecoins, then buys and sells them by itself, starting with practice money.",
    }),
    el("h2", { textContent: "Are you serious about trading with Auto?" }),
    el(
      "div",
      { className: "options" },
      el(
        "button",
        {
          type: "button",
          id: "serious",
          className: "option",
          onclick: () => go(0),
        },
        el("b", { textContent: "Yes, set me up" }),
        el("span", {
          textContent:
            "Answer four short questions. Auto can't start here without them.",
        }),
      ),
      el(
        "a",
        { id: "curious", className: "option", href: "watch.html" },
        el("b", { textContent: "I'm just curious" }),
        el("span", { textContent: "Watch a 3-minute video. Nothing starts." }),
      ),
    ),
    el(
      "p",
      { className: "fine" },
      "Auto is not proven to make money. In our own simulator tests on December 23, 2026, 16 of 57 practice trades made money and 41 did not.",
    ),
  ];
}

// The loss question shows practice dollars, or both when real SOL is planned.
function noteOf(q, o) {
  if (q.key !== "loss") return o.note;
  const s = LOSS[o.key];
  const usd = `Auto stops buying after $${s.dayUsd} a day`;
  return answers.money === "real"
    ? `${usd} in practice, ${s.live.dailyLoss} SOL with real money.`
    : `${usd} of practice money.`;
}

function question(q) {
  return [
    el("p", {
      className: "count",
      textContent: `Question ${step + 1} of ${QUESTIONS.length}`,
    }),
    el("h1", { textContent: q.ask }),
    el(
      "div",
      { className: "options" },
      ...q.options.map((o) => {
        const b = el(
          "button",
          {
            type: "button",
            className: "option",
            onclick: () => {
              answers[q.key] = o.key;
              go(step + 1);
            },
          },
          el("b", { textContent: o.label }),
          el("span", { textContent: noteOf(q, o) }),
        );
        b.dataset.answer = o.key;
        b.setAttribute("aria-pressed", String(answers[q.key] === o.key));
        return b;
      }),
    ),
    el("div", { className: "row" }, back(), skip()),
  ];
}

function review() {
  const plan = planFor(answers);
  const ok = el("input", { type: "checkbox", id: "accept" });
  const start = el("button", {
    type: "button",
    id: "start",
    className: "go",
    disabled: true,
    textContent: "Start Auto in practice",
    onclick: begin,
  });
  ok.addEventListener("change", () => (start.disabled = !ok.checked));
  return [
    el("h1", { textContent: "Your set-up is ready" }),
    el(
      "ul",
      { className: "plan" },
      ...describe(plan).map((t) => el("li", { textContent: t })),
    ),
    ...(plan.real
      ? [
          el("p", {
            textContent: `Real SOL stays off for now. If you switch it on later, your limits start at ${plan.live.perTrade} SOL a trade and ${plan.live.dailyLoss} SOL lost a day, and you approve every trade in your own wallet.`,
          }),
        ]
      : []),
    el(
      "section",
      { className: "risk" },
      el("h2", { textContent: "Read this before you start" }),
      el(
        "ul",
        {},
        ...[
          "Most memecoins go to zero. With real money you can lose all of it.",
          "Auto is not proven to make money: 16 of 57 practice trades in our December 23 simulator tests did.",
          "Good practice results don't mean real trades will do well.",
          "Stops can fail. A coin can crash faster than any sell goes through.",
          "This is software, not financial advice, and nobody manages your money for you.",
        ].map((t) => el("li", { textContent: t })),
      ),
      el(
        "label",
        { className: "accept" },
        ok,
        " I am 18 or older, I understand these risks, and my choices are my own.",
      ),
    ),
    start,
    el("p", {
      className: "fine",
      textContent:
        "Keep the next page open and on screen. Auto stops buying and selling when you close it, switch away or lock your phone.",
    }),
    back(),
  ];
}

const say = (text) => {
  problem.textContent = text;
  problem.hidden = false;
  problem.scrollIntoView({ block: "nearest" });
};

// Two open terminals would write over each other's settings.
async function terminalOpen() {
  const q = await navigator.locks?.query?.().catch(() => null);
  return !!q?.held?.some((l) => l.name === "pwe.terminal");
}

async function begin() {
  if (await terminalOpen())
    return say(
      "PWE Terminal is already open in another tab. Close that tab, then press Start again.",
    );
  try {
    apply(answers, localStorage);
  } catch {
    return say(
      "This browser doesn't let the page save your set-up. Open the link in Chrome, Safari or Edge, not in a private window.",
    );
  }
  location.href = sim ? "./?sim=1" : "./";
}

function paint() {
  box.replaceChildren(
    ...(step < 0
      ? welcome()
      : step < QUESTIONS.length
        ? question(QUESTIONS[step])
        : review()),
  );
}
paint();
