// 🌱 The starter set-up inside the terminal: a plain screen over the page with
// what Auto is doing, today's result, the daily stop and one Stop button.
// onboard.js holds the rules; start.html asks the questions.

import * as ob from "./onboard.js?v=437513d5";

const $ = (id) => document.getElementById(id);
let x = null; // ctx from main.js
let saved = null;
let plan = null;
let state = "off"; // off | starting | ready
let doneSaid = "";
let awake = null; // keeps the screen on while Auto runs

try {
  saved = JSON.parse(localStorage.getItem("pwe.starter"));
  plan = ob.planFor(saved?.answers);
} catch {
  /* private mode */
}
export const book = plan
  ? {
      label: `🌱 Starter · $${ob.START_USD.toLocaleString("en-US")}`,
      usd: ob.START_USD,
      split: ob.START_USD / plan.tradeUsd,
    }
  : null;

const active = () => !!plan && x?.book() === ob.BOOK;
const use = () => ob.dayUse({ ...x.record(), now: Date.now() });

// Dollars an Auto buy may use now; null when the starter set-up isn't on.
export const roomUsd = () => (active() ? ob.room(plan, use()) : null);

export function init(ctx) {
  x = ctx;
  if (!plan) return;
  const panel = $("starter");
  $("starter-auto").addEventListener("click", () => {
    x.setAuto(!x.autoOn());
    tick();
  });
  $("starter-full").addEventListener("click", () => show(false));
  $("starter-open").addEventListener("click", () => show(true));
  $("starter-change").addEventListener("click", () => {
    x.setAuto(false);
    // The page still holds its "terminal is open" lock until it is gone.
    location.href = `start.html${x.isSim() ? "?sim=1" : ""}`;
  });
  $("starter-leave").addEventListener("click", () => {
    ob.leave(localStorage);
    location.reload();
  });
  $("starter-live").addEventListener("click", () => x.openLive());
  $("starter-real").hidden = !plan.real;
  $("starter-real-text").textContent = plan.real
    ? `Your limits start at ${plan.live.perTrade} SOL a trade and ${plan.live.dailyLoss} SOL lost a day. You need a computer with a Solana wallet such as Phantom. Use a new wallet with at most ${plan.live.walletMax} SOL, and approve each trade yourself.`
    : "";
  $("starter-plan").replaceChildren(
    ...ob.describe(plan).map((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      return li;
    }),
  );
  panel.classList.toggle("real", plan.real);
  show(active());
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => keepAwake());
  if (ob.takeGo(localStorage)) begin();
  tick();
}

// Waits for SOL's price, so $10 a trade really is $10, then starts Auto.
async function begin() {
  state = "starting";
  tick();
  while (active() && !(await x.prepare()))
    await new Promise((r) => setTimeout(r, 5000));
  state = "ready";
  if (active()) x.setAuto(true);
  tick();
}

function show(on) {
  $("starter").hidden = !on;
  // The terminal underneath is wider than a phone; without this a phone zooms
  // out to fit it.
  document.documentElement.classList.toggle("starter-on", on);
  $("starter-open").hidden = on || !active();
}

async function keepAwake() {
  const want = active() && x.autoOn() && !document.hidden;
  if (!want) {
    awake?.release?.().catch(() => {});
    awake = null;
  } else if (!awake || awake.released)
    awake = (await navigator.wakeLock?.request("screen").catch(() => null)) || {
      released: true,
    };
}

const usd = (v) =>
  `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function tick() {
  if (!active()) {
    if (!$("starter").hidden || !$("starter-open").hidden) show(false);
    return;
  }
  const u = use();
  const done = ob.doneToday(plan, u);
  const open = x.record().open;
  if (done && x.autoOn()) {
    x.setAuto(false);
    const day = new Date().toDateString();
    if (doneSaid !== day)
      x.notify(
        `🌱 Daily stop: ${usd(u.lost)} of your $${plan.dayUsd} is lost today, so Auto is off until tomorrow`,
        "review",
      );
    doneSaid = day;
  }
  const on = x.autoOn();
  keepAwake();
  $("starter-state").textContent =
    state === "starting"
      ? "Getting ready"
      : on
        ? "Auto is running"
        : "Auto is stopped";
  $("starter-state").classList.toggle("on", on);
  $("starter-doing").textContent =
    state === "starting"
      ? "Waiting for the price of SOL."
      : done
        ? "Your daily stop is reached. You can start again tomorrow."
        : !on
          ? open.length
            ? "No new trades. Open trades are still sold at their stop or target."
            : "Press Start when you are ready."
          : ob.room(plan, u) < ob.MIN_USD
            ? "Your daily limit is in open trades. Auto waits until one closes."
            : open.length >= plan.maxOpen
              ? "All trade slots are in use. Auto is watching the open trades."
              : `Checking ${x.symbol() || "coins"}. Some days no coin passes.`;
  $("starter-auto").textContent = on ? "Stop Auto" : "Start Auto";
  $("starter-auto").disabled = state === "starting" || (done && !on);
  $("starter-auto").classList.toggle("stop", on);
  $("starter-net").textContent = usd(u.net);
  $("starter-net").className = u.net < 0 ? "down" : u.net > 0 ? "up" : "";
  $("starter-lost").textContent = `${usd(u.lost)} of $${plan.dayUsd}`;
  $("starter-risk").textContent = usd(u.atRisk);
  const rows = [
    ...open.map((h) => `${h.symbol}: open, ${usd(h.costUsd)} in`),
    ...x
      .record()
      .closed.slice(0, 5)
      .map((t) =>
        Number.isFinite(t.pnlUsd)
          ? `${t.symbol}: sold${t.partial ? " a part" : ""}, ${t.pnlUsd < 0 ? "lost" : "made"} ${usd(Math.abs(t.pnlUsd))}`
          : `${t.symbol}: closed, result unknown`,
      ),
  ];
  const text = rows.join("\n") || "No trades yet.";
  if ($("starter-trades").dataset.text !== text) {
    $("starter-trades").dataset.text = text;
    $("starter-trades").replaceChildren(
      ...text.split("\n").map((t) => {
        const li = document.createElement("li");
        li.textContent = t;
        return li;
      }),
    );
  }
}
