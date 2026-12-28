import test from "node:test";
import assert from "node:assert/strict";
import {
  LOOK_MAX_MS,
  LOOK_MIN_MS,
  LOOK_MS,
  focusText,
  stayOn,
} from "../js/focus.js";

const base = { on: true, pool: "A", pick: "", since: 0, now: LOOK_MS + 1 };

test("a coin you picked stays, however long ago", () => {
  const s = stayOn({ ...base, pick: "A", now: 1e12 });
  assert.equal(s.why, "pick");
  assert.equal(s.until, Infinity);
});

test("your pick stays even after a rug alarm; one Auto found does not", () => {
  assert.equal(stayOn({ ...base, pick: "A", rugged: true }).why, "pick");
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

test("a look ends early on a coin Auto can't buy, and waits for candles", () => {
  const until = (x) => stayOn({ ...base, since: 1000, now: 2000, ...x }).until;
  assert.equal(until({ no: true }), 1000 + LOOK_MIN_MS);
  assert.equal(until({ loading: true, no: true }), 1000 + LOOK_MAX_MS);
  // Your own pick and an open trade still keep the chart.
  assert.equal(stayOn({ ...base, pick: "A", no: true }).why, "pick");
  assert.equal(stayOn({ ...base, held: true, no: true }).why, "held");
});

test("the EMA waves plan keeps its coin through wave 2, until Next coin", () => {
  const wave = { ...base, wave: true, now: 1e12 };
  assert.equal(stayOn(wave).why, "wave");
  assert.equal(stayOn({ ...wave, on: false }).why, "wave", "One coin off too");
  assert.equal(stayOn({ ...wave, freed: "A" }).why, "");
  assert.match(focusText("wave", "DOG"), /wave 3/);
});
