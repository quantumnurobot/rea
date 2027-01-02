// Browser test: the 👑 holder thumbnails show on the chart of live coins while
// the free sources are slow. All market data here is made up (no network).
// Usage: node test/holders.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const { isOnCurve } = await import("../js/holders.js");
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
const COINS = [1, 2, 3, 4].map((i) => ({
  pool: addr(i),
  mint: addr(100 + i),
  sym: `TEST${i}`,
  holders: [1, 2, 3, 4, 5].map((k) => addr(1000 * i + k, true)),
}));
const SOL = "So11111111111111111111111111111111111111112";
const ago = (s) => new Date(Date.now() - s * 1000).toISOString();
const pool = (c) => ({
  id: `solana_${c.pool}`,
  attributes: {
    address: c.pool,
    name: `${c.sym} / SOL`,
    base_token_price_usd: "0.001",
    reserve_in_usd: "50000",
    fdv_usd: "100000",
    pool_created_at: ago(1800),
    price_change_percentage: { m5: "1", h1: "2" },
    transactions: {
      m5: { buys: 9, sells: 5 },
      h1: { buys: 90, sells: 50 },
      h24: { buys: 90, sells: 50 },
    },
    volume_usd: { m5: "900", h1: "9000", h24: "9000" },
  },
  relationships: {
    base_token: { data: { id: `solana_${c.mint}` } },
    quote_token: { data: { id: `solana_${SOL}` } },
    dex: { data: { id: "pumpswap" } },
  },
});
const included = [
  ...COINS.map((c) => ({
    id: `solana_${c.mint}`,
    attributes: { address: c.mint, symbol: c.sym, name: c.sym },
  })),
  { id: `solana_${SOL}`, attributes: { address: SOL, symbol: "SOL" } },
];
const trades = (c) =>
  Array.from({ length: 40 }, (_, i) => {
    const buy = i % 3 !== 0;
    return {
      id: `${c.sym}-${i}`,
      attributes: {
        block_timestamp: ago(i * 3),
        kind: buy ? "buy" : "sell",
        volume_in_usd: "50",
        tx_from_address: c.holders[i % 5],
        tx_hash: `${c.sym}tx${i}`,
        from_token_address: buy ? SOL : c.mint,
        to_token_address: buy ? c.mint : SOL,
        from_token_amount: "1",
        to_token_amount: "1",
        price_from_in_usd: String(0.001 + (i % 7) / 1e5),
        price_to_in_usd: String(0.001 + (i % 7) / 1e5),
      },
    };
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
const asked = []; // every outside request, in order
page.on("pageerror", (e) => errors.push(e.message));
const json = (r, body, status = 200) =>
  r.fulfill({
    status,
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify(body),
  });
await page.route(/^https:|^wss:/, (r) => {
  const url = r.request().url();
  asked.push(url);
  const of = COINS.find((c) => url.includes(c.pool) || url.includes(c.mint));
  // Jupiter never answers: that must not hold back the thumbnails.
  if (url.includes("api.jup.ag")) return;
  if (url.includes("rugcheck") && of)
    return json(r, {
      totalHolders: 5,
      topHolders: of.holders.map((owner, i) => ({
        owner,
        address: owner,
        pct: 9 - i,
        amount: 1e9,
        decimals: 6,
      })),
    });
  if (url.includes("geckoterminal")) {
    if (url.includes("/trades")) return json(r, { data: of ? trades(of) : [] });
    if (/(new|trending)_pools/.test(url))
      return json(r, { data: COINS.map(pool), included });
    if (url.includes("/ohlcv/"))
      return json(r, { data: { attributes: { ohlcv_list: [] } } });
  }
  return json(r, { data: [] }, 404);
});
await page.goto(`http://127.0.0.1:${port}/`);
await page.evaluate(() => {
  localStorage.clear();
  // These checks read the whole New pairs list, not the 🌱 Early one.
  localStorage.setItem("pwe.early", "false");
  localStorage.setItem("pwe.hype.read", "false");
  localStorage.setItem("pwe.chain", '"solana"');
  localStorage.setItem("pwe.chainSol.v1", "true");
  localStorage.setItem("pwe.source", '"gecko"');
  // 👥 Trade tags replace these marks while they are on (tradetags.smoke.mjs).
  localStorage.setItem("pwe.tradeTags", "false");
  localStorage.setItem("pwe.tagsOff.v1", "true"); // 🏷 stays its own switch
});
await page.reload();
await page.waitForSelector("#feed-list .row", { timeout: 30_000 });
const row = (c) =>
  page.locator("#feed-list .row", { hasText: c.sym }).first().click();
// Stay on the first coin until a wallet read hangs, then flip through the rest
// the way Auto does.
await row(COINS[0]);
await page.waitForTimeout(9_000);
for (const c of COINS.slice(1)) {
  await row(c);
  await page.waitForTimeout(700);
}
const last = COINS.at(-1);
const from = asked.length;
await page.waitForFunction(
  () => document.querySelectorAll("#holders-strip .hold-pic").length === 5,
  null,
  { timeout: 6_000 },
);
await page.waitForFunction(
  () => document.querySelectorAll("#holder-marks .hold-pic").length > 0,
  null,
  { timeout: 15_000 },
);
const stale = asked
  .slice(from)
  .filter((u) => u.includes("/trades") && !u.includes(last.pool));
assert.deepEqual(stale, [], "trades read for coins already left");
// 🏷 The marks name the wallet, and their switch works on its own.
const tags = await page.locator("#holder-marks .hold-tag").allTextContents();
assert.ok(tags.length > 0, "no wallet names on the candles");
for (const t of tags) assert.match(t, /^\w{4}…\w{4} (BUY|SELL) \$\d/);
const flip = () =>
  page.evaluate(() =>
    document.querySelector("#holders-strip [data-holdertrades]").click(),
  );
const marks = () => page.locator("#holder-marks .hold-pic").count();
await flip();
assert.equal(await marks(), 0);
assert.equal(await page.locator("#holders-strip .hold-pic").count(), 5);
await flip();
assert.ok((await marks()) > 0, "marks come back when switched on");
const q = await page.evaluate(() => window.pweQ());
if (shot) {
  await page.locator("#top-chart-full").click();
  await page.waitForTimeout(2_500);
  await page.screenshot({ path: `${shot}.png` });
}
console.log(
  "holders:",
  await page.locator("#holder-marks .hold-pic").count(),
  "thumbnails on the candles, line of",
  q.waiting,
);
assert.deepEqual(errors, []);
await browser.close();
server.close();
