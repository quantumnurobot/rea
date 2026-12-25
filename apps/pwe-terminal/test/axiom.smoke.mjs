// Browser check for the 🔺 Axiom links: the coin on screen, the Trades table
// and the saved switch. Usage: node test/axiom.smoke.mjs [screenshot.png]
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const SOL = "So11111111111111111111111111111111111111112";
const MINT = "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump";
const POOL = "8sLbNZoA1cfnvMJLPfp98ZLAnFSYCFApfJKMbiXNLwxj";
const PAIR_URL = `https://axiom.trade/meme/${POOL}?chain=sol`;
const COIN_URL = `https://axiom.trade/t/${MINT}?chain=sol`;

const token = (address, symbol) => ({
  id: `solana_${address}`,
  type: "token",
  attributes: { address, symbol, name: symbol, decimals: 6 },
});
const pool = {
  id: `solana_${POOL}`,
  type: "pool",
  attributes: {
    address: POOL,
    name: "TEST / SOL",
    base_token_price_usd: "0.001",
    quote_token_price_usd: "150",
    pool_created_at: new Date(Date.now() - 3_600_000).toISOString(),
    fdv_usd: "1000000",
    market_cap_usd: null,
    reserve_in_usd: "90000",
    price_change_percentage: { m5: "1", h1: "2", h6: "3", h24: "4" },
    transactions: { h24: { buys: 90, sells: 40 } },
    volume_usd: { h24: "90000" },
  },
  relationships: {
    base_token: { data: { id: `solana_${MINT}` } },
    quote_token: { data: { id: `solana_${SOL}` } },
    dex: { data: { id: "pumpswap" } },
  },
};
const included = [token(MINT, "TEST"), token(SOL, "SOL")];

const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route(
    (u) => u.origin !== origin,
    (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== "api.geckoterminal.com") return route.abort();
      const one = u.pathname.endsWith(`/pools/${POOL}`);
      const many = /new_pools|trending_pools|\/search\//.test(u.pathname);
      return route.fulfill({
        json: one
          ? { data: pool, included }
          : { data: many ? [pool] : [], included },
      });
    },
  );
  await page.addInitScript(() => {
    if (localStorage.getItem("pwe.chain")) return;
    // These checks read the whole New pairs list, not the 🌱 Early one.
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.chain", '"solana"');
    localStorage.setItem("pwe.chainSol.v1", "true");
    localStorage.setItem("pwe.trades.open", "true");
  });
  // The first load picks the practice book; give it one open trade.
  await page.goto(origin);
  await page.waitForSelector("#feed-list .row");
  await page.evaluate((mint) => {
    const name = JSON.parse(localStorage.getItem("pwe.book") || '""');
    localStorage.setItem(
      `pwe.paper.solana${name ? `.${name}` : ""}`,
      JSON.stringify({
        eth: "19000000000000000000",
        startEth: "20",
        tokens: {
          [mint]: {
            amount: "100000000000",
            decimals: 6,
            symbol: "TEST",
            costUsd: 90,
          },
        },
        closed: [],
        history: [],
      }),
    );
  }, MINT);
  await page.reload();
  await page.locator("#feed-list .row").first().click();
  const head = page.locator("#token-head .axiom-link");
  const row = page.locator("#trades-body .axiom-link");
  await head.waitFor();
  await row.waitFor();
  assert.equal(await head.getAttribute("href"), PAIR_URL);
  // This trade has no saved pool, so it opens the coin page.
  assert.equal(await row.getAttribute("href"), COIN_URL);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });

  // A slow click still opens the tab although the table redraws each second.
  const popup = page.waitForEvent("popup");
  await row.click({ delay: 400 });
  await (await popup).close();

  const toggle = () =>
    page.evaluate(() => document.querySelector("[data-axiom]").click());
  await toggle();
  assert.equal(await head.count(), 0, "head link hidden");
  await page.waitForFunction(
    () => !document.querySelector("#trades-body .axiom-link"),
  );
  await page.reload();
  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector("#token-head h2");
  assert.equal(await head.count(), 0, "switch is remembered");
  await toggle();
  await head.waitFor();
  assert.deepEqual(errors, []);
  console.log("axiom smoke passed");
} finally {
  await browser.close();
  server.close();
}
