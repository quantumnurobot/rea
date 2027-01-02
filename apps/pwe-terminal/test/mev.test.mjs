import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MEV,
  baseFees,
  findSandwiches,
  guardSlippage,
  mevRead,
  safeSlippage,
  sandwichRisk,
  solFees,
  usualMoveBps,
} from "../js/mev.js";

const now = Date.parse("2026-12-22T12:00:00Z");
const at = (s) => new Date(now - s * 1000).toISOString();
const t = (s, kind, wallet, usd, priceUsd, tx = `${wallet}${s}${kind}`) => ({
  time: at(s),
  kind,
  wallet,
  usd,
  priceUsd,
  tx,
});

test("a sandwich never takes more than the slippage allows", () => {
  for (const slippageBps of [50, 100, 500, 2000])
    for (const usd of [50, 500, 5000]) {
      const r = sandwichRisk({ usd, liquidity: 60_000, slippageBps });
      assert.ok(r.lossPct <= slippageBps / 100 + 1e-6, `${usd} ${r.lossPct}`);
    }
});

test("more slippage, more to take; tiny trades aren't worth a bot's fees", () => {
  const at100 = sandwichRisk({
    usd: 1000,
    liquidity: 60_000,
    slippageBps: 100,
  });
  const at1000 = sandwichRisk({
    usd: 1000,
    liquidity: 60_000,
    slippageBps: 1000,
  });
  assert.ok(at100.worth && at1000.lossUsd > at100.lossUsd * 5);
  const small = sandwichRisk({ usd: 20, liquidity: 60_000, slippageBps: 1000 });
  assert.equal(small.worth, false);
  assert.equal(small.lossUsd, 0);
  assert.equal(sandwichRisk({ usd: 20, liquidity: 0, slippageBps: 100 }), null);
});

test("safe slippage is the edge where the attack stops paying", () => {
  const q = { usd: 300, liquidity: 60_000 };
  const s = safeSlippage({ ...q, maxBps: 1000 });
  assert.ok(s > 0 && s < 1000);
  assert.equal(sandwichRisk({ ...q, slippageBps: s }).worth, false);
  assert.equal(sandwichRisk({ ...q, slippageBps: s + 1 }).worth, true);
  assert.equal(
    safeSlippage({ usd: 20, liquidity: 60_000, maxBps: 1000 }),
    1000,
  );
});

test("buys tighten, sells keep the full setting, nothing passes it", () => {
  const q = { usd: 1000, liquidity: 60_000, maxBps: 500 };
  assert.equal(guardSlippage({ ...q, side: "sell" }), 500);
  assert.equal(guardSlippage({ ...q, side: "buy" }), MEV.floorBps);
  assert.equal(guardSlippage({ ...q, side: "buy", moveBps: 100 }), 200);
  assert.equal(guardSlippage({ ...q, side: "buy", moveBps: 900 }), 500);
  assert.equal(guardSlippage({ ...q, side: "buy", maxBps: 30 }), 30);
});

test("the usual move needs enough recent trades", () => {
  assert.equal(usualMoveBps([t(5, "buy", "a", 1, 1)], now), null);
  const list = Array.from({ length: 10 }, (_, i) =>
    t(20 - i * 2, "buy", "a", 1, i % 2 ? 1.01 : 1),
  );
  assert.ok(Math.abs(usualMoveBps(list, now) - 100) < 2);
});

test("fees stay under 1% of the trade", () => {
  const big = solFees({ level: "turbo", tradeSol: 5 });
  assert.equal(big.priorityFeeLamports, 2_000_000);
  assert.equal(big.jitoTipLamports, 2_000_000);
  assert.equal(big.broadcastFeeType, "exactFee");
  const small = solFees({ level: "turbo", tradeSol: 0.1 });
  assert.equal(small.trimmed, true);
  assert.ok(small.priorityFeeLamports + small.jitoTipLamports <= 1_000_000);
  assert.equal(solFees({ level: "auto" }).broadcastFeeType, "maxCap");
  const c = solFees({ level: "custom", custom: { prio: "0.001", tip: "-3" } });
  assert.deepEqual([c.priorityFeeLamports, c.jitoTipLamports], [1_000_000, 0]);
});

test("Base fees: the middle recent tip, capped, or left to the wallet", () => {
  const h = {
    baseFeePerGas: ["0x4c4b40", "0x4c4b40"], // 5,000,000 wei
    reward: [["0xf4240"], ["0x1e8480"], ["0x2dc6c0"]], // 1M, 2M, 3M wei
  };
  const f = baseFees(h, "auto");
  assert.equal(f.maxPriorityFeePerGas, 2_000_000n);
  assert.equal(f.maxFeePerGas, 12_000_000n);
  h.reward = [["0x174876e800"]]; // 100 gwei
  assert.equal(baseFees(h, "auto").maxPriorityFeePerGas, 50_000_000n);
  assert.equal(baseFees(null), null);
  assert.equal(baseFees({ reward: [], baseFeePerGas: [] }), null);
});

const sandwich = (s, bot = "bot") => [
  t(s + 1, "buy", bot, 1000, 1),
  t(s, "buy", `victim${s}`, 300, 1.03),
  t(s, "sell", bot, 1020, 1.04),
];

test("finds a sandwich and names the buyer it hit", () => {
  const hits = findSandwiches(sandwich(30), now);
  assert.equal(hits.length, 1);
  assert.deepEqual(hits[0].victims, ["victim3030buy"]);
  assert.equal(hits[0].tookUsd, 20);
});

test("a flip with nobody in between, a loss or a slow flip is not one", () => {
  const [b, v, s] = sandwich(30);
  assert.equal(findSandwiches([b, s], now).length, 0);
  assert.equal(findSandwiches([b, v, { ...s, priceUsd: 0.9 }], now).length, 0);
  assert.equal(findSandwiches([{ ...b, time: at(60) }, v, s], now).length, 0);
  assert.equal(findSandwiches(sandwich(900), now).length, 0);
});

test("Auto waits only when bots are at work and the trade would pay them", () => {
  const trades = [...sandwich(30), ...sandwich(90, "bot2")];
  const q = { side: "buy", liquidity: 60_000, maxBps: 500, now };
  assert.equal(mevRead({ ...q, usd: 1000, trades }).wait, true);
  assert.equal(mevRead({ ...q, usd: 20, trades }).wait, false);
  assert.equal(mevRead({ ...q, usd: 1000, trades: sandwich(30) }).wait, false);
  assert.equal(mevRead({ ...q, side: "sell", usd: 1000, trades }).wait, false);
});
