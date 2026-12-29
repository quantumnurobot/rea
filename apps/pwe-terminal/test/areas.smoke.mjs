// "i want to paper trade all three areas - new pairs, trending, launch scan,
// axiom, and fomo" (Eugenius, 2026-12-28): a practice buy from each list, and
// the area tabs in the P&L box. Prices are made up; nothing leaves the page.
// node test/areas.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SOL = "So11111111111111111111111111111111111111112";
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
// A made-up address per name: 44 base58 characters.
const addr = (name, tail) =>
  [...`${name}${tail}`.padEnd(44, "x")]
    .map((c) => (B58.includes(c) ? c : "z"))
    .join("");
const coin = (symbol, more = {}) => ({
  symbol,
  mint: addr(symbol, "mint"),
  pool: addr(symbol, "pooL"),
  liq: 90_000,
  dex: "pumpswap",
  ...more,
});
const COINS = {
  new: coin("NEWA"),
  // On the curve: DEX Screener lists no liquidity for it.
  trending: coin("TREND", { liq: null, dex: "pumpfun" }),
  axiom: coin("AXI"),
  fomo: coin("FOMA"),
};
const all = Object.values(COINS);
const born = Date.now() - 3_600_000;

const gecko = (c) => ({
  id: `solana_${c.pool}`,
  type: "pool",
  attributes: {
    address: c.pool,
    name: `${c.symbol} / SOL`,
    base_token_price_usd: "0.001",
    quote_token_price_usd: "150",
    pool_created_at: new Date(born).toISOString(),
    fdv_usd: "100000",
    market_cap_usd: null,
    reserve_in_usd: c.liq && String(c.liq),
    price_change_percentage: { m5: "4", h1: "9", h6: "9", h24: "9" },
    transactions: { m5: { buys: 30, sells: 9 }, h24: { buys: 90, sells: 40 } },
    volume_usd: { m5: "900", h1: "9000", h24: "90000" },
  },
  relationships: {
    base_token: { data: { id: `solana_${c.mint}` } },
    quote_token: { data: { id: `solana_${SOL}` } },
    dex: { data: { id: c.dex } },
  },
});
const token = (address, symbol) => ({
  id: `solana_${address}`,
  type: "token",
  attributes: { address, symbol, name: symbol, decimals: 6 },
});
const included = [
  ...all.map((c) => token(c.mint, c.symbol)),
  token(SOL, "SOL"),
];
const pair = (c) => ({
  chainId: "solana",
  dexId: c.dex,
  pairAddress: c.pool,
  baseToken: { address: c.mint, symbol: c.symbol, name: c.symbol },
  quoteToken: { address: SOL, symbol: "SOL", name: "SOL" },
  priceUsd: "0.001",
  priceNative: "0.0000066",
  marketCap: 100_000,
  fdv: 100_000,
  ...(c.liq ? { liquidity: { usd: c.liq } } : {}),
  pairCreatedAt: born,
  priceChange: { m5: 4, h1: 9, h24: 9 },
  volume: { m5: 900, h1: 9000, h24: 90_000 },
  txns: { m5: { buys: 30, sells: 9 }, h1: { buys: 60, sells: 20 } },
});
const trades = (c) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `${c.symbol}${i}`,
    attributes: {
      block_timestamp: new Date(Date.now() - (i + 1) * 1000).toISOString(),
      kind: "buy",
      volume_in_usd: "20",
      to_token_address: c.mint,
      to_token_amount: "20000",
      from_token_amount: "0.13",
      price_to_in_usd: "0.001",
      tx_from_address: addr(`W${i + 1}`, "aLLet"),
      tx_hash: `${c.symbol}${i}`,
    },
  }));
