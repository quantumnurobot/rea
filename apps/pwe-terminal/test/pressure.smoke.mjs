// Browser test for the ⚖️ buy/sell pressure bars under the candles, in the
// launch simulator. Usage: node test/pressure.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];

async function open(viewport) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: shot ? 2 : 1,
  });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.evaluate(() => {
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.hype.read", "false");
    localStorage.setItem("pwe.popout", "false");
  });
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");
  if (shot)
    await page.addStyleTag({ content: "#hype-pop{display:none!important}" });
  return page;
}
const says = (page, re) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector("#low-tag");
      return !el.hidden && new RegExp(s).test(el.innerText);
    },
    re,
    { timeout: 20_000 },
  );
const PRESSURE = "Buy/sell pressure bought \\$.* sold \\$";

const page = await open({ width: 1500, height: 900 });
await page.locator("#feed-list .row").first().click();
await page.evaluate(() => document.querySelector("#top-chart-full").click());
await says(page, PRESSURE);
if (shot) {
  await page.waitForTimeout(25_000);
  await page.screenshot({ path: `${shot}-pressure.png` });
}
// The label sits inside the chart, and a click swaps to volume and back.
const inside = await page.evaluate(() => {
  const t = document.querySelector("#low-tag").getBoundingClientRect();
  const c = document.querySelector("#chart").getBoundingClientRect();
  return t.left >= c.left && t.right <= c.right && t.bottom < c.bottom;
});
assert.ok(inside, "the label is inside the chart");
await page.click("#low-tag");
await says(page, "^▮ Volume \\$[\\d.KM]+$");
await page.reload();
await says(page, "^▮");
await page.evaluate(() => document.querySelector("#top-chart-full").click());
await says(page, "^▮ Volume \\$[\\d.KM]+$");
await page.evaluate(() => document.querySelector("#low-tag").click());
await says(page, PRESSURE);
// 👁 Lines hides the bars and the label.
const lines = () =>
  page.evaluate(() => {
    document.querySelector("[data-linespop]").click();
    document.querySelector("#lines-pop [data-linecat='volume']").click();
    document.querySelector("[data-linespop]").click();
    return document.querySelector("#low-tag").hidden;
  });
assert.equal(await lines(), true);
assert.equal(await lines(), false);
// Every timeframe shows pressure, or says why it shows volume.
for (const tf of ["5s", "1m", "15m", "1h"]) {
  await page.evaluate(
    (t) => document.querySelector(`#tf [data-tf='${t}']`).click(),
    tf,
  );
  await page.waitForFunction(
    (t) => document.querySelector("#chart-status").textContent.startsWith(t),
    tf,
  );
  await says(page, `${PRESSURE}|no buy/sell split`);
  console.log(tf, await page.locator("#low-tag").innerText());
}
assert.deepEqual(page.errors, []);

const phone = await open({ width: 390, height: 844 });
await phone.locator("#feed-list .row").first().click();
await says(phone, "^⚖️ \\d+% buying$");
if (shot) {
  await phone.locator("#chart").scrollIntoViewIfNeeded();
  await phone.waitForTimeout(3_000);
  await phone.screenshot({ path: `${shot}-phone.png` });
}
assert.deepEqual(phone.errors, []);
await browser.close();
server.close();
console.log("pressure bars OK");
