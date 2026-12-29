// Browser test: no TradingView logo on any chart, and the credit the chart
// library's NOTICE asks for stays readable, with its link, in the page footer.
// Usage: node test/chartlogo.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startServer } from "../serve.mjs";

const squash = (s) => s.replace(/\s+/g, " ").trim();
const server = await startServer(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const shot = process.argv[2];
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`${url}?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");
  await page.locator("#feed-list .row").first().click();

  const noLogo = async (id) => {
    await page.locator(`#${id} canvas`).first().waitFor({ state: "attached" });
    // The library adds its logo a moment after the chart is drawn.
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(`#${id} #tv-attr-logo`).count(), 0, id);
  };
  await noLogo("chart");
  if (shot) await page.screenshot({ path: `${shot}-chart.png` });

  const credit = page.locator("#chart-credit");
  await credit.scrollIntoViewIfNeeded();
  assert.ok(await credit.isVisible(), "the credit is on the page");
  const notice = squash(
    readFileSync(
      new URL("../vendor/lightweight-charts.NOTICE", import.meta.url),
      "utf8",
    ),
  );
  // The notice's (с) is a Cyrillic letter; the page uses a plain c. The page
  // also writes a comma after the product name and a space before the link.
  const plain = (s) => squash(s).replace(/\(с\)/g, "(c)").replace(/™,/g, "™");
  assert.ok(plain(await credit.innerText()).includes(plain(notice)));
  assert.equal(
    await credit.locator("a").getAttribute("href"),
    "https://www.tradingview.com/",
  );
  if (shot) await page.screenshot({ path: `${shot}-credit.png` });

  await page.locator("#fxd-btn").click();
  await noLogo("fxd-chart");
  await page.goto(`${url}?sim=1&again#buy-practice`);
  await noLogo("bl-chart");
  assert.deepEqual(errors, []);
  console.log("chart logo smoke: ok");
} finally {
  await browser.close();
  server.close();
}
