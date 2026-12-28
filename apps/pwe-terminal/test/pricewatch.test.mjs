import assert from "node:assert/strict";
import { test } from "node:test";
import { PriceWatch, jupiterPrices } from "../js/pricewatch.js";

const feed = (prices, step = 4000) => {
  const w = new PriceWatch();
  prices.forEach((px, i) => w.see("A", px, i * step));
  return (extra = 0) => w.start("A", (prices.length - 1) * step + extra);
};

test("a start is a rise of 3% that is still going", () => {
  assert.ok(feed([1, 1, 1.01, 1.035])() > 0.03);
  assert.equal(feed([1, 1, 1.01, 1.02])(), null); // too small
  assert.equal(feed([1, 1.2, 1.1])(), null); // already falling back
  assert.equal(feed([1, 1.2, 1.4])(), null); // too late
  assert.equal(feed([1, 1.05])(), null); // two prices say too little
});

test("old prices don't count", () => {
  assert.equal(feed([1, 1, 1.05])(20_000), null);
  const w = new PriceWatch();
  w.see("A", 1, 0);
  for (let t = 130_000; t < 150_000; t += 4000) w.see("A", 1.05, t);
  assert.equal(w.start("A", 146_000), null);
});

test("Jupiter prices: only real numbers, and a refusal is an error", async () => {
  const get = async () => ({
    ok: true,
    json: async () => ({ a: { usdPrice: 2 }, b: null, c: {} }),
  });
  assert.deepEqual(await jupiterPrices(["a", "b", "c"], get), { a: 2 });
  await assert.rejects(
    jupiterPrices(["a"], async () => ({ ok: false, status: 429 })),
  );
});
