// Browser test: 🏅 the top five are followed by themselves on paper, show their
// trades and link to Solscan. All market data is made up (no network).
// Usage: node test/topfive.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const wal = (c) => c.repeat(43);
const now = Date.now();
// Seven wallets in profit, W1 the most, each on three coins.
const book = { coins: {}, wallets: {} };
for (const s of ["CATX", "DOGY", "FROG"])
  book.coins[`${s}pump`] = { symbol: s, at: now, last: now, ids: [] };
const ids = ["A", "B", "C", "D", "E", "F", "G"].map(wal);
ids.forEach((w, i) => {
  book.wallets[w] = { seen: now - i * 6e5, coins: {} };
  ["CATX", "DOGY", "FROG"].forEach((s, k) => {
    book.wallets[w].coins[`${s}pump`] = {
      held: 0,
      cost: 0,
      pnl: k === 2 ? -120 : 4000 - i * 500 + k * 90,
      sold: 9000,
      unseen: 0,
      buys: 2 + k,
      sells: 1 + k,
      flips: 0,
      buyAt: now - 9e5,
      at: now - (i + k) * 6e5,
    };
  });
});
const mine = [wal("H")];

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1500, height: 1000 },
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route(/^https:|^wss:/, (r) =>
  r.fulfill({ status: 404, contentType: "application/json", body: "{}" }),
);
await page.goto(`http://127.0.0.1:${port}/`);
await page.evaluate(
  ([b, m]) => {
    localStorage.clear();
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    set("pwe.chain", "solana");
    set("pwe.chainSol.v1", true);
    set("pwe.hype.read", false);
    set("pwe.track.book", b);
    set(
      "pwe.lead.wallets",
      m.map((wallet) => ({ name: "Picked", wallet })),
    );
  },
  [book, mine],
);
await page.reload();
await page.waitForFunction(() => window.pweWallets?.().top?.length === 5);
const auto = () =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("pwe.lead.auto")).map((l) => l.wallet),
  );
const leaders = () =>
  page.evaluate(() => window.pweDevTrader().leaders.map((l) => l.wallet));
assert.deepEqual(await auto(), ids.slice(0, 5));
// His own pick stays, the five come on top of it.
assert.deepEqual(await leaders(), [...mine, ...ids.slice(0, 5)]);

await page.evaluate(() => document.getElementById("wt-tab").click());
assert.equal(await page.locator("#wt-top tr").count(), 5);
const first = page.locator("#wt-top tr").first();
assert.equal(
  await first.locator("a").getAttribute("href"),
  `https://solscan.io/account/${ids[0]}`,
);
await first.locator("[data-wtlook]").click();
const seen = page.locator("#wt-top .wt-look");
assert.match(await seen.innerText(), /CATX[\s\S]*\+\$4,000/);
assert.match(await seen.innerText(), /FROG[\s\S]*−\$120/);
assert.match(await seen.locator("a").getAttribute("href"), /#defiactivities$/);
if (process.argv[2])
  await page
    .locator("#wt-panel")
    .screenshot({ path: `${process.argv[2]}-panel.png` });
await first.locator("[data-wtlook]").click();
assert.equal(await page.locator(".wt-look").count(), 0);

// ✕: the next one moves up, also after a reload. Put back undoes it.
await page.locator("[data-wtout]").first().click();
assert.deepEqual(await auto(), ids.slice(1, 6));
await page.reload();
await page.waitForFunction(() => window.pweWallets?.().top?.length === 5);
assert.deepEqual(await auto(), ids.slice(1, 6));
await page.evaluate(() => document.getElementById("wt-tab").click());
await page.locator("#wt-back").click();
assert.deepEqual(await auto(), ids.slice(0, 5));

// The switch: off follows only his own pick.
await page.locator("#wt-auto").uncheck();
assert.deepEqual(await leaders(), mine);
assert.equal(await page.locator("#wt-top-box").isVisible(), false);
await page.locator("#wt-auto").check();
assert.equal((await leaders()).length, 6);

await page.setViewportSize({ width: 390, height: 800 });
await page.waitForTimeout(300);
if (process.argv[2])
  await page.screenshot({ path: `${process.argv[2]}-phone.png` });
assert.deepEqual(errors, []);
await browser.close();
server.close();
console.log("top five smoke: ok");
