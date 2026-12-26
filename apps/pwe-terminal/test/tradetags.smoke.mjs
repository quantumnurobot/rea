// Browser test: 👥 every buyer and seller has a tag on the 2D and the 3D chart,
// also when none of them is a top holder. All market data is made up.
// Usage: node test/tradetags.smoke.mjs [screenshot-prefix]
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
const COINS = [1].map((i) => ({
  pool: addr(i),
  mint: addr(100 + i),
  sym: `TEST${i}`,
  traders: [11, 12, 13, 14].map((k) => addr(1000 * i + k, true)),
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
        // Traders 0-3 of 4 are ordinary wallets; the fifth is a top holder.
        tx_from_address: i % 5 === 4 ? c.holders[0] : c.traders[i % 5],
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
  // Seller tags in 3D show with 🟢 Buy zone only off.
  localStorage.setItem("pwe.buyOnly", "false");
  localStorage.setItem("pwe.hype.read", "false");
  localStorage.setItem("pwe.chain", '"solana"');
  localStorage.setItem("pwe.chainSol.v1", "true");
  localStorage.setItem("pwe.source", '"gecko"');
});
await page.reload();
await page.waitForSelector("#feed-list .row", { timeout: 30_000 });
await page.locator("#feed-list .row").first().click();
await page.evaluate(() => document.querySelector("#top-chart-full").click());
const [c] = COINS;
const short = (w) => `${w.slice(0, 4)}…${w.slice(-4)}`;
// Tags on screen in one layer, with a count of pairs that cover each other.
const read = (sel) =>
  page.evaluate((s) => {
    const l = [...document.querySelectorAll(`${s} .trade-tag`)]
      .filter((e) => !e.hidden && e.offsetParent)
      .map((e) => ({
        text: e.innerText.trim(),
        href: e.href,
        r: e.getBoundingClientRect(),
        holder: !!e.dataset.holder,
        coin: !!e.querySelector("img.coin"),
      }));
    let hits = 0;
    l.forEach(({ r: a }, i) =>
      l.slice(i + 1).forEach(({ r: b }) => {
        if (
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1
        )
          hits++;
      }),
    );
    return { tags: l, hits };
  }, sel);
const wait = (sel, n = 5) =>
  page.waitForFunction(
    ([s, k]) =>
      [...document.querySelectorAll(`${s} .trade-tag`)].filter(
        (e) => !e.hidden && e.offsetParent,
      ).length >= k,
    [sel, n],
    { timeout: 20_000 },
  );
const check = async (sel, name) => {
  await wait(sel);
  const { tags, hits } = await read(sel);
  for (const t of tags)
    assert.match(t.text, /^\w{4}…\w{4} (BUY|SELL) \$50\.00$/);
  const plain = c.traders.map(short);
  assert.ok(
    tags.some((t) => plain.includes(t.text.slice(0, 9))),
    `${name}: ordinary wallets have no tag`,
  );
  assert.ok(tags.some((t) => /BUY/.test(t.text)));
  assert.ok(tags.some((t) => /SELL/.test(t.text)));
  assert.ok(tags.every((t) => /\/tx\//.test(t.href)));
  assert.ok(
    tags.every((t) => t.coin),
    `${name}: the coin's picture is on every tag`,
  );
  assert.equal(hits, 0, `${name}: tags cover each other`);
  console.log(`${name}: ${tags.length} tags`);
};
await check("#trade-tags", "2D");
if (shot) await page.screenshot({ path: `${shot}-2d.png` });
await page.evaluate(() => document.querySelector('[data-view="3d"]').click());
await page.waitForTimeout(1_500);
await check("#chart3d", "3D");
if (shot) await page.screenshot({ path: `${shot}-3d.png` });
// One switch for both charts, and it is remembered.
const flip = () =>
  page.evaluate(() => document.querySelector("[data-c3='tags']").click());
await flip();
assert.equal((await read("#chart3d")).tags.length, 0);
assert.equal(
  await page.evaluate(() => localStorage.getItem("pwe.tradeTags")),
  "false",
);
await flip();
await wait("#chart3d");
// Tags switched off before 2026-12-26 left the holder marks on: a reload puts
// those away too, once. Both ways the tag switch is at the front of the row.
await page.evaluate(() => {
  localStorage.setItem("pwe.tradeTags", "false");
  localStorage.setItem("pwe.holderTrades", "true");
  localStorage.removeItem("pwe.tagsOff.v1");
});
await page.reload();
const holderSwitch = () =>
  page.getAttribute("#tf-float [data-holdertrades]", "aria-pressed");
assert.equal(await holderSwitch(), "false", "holder marks went off too");
assert.ok(
  await page.$eval("#tf-float", (f) =>
    f.firstElementChild.matches("[data-tradetags]"),
  ),
  "the tag switch is the first button",
);
await page.evaluate(() =>
  document.querySelector("#tf-float [data-holdertrades]").click(),
);
await page.reload();
assert.equal(await holderSwitch(), "true", "🏷 on its own is remembered");
assert.deepEqual(errors, []);
await browser.close();
server.close();
