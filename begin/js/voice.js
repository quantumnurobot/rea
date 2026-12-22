// Spoken call-outs with the browser's own speech (nothing is sent anywhere).
// Off when muted. Remembered in localStorage ("pwe.voice").
import { isMuted } from "./sound.js?v=begin1222";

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

// Picks the most natural-sounding voice the browser has. Microsoft Edge's
// "Online (Natural)" voices and Apple's "Premium/Enhanced" ones are neural and
// sound close to a person; Google's are next; the rest are older robotic ones.
export function voiceScore(v) {
  const n = String(v?.name || "");
  const lang = String(v?.lang || "");
  let s = 0;
  if (/natural|neural/i.test(n)) s += 100;
  if (/premium|enhanced|siri/i.test(n)) s += 70;
  if (/online/i.test(n)) s += 30;
  if (/^google/i.test(n)) s += 40;
  if (
    /espeak|compact|novelty|whisper|zarvox|bad news|bells|jester|trinoids|robot/i.test(
      n,
    )
  )
    s -= 80;
  if (/^en-US/i.test(lang)) s += 20;
  else if (/^en/i.test(lang)) s += 10;
  else s -= 50;
  return s;
}
export function rankVoices(list) {
  return [...(list || [])].sort((a, b) => voiceScore(b) - voiceScore(a));
}
const getVoices = () =>
  voiceAvailable() ? speechSynthesis.getVoices() || [] : [];
let chosen = (() => {
  try {
    return localStorage.getItem("pwe.voiceName") || "";
  } catch {
    return "";
  }
})();
export const voiceName = () => chosen;
export function setVoiceName(name) {
  chosen = name || "";
  try {
    localStorage.setItem("pwe.voiceName", chosen);
  } catch {
    /* ignore */
  }
}
// The voice to use: the one picked, else the best-ranked English voice.
export function pickVoice(list = getVoices()) {
  return (
    (chosen && list.find((v) => v.name === chosen)) ||
    rankVoices(list)[0] ||
    null
  );
}
export const voiceList = () => rankVoices(getVoices());
const natural = (v) => voiceScore(v) >= 100;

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
  const v = pickVoice();
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  }
  // Neural voices sound best at their own pace and pitch.
  u.rate = v && natural(v) ? 1 : 1.05;
  u.pitch = 1;
  u.volume = 0.9;
  speechSynthesis.speak(u);
}

// Says a sample line now, even if the same text was spoken a moment ago.
export function sample() {
  last = "";
  say("Pullback buy signal on Neon Taco. Practice wallet only.");
}