const solPair = {
  ...pair(COINS.new),
  pairAddress: addr("SoL", "usd"),
  baseToken: { address: SOL, symbol: "SOL", name: "SOL" },
  quoteToken: { address: addr("USD", "c"), symbol: "USDC", name: "USDC" },
  priceUsd: "150",
  liquidity: { usd: 9e6 },
};
function answer(u) {
  const p = u.pathname;
  const dsPairs = [...all.map(pair), solPair];
  if (u.hostname === "api.geckoterminal.com") {
    if (p.endsWith("/new_pools")) return { data: [gecko(COINS.new)], included };
    // Refused: DEX Screener's list has to stand in.
    if (p.endsWith("/trending_pools")) return null;
    const traded = all.find((c) => p.endsWith(`/pools/${c.pool}/trades`));
    if (traded) return { data: trades(traded) };
    const one = all.find((c) => p.endsWith(`/pools/${c.pool}`));
    return one ? { data: gecko(one), included } : { data: [], included };
  }
  if (u.hostname === "api.dexscreener.com") {
    if (p.startsWith("/token-boosts"))
      return [{ chainId: "solana", tokenAddress: COINS.trending.mint }];
    if (p.startsWith("/latest/dex/pairs/"))
      return { pairs: dsPairs.filter((x) => p.includes(x.pairAddress)) };
    if (/^\/(tokens|token-pairs)\/v1\//.test(p))
      return dsPairs.filter((x) => p.includes(x.baseToken.address));
    if (p.startsWith("/token-profiles"))
      return [{ chainId: "solana", tokenAddress: COINS.new.mint }];
    return [];
  }
  if (/jup\.ag$/.test(u.hostname) && /holdings/.test(p))
    return {
      amount: "0",
      uiAmount: 0,
      tokens: {
        [COINS.fomo.mint]: [
          { amount: "500000000000", uiAmount: 500_000, decimals: 6 },
        ],
      },
    };
  return null;
}

const server = await startServer(0);
const browser = await chromium.launch();
const dir = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route(
    (u) => u.origin !== origin,
    async (route) => {
      const json = answer(new URL(route.request().url()));
      return json ? route.fulfill({ json }) : route.abort();
    },
  );
  await page.addInitScript(() => {
    if (localStorage.getItem("pwe.chain")) return;
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    set("pwe.chain", "solana");
    set("pwe.chainSol.v1", true);
    set("pwe.practice", true);
    set("pwe.hype.read", false);
    set("pwe.signals", { auto: false, maxOpen: 5, on: false });
  });
  await page.goto(origin);
  await page.waitForSelector("#feed-list .row[data-pool]");
  const tab = (k) =>
    page.evaluate(
      (k) => document.querySelector(`.tab[data-feed="${k}"]`).click(),
      k,
    );
  const book = () =>
    page.evaluate(() => {
      const name = JSON.parse(localStorage.getItem("pwe.book") || '""');
      return JSON.parse(
        localStorage.getItem(`pwe.paper.solana${name ? `.${name}` : ""}`),
      );
    });
  const row = (c) => page.locator(`#feed-list .row[data-pool="${c.pool}"]`);
  async function buy(c) {
    await page.waitForFunction(
      (s) => document.querySelector("#token-head h2")?.textContent.includes(s),
      c.symbol,
    );
    await page.locator("#amount").fill("0.05");
    const btn = page.locator("#trade-btn");
    await page.waitForFunction((s) => {
      const b = document.getElementById("trade-btn");
      return !b.disabled && b.textContent.includes(s);
    }, c.symbol);
    const impact = parseFloat(
      await page
        .locator("#quote dt:has-text('Price impact') + dd")
        .textContent(),
    );
    assert.ok(impact < 2, `${c.symbol} fills near the price, not ${impact}%`);
    await btn.click();
    await page.waitForFunction(() =>
      /filled/.test(document.getElementById("trade-status").textContent),
    );
    return (await book()).tokens[c.mint];
  }
  const sell = () => page.evaluate(() => window.pweSellNow());

  // New pairs, and the same coin from Launch scan afterwards.
  await tab("new");
  await row(COINS.new).click();
  assert.equal((await buy(COINS.new)).tag.area, "new");
  await sell();
  await tab("launch");
  await row(COINS.new).click();
  assert.equal((await buy(COINS.new)).tag.area, "launch");

  // Trending: says it is loading, then shows the stand-in list.
  await tab("trending");
  assert.match(
    await page.locator("#feed-list").textContent(),
    /Loading Trending/,
  );
  await row(COINS.trending).click({ timeout: 9000 });
  assert.equal((await buy(COINS.trending)).tag.area, "trending");

  // FOMO: read from the traders' wallets.
  await tab("fomo");
  await row(COINS.fomo).click({ timeout: 20_000 });
  assert.equal((await buy(COINS.fomo)).tag.area, "fomo");

  // Axiom: a pasted link opens the coin and keeps it on the list.
  await tab("axiom");
  await page.locator("#axiom-link").fill("https://axiom.trade/pulse");
  await page.locator("#axiom-add button").click();
  assert.match(
    await page.locator("#feed-status").textContent(),
    /isn't a coin link/,
  );
  await page
    .locator("#axiom-link")
    .fill(`https://axiom.trade/meme/${COINS.axiom.pool}?chain=sol`);
  await page.locator("#axiom-add button").click();
  await row(COINS.axiom).waitFor();
  assert.equal((await buy(COINS.axiom)).tag.area, "axiom");
  if (dir) await page.screenshot({ path: `${dir}/axiom.png` });

  // Opening another coin never prices this one with the last coin's candles.
  await page.waitForFunction(() => window.pweRows().length > 0);
  assert.deepEqual(
    await page.evaluate(async (pool) => {
      document.querySelector('.tab[data-feed="new"]').click();
      while (!document.querySelector(`#feed-list [data-pool="${pool}"]`))
        await new Promise((r) => setTimeout(r, 50));
      document.querySelector(`#feed-list [data-pool="${pool}"]`).click();
      return window.pweRows();
    }, COINS.new.pool),
    [],
  );

  // The P&L box: every list is a tab, and each shows its own trades.
  await page.evaluate(() => document.querySelector("#top-chart-full").click());
  const box = page.locator("#chart-pnl");
  await box.locator("[data-pnlarea]").first().waitFor();
  const lists = await page.evaluate(() =>
    [...document.querySelectorAll(".tab[data-feed]")].map((t) =>
      t.textContent.trim(),
    ),
  );
  const names = await box.locator("[data-pnlarea]").allTextContents();
  assert.deepEqual([...names].sort(), ["All", ...lists].sort());
  assert.equal(await box.locator(".cp-symrow").count(), 4);
  if (dir) await box.screenshot({ path: `${dir}/pnl-all.png` });
  for (const [k, c] of [
    ["fomo", COINS.fomo],
    ["axiom", COINS.axiom],
    ["trending", COINS.trending],
    ["launch", COINS.new],
  ]) {
    // A slow press still counts although the box redraws meanwhile.
    await box.locator(`[data-pnlarea="${k}"]`).click({ delay: 300 });
    assert.deepEqual(
      await box.locator(".cp-symrow .cp-link").allTextContents(),
      [c.symbol],
    );
    assert.equal(
      await box.locator(`[data-pnlarea="${k}"]`).getAttribute("aria-pressed"),
      "true",
    );
  }
  if (dir) await box.screenshot({ path: `${dir}/pnl-launch.png` });
  // Sold once from New pairs: one closed trade there, none under FOMO.
  await box.locator('[data-pnlarea="new"]').click();
  assert.match(await box.locator(".cp-win").textContent(), /of 1 trade/);
  await box.locator('[data-pnlarea="fomo"]').focus();
  await page.keyboard.press("Enter");
  assert.match(await box.locator(".cp-win").textContent(), /no closed trades/);
  // The tabs stand right of SELL NOW and inside the box.
  const b = await box.boundingBox();
  const s = await box.locator(".cp-sellnow").boundingBox();
  const t = await box.locator(".cp-areas").boundingBox();
  assert.ok(t.x >= s.x + s.width && t.x + t.width <= b.x + b.width);

  // The pick and the Axiom list are kept; ✕ takes a coin off the list only.
  await page.reload();
  await box.locator('[data-pnlarea="fomo"][aria-pressed="true"]').waitFor({
    state: "attached",
  });
  await tab("axiom");
  await row(COINS.axiom).locator("[data-axdrop]").click();
  await row(COINS.axiom).waitFor({ state: "detached" });
  assert.ok((await book()).tokens[COINS.axiom.mint]);
  // An Axiom link in the search box works from any list.
  await tab("new");
  await page
    .locator("#search")
    .fill(`https://axiom.trade/t/${COINS.axiom.mint}?chain=sol`);
  await page.locator("#search").press("Enter");
  await row(COINS.axiom).waitFor();
  assert.ok(await page.locator('.tab[data-feed="axiom"].active').isVisible());
  // Auto reads all five by default.
  const on = await page.evaluate(() =>
    [...document.querySelectorAll("#scan-feeds input:checked")].map(
      (i) => i.value,
    ),
  );
  for (const k of ["new", "trending", "launch", "axiom", "fomo"])
    assert.ok(on.includes(k), k);
  assert.deepEqual(errors, []);
  console.log("areas smoke ok");
} finally {
  await browser.close();
  server.close();
}
