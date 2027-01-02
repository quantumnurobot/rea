// 🎵 Trading music (Eugenius, 2026-12-19: "add trading music in the
// background so it is entertaining"). Original music made in the browser with
// Web Audio: no recordings, no licensed tracks. A lo-fi / synthwave loop whose
// tempo and colour follow the terminal:
//   scan   – calm, sparse (Auto searching, no trade)
//   armed  – build-up, hats come in (a buy is close / just fired)
//   profit – upbeat drive (open practice trade in profit)
//   red    – darker, minor, filtered (open practice trade in the red)
// It ducks under the podcast voices. Nothing is sent anywhere.

export const MOODS = {
  scan: {
    bpm: 84,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
    hats: 0,
    kick: [0, 8],
    snare: [],
    cutoff: 900,
    bassOct: -24,
  },
  armed: {
    bpm: 100,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
    hats: 2,
    kick: [0, 6, 8],
    snare: [4, 12],
    cutoff: 1500,
    bassOct: -24,
  },
  profit: {
    bpm: 118,
    chords: [
      [48, 52, 55],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    hats: 1,
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    cutoff: 2600,
    bassOct: -24,
  },
  red: {
    bpm: 90,
    chords: [
      [57, 60, 63],
      [53, 56, 60],
      [50, 53, 57],
      [52, 55, 59],
    ],
    hats: 4,
    kick: [0, 10],
    snare: [8],
    cutoff: 650,
    bassOct: -24,
  },
};
export const VOLUMES = [0.15, 0.3, 0.5];

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Which mood fits what the terminal sees (pure, tested).
export function moodFor({
  inTrade = false,
  pnlPct = null,
  armed = false,
} = {}) {
  if (inTrade && Number.isFinite(pnlPct)) return pnlPct >= 0 ? "profit" : "red";
  if (armed) return "armed";
  return "scan";
}

export class Music {
  constructor() {
    this.ctx = null;
    this.mood = "scan";
    this.vol = VOLUMES[0];
    this.step = 0;
    this.next = 0;
    this.timer = null;
    this.ducked = false;
  }
  get playing() {
    return !!this.timer;
  }
  start() {
    if (this.timer) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    this.ctx.resume?.();
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.filter = c.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = MOODS[this.mood].cutoff;
    this.filter.connect(this.master);
    this.master.connect(c.destination);
    this.master.gain.linearRampToValueAtTime(this.level(), c.currentTime + 1.5);
    this.next = c.currentTime + 0.1;
    this.step = 0;
    this.timer = setInterval(() => this.schedule(), 25);
  }
  stop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    const c = this.ctx;
    const m = this.master;
    m.gain.cancelScheduledValues(c.currentTime);
    m.gain.setValueAtTime(m.gain.value, c.currentTime);
    m.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
    setTimeout(() => m.disconnect(), 800);
  }
  level() {
    return this.vol * (this.ducked ? 0.35 : 1);
  }
  setVolume(v) {
    this.vol = v;
    this.ramp();
  }
  duck(on) {
    if (on === this.ducked) return;
    this.ducked = on;
    this.ramp();
  }
  ramp() {
    if (!this.timer) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(this.level(), t + 0.4);
  }
  setMood(m) {
    if (!MOODS[m] || m === this.mood) return;
    this.mood = m;
    if (this.timer)
      this.filter.frequency.linearRampToValueAtTime(
        MOODS[m].cutoff,
        this.ctx.currentTime + 2,
      );
  }
  schedule() {
    const c = this.ctx;
    while (this.next < c.currentTime + 0.12) {
      this.play(this.step, this.next);
      const M = MOODS[this.mood];
      this.next += 60 / M.bpm / 4; // 16th notes
      this.step = (this.step + 1) % 64; // 4 bars
    }
  }
  play(step, t) {
    const M = MOODS[this.mood];
    const s16 = step % 16;
    const bar = Math.floor(step / 16);
    const chord = M.chords[bar % M.chords.length];
    if (s16 === 0) this.pad(chord, t, (60 / M.bpm) * 4);
    if (s16 % 4 === 0 || (this.mood === "profit" && s16 % 4 === 2))
      this.bass(
        chord[0] + M.bassOct + (s16 === 8 && this.mood !== "red" ? 7 : 0),
        t,
        60 / M.bpm / 2,
      );
    if (M.kick.includes(s16)) this.kick(t);
    if (M.snare.includes(s16)) this.snare(t);
    if (M.hats && s16 % M.hats === 0) this.hat(t, s16 % 4 === 2 ? 0.5 : 0.3);
    // A little arpeggio on top while in profit or armed.
    if ((this.mood === "profit" || this.mood === "armed") && s16 % 2 === 0)
      this.pluck(chord[(s16 / 2) % 3] + 12, t);
  }
  env(g, t, a, d, peak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  osc(type, f, t, dur, peak, a = 0.01, dest = this.filter) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = f;
    o.connect(g);
    g.connect(dest);
    this.env(g, t, a, dur, peak);
    o.start(t);
    o.stop(t + a + dur + 0.05);
    return o;
  }
  pad(chord, t, dur) {
    for (const n of chord) {
      this.osc("sawtooth", hz(n), t, dur * 0.9, 0.035, 0.4);
      this.osc("sawtooth", hz(n) * 1.004, t, dur * 0.9, 0.025, 0.4);
    }
  }
  bass(n, t, dur) {
    this.osc("triangle", hz(n), t, dur, 0.22);
  }
  pluck(n, t) {
    this.osc("square", hz(n), t, 0.12, 0.03);
  }
  kick(t) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    o.connect(g);
    g.connect(this.master);
    this.env(g, t, 0.003, 0.25, 0.6);
    o.start(t);
    o.stop(t + 0.3);
  }
  noise(t, dur, peak, type, freq) {
    const c = this.ctx;
    const len = Math.ceil(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    this.env(g, t, 0.002, dur, peak);
    src.start(t);
  }
  snare(t) {
    this.noise(t, 0.16, 0.18, "bandpass", 1800);
  }
  hat(t, peak) {
    this.noise(t, 0.04, 0.06 * peak * 2, "highpass", 7000);
  }
}
