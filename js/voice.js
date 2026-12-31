// Spoken call-outs with the browser's own speech (nothing is sent anywhere).
// Off when muted. Remembered in localStorage ("pwe.voice").
import { isMuted } from "./sound.js?v=289f7384";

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

// 🗣 How much is announced (Eugenius, 2026-12-29: "keep it at minimum announce
// because you have been repeating the same"). "min" (default) says only the
// important moments, once each; "all" says every notice, as before.
export const announceAll = () => {
  try {
    return localStorage.getItem("pwe.announce") === "all";
  } catch {
    return false;
  }
};
export function setAnnounceAll(v) {
  try {
    localStorage.setItem("pwe.announce", v ? "all" : "min");
  } catch {
    /* ignore */
  }
  if (!v && voiceAvailable()) speechSynthesis.cancel();
}
const TRADE = ["buy", "sell", "profit", "loss"];
const isRug = (m) => /RUG-WATCH/i.test(m);
const asksToSell = (m) => /Sell\? Your call/.test(m);
// Signals share the "sell" sound with real sales, but nothing was traded.
const isSignal = (m) => /\b(call|flash) on /.test(m);
// Part sales at the targets are left to the screen; the final sale is said.
const isPartSale = (m) => /\bsold 1\/\d+ of /i.test(m);
// A buy, a sale or close, a rug alarm, a sell question, or real money.
export const isImportant = (message, { sound, real } = {}) =>
  !!real ||
  (TRADE.includes(sound) && !isSignal(message) && !isPartSale(message)) ||
  isRug(message) ||
  asksToSell(message);
// The short spoken form: what happened, without the explanation.
export function brief(message) {
  const m = String(message).replace(/\s*\([^()]*\)/g, "");
  const first = (t) => t.split(/\. | · /)[0];
  if (asksToSell(m)) return `${first(m)}. Sell?`;
  // The last "sold" names the coin; one before it is the reason.
  const sold = m.match(/^.*\b(sold (?!100%)\S.*)$/i)?.[1];
  const text = first(sold ? `S${sold.slice(1)}` : m);
  return isRug(m) ? `Rug alarm. ${text}` : text;
}
// True the first time a line comes up, in any open tab. Changing numbers
// (price, percent) don't make it a new line. A coin can be bought and sold
// again soon, so trades are only held back for a few seconds.
const SAID = "pwe.said";
const sameLine = (text) =>
  text.replace(/(^|[^\p{L}\d])[+−-]?\$?\d[\d.,]*%?/gu, "$1#");
function firstTime(key, ms) {
  const now = Date.now();
  try {
    const seen = JSON.parse(localStorage.getItem(SAID) || "{}");
    if (now < seen[key]) return false;
    for (const k in seen) if (now >= seen[k]) delete seen[k];
    seen[key] = now + ms;
    localStorage.setItem(SAID, JSON.stringify(seen));
  } catch {
    /* no storage: say it */
  }
  return true;
}
// Speaks a notice if the announcement level lets it through.
export function callOut(message, how = {}) {
  if (announceAll()) return say(message);
  if (!on || isMuted() || !isImportant(message, how)) return;
  const text = brief(message);
  const trade = TRADE.includes(how.sound);
  if (firstTime(sameLine(text), trade ? 20_000 : 600_000))
    say(text, isRug(message));
}
// 🚫 A warning about a coin (Eugenius, 2026-12-29: "a notification via audio
// when you find a fake or a trade that is not conducive to continue"), said
// once per coin a day. While sound is off nothing is used up.
const warned = new Set();
export function warnOnce(key, text) {
  if (!on || isMuted() || !voiceAvailable() || warned.has(key)) return false;
  warned.add(key);
  if (!firstTime(key, 86_400_000)) return false;
  say(text);
  return true;
}

let last = "";
let lastAt = 0;
let urgentNow = null; // a rug alarm being spoken: nothing cuts it off
export function say(text, urgent = false) {
  if (!on || isMuted() || !voiceAvailable()) return;
  const t = spoken(text);
  if (!t) return;
  // Skip a repeat within a few seconds, and keep the queue short.
  if (t === last && Date.now() - lastAt < 5000) return;
  last = t;
  lastAt = Date.now();
  // The few important lines wait their turn; with everything on, the newest wins.
  if (urgent || (announceAll() && speechSynthesis.pending && !urgentNow))
    speechSynthesis.cancel();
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
  if (urgent) {
    urgentNow = u;
    u.onend = u.onerror = () => {
      if (urgentNow === u) urgentNow = null;
    };
  }
  speechSynthesis.speak(u);
}

// Says a sample line now, even if the same text was spoken a moment ago.
export function sample() {
  last = "";
  say("Pullback buy signal on Neon Taco. Practice wallet only.");
}
