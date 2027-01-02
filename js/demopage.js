// ⏱ The demo landing page (demo.html): shows whether a demo is running in
// this browser and how long is left. The terminal starts the timer itself.

import { initDwell } from "./dwell.js?v=fe97d538";
import { canExtend, clock, left, read } from "./democore.js?v=fe97d538";

const rec = read();
const state = document.getElementById("demo-state");
const go = document.getElementById("demo-start");
if (rec) {
  const ms = left(rec);
  if (ms) {
    state.textContent = `Your demo is running: ${clock(ms)} left${canExtend(rec) ? ". You can still extend it to 1 day inside the terminal." : "."}`;
    go.textContent = "Go back to my demo";
  } else {
    state.textContent = "Your demo in this browser has ended.";
    go.textContent = "Sign up to keep going";
    go.href = "start.html";
  }
}
initDwell(document);
