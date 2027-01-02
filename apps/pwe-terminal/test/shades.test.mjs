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

test("whiteThenRed: a pale candle, then a red one", async () => {
  const { whiteThenRed } = await import("../js/shades.js");
  const c = (o, cl) => ({
    open: o,
    high: Math.max(o, cl),
    low: Math.min(o, cl),
    close: cl,
  });
  const up = [];
  let px = 100;
  for (let i = 0; i < 12; i++) up.push(c(px, (px += 2)));
  // Still climbing hard: no exit.
  assert.equal(whiteThenRed([...up, c(px, px + 2)]), false);
  // Stalls (pale), then a red drop, then the forming candle.
  let q = px;
  const turn = [...up, c(q, q + 0.1)];
  q += 0.1;
  for (let k = 0; k < 2; k++) turn.push(c(q, (q -= 6)));
  turn.push(c(q, q)); // forming candle
  assert.equal(whiteThenRed(turn), true);
});

test("greenDeepening: mid green and getting darker", async () => {
  const { greenDeepening } = await import("../js/shades.js");
  const mk = (closes) =>
    closes.map((c, i) => ({
      open: i ? closes[i - 1] : c,
      close: c,
      high: Math.max(c, i ? closes[i - 1] : c),
      low: Math.min(c, i ? closes[i - 1] : c),
    }));
  // Flat, then a building push: the shade deepens.
  const up = mk([
    10, 10.01, 10, 10.01, 10, 10.01, 10, 10.01, 10, 10.01, 10.03, 10.031,
  ]);
  assert.equal(greenDeepening(up).ok, true);
  // A falling chart never passes.
  const down = mk([10, 9.9, 9.8, 9.7, 9.6, 9.5, 9.4, 9.3, 9.2, 9.1, 9.0]);
  assert.equal(greenDeepening(down).ok, false);
  assert.equal(greenDeepening([]).ok, false);
});

test("on a straight climb the shades still tell strong and weak candles apart", () => {
  // Every candle rises without a pullback; some rise far less than others.
  const moves = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 3, 3, 2, 3, 3];
  let px = 100;
  const rows = moves.map((d) => {
    const open = px;
    px += d;
    return { open, close: px, high: px, low: open };
  });
  const lv = shadeColors(rows).map((s) => s.level);
  assert.equal(lv[11], 6);
  assert.ok(lv[12] < lv[11], "the small candle is lighter");
  assert.ok(lv[12] >= 3, "but the climb is still at least mid green");
  assert.equal(lv[17], 6);
});
