import test from "node:test";
import assert from "node:assert/strict";
import { LoopTimer, clock } from "../js/looptimer.js";

const setup = (saved) => {
  const c = { ms: 1e12 };
  const log = [];
  const timer = new LoopTimer(saved, () => c.ms);
  const go = (s) => {
    c.ms += s * 1000;
    timer.tick({
      second: (t, n) => log.push(["s", t, n]),
      end: (n) => log.push(["end", n]),
      begin: (n) => log.push(["begin", n]),
    });
  };
  return { timer, log, go };
};

test("reports every second, the end of a round and the next one", () => {
  const { timer, log, go } = setup();
  go(5);
  assert.deepEqual(log, [], "stopped until start()");
  timer.start();
  go(3);
  assert.deepEqual(log, [
    ["s", 1, 1],
    ["s", 2, 1],
    ["s", 3, 1],
  ]);
  go(899);
  assert.deepEqual(
    log.slice(-4),
    [
      ["s", 900, 1],
      ["end", 1],
      ["begin", 2],
      ["s", 1, 2],
      ["s", 2, 2],
    ].slice(-4),
  );
  assert.equal(log.filter((e) => e[0] === "s").length, 902);
  assert.equal(timer.left, 898);
});

test("stop holds the round and start goes on from there", () => {
  const { timer, go } = setup();
  timer.start();
  go(100);
  timer.stop();
  go(500);
  timer.start();
  go(1);
  assert.equal(timer.elapsed, 101);
});

test("a saved timer goes on where it was, without the time away", () => {
  const { timer, go } = setup({ on: true, minutes: 30, round: 4, elapsed: 50 });
  go(2);
  assert.deepEqual(JSON.parse(JSON.stringify(timer)), {
    on: true,
    minutes: 30,
    round: 4,
    elapsed: 52,
  });
  const bad = setup({ minutes: 7, round: "x", elapsed: -3 }).timer;
  assert.deepEqual([bad.minutes, bad.round, bad.elapsed], [15, 1, 0]);
});

test("another length keeps the round, or ends one already past it", () => {
  const { timer, log, go } = setup({ on: true, minutes: 60, elapsed: 1000 });
  timer.setMinutes(30);
  go(1);
  assert.deepEqual(log, [["s", 1001, 1]]);
  timer.setMinutes(15);
  go(1);
  assert.deepEqual(log.slice(1, 3), [
    ["end", 1],
    ["begin", 2],
  ]);
  assert.equal(timer.round, 2);
});

test("a long sleep ends one round, not dozens", () => {
  const { timer, go } = setup();
  timer.start();
  go(8 * 3600);
  assert.equal(timer.round, 2);
  assert.equal(timer.elapsed, 0);
});

test("clock", () => {
  assert.equal(clock(900), "15:00");
  assert.equal(clock(59), "0:59");
  assert.equal(clock(3600), "60:00");
});
