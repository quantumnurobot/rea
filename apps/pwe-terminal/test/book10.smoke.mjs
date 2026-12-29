// "add trades to maximum to 10 coins and create a paper trading account and
// adjust the qty of solana needed" (Eugenius, 2026-12-28): 🔟 PWE 10 Coins
// holds ten coins, by hand and by Auto. "increase to 10 coin offering and
// monitoring" (2026-12-29): so do the other accounts, with one number for all.
// node test/book10.smoke.mjs [shot.png]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const NOW = Date.parse("2026-12-28T16:00:00Z");
const OLD = "pwe.paper.sim.solana.pakwone";
const oldBook = {
  eth: "30000000000000000000",
  startEth: "33",
  tokens: {},
  history: [],
  closed: [],
};

async function open() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date(NOW) });
  await page.addInitScript(
    ([key, book, start]) => {
      if (localStorage.getItem("seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      set("seeded", true);
      set("pwe.hype.read", false);
      set("pwe.source", "sim");
      set("pwe.sim.quick", true); // simulator kept on opening
      for (const k of [
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v2",
      ])
        set(k, true);
      set("pwe.book", "pakwone");
      set("pwe.gatesOff", true);
      set("pwe.signals", { auto: false, maxOpen: 3, on: false });
      set("pwe.sim", { start, seed: 14, realistic: false, pwe: false });
      set(key, book);
    },
    [OLD, oldBook, NOW / 1000 - 1800],
  );
  const run = async (s) => {
    for (let i = 0; i < s; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const get = (k) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  const pick = async (name) => {
    await page.evaluate((v) => {
      const s = document.querySelector("#book-pick");
      s.value = v;
      s.dispatchEvent(new Event("change"));
    }, name);
    await run(8);
    assert.equal(await get("pwe.book"), name);
  };
  // Coins held in a book, on both chains.
  const held = async (name = "pwe10") => {
    let n = 0;
    for (const ch of ["solana", "base"]) {
      const b = await get(`pwe.paper.sim.${ch}.${name}`);
      for (const h of Object.values(b?.tokens || {}))
        if (BigInt(h.amount) > 0n) n++;
    }
    return n;
  };
  // Trades of $500 put straight into the open book, without exits.
  const hold = (n) =>
    page.evaluate(async (n) => {
      const sim = await import("./js/sim.js");
      const paper = await import("./js/paper.js");
      const all = [...(await sim.newPools()), ...(await sim.trendingPools())];
      const seen = new Set();
      for (const p of all) {
        if (seen.size >= n) break;
        if (
          seen.has(p.token.address) ||
          sim.chainOf(p.token.address) !== "solana"
        )
          continue;
        seen.add(p.token.address);
        paper.applyTrade({
          side: "buy",
          token: p.token.address,
          symbol: p.token.symbol,
          decimals: 18,
          amountIn:
            BigInt(Math.round((500 / sim.NATIVE.solana.usd) * 1e9)) * 10n ** 9n,
          amountOut:
            BigInt(Math.round((500 / Number(p.priceUsd)) * 1e6)) * 10n ** 12n,
          usdIn: 500,
          usdOut: 500,
        });
      }
      return seen.size;
    }, n);
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await run(12);
  return { page, run, get, pick, held, hold, errors, close: () => ctx.close() };
}
const options = (page) => page.locator("#qo-maxopen option").count();
const chosen = (page) => page.locator("#qo-maxopen").inputValue();

try {
  {
    const { page, run, get, pick, held, hold, errors, close } = await open();
    // Raised to ten once, in the account he uses; the money covers all ten.
    assert.equal(await options(page), 10);
    assert.equal(await chosen(page), "10");
    const size = () =>
      page.evaluate(
        () =>
          /up to ([\d.]+) SOL each/.exec(
            document.querySelector("#toasts").textContent,
          )?.[1],
      );
    const choose = async (n) => {
      await page.evaluate(() =>
        document.querySelector("#toasts").replaceChildren(),
      );
      await page.locator("#qo-maxopen").evaluate((s, n) => {
        s.value = n;
        s.dispatchEvent(new Event("change", { bubbles: true }));
      }, n);
      return size();
    };
    assert.equal(await choose("5"), "5.556"); // a fifth of the $5,000, as before
    assert.equal(await choose("10"), "2.723"); // $490: a tenth, 2% kept for fees
    await pick("pwe10");
    const usd = await page.evaluate(
      async () => (await import("./js/sim.js")).NATIVE.solana.usd,
    );
    const start = Number(await get("pwe.bookStart.pwe.paper.sim.solana.pwe10"));
    assert.ok(Math.abs(start * usd - 5100) < 0.01, `$${start * usd}`);
    assert.equal(await options(page), 10);
    assert.equal(await chosen(page), "10");

    // One number for every account, also after opening another one.
    await choose("9");
    await pick("pakwone");
    assert.equal(await chosen(page), "9");
    assert.match(
      await page.locator("[data-maxopen]").first().textContent(),
      /9 trades/,
    );
    assert.deepEqual(await get(OLD), oldBook);
    await pick("pwe10");
    assert.equal(await chosen(page), "9");

    // By hand: the tenth coin is bought, the eleventh is not.
    assert.equal(await hold(9), 9);
    const buy = async () => {
      const mine = Object.keys(
        (await get("pwe.paper.sim.solana.pwe10")).tokens,
      );
      const base = Object.keys(
        (await get("pwe.paper.sim.base.pwe10"))?.tokens || {},
      );
      const pool = await page.evaluate(
        async (have) => {
          const sim = await import("./js/sim.js");
          const rows = [
            ...document.querySelectorAll("#feed-list .row[data-pool]"),
          ];
          for (const r of rows) {
            const p = await sim.getPool(r.dataset.pool);
            if (!have.includes(p.token.address)) return r.dataset.pool;
          }
        },
        [...mine, ...base],
      );
      assert.ok(pool, "a coin not held yet");
      await page
        .locator(`#feed-list .row[data-pool="${pool}"]`)
        .first()
        .click();
      await run(3);
      await page.locator("#amount").evaluate((el) => {
        el.value = "0.5";
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await run(3);
      await page.evaluate(() => document.querySelector("#trade-btn").click());
      await run(3);
      return page.locator("#trade-status").textContent();
    };
    await page.locator('[data-feed="new"]').click();
    await run(3);
    await buy();
    assert.equal(await held(), 10, "ten coins by hand");
    if (process.argv[2]) {
      await run(12); // the banners are gone
      await page.screenshot({ path: process.argv[2] });
    }
    assert.match(await buy(), /holds 10 coins at once.*Nothing was bought/);
    assert.equal(await held(), 10, "not eleven");
    assert.deepEqual(errors, []);
    await close();
  }
  {
    // Auto buys past five and stops at ten, in the account he uses.
    const { page, run, held, hold, errors, close } = await open();
    assert.equal(await hold(8), 8);
    await page.evaluate(() => document.querySelector("[data-begin]").click());
    let most = 8;
    let full = 0; // seconds since all ten places were taken
    for (let t = 0; t < 3000; t += 5) {
      await run(5);
      const n = await held("pakwone");
      assert.ok(n <= 10, `${n} coins held`);
      most = Math.max(most, n);
      if (most === 10 && (full += 5) > 300) break;
    }
    console.log(`Auto held ${most} at most`);
    assert.ok(most > 8, "Auto bought with eight already held");
    assert.deepEqual(errors, []);
    await close();
  }
  console.log("book10 smoke ok");
} finally {
  await browser.close();
  server.close();
}
