// Spoken call-outs with the browser's own speech (nothing is sent anywhere).
// Off when muted. Remembered in localStorage ("pwe.voice").
import { isMuted } from "./sound.js";

let on = (() => {
  try {
    return localStorage.getItem("pwe.voice") !== "0";
  } catch {
    return true;
  }
})();
export const voiceOn = () => on;
export const voiceAvailable = () => "speechSynthesis" in window;
export function setVoice(v) {
  on = v;
  try {
    localStorage.setItem("pwe.voice", v ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (!v && voiceAvailable()) speechSynthesis.cancel();
}

// Turns a notice into something short to say: no emoji, no tiny prices.
export function spoken(text) {
  return String(text)
    .replace(/\p{Extended_Pictographic}|️|‍/gu, "")
    .replace(/\S*[₀-₉]\S*/g, "") // prices like $0.0₄2337
    .replace(/\(\s*\)/g, "")
    .replace(/\+\$/g, "plus $")
    .replace(/[−-]\$/g, "minus $")
    .replace(/\+(\d)/g, "plus $1")
    .replace(/[−]/g, "minus ")
    .replace(/·/g, ",")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.:])/g, "$1")
    .trim()
    .replace(/\s+(at|for|on|to)$/i, "");
}

let last = "";
let lastAt = 0;
export function say(text) {
  if (!on || isMuted() || !voiceAvailable()) return;
  const t = spoken(text);
  if (!t) return;
  // Skip a repeat within a few seconds, and keep the queue short.
  if (t === last && Date.now() - lastAt < 5000) return;
  last = t;
  lastAt = Date.now();
  if (speechSynthesis.pending) speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.rate = 1.05;
  u.pitch = 1.05;
  u.volume = 0.9;
  speechSynthesis.speak(u);
}
