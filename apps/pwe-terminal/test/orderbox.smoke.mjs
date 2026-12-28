// ⚡ Order box: floats on the chart, drags, hides (Eugenius, 2026-12-28).
// node test/orderbox.smoke.mjs [shot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];

try {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 1000 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await ctx.addInitScript(() => localStorage.setItem("pwe.early", "false"));
  const box = page.locator("#quick-order");
  const rect = () => box.boundingBox();
  const load = async () => {
    await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
    await page.waitForSelector("#feed-list .row .chain-tag");
    await page.locator("#feed-list .row").first().click();
    // The order box needs a tall chart: open it full page, as he uses it.
    await page.locator("#chart-popout").click();
    await box.waitFor();
    await page.waitForTimeout(1500); // let the chart settle
  };
  const near = (a, b, msg) =>
    assert.ok(
      Math.abs(a.x - b.x) < 3 && Math.abs(a.y - b.y) < 3,
      `${msg}: ${JSON.stringify([a, b])}`,
    );
  const drag = async (dx, dy) => {
    const h = await page.locator("#quick-order .ot-head b").boundingBox();
    await page.mouse.move(h.x + 8, h.y + 6);
    await page.mouse.down();
    await page.mouse.move(h.x + 8 + dx / 2, h.y + 6 + dy / 2);
    await page.mouse.move(h.x + 8 + dx, h.y + 6 + dy);
    await page.mouse.up();
  };

  await load();
  const home = await rect();
  if (shot) await page.screenshot({ path: `${shot}-default.png` });

  await drag(260, -60);
  const moved = await rect();
  near(moved, { x: home.x + 260, y: home.y - 60 }, "follows the mouse");
  assert.ok(Math.abs(moved.height - home.height) < 3, "not stretched");
  await page.waitForTimeout(1300);
  near(await rect(), moved, "stays where it was dropped");
  if (shot) await page.screenshot({ path: `${shot}-moved.png` });

  // Two quick presses on a size button must not send the box home.
  await page.locator('[data-otsize="2"]').dblclick();
  near(await rect(), moved, "buttons do not reset the spot");
  assert.match(
    await page.locator('[data-otsize="2"]').getAttribute("class"),
    /on/,
  );

  await page.locator("#ot-fold").click();
  assert.equal(await page.locator("#ot-buy").isVisible(), false);
  const tag = await rect();
  assert.ok(tag.height < 45 && tag.width < 200, "small tag");
  if (shot) await page.screenshot({ path: `${shot}-hidden.png` });
  await drag(40, 30); // the tag drags too, without opening
  assert.equal(await page.locator("#ot-buy").isVisible(), false);

  await load();
  assert.equal(await page.locator("#ot-buy").isVisible(), false, "remembered");
  await page.locator("#quick-order .ot-head b").click();
  assert.ok(await page.locator("#ot-buy").isVisible(), "a click opens it");

  // Thrown far off, the whole box is still inside the chart.
  await drag(3000, 3000);
  const r = await rect();
  const a = await page.locator("#chart-area").boundingBox();
  assert.ok(r.x + r.width <= a.x + a.width + 1, "inside, right");
  assert.ok(r.y + r.height <= a.y + a.height + 1, "inside, bottom");

  await page.locator("#quick-order .ot-head b").dblclick();
  near(await rect(), home, "double-click puts it back");

  // Hide and show work on the 3D chart's column too.
  await page.evaluate(() => document.querySelector('[data-view="3d"]').click());
  await page.locator("#c3-dock #ot-buy").waitFor();
  await page.locator("#ot-fold").click();
  assert.equal(await page.locator("#ot-buy").isVisible(), false);
  if (shot) await page.screenshot({ path: `${shot}-3d.png` });
  await page.locator("#ot-fold").click();
  assert.ok(await page.locator("#ot-buy").isVisible());
  assert.deepEqual(errors, []);
  console.log("order box test passed");
} finally {
  await browser.close();
  server.close();
}
