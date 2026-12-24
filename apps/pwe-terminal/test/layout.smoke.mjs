// Browser test: the page never scrolls sideways, the edge tabs never cover the
// trade panel, and on phones they are a bottom bar that still opens its panels.
// Usage: node test/layout.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];

async function check(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector("#trade-panel, .side .panel");
  await page.waitForTimeout(1500);
  if (shot) await page.screenshot({ path: `${shot}-${width}.png` });

  const m = await page.evaluate(() => {
    const box = (e) => e.getBoundingClientRect();
    const shown = (sel) =>
      [...document.querySelectorAll(sel)].filter((e) => box(e).width).length;
    return {
      page: document.documentElement.scrollWidth,
      side: Math.max(
        ...[...document.querySelectorAll(".side > *")].map((e) => box(e).right),
      ),
      connect: box(document.querySelector("#connect")).right,
      tabs: [...document.querySelectorAll(".trades-tab")].map((e) => {
        const r = box(e);
        return { left: r.left, right: r.right, bottom: r.bottom };
      }),
      head: shown(".feed-head > span"),
      row: shown("#feed-list .row:first-child > span"),
    };
  });
  assert.ok(m.page <= width, `${width}px: page is ${m.page}px wide`);
  assert.ok(m.connect <= width, `${width}px: wallet button is cut off`);
  assert.equal(m.tabs.length, 5);
  assert.equal(m.head, m.row, `${width}px: header and rows differ`);
  if (width <= 760) {
    assert.equal(m.head, 5);
    const tabs = m.tabs.sort((a, b) => a.left - b.left);
    tabs.forEach((t, i) => {
      assert.ok(Math.abs(t.bottom - height) <= 1, "tab sits at the bottom");
      if (i) assert.ok(t.left >= tabs[i - 1].right - 1, "tabs overlap");
    });
    await page.locator("#trades-tab").click();
    await page.waitForSelector("#trades-panel:not([hidden])");
  } else {
    const left = Math.min(...m.tabs.map((t) => t.left));
    assert.ok(m.side <= left, `${width}px: edge tabs cover the trade panel`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await Promise.all([
    check(360, 740),
    check(390, 844),
    check(820, 1100),
    check(1440, 900),
    check(1920, 1080),
  ]);
  console.log("layout smoke: ok");
} finally {
  await browser.close();
  server.close();
}
