import { test } from "node:test";
import assert from "node:assert/strict";
import { isFreezeKey, frozenFor, frozenText } from "../js/freeze.js";

test("Shift+F is the freeze key, plain F and browser shortcuts are not", () => {
  assert.equal(isFreezeKey({ key: "F", shiftKey: true }), true);
  assert.equal(isFreezeKey({ key: "f", shiftKey: true }), true); // Caps Lock
  assert.equal(isFreezeKey({ key: "f", shiftKey: false }), false);
  assert.equal(isFreezeKey({ key: "F", shiftKey: true, ctrlKey: true }), false);
  assert.equal(isFreezeKey({ key: "F", shiftKey: true, metaKey: true }), false);
  assert.equal(isFreezeKey({ key: "F", shiftKey: true, altKey: true }), false);
});

test("the key doesn't flip back and forth while held down", () => {
  assert.equal(isFreezeKey({ key: "F", shiftKey: true, repeat: true }), false);
});

test("the frozen time counts up in minutes and seconds", () => {
  assert.equal(frozenFor(0), "0:00");
  assert.equal(frozenFor(65_400), "1:05");
  assert.equal(frozenFor(3_725_000), "62:05");
});

test("open trades are named as still guarded", () => {
  assert.match(frozenText({ auto: true, open: 0 }), /no new buys/);
  assert.doesNotMatch(frozenText({ auto: true, open: 0 }), /open trade/);
  assert.match(
    frozenText({ auto: true, open: 1 }),
    /1 open trade keeps its exits and rug alarm/,
  );
  assert.match(
    frozenText({ auto: true, open: 3 }),
    /3 open trades keep their exits and rug alarm/,
  );
});

test("with Auto off only the lists are held", () => {
  assert.match(frozenText({ auto: false, open: 0 }), /Auto is off/);
});
