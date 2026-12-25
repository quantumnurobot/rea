// Browser test: 📡 Wallet Radar scans three coins, lists the shared holder and
// the profitable wallet, filters them, and copies a tracked wallet's buy on
// paper without touching the practice wallet. All data is made up.
// Usage: node test/radar.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";
import { isOnCurve } from "../js/holders.js";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const addr = (seed, wallet) => {
  for (let n = seed * 7919; ; n++) {
    let s = "";
    for (let i = 0, x = n; i < 43; i++) {
      x = (x * 1103515245 + 12345) % 2147483648;
      s += B58[x % 58];
    }
    if (!wallet || isOnCurve(s)) return s;
  }
};
const SOL = "So11111111111111111111111111111111111111112";
const COINS = [1, 2, 3].map((i) => ({
  pool: addr(i),
  mint: addr(100 + i),
  sym: `TEST${i}`,
}));
const NEW = { pool: addr(9), mint: addr(109), sym: "FRESH" };
const SHARED = addr(5001, true);
const AHEAD = addr(6001, true);
const pair = (c) => ({
  chainId: "solana",
  dexId: "pumpswap",
  pairAddress: c.pool,
  baseToken: { address: c.mint, symbol: c.sym, name: c.sym },
  quoteToken: { address: SOL, symbol: "SOL", name: "SOL" },
  priceUsd: "0.001",
  priceNative: "0.00001",
  liquidity: { usd: 90_000 },
  marketCap: 1_000_000,
});
const trade = (c, wallet, buy, usd, min) => ({
  id: `${c.sym}-${wallet}-${min}`,
  attributes: {
    block_timestamp: new Date(Date.now() - min * 60_000).toISOString(),
    kind: buy ? "buy" : "sell",
    volume_in_usd: String(usd),
    tx_from_address: wallet,
    tx_hash: `${c.sym}${min}`,
    from_token_address: buy ? SOL : c.mint,
    to_token_address: buy ? c.mint : SOL,
    from_token_amount: "500000",
    to_token_amount: "500000",
    price_from_in_usd: "0.001",
    price_to_in_usd: "0.001",
  },
});
// The tracked wallet: buys FRESH with 10 SOL once `bought` is set.
let bought = false;
const acct = (uiAmount) => [{ uiAmount }];
const holdings = () => ({
  uiAmount: bought ? 90 : 100,
  tokens: {
    [COINS[0].mint]: acct(2_000_000),
    [COINS[1].mint]: acct(2_000_000),
    ...(bought ? { [NEW.mint]: acct(1_000_000) } : {}),
  },
});

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
const page = await browser.newPage({
  viewport: { width: 1500, height: 900 },
  deviceScaleFactor: shot ? 2 : 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const json = (r, body, status = 200) =>
  r.fulfill({
    status,
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify(body),
  });
let refused = 0;
let balances = false;
await page.route(/^https:|^wss:/, (r) => {
  const url = r.request().url();
  const of = COINS.find((c) => url.includes(c.pool) || url.includes(c.mint));
  if (url.includes("/holdings/")) balances = true;
  if (url.includes("/holdings/"))
    return json(r, url.includes(SHARED) ? holdings() : { tokens: {} });
  if (url.includes("rugcheck") && of) {
    // The first answer is a refusal: the scan must try again.
    if (!refused++) return json(r, {}, 429);
    const i = COINS.indexOf(of);
    return json(r, {
      topHolders: [...(i < 2 ? [SHARED] : []), addr(7000 + i * 50, true)].map(
        (owner) => ({
          owner,
          address: owner,
          pct: 2,
          amount: 2e12,
          decimals: 6,
        }),
      ),
    });
  }
  if (url.includes("dexscreener") && url.includes("/tokens/v1/")) {
    const list = [...COINS, NEW].filter((c) => url.includes(c.mint));
    if (url.includes(SOL)) list.push({ mint: SOL, sym: "SOL", pool: addr(77) });
    return json(
      r,
      list.map((c) =>
        c.mint === SOL
          ? {
              ...pair(c),
              quoteToken: {
                address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                symbol: "USDC",
                name: "USDC",
              },
              priceUsd: "100",
            }
          : pair(c),
      ),
    );
  }
  // Coin 2 has no answer until the balances were read: they must not wait.
  if (url.includes(COINS[1].pool) && url.includes("/trades") && !balances)
    return json(r, {}, 429);
  if (url.includes("geckoterminal") && url.includes("/trades") && of)
    return json(r, {
      data: [
        trade(of, AHEAD, false, 1500, 10),
        trade(of, AHEAD, true, 1000, 40),
      ],
    });
  return json(r, { data: [] }, 404);
});
await page.goto(`http://127.0.0.1:${port}/`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("pwe.hype.read", "false");
  localStorage.setItem("pwe.chain", '"solana"');
  localStorage.setItem("pwe.chainSol.v1", "true");
  localStorage.setItem("pwe.source", '"gecko"');
  localStorage.setItem("pwe.lead.wallets", "[]");
});
await page.reload();
const click = (sel) => page.locator(sel).evaluate((el) => el.click());
await click("#wr-tab");
assert.ok(await page.locator("#wr-scan").isDisabled(), "nothing to scan yet");
await page.fill('#wr-paste [name="list"]', COINS.map((c) => c.mint).join(" "));
await page.locator("#wr-paste button").click();
await page.waitForFunction(
  () => document.querySelectorAll("#wr-picked .wr-pick").length === 3,
);
await page.locator("#wr-scan").click();
await page.waitForFunction(
  () =>
    /^Scanned 3 coins/.test(document.querySelector("#wr-state").textContent),
  null,
  { timeout: 90_000 },
);
const wallets = () =>
  page
    .locator("#wr-list [data-wrtrack]")
    .evaluateAll((l) => l.map((b) => b.dataset.wrtrack));
assert.deepEqual(await wallets(), [SHARED, AHEAD]);
assert.ok(balances, "balances are read during the scan");
await page.locator('[data-wrview="shared"]').click();
assert.deepEqual(await wallets(), [SHARED]);
await page.locator('[data-wrview="profit"]').click();
assert.deepEqual(await wallets(), [AHEAD]);
assert.match(await page.locator("#wr-list").innerText(), /\+\$1,500/);
await page.selectOption('#wr-filters [name="minProfit"]', "5000");
assert.deepEqual(await wallets(), []);
await page.selectOption('#wr-filters [name="minProfit"]', "0");
await page.locator('[data-wrview="all"]').click();

const wallet = () =>
  page.evaluate(() =>
    JSON.stringify(
      Object.entries(localStorage).filter(([k]) => /paper|stops/i.test(k)),
    ),
  );
const before = await wallet();
await page.locator(`[data-wrtrack="${SHARED}"]`).first().click();
await page.waitForFunction(
  () => /read 0m ago/.test(document.querySelector("#wr-tracked").textContent),
  null,
  { timeout: 60_000 },
);
bought = true;
await page.waitForFunction(
  () =>
    /got \$1,000 of FRESH: paper copy/.test(
      document.querySelector("#wr-feed").textContent,
    ),
  null,
  { timeout: 60_000 },
);
const s = await page.evaluate(() => window.pweRadar());
assert.equal(s.copies.length, 1);
assert.equal(s.copies[0].usd, 50);
assert.equal(await wallet(), before, "the practice wallet must not change");
if (shot) await page.screenshot({ path: `${shot}.png` });
// The scan and the tracked wallet are still there after a reload.
await page.reload();
await click("#wr-tab");
assert.deepEqual(await wallets(), [SHARED, AHEAD]);
assert.equal(await page.locator("#wr-count").textContent(), "1");
console.log("radar: scan, filters, tracking and one paper copy work");
assert.deepEqual(errors, []);
await browser.close();
server.close();
