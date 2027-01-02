// "increase to 10 coin offering and monitoring" (Eugenius, 2026-12-29): ten
// open practice trades in real coins, none of them on the chart. All ten are
// priced together, and when they fall every one is sold at its stop.
// node test/watch10.smoke.mjs [shot.png]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SOL = "So11111111111111111111111111111111111111112";
const addr = (a, b) => (a + b).padEnd(43, "x").replace(/[0OIl]/g, "z");
const coins = Array.from({ length: 10 }, (_, i) => ({
  symbol: `COIN${"ABCDEFGHJK"[i]}`,
  mint: addr("Mint", "ABCDEFGHJK"[i]),
  pool: addr("Pool", "ABCDEFGHJK"[i]),
}));
let price = 0.001;
const calls = []; // coins per pairs request
const pair = (c) => ({
  chainId: "solana",
  dexId: "raydium",
  pairAddress: c.pool,
  baseToken: { address: c.mint, symbol: c.symbol, name: c.symbol },
  quoteToken: { address: SOL, symbol: "SOL", name: "SOL" },
  priceUsd: String(price),
  liquidity: { usd: 90_000 },
  marketCap: 100_000,
  pairCreatedAt: Date.now() - 3_600_000,
  priceChange: {},
  volume: {},
  txns: {},
});
const sol = {
  ...pair(coins[0]),
  pairAddress: addr("Sol", "usd"),
  baseToken: { address: SOL, symbol: "SOL", name: "SOL" },
  quoteToken: { address: addr("USD", "c"), symbol: "USDC", name: "USDC" },
  priceUsd: "100",
  liquidity: { usd: 9e6 },
};
function answer(u) {
  if (u.hostname !== "api.dexscreener.com") return null;
  const p = decodeURIComponent(u.pathname);
  const all = coins.map(pair);
  if (p.startsWith("/latest/dex/pairs/")) {
    const pairs = all.filter((x) => p.includes(x.pairAddress));
    calls.push(pairs.length);
    return { pairs };
  }
  if (/^\/(tokens|token-pairs)\/v1\//.test(p))
    return [...all, sol].filter((x) => p.includes(x.baseToken.address));
  return [];
}

const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route(
    (u) => u.origin !== origin,
    (route) => {
      const json = answer(new URL(route.request().url()));
      return json ? route.fulfill({ json }) : route.abort();
    },
  );
  const BOOK = "pwe.paper.solana.pakwone";
  await page.addInitScript(
    ([BOOK, coins, now]) => {
      if (localStorage.getItem("seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of [
        "seeded",
        "pwe.chainSol.v1",
        "pwe.practice",
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v2",
      ])
        set(k, true);
      set("pwe.chain", "solana");
      set("pwe.hype.read", false);
      set("pwe.rugOnly", false);
      set("pwe.book", "pakwone");
      set("pwe.signals", { auto: false, maxOpen: 5, on: false });
      set(`pwe.bookStart.${BOOK}`, "50");
      const units = "490000000000000000000000"; // 490,000 coins, 18 decimals
      set(BOOK, {
        eth: "1000000000000000000",
        startEth: "50",
        history: [],
        closed: [],
        tokens: Object.fromEntries(
          coins.map((c) => [
            c.mint,
            { symbol: c.symbol, decimals: 18, amount: units, costUsd: 490 },
          ]),
        ),
      });
      const rec = (c) => ({
        book: BOOK,
        start: "50",
        token: c.mint,
        pool: c.pool,
        symbol: c.symbol,
        sim: false,
        chain: "solana",
        liq: 90_000,
      });
      set(
        "pwe.stops",
        Object.fromEntries(
          coins.map((c) => [
            `${BOOK}|${c.mint}`,
            { ...rec(c), entry: 0.001, peak: 0.001, at: now },
          ]),
        ),
      );
      set(
        "pwe.rugwatch",
        Object.fromEntries(
          coins.map((c) => [
            `${BOOK}|${c.mint}`,
            { ...rec(c), liqEntry: 90_000, px: [], since: now },
          ]),
        ),
      );
    },
    [BOOK, coins, Date.now()],
  );
  const open = () =>
    page.evaluate(
      (k) =>
        Object.values(JSON.parse(localStorage.getItem(k)).tokens).filter(
          (h) => BigInt(h.amount) > 0n,
        ).length,
      BOOK,
    );
  await page.goto(origin);
  // The checks start once the page is ready.
  for (let i = 0; i < 90 && calls.length < 2; i++)
    await page.waitForTimeout(500);
  assert.equal(await open(), 10, "nothing is sold while the price holds");
  assert.ok(calls.length > 1, "the open coins are watched");
  assert.ok(
    calls.every((n) => n === 10),
    `ten coins in one request: ${calls}`,
  );
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  price = 0.0005;
  const t0 = Date.now();
  while ((await open()) && Date.now() - t0 < 30_000)
    await page.waitForTimeout(500);
  assert.equal(await open(), 0, "all ten are sold");
  console.log(
    `watch10 smoke ok: ten sold ${Math.round((Date.now() - t0) / 1000)} s after the fall`,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
