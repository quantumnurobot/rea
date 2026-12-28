// Browser test: a new chart opens with the current price in the middle and
// both axes scaled, on the terminal and in 🟢 Buy practice, and leaves your own
// drag and zoom alone. Usage: node test/pricecenter.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
const base = `http://127.0.0.1:${server.address().port}/`;

async function open(path, flags = {}) {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(base);
  await page.evaluate((f) => {
    for (const [k, v] of Object.entries({
      "pwe.early": false,
      "pwe.sim.realistic": false,
      "pwe.hype.read": false,
      "pwe.popout": false,
      ...f,
    }))
      localStorage.setItem(k, JSON.stringify(v));
  }, flags);
  await page.goto("about:blank");
  await page.goto(base + path);
  return page;
}
const middle = ({ y, h }, what) =>
  assert.ok(Math.abs(y / h - 0.5) < 0.02, `${what}: price at ${y} of ${h}`);

async function terminal() {
  const page = await open("?sim=1", { "pwe.tfLock": "5s" });
  await page.waitForSelector("#feed-list .row .chain-tag");
  const fit = () => page.evaluate(() => window.pweFit());
  const show = async (n) => {
    const was = await page.evaluate(() => location.hash);
    // In the page: the full-size chart covers the list.
    await page.evaluate(
      (k) => document.querySelectorAll("#feed-list .row")[k].click(),
      n,
    );
    await page.waitForFunction((h) => location.hash !== h, was);
    await page.waitForFunction(() =>
      document.querySelector("#chart-status").textContent.includes("candles ·"),
    );
    await page.waitForTimeout(400);
    return fit();
  };
  await show(0);
  await page.locator("button", { hasText: "Full chart" }).first().click();
  await page.waitForTimeout(600);
  // A spot on the candles that no card or tag covers.
  const free = () =>
    page.evaluate(() => {
      const c = document.querySelector("#chart").getBoundingClientRect();
      for (let y = 0.85; y > 0.3; y -= 0.03)
        for (let x = 0.1; x < 0.7; x += 0.03) {
          const at = { x: c.x + c.width * x, y: c.y + c.height * y };
          if (document.elementFromPoint(at.x, at.y)?.closest("#chart canvas"))
            return at;
        }
      throw new Error("the chart is covered");
    });
  for (const n of [1, 3]) {
    const f = await show(n);
    middle(f, `coin ${n}`);
    assert.ok(f.vis.to >= f.times[2], "the newest candle is in view");
    await page.waitForTimeout(2500);
    middle(await fit(), `coin ${n}, a moment later`);
    if (shot) await page.screenshot({ path: `${shot}-coin${n}.png` });
  }
  // A drag is his: the price stays where he put it.
  let at = await free();
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y - 120, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(4000);
  let f = await fit();
  assert.equal(f.centered, false);
  assert.ok(f.y / f.h < 0.42, `dragged up, price at ${f.y} of ${f.h}`);
  // Double-click, or the next coin, puts it back in the middle.
  at = await free();
  await page.mouse.dblclick(at.x, at.y);
  await page.waitForTimeout(400);
  middle(await fit(), "after a double-click");
  // The wheel zooms the time axis and auto-fit leaves it for a while.
  const width = (v) => v.vis.to - v.vis.from;
  const before = width(await fit());
  at = await free();
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(3500);
  f = await fit();
  assert.ok(width(f) < before * 0.95, `zoom kept: ${before} to ${width(f)}`);
  middle(await show(5), "the next coin");
  assert.equal(await page.locator("#tf-tag b").textContent(), "🔒 5s");
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function practice() {
  const page = await open("#buy-practice");
  await page.waitForSelector("#bl-chart canvas");
  const fit = () => page.evaluate(() => window.pweBuyLoop().fit());
  for (const n of [0, 4]) {
    await page.locator(".bl-coin").nth(n).click();
    await page.waitForTimeout(1500);
    middle(await fit(), `practice coin ${n}`);
    if (shot) await page.screenshot({ path: `${shot}-practice${n}.png` });
  }
  const box = await page.locator("#bl-chart").boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.7);
  const before = await fit();
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(2500);
  const f = await fit();
  assert.ok(
    f.vis.to - f.vis.from < (before.vis.to - before.vis.from) * 0.95,
    "zoom kept",
  );
  assert.deepEqual(page.errors, []);
  await page.close();
}

try {
  await terminal();
  await practice();
  console.log("pricecenter smoke ok");
} finally {
  await browser.close();
  server.close();
}
