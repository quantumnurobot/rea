// Short synthesized sound cues (no audio files). Buys rise, sells fall,
// profits chime, losses thud softly, signals ping. Muted state is remembered.

let ctx = null;
let muted = (() => {
  try {
    return localStorage.getItem("pwe.muted") === "1";
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try {
    localStorage.setItem("pwe.muted", m ? "1" : "0");
  } catch {
    /* ignore */
  }
}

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

export const sounds = {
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
