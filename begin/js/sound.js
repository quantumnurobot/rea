// Short synthesized sound cues (no audio files). Buys rise, sells fall,
// profits chime, losses thud softly, signals ping. The on/off switch is remembered.

let ctx = null;

// The one switch for all sound: tones, chimes, spoken call-outs, the podcast
// and the music. Off unless the person turned it on (Eugenius, 2026-12-22);
// "pwe.sound" replaces the old "pwe.muted", which defaulted to on.
const KEY = "pwe.sound";
const readMuted = () => {
  try {
    return localStorage.getItem(KEY) !== "on";
  } catch {
    return true;
  }
};
let muted = readMuted();
const listeners = new Set();

export const isMuted = () => muted;
// Calls fn(muted) whenever the switch changes, here or in another tab.
export function onMuteChange(fn) {
  listeners.add(fn);
}
// Cuts whatever is playing right now, not just the next sound.
function silence() {
  globalThis.speechSynthesis?.cancel();
  ctx?.close().catch(() => {});
  ctx = null;
}
function apply(m) {
  muted = m;
  if (m) silence();
  for (const fn of listeners) fn(m);
}
export function setMuted(m) {
  try {
    localStorage.setItem(KEY, m ? "off" : "on");
  } catch {
    /* ignore */
  }
  apply(m);
}
// Other open tabs (and the split view's two panes) follow the switch.
globalThis.addEventListener?.("storage", (e) => {
  if ((e.key === KEY || e.key === null) && readMuted() !== muted)
    apply(readMuted());
});

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// notes: [[frequency Hz, start s, length s]]
function play(notes, { type = "sine", gain = 0.12 } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + 0.01;
  for (const [f, start, len] of notes) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0 + start);
    g.gain.setValueAtTime(0, t0 + start);
    g.gain.linearRampToValueAtTime(gain, t0 + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
    osc.connect(g).connect(ac.destination);
    osc.start(t0 + start);
    osc.stop(t0 + start + len + 0.05);
  }
}

// A bell: each note rings with a few overtones and a long fade.
function bell(notes, gain = 0.09) {
  const parts = [];
  for (const [f, start, len] of notes) {
    parts.push([f, start, len], [f * 2.76, start, len * 0.5]);
    parts.push([f * 5.4, start, len * 0.25]);
  }
  play(parts, { type: "sine", gain });
}

export const sounds = {
  // 🔔 Firing chime: a trade just opened (bright, rising bells).
  fire: () =>
    bell(
      [
        [783.99, 0, 0.9],
        [1046.5, 0.12, 0.9],
        [1318.5, 0.24, 1.2],
      ],
      0.08,
    ),
  // 🔕 Closing chime: a trade just closed (two falling bells).
  close: () =>
    bell(
      [
        [1174.66, 0, 0.8],
        [880, 0.18, 1.1],
      ],
      0.07,
    ),
  // 🎯 Several coins qualify at once: a quick triple ping.
  queue: () =>
    play(
      [
        [1318.5, 0, 0.1],
        [1318.5, 0.13, 0.1],
        [1760, 0.26, 0.25],
      ],
      { type: "sine", gain: 0.07 },
    ),
  buy: () =>
    play(
      [
        [523.25, 0, 0.14],
        [783.99, 0.09, 0.22],
      ],
      { type: "sine" },
    ),
  sell: () =>
    play(
      [
        [659.25, 0, 0.14],
        [440, 0.1, 0.24],
      ],
      { type: "triangle" },
    ),
  profit: () =>
    play(
      [
        [523.25, 0, 0.12],
        [659.25, 0.08, 0.12],
        [783.99, 0.16, 0.12],
        [1046.5, 0.24, 0.35],
      ],
      { type: "sine", gain: 0.1 },
    ),
  loss: () =>
    play(
      [
        [220, 0, 0.3],
        [174.61, 0.12, 0.35],
      ],
      { type: "triangle", gain: 0.1 },
    ),
  // A bigger cheer for a winning sell: rising arpeggio and a sparkle.
  win: () =>
    play(
      [
        [523.25, 0, 0.1],
        [659.25, 0.07, 0.1],
        [783.99, 0.14, 0.1],
        [1046.5, 0.21, 0.18],
        [1318.5, 0.32, 0.12],
        [1567.98, 0.4, 0.12],
        [2093, 0.48, 0.4],
      ],
      { type: "sine", gain: 0.1 },
    ),
  session: () =>
    play(
      [
        [880, 0, 0.18],
        [1174.66, 0.16, 0.3],
      ],
      { type: "sine", gain: 0.08 },
    ),
  signal: () =>
    play(
      [
        [880, 0, 0.12],
        [1318.5, 0.1, 0.25],
      ],
      { type: "sine", gain: 0.08 },
    ),
  review: () =>
    play(
      [
        [392, 0, 0.18],
        [392, 0.22, 0.18],
      ],
      { type: "sine", gain: 0.07 },
    ),
};
