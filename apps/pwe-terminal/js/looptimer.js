// ⏱ The run timer shared by the practices: rounds of 15, 30 or 60 minutes that
// start again by themselves until stopped. No screen code and no timers of its
// own: call tick() about once a second and it reports every second that passed,
// also after a slow, hidden tab. toJSON() is what to save; pass it back to the
// constructor to go on where the round was.
//
//   const timer = new LoopTimer(saved);
//   timer.start();
//   setInterval(() => timer.tick({ second, end, begin }), 1000);
//
// second(elapsed, round): one second passed, 1 to timer.lengthS
// end(round): the round's last second is done; begin(round): the next one starts
export const LENGTHS_MIN = [15, 30, 60];

export const clock = (s) =>
  `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, "0")}`;

export class LoopTimer {
  #at = 0; // clock time of the round's second 0
  #now;
  constructor(saved = null, now = Date.now) {
    this.#now = now;
    this.minutes = LENGTHS_MIN.includes(saved?.minutes)
      ? saved.minutes
      : LENGTHS_MIN[0];
    this.round = Math.max(1, Math.floor(Number(saved?.round)) || 1);
    this.elapsed = Math.min(
      this.lengthS,
      Math.max(0, Math.floor(Number(saved?.elapsed)) || 0),
    );
    this.on = false;
    if (saved?.on === true) this.start();
  }
  get lengthS() {
    return this.minutes * 60;
  }
  get left() {
    return Math.max(0, this.lengthS - this.elapsed);
  }
  start() {
    this.on = true;
    this.#at = this.#now() - this.elapsed * 1000;
  }
  stop() {
    this.on = false;
  }
  // The round goes on with the new length; one already past it ends next tick.
  setMinutes(m) {
    if (LENGTHS_MIN.includes(m)) this.minutes = m;
  }
  tick({ second, end, begin } = {}) {
    if (!this.on) return;
    let late = Math.floor((this.#now() - this.#at) / 1000) - this.elapsed;
    // After a long sleep: finish this round, then start the next one now
    // instead of racing through all the missed ones.
    const slept = late > this.left + this.lengthS;
    for (;;) {
      while (late > 0 && this.elapsed < this.lengthS) {
        this.elapsed++;
        late--;
        second?.(this.elapsed, this.round);
      }
      if (this.elapsed < this.lengthS) return;
      end?.(this.round);
      this.round++;
      this.elapsed = 0;
      if (slept) late = 0;
      this.#at = this.#now() - Math.max(0, late) * 1000;
      begin?.(this.round);
      if (!this.on) return;
    }
  }
  toJSON() {
    return {
      on: this.on,
      minutes: this.minutes,
      round: this.round,
      elapsed: this.elapsed,
    };
  }
}
