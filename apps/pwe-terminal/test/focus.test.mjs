import test from "node:test";
import assert from "node:assert/strict";
import {
  LOOK_MIN_MS,
  LOOK_MS,
  crashed,
  focusText,
  stayOn,
} from "../js/focus.js";

const base = { on: true, pool: "A", pick: "", since: 0, now: LOOK_MS + 1 };

test("a coin you picked stays, however long ago", () => {
  const s = stayOn({ ...base, pick: "A", now: 1e12 });
  assert.equal(s.why, "pick");
  assert.equal(s.until, Infinity);
});

test("a rug alarm lets go of a coin; one you just opened stays 30 seconds", () => {
  const mine = { ...base, pick: "A", rugged: true };
  assert.equal(stayOn({ ...mine, now: 1 }).until, LOOK_MIN_MS);
  assert.equal(stayOn({ ...mine, now: LOOK_MIN_MS }).why, "");
  assert.equal(stayOn({ ...mine, now: 1, closed: true }).why, "");
  assert.equal(stayOn({ ...base, now: 1, rugged: true }).why, "");
});

test("a pick of another coin doesn't hold this one", () => {
  assert.equal(stayOn({ ...base, pick: "B" }).why, "");
});

test("a coin Auto bought stays until the trade closes", () => {
  assert.equal(stayOn({ ...base, held: true, now: 1e12 }).why, "held");
  assert.equal(stayOn({ ...base, held: false, now: 1e12 }).why, "");
});

test("a coin that isn't bought gets a full look first", () => {
  const s = stayOn({ ...base, since: 1000, now: 2000 });
  assert.deepEqual(s, { why: "look", until: 1000 + LOOK_MS });
  assert.equal(stayOn({ ...base, since: 1000, now: 1000 + LOOK_MS }).why, "");
});

test("Next coin lets go, and the switch turns it all off", () => {
  assert.equal(stayOn({ ...base, pick: "A", freed: "A" }).why, "");
  assert.equal(stayOn({ ...base, held: true, freed: "A" }).why, "");
  assert.equal(stayOn({ ...base, pick: "A", on: false }).why, "");
  assert.equal(stayOn({ ...base, pool: "", pick: "" }).why, "");
});

test("the Auto bar says why it stays", () => {
  assert.match(focusText("pick", "CAT"), /staying on CAT.*you picked it/);
  assert.match(focusText("held", "CAT"), /until its trade closes/);
  assert.equal(focusText("look", "CAT"), "");
});

test("the chart holds 30 seconds at least and a minute at most", () => {
  assert.equal(LOOK_MIN_MS, 30_000);
  assert.equal(LOOK_MS, 60_000);
});

test("a look ends at 30 seconds on a coin Auto can't buy", () => {
  const until = (x) => stayOn({ ...base, since: 1000, now: 2000, ...x }).until;
  assert.equal(until({ no: true }), 1000 + LOOK_MIN_MS);
  // Your own pick and an open trade still keep the chart.
  assert.equal(stayOn({ ...base, pick: "A", no: true }).why, "pick");
  assert.equal(stayOn({ ...base, held: true, no: true }).why, "held");
});

test("after its trade closes a coin keeps the chart 30 to 60 seconds", () => {
  const shut = { ...base, closed: true, since: 1000, now: 2000 };
  assert.deepEqual(stayOn(shut), { why: "closed", until: 1000 + LOOK_MS });
  assert.equal(stayOn({ ...shut, no: true }).until, 1000 + LOOK_MIN_MS);
  assert.equal(stayOn({ ...shut, now: 1000 + LOOK_MS }).why, "");
});

test("after a close, a rug alarm or Next coin still lets go at once", () => {
  const shut = { ...base, closed: true, since: 1000, now: 2000 };
  assert.equal(stayOn({ ...shut, rugged: true }).why, "");
  assert.equal(stayOn({ ...shut, freed: "A" }).why, "");
  assert.equal(stayOn({ ...shut, on: false }).why, "");
});

test("the Auto bar counts down after a close", () => {
  assert.match(focusText("closed", "CAT", 42), /staying on CAT.*42 s.*closed/);
});

test("the EMA waves plan keeps its coin through wave 2, until Next coin", () => {
  const wave = { ...base, wave: true, now: 1e12 };
  assert.equal(stayOn(wave).why, "wave");
  assert.equal(stayOn({ ...wave, on: false }).why, "wave", "One coin off too");
  assert.equal(stayOn({ ...wave, freed: "A" }).why, "");
  assert.match(focusText("wave", "DOG"), /wave 3/);
});

test("a coin that crashed doesn't keep the chart, not even your pick", () => {
  const dead = { ...base, pick: "A", dead: true };
  assert.equal(stayOn({ ...dead, now: 1 }).until, LOOK_MIN_MS);
  assert.equal(stayOn({ ...dead, now: LOOK_MIN_MS }).why, "");
  // An open trade still does: it can only be sold there.
  assert.equal(stayOn({ ...dead, held: true, now: 1e12 }).why, "held");
});

test("your pick gives way to Auto's open trade once its own has closed", () => {
  const mine = { ...base, pick: "A", now: 1 };
  const until = LOOK_MIN_MS;
  assert.deepEqual(stayOn({ ...mine, closed: true, active: true }), {
    why: "closed",
    until,
  });
  assert.equal(
    stayOn({ ...mine, closed: true, active: true, now: until }).why,
    "",
  );
  assert.equal(stayOn({ ...mine, closed: true }).why, "pick");
  assert.equal(stayOn({ ...mine, active: true }).why, "pick", "not traded yet");
});

test("a coin Auto only looks at gives way to an open trade after 30 s", () => {
  assert.equal(stayOn({ ...base, now: 1, active: true }).until, LOOK_MIN_MS);
});

test("a crash is 90% under the highest price on the chart", () => {
  const rows = (last) =>
    [50, 100, last].map((close) => ({ high: close, close }));
  assert.equal(crashed(rows(10)), true);
  assert.equal(crashed(rows(11)), false);
  assert.equal(crashed([]), false);
});
