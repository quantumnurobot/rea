// ⏱ The demo and free-trial landing pages (demo.html, trial.html): show
// whether a demo or trial is running in this browser and how long is left.
// The desk starts the timer itself. A trial page only counts a trial: a
// 4-hour demo running here is replaced when the trial starts.

import { initDwell } from "./dwell.js?v=c6790072";
import { keepRef } from "./ref.js?v=c6790072";
import { canExtend, clock, isTrial, left, read } from "./democore.js?v=c6790072";

const rec = read();
const state = document.getElementById("demo-state");
const go = document.getElementById("demo-start");
const trialPage = /[?&]trial=/.test(go.getAttribute("href") || "");
const word = isTrial(rec) ? "free trial" : "demo";
if (rec && (!trialPage || isTrial(rec))) {
  const ms = left(rec);
  if (ms) {
    state.textContent = `Your ${word} is running: ${clock(ms)} left${canExtend(rec) ? ". You can still extend it to 1 day inside the terminal." : "."}`;
    go.textContent = `Go back to my ${word}`;
  } else {
    state.textContent = `Your ${word} in this browser has ended.`;
    go.textContent = "Sign up to keep going";
    go.href = "join.html";
  }
}
keepRef();
initDwell(document);
