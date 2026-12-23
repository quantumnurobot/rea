import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isFreezeKey,
  frozenFor,
  frozenText,
  holdState,
  readHidden,
} from "../js/freeze.js";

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

const cfg = { targetPct: 150 };
test("a held trade on screen says so, whatever the switch says now", () => {
  const h = holdState({
    trade: { hold: true, tpHit: 0 },
    strategy: "hummingbird",
    highHold: false,
    stopPct: 35,
    cfg,
  });
  assert.equal(h.on, true);
  assert.match(h.title, /HOLDING/);
  assert.match(h.text, /half at \+150%, stop at −35%/);
});

test("after the half is sold the text gives the new exit", () => {
  const h = holdState({ trade: { hold: true, tpHit: 1 }, stopPct: 35, cfg });
  assert.match(h.text, /Half is sold.*entry/);
});

test("the switch alone shows only with the High-Cap Dip strategy", () => {
  const q = { trade: null, highHold: true, cfg };
  assert.equal(holdState({ ...q, strategy: "highcap" }).on, false);
  assert.equal(holdState({ ...q, strategy: "hummingbird" }), null);
  assert.equal(holdState({ ...q, strategy: "highcap", highHold: false }), null);
});

test("a trade that isn't held never reads as held", () => {
  assert.equal(
    holdState({ trade: {}, strategy: "highcap", highHold: true, cfg }),
    null,
  );
});

test("banners show unless this browser saved them as hidden", () => {
  assert.deepEqual(readHidden(null), { freeze: false, hold: false });
  assert.deepEqual(readHidden("junk"), { freeze: false, hold: false });
  assert.deepEqual(readHidden({ hold: true }), { freeze: false, hold: true });
});
