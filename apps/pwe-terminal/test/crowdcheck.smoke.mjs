// Browser test for 🧠 the five checks before a buy: what they say about a live
// coin, that Auto's buy is held back or let through by them, and the switch.
// Usage: node test/crowdcheck.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const shot = process.argv[2];
const MINT = "DjUNWtkd13X9WArBXYnS4qjpRw5hic95665ZWcKvpump";
const cors = { "access-control-allow-origin": "*" };

async function open(url, set, answer = (r) => r.abort()) {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 1000 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, answer);
  await page.goto(`${base}js/config.js`);
  await page.evaluate((all) => {
    for (const [k, v] of Object.entries(all))
      localStorage.setItem(k, JSON.stringify(v));
  }, set);
  await page.goto(url);
  return page;
}
const tile = (page, n) => page.locator("#crowd .crowd-list > div").nth(n);

// A live coin: real-looking answers from DEX Screener, no X key.
async function live() {
  const pair = {
    chainId: "solana",
    dexId: "raydium",
    pairAddress: "9".repeat(40),
    baseToken: { address: MINT, symbol: "FARTCAT", name: "Fart Cat" },
    quoteToken: {
      address: "So11111111111111111111111111111111111111112",
      symbol: "SOL",
      name: "SOL",
    },
    priceUsd: "0.001",
    priceNative: "0.00001",
    txns: { m5: { buys: 40, sells: 15 }, h1: { buys: 90, sells: 60 }, h24: {} },
    volume: { h1: 9000, h24: 9000, m5: 900 },
    priceChange: { m5: 4, h1: 30 },
    liquidity: { usd: 60_000 },
    marketCap: 200_000,
    pairCreatedAt: Date.now() - 3 * 3_600_000,
    info: { socials: [] },
  };
  let themes = [
    { slug: "cat", name: "Cat", marketCapChange: { h1: 0.4 } },
    { slug: "ai", name: "AI", marketCapChange: { h1: 2 } },
  ];
  const answer = (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "api.dexscreener.com") return r.abort();
    const json = u.pathname.startsWith("/metas")
      ? themes
      : /profiles|boosts|takeovers/.test(u.pathname)
        ? [
            {
              chainId: "solana",
              tokenAddress: MINT,
              description: "<img src=x onerror=alert(1)> a silly cat",
            },
          ]
        : u.pathname.startsWith("/latest")
          ? { pairs: [pair] }
          : [pair];
    return r.fulfill({ headers: cors, json });
  };
  const set = {
    "pwe.early": false,
    "pwe.emaWave.v1": true,
    "pwe.source": "dexscreener",
    "pwe.chain": "solana",
    "pwe.hype.read": false,
  };
  const page = await open(base, set, answer);
  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector("#crowd .crowd-good");
  await page.waitForFunction(() =>
    /4 good of 4 read/.test(document.querySelector("#crowd").innerText),
  );
  assert.match(await tile(page, 0).innerText(), /73% buyers/);
  assert.match(await tile(page, 1).innerText(), /funny[\s\S]*guess/);
  assert.match(await tile(page, 2).innerText(), /Cat[\s\S]*\+0\.4%/);
  assert.match(
    await tile(page, 3).innerText(),
    /piling in[\s\S]*community took it over/,
  );
  assert.match(await tile(page, 4).innerText(), /needs X key/);
  assert.equal(await tile(page, 4).getAttribute("class"), "crowd-unknown");
  if (shot) await page.screenshot({ path: `${shot}-live.png` });
  // It stays in sight on the full-page chart and on a phone.
  await page.click("#chart-full");
  await page.waitForSelector("#chart-area.fullpage");
  assert.ok(await tile(page, 0).isVisible());
  if (shot) await page.screenshot({ path: `${shot}-full.png` });
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#crowd").scrollIntoViewIfNeeded();
  const box = await page.locator("#crowd").boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 390, "fits a phone");
  if (shot) await page.screenshot({ path: `${shot}-phone.png` });
  assert.deepEqual(page.errors, []);
  await page.context().close();

  // Themes that can't be read are unknown, not "no".
  themes = { error: "down" };
  const next = await open(base, set, answer);
  await next.locator("#feed-list .row").first().click();
  await next.waitForSelector("#crowd .crowd-good");
  assert.match(await tile(next, 2).innerText(), /not read/);
  await next.context().close();
}

// The simulator, with Green Only firing often: every Auto buy had passing
// checks, held-back ones say why, and the switch turns the rule off.
async function auto() {
  const page = await open(`${base}?sim=1`, {
    "pwe.book.v1": true,
    "pwe.beginOnly.v1": true,
    "pwe.emaWave.v1": true,
    "pwe.hype.read": false,
    "pwe.stratAuto": false,
    "pwe.stratAuto.v2": true,
    "pwe.strategy": "greenonly",
    "pwe.scanMode": "strategy",
    "pwe.maxOpen.v2": true,
    "pwe.maxOpen": 5,
    "pwe.forecast": false,
    "pwe.bundleCheck": false,
    "pwe.gatesOff": true,
    "pwe.early": false,
  });
  await page.waitForSelector("#feed-list li");
  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector("#crowd .crowd-list");
  assert.match(await page.locator("#crowd").innerText(), /simulated/);
  if (
    !(await page.evaluate(() => document.body.classList.contains("scanning")))
  )
    await page.click("#auto-btn");
  const bought = () =>
    page.evaluate(() => {
      const out = [];
      for (const k of Object.keys(localStorage)) {
        let v;
        try {
          v = JSON.parse(localStorage[k]);
        } catch {
          continue;
        }
        for (const h of Object.values(v?.tokens || {}))
          if (h?.tag?.crowd) out.push(h.tag.crowd);
      }
      return out;
    });
  const t0 = Date.now();
  let list = [];
  while (!list.length && Date.now() - t0 < 200_000) {
    await page.waitForTimeout(500);
    list = await bought();
  }
  console.log(
    `first buy after ${Math.round((Date.now() - t0) / 1000)} s`,
    list,
  );
  if (!list.length) console.log(await page.evaluate(() => window.pweWhy?.()));
  assert.ok(list.length, "Auto bought a coin that passed");
  for (const c of list) assert.ok(c.good >= 2 && c.is.sentiment !== "bad");

  await page.click("#crowd-gate");
  assert.match(await page.locator("#crowd-gate").innerText(), /OFF/);
  assert.match(await page.locator("#crowd").innerText(), /shown only/);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.crowdGate")),
    "false",
  );
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

try {
  await Promise.all([live(), process.env.ONLY === "live" || auto()]);
  console.log("five checks ok");
} finally {
  await browser.close();
  server.close();
}
