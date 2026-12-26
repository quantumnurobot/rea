// Browser test: 🌊 the wave demo and the Elliott strategy's full wave, on
// simulated data only. Every outside request is refused.
// Usage: node test/wavedemo.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const shot = process.argv[2];
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1200 },
  deviceScaleFactor: shot ? 2 : 1,
});
const errors = [];
ctx.setDefaultTimeout(8_000);
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
await ctx.route("**/*", (r) =>
  r.request().url().startsWith(base) ? r.continue() : r.abort(),
);
const snap = async (name) => {
  if (shot) await page.screenshot({ path: `${shot}-${name}.png` });
};
const paperBook = () =>
  page.evaluate(() =>
    JSON.stringify(
      Object.entries(localStorage).filter(([k]) => /paper|stops/.test(k)),
    ),
  );

try {
  // A session that began 25 minutes ago, so its coins have waves already.
  await page.addInitScript(() => {
    if (localStorage.getItem("pwe.sim")) return;
    localStorage.setItem(
      "pwe.sim",
      JSON.stringify({
        start: Math.floor(Date.now() / 1000) - 1500,
        seed: 7,
        realistic: true,
      }),
    );
    localStorage.setItem("pwe.view", '"chart"');
    localStorage.setItem("pwe.strategy", '"elliott"');
    localStorage.setItem("pwe.elliott.mode", '"quick"');
  });
  await page.goto(`${base}/?sim=1`);
  await page.locator("#feed-list .row").first().click();
  await page.waitForFunction(
    () => /[1-9]/.test(document.querySelector("#strat-steps")?.textContent),
    null,
    { timeout: 15_000 },
  );

  // 1. The strategy reads the simulated coin on screen.
  assert.match(await page.textContent("#strat-steps"), /Wave 0 to 1/);
  assert.match(await page.textContent("#strat-steps"), /38\.2% pullback/);
  assert.match(await page.textContent("#strat-steps"), /given up after 5 min/);
  assert.equal(await page.isVisible("#wave-step"), true);
  assert.equal(await page.isVisible("#strat-buy"), false, "no buy button");
  await page.selectOption("#wave-back", "50");
  await page.waitForFunction(() =>
    /50% pullback/.test(document.querySelector("#strat-steps").textContent),
  );
  await page.selectOption("#elliott-mode", "swing");
  await page.waitForFunction(() =>
    /given up after 15 min/.test(
      document.querySelector("#strat-steps").textContent,
    ),
  );
  assert.equal(await page.isVisible("#wave-step"), false);
  await page.selectOption("#elliott-mode", "quick");
  await page.selectOption("#wave-back", "38.2");
  await snap("strategy");

  // 2. The demo: the three orders of the textbook wave, in order.
  await page.click("#wave-demo-open");
  await page.waitForSelector("#wave-demo:not([hidden])");
  assert.match(await page.textContent("#wave-demo"), /SIMULATED/);
  const texts = () =>
    page.$$eval("#wd-orders tr td:nth-child(2)", (a) =>
      a.map((x) => x.textContent).reverse(),
    );
  for (let i = 0; i < 3; i++) await page.click("#wd-next");
  assert.deepEqual(await texts(), ["SELL WAVE 1", "BUY WAVE 2", "SELL WAVE 3"]);
  await snap("demo");

  // 3. 👛 The switch takes the wallet address off, and stays off.
  const cols = () =>
    page.$$eval("#wd-orders tr:first-child td", (a) => a.length);
  assert.match(await page.textContent("#wd-orders"), /Demo/);
  assert.equal(await cols(), 5);
  await page.click("#wd-wallet");
  assert.doesNotMatch(await page.textContent("#wd-orders"), /Demo/);
  assert.equal(await cols(), 4);
  assert.match(await page.textContent("#wd-wallet"), /off/);
  await page.click("#wd-close");
  const lastCell = page.locator("#trades li > a:last-child").first();
  assert.equal(await lastCell.isVisible(), false, "trades list: hidden too");
  await page.evaluate(() => document.querySelector("#chart-full").click());
  await page.waitForFunction(
    () => document.querySelectorAll(".trade-tag:not([hidden])").length > 2,
    null,
    { timeout: 15_000 },
  );
  await page.waitForTimeout(1200);
  const tags = () =>
    page.$$eval("#trade-tags .trade-tag span", (a) =>
      a.map((x) => x.textContent),
    );
  assert.ok(
    (await tags()).every((t) => /^(BUY|SELL)/.test(t)),
    "2D tags",
  );
  await snap("addresses-off");
  // The switch comes first in the chart's button row: no sideways scrolling.
  assert.ok(
    await page.$eval("#tf-float", (f) => {
      const b = f.firstElementChild;
      return b.matches("[data-simwallets]") && f.scrollLeft === 0;
    }),
    "the wallet switch is the first button",
  );
  await page.click("#tf-float [data-simwallets]");
  await page.waitForTimeout(1200);
  assert.ok(
    (await tags()).every((t) => /…/.test(t)),
    "addresses are back",
  );

  // The top holders' line and marks follow the wallet switch too, and
  // switching the trade tags off leaves no other trade tags behind.
  const strip = () => page.textContent("#holders-strip .hold-lead");
  const press = (k) =>
    page.evaluate(
      (k) => document.querySelector(`#tf-float [data-${k}]`).click(),
      k,
    );
  assert.match(await strip(), /…/, "holder line: address shown");
  await press("simwallets");
  assert.doesNotMatch(await strip(), /…/, "holder line: address hidden");
  await press("tradetags");
  await page.waitForTimeout(1200);
  assert.equal(
    await page.locator(".trade-tag:visible, #holder-marks > *").count(),
    0,
    "trade tags off: nothing left on the chart",
  );
  await press("holdertrades");
  await page.waitForFunction(() => {
    const t = document.querySelector("#holder-marks").textContent;
    return /BUY|SELL/.test(t) && !t.includes("…");
  });
  await press("holdertrades");
  await press("tradetags");
  await press("simwallets");

  // 4. Take-profit steps, a random coin, the scores and the search.
  await page.evaluate(() => document.querySelector("#wave-demo-open").click());
  await page.click('[data-wd="speed:swing"]');
  for (let i = 0; i < 3; i++) await page.click("#wd-next");
  assert.equal((await texts())[2], "SELL WAVE 3");
  await page.click("#wd-scorebtn");
  assert.match(await page.textContent("#wd-score"), /200 random made-up coins/);
  await page.click('[data-wd="plan:steps"]');
  await page.click("#wd-next");
  assert.match((await texts())[0], /SELL (TP1|TRAILING)/);
  await page.click('[data-wd="path:random"]');
  await page.click("#wd-best");
  await page.waitForFunction(
    () =>
      /Tried \d+ settings/.test(
        document.querySelector("#wd-score").textContent,
      ),
    null,
    { timeout: 60_000 },
  );
  await snap("steps");
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#wave-demo"), false);

  // 5. A phone: nothing wider than the screen.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.querySelector("#wave-demo-open").click());
  const over = await page.$eval(
    ".wd-card",
    (e) => e.scrollWidth - e.clientWidth,
  );
  assert.ok(over <= 1, `card is ${over}px too wide on a phone`);
  await snap("phone");
  assert.deepEqual(errors, []);
  console.log("wavedemo smoke ok");
} finally {
  await browser.close();
  server.close();
}
