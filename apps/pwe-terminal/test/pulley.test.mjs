import { test } from "node:test";
import assert from "node:assert/strict";
import { bucketTarget, pullState, PULL_LABEL } from "../js/pulley.js";

test("bucket rises with buying momentum and drops with selling", () => {
  assert.equal(bucketTarget(0), 0.5);
  assert.ok(bucketTarget(1) > 0.9);
  assert.ok(bucketTarget(-1) < 0.1);
  assert.equal(bucketTarget(NaN), 0.5);
});

test("figure pulls, lets go or holds by the bucket's speed", () => {
  assert.equal(pullState(0.1), "pull");
  assert.equal(pullState(-0.1), "release");
  assert.equal(pullState(0), "hold");
  assert.match(PULL_LABEL.release, /Letting go/);
});
