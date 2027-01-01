import { test } from "node:test";
import assert from "node:assert/strict";
import { beginWait, offerWait, whyLine } from "../js/whynot.js";

test("Auto off says so first", () => {
  assert.equal(
    whyLine({ stuck: true, text: "Freeze is on" }, false).tone,
    "off",
  );
});

test("a stuck reason reads as not buying", () => {
  const w = whyLine({ stuck: true, text: "Freeze is on" }, true);
  assert.equal(w.tone, "stuck");
  assert.equal(w.text, "⛔ Not buying: Freeze is on");
});

test("nothing in the way says what Auto waits for", () => {
  const w = whyLine({ text: "waiting for a coin" }, true);
  assert.equal(w.tone, "wait");
  assert.ok(w.text.includes("waiting for a coin"));
  assert.ok(whyLine({}, true).text.includes("passes the checks"));
});

test("Begin names the age, the feed and the last skip", () => {
  const t = beginWait({
    maxMin: 2,
    sol: true,
    feedOn: false,
    lastSkip: "X: liquidity $900",
  });
  assert.ok(t.includes("under 2 minutes old"));
  assert.ok(t.includes("feed is off"));
  assert.ok(t.endsWith("Last skip: X: liquidity $900"));
  assert.ok(
    beginWait({
      maxMin: 2,
      sol: true,
      feedOn: true,
      feedState: "retrying",
    }).includes("reconnecting"),
  );
  assert.ok(
    !beginWait({
      maxMin: 2,
      sol: true,
      feedOn: true,
      feedState: "live",
    }).includes("feed"),
  );
  assert.ok(
    !beginWait({ maxMin: 2, sol: false, feedOn: false }).includes("feed"),
  );
});

test("Real prices mode says Begin is off", () => {
  assert.ok(offerWait("").includes("Begin is off"));
  assert.ok(offerWait("ABC bought").endsWith("Last: ABC bought"));
});
