import test from "node:test";
import assert from "node:assert/strict";
import { hypeScore, xHandle } from "../js/hype.js";

test("hot coin scores high, quiet coin low", () => {
  const hot = hypeScore({
    pool: {
      txns: { h1: { buys: 400, sells: 150 } },
      volume: { h1: 90000, h24: 300000 },
      change: { m5: 25, h1: 80 },
    },
    facts: {
      market: { holders: 3000 },
      project: {
        x: "https://x.com/hotcoin",
        ownSite: "https://hot.example",
        socials: ["x", "telegram"],
      },
    },
  });
  assert.ok(hot.score >= 8, `hot ${hot.score}`);
  assert.equal(hot.x, "hotcoin");
  const cold = hypeScore({
    pool: {
      txns: { h1: { buys: 2, sells: 9 } },
      volume: { h1: 100, h24: 24000 },
      change: { m5: -5, h1: -20 },
    },
  });
  assert.ok(cold.score <= 2, `cold ${cold.score}`);
  assert.equal(cold.parts.length, 5);
});

test("score stays within 1-10", () => {
  assert.equal(hypeScore({}).score, 1);
});

test("xHandle reads links and handles", () => {
  assert.equal(xHandle("https://twitter.com/Abc_1"), "Abc_1");
  assert.equal(xHandle("@pwe"), "pwe");
  assert.equal(xHandle("not a handle!"), null);
});
