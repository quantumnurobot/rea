// ⏱ The run clock of the 🧪 practices: rounds of 15, 30 or 60 minutes, once or
// in a loop. A run is a plain object, so it can be saved and picked up after a
// reload. Pure functions of (run, now); now in milliseconds.

export const SPEEDS = [1, 10, 60];
const LATE_MS = 90_000; // a background tab ticks about once a minute

export const startRun = ({ minutes, loop, speed = 1, seed, now }) => ({
  minutes,
  loop,
  speed,
  seed,
  round: 1,
  startedAt: now,
});

export function clock(run, now) {
  const total = run.minutes * 60;
  const elapsed = Math.min(
    total,
    Math.max(0, ((now - run.startedAt) / 1000) * run.speed),
  );
  return { total, elapsed, left: total - elapsed, done: elapsed >= total };
}
export const endsAt = (run) =>
  run.startedAt + (run.minutes * 60_000) / run.speed;

// A new speed keeps the time already run.
export function setSpeed(run, speed, now) {
  const { elapsed } = clock(run, now);
  return { ...run, speed, startedAt: now - (elapsed / speed) * 1000 };
}

// The round after this one, or null when the run ends here. The next seed
// follows from this one, so two open tabs agree on it. Rounds that would have
// passed while the page was closed are not made up: the next one starts now.
export function nextRound(run, now) {
  if (!run.loop) return null;
  const end = endsAt(run);
  return {
    ...run,
    round: run.round + 1,
    seed: (Math.imul(run.seed, 1664525) + 1013904223) >>> 0,
    startedAt: now - end > LATE_MS ? now : end,
  };
}
