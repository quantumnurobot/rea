// Browser check for 🌱 Early coins: the tab, the tidied lists, Auto's queue
// and the switch that turns it all off. Usage: node test/early.smoke.mjs
// [screenshot.png]
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const SOL = "So11111111111111111111111111111111111111112";
const addr = (c, i) => (c + String(i + 1)).padEnd(44, "x").slice(0, 44);
// m5, h1, buys, sells, launchpad
const COINS = {
  RISER: [14, 16, 80, 30, "pumpswap"],
  CURVY: [6, 6, 60, 20, "pumpfun"],
  FALLER: [-25, -30, 20, 60, "pumpswap"],
  CORPSE: [4, -92, 12, 9, "pumpswap"],
  SLEEPY: [0.2, 1, 12, 11, "pumpswap"],
  LATECO: [40, 2400, 300, 200, "pumpswap"],
};
const rows = Object.entries(COINS).map(([sym, v], i) => ({
  sym,
  v,
  mint: addr("M", i),
  pool: addr("P", i),
}));
const born = Date.now() - 20 * 60_000;
const gecko = ({ sym, v: [m5, h1, buys, sells, dex], mint, pool }) => ({
  id: `solana_${pool}`,
  type: "pool",
  attributes: {
    address: pool,
    name: `${sym} / SOL`,
    base_token_price_usd: "0.001",
    quote_token_price_usd: "150",
    pool_created_at: new Date(born).toISOString(),
    fdv_usd: "60000",
    reserve_in_usd: "20000",
    price_change_percentage: { m5: `${m5}`, h1: `${h1}`, h6: `${h1}` },
    transactions: { m5: { buys, sells }, h1: { buys, sells } },
    volume_usd: { m5: "4000", h1: "9000", h24: "9000" },
  },
  relationships: {
    base_token: { data: { id: `solana_${mint}` } },
    quote_token: { data: { id: `solana_${SOL}` } },
    dex: { data: { id: dex } },
  },
});
const pair = ({ sym, v: [m5, h1, buys, sells, dex], mint, pool }) => ({
  chainId: "solana",
  dexId: dex,
  pairAddress: pool,
  baseToken: { address: mint, symbol: sym, name: sym },
  quoteToken: { address: SOL, symbol: "SOL" },
  priceUsd: "0.001",
  priceNative: "0.00001",
  priceChange: { m5, h1, h6: h1 },
  txns: { m5: { buys, sells }, h1: { buys, sells } },
  volume: { m5: 4000, h1: 9000, h24: 9000 },
  liquidity: { usd: 20000 },
  marketCap: 60000,
  pairCreatedAt: born,
  info: {
    websites: [{ url: `https://${sym.toLowerCase()}.example` }],
    socials: [
      { type: "twitter", url: `https://x.com/${sym.toLowerCase()}` },
      { type: "telegram", url: `https://t.me/${sym.toLowerCase()}` },
    ],
  },
});
const included = [
  ...rows.map((r) => ({
    id: `solana_${r.mint}`,
    type: "token",
    attributes: { address: r.mint, symbol: r.sym, name: r.sym },
  })),
  {
    id: `solana_${SOL}`,
    type: "token",
    attributes: { address: SOL, symbol: "SOL", name: "SOL" },
  },
];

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
  const cors = { "access-control-allow-origin": "*" };
  let dexUp = true;
  await page.route(
    (u) => u.origin !== origin,
    (route) => {
      const u = new URL(route.request().url());
      if (u.hostname === "api.geckoterminal.com")
        return route.fulfill({
          headers: cors,
          json: {
            data: /new_pools|trending_pools/.test(u.pathname)
              ? rows.map(gecko)
              : [],
            included,
          },
        });
      if (u.hostname === "api.dexscreener.com" && dexUp) {
        const hit = rows.filter(
          (r) => u.pathname.includes(r.mint) || u.pathname.includes(r.pool),
        );
        const pairs = hit.map(pair);
        return route.fulfill({
          headers: cors,
          json: u.pathname.startsWith("/latest/") ? { pairs } : pairs,
        });
      }
      return route.abort();
    },
  );
  await page.addInitScript(() => {
    localStorage.setItem("pwe.chain", '"solana"');
    localStorage.setItem("pwe.chainSol.v1", "true");
    localStorage.setItem("pwe.pumpLive", "false");
    localStorage.setItem("pwe.hype.read", "false");
  });
  const names = () =>
    page.$$eval("#feed-list .row[data-pool] .tok b", (l) =>
      l.map((x) => x.textContent.trim()),
    );
  const see = (n) =>
    page.waitForFunction(
      (k) =>
        document.querySelectorAll("#feed-list .row[data-pool]").length === k,
      n,
    );

  // 🌱 Early opens first, with only the coins at the start of a rise.
  await page.goto(origin);
  await see(2);
  assert.deepEqual(await names(), ["RISER", "CURVY"]);
  const text = await page.locator("#feed-list").innerText();
  assert.match(text, /Just rising/);
  assert.match(text, /🥚🌱 Just rising/, "pre-launch mark");
  assert.match(text, /Following 4 more coins/);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });

  // New pairs: dead and falling coins hidden, rising ones first.
  await page.click(".tab[data-feed='new']");
  await see(4);
  const list = await names();
  assert.deepEqual(list, ["RISER", "CURVY", "LATECO", "SLEEPY"]);

  // Auto's queue has the starts first and no dead or falling coin.
  await page.waitForFunction(() => window.pweHotList && window.pweStages);
  await page.evaluate(() => {
    const auto = document.querySelector("#sig-auto");
    if (!auto.checked) auto.click();
  });
  let queue = [];
  for (let i = 0; i < 60 && !queue.length; i++) {
    await page.waitForTimeout(250);
    queue = await page.evaluate(async () =>
      (await window.pweHotList()).map(([sym]) => sym),
    );
  }
  assert.ok(["CURVY", "RISER"].includes(queue[0]), `queue ${queue}`);
  assert.ok(!queue.includes("FALLER") && !queue.includes("CORPSE"));
  await page.evaluate(() => {
    const auto = document.querySelector("#sig-auto");
    if (auto.checked) auto.click();
  });

  // The switch brings everything back, and it is remembered.
  await page.locator("[data-early-off]").click();
  await see(6);
  await page.reload();
  await see(6);
  assert.equal(await page.isChecked("#early-on"), false);

  // Without DEX Screener the list still works from GeckoTerminal's numbers.
  dexUp = false;
  await page.check("#early-on");
  await page.reload();
  await page.click(".tab[data-feed='early']");
  await see(2);

  assert.deepEqual(errors, []);
  console.log("early smoke ok");
} finally {
  await browser.close();
  server.close();
}
