import test from "node:test";
import assert from "node:assert/strict";
import {
  AREAS,
  PAPER_AREAS,
  areaStats,
  coinFromText,
  fillDepth,
  inArea,
} from "../js/areas.js";
import { estimateQuote } from "../js/sim.js";

const POOL = "8sLbNZoA1cfnvMJLPfp98ZLAnFSYCFApfJKMbiXNLwxj";
const MINT = "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump";
const BASE = "0x4200000000000000000000000000000000000006";

test("the coin is found in pasted links and bare addresses", () => {
  const axiom = { address: POOL, chain: "solana", axiom: true };
  for (const t of [
    `https://axiom.trade/meme/${POOL}?chain=sol`,
    ` axiom.trade/meme/${POOL} `,
    `https://axiom.trade/meme/${POOL}/@someone`,
  ])
    assert.deepEqual(coinFromText(t), axiom);
  assert.equal(
    coinFromText(`https://axiom.trade/t/${MINT}?chain=sol`).address,
    MINT,
  );
  for (const t of [
    MINT,
    `https://pump.fun/coin/${MINT}`,
    `https://solscan.io/token/${MINT}#txs`,
  ])
    assert.deepEqual(coinFromText(t), {
      address: MINT,
      chain: "solana",
      axiom: false,
    });
  assert.equal(
    coinFromText(`https://dexscreener.com/base/${BASE}`).chain,
    "base",
  );
});

test("search words and other pages are not coins", () => {
  for (const t of [
    "",
    null,
    "bonk",
    "dog wif hat",
    "https://axiom.trade/pulse",
  ])
    assert.equal(coinFromText(t), null);
  // Only Axiom's own site counts as Axiom.
  assert.equal(
    coinFromText(`https://notaxiom.trade/meme/${POOL}`).axiom,
    false,
  );
});

test("a curve coin with no listed liquidity isn't filled at a 90% loss", () => {
  const p = { dex: "pumpfun", liquidity: null, marketCap: 5000 };
  const buy = (liquidity) =>
    estimateQuote({
      side: "buy",
      priceUsd: 0.000005,
      liquidity,
      nativeUsd: 100,
      amountIn: 10n ** 17n, // $10
    }).impactPct;
  assert.equal(buy(p.liquidity), 90);
  // 2 × sqrt(32.19 × 50 SOL) = 80 SOL = $8,024
  assert.ok(Math.abs(fillDepth(p, 100) - 8024) < 5);
  assert.ok(buy(fillDepth(p, 100)) < 0.2);
});

test("a listed pool size is used as it is, and an unknown one isn't made up", () => {
  assert.equal(
    fillDepth({ dex: "pumpswap", liquidity: 1234, marketCap: 5000 }, 100),
    1234,
  );
  assert.equal(fillDepth({ dex: "pumpfun", liquidity: 1234 }, 100), 1234);
  // GeckoTerminal's $14 for a brand-new curve coin isn't the whole pool.
  assert.ok(
    fillDepth({ dex: "pump-fun", liquidity: 14, fdv: 5000 }, 100) > 8000,
  );
  assert.equal(fillDepth({ dex: "raydium", marketCap: 5000 }, 100), 0);
  assert.equal(fillDepth({ dex: "pumpfun", marketCap: 5000 }, null), 0);
  assert.equal(fillDepth({ dex: "pumpfun" }, 100), 0);
});

test("coins are marked with their list, on copies", () => {
  const list = [{ pool: "a" }, { placeholder: true }];
  const out = inArea(list, "new");
  assert.deepEqual(out, [{ pool: "a", area: "new" }, { placeholder: true }]);
  assert.equal(list[0].area, undefined);
  assert.equal(inArea(list, "search"), list);
  for (const k of PAPER_AREAS) assert.ok(AREAS[k]);
});

test("results of one area, older trades under All only", () => {
  const now = Date.parse("2026-12-28T18:00:00");
  const at = (h) => new Date(now - h * 3_600_000).toISOString();
  const trades = [
    { area: "new", pnlUsd: 10, closedAt: at(1) },
    { area: "new", pnlUsd: -4, closedAt: at(72) },
    { area: "fomo", pnlUsd: 7, closedAt: at(2) },
    { area: null, pnlUsd: 100, closedAt: at(3) },
    { area: "new", pnlUsd: 1, closedAt: at(1), open: true },
  ];
  const d = { trades, rows: trades, open: [{ area: "new", pnl: 5 }], now };
  assert.deepEqual(areaStats("new", d), {
    n: 2,
    wins: 1,
    realized: 7,
    today: 11,
    todayN: 2,
    total: 12,
  });
  assert.equal(areaStats("all", d).realized, 114);
  assert.equal(areaStats("all", d).total, 119);
  assert.equal(areaStats("trending", d).n, 0);
});
