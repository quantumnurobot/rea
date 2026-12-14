import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GREEN,
  RED,
  momentumSeries,
  shadeLevel,
  shadeColors,
} from "../js/shades.js";

const row = (c, prev) => ({
  open: prev,
  close: c,
  high: Math.max(c, prev) * 1.001,
  low: Math.min(c, prev) * 0.999,
});
const path = (closes) => closes.map((c, i) => row(c, i ? closes[i - 1] : c));

test("7 shades each way, white first", () => {
  assert.equal(GREEN.length, 7);
  assert.equal(RED.length, 7);
  assert.match(GREEN[0], /^#f/);
  assert.match(RED[0], /^#f/);
});

test("shade level follows candle direction and strength", () => {
  assert.equal(shadeLevel(true, 0), 0);
  assert.equal(shadeLevel(true, 1), 6);
  assert.equal(shadeLevel(false, -1), 6);
  assert.equal(shadeLevel(true, -0.8), 0);
  assert.equal(shadeLevel(false, 0.8), 0);
  assert.equal(shadeLevel(true, 0.5), 3);
});

test("a steady rise deepens to full green, a flat stretch stays pale", () => {
  const up = path(Array.from({ length: 20 }, (_, i) => 100 + i * 2));
  const m = momentumSeries(up);
  assert.ok(m[19] > 0.9);
  const sh = shadeColors(up);
  assert.equal(sh[19].color, GREEN[6]);
  assert.ok(sh[1].level < sh[19].level);
  const flat = path(Array.from({ length: 20 }, (_, i) => 100 + (i % 2)));
  assert.ok(
    shadeColors(flat)
      .slice(10)
      .every((s) => s.level <= 1),
  );
});

test("a fall uses red shades", () => {
  const dn = path(Array.from({ length: 20 }, (_, i) => 200 - i * 2));
  assert.equal(shadeColors(dn)[19].color, RED[6]);
});
