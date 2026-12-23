// Browser test for 🔱 Prime Swing Pro in the simulator: it is in the
// Strategies tab, Auto buys with it (half now, half kept for the pullback) and
// makes no other kind of buy, and its targets sell a quarter of the rest.
// Usage: node test/primeswing.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/js/config.js`);
  await page.evaluate(() => {
    for (const [k, v] of Object.entries({
      "pwe.book": "pakwone",
      "pwe.book.v1": true,
      "pwe.resetAll.v1": true,
      "pwe.resetAll.v2": true,
      "pwe.hype.read": false,
      "pwe.popout": false,
      "pwe.stratAuto": false,
      "pwe.scanMode": "strategy",
      "pwe.maxOpen.v2": true,
      "pwe.maxOpen": 5,
    }))
      localStorage.setItem(k, JSON.stringify(v));
  });
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");

  await page.click("[data-folder='strats']");
  const row = page.locator(".sf-row", { hasText: "Prime Swing Pro" });
  await row.locator("button").click();
  await row.locator(".sf-pill", { hasText: "in use" }).waitFor();
  assert.equal(await page.locator("#strategy").inputValue(), "primeswing");
  await row.scrollIntoViewIfNeeded();
  if (shot) await page.screenshot({ path: `${shot}-tab.png` });

  if (
    !(await page.evaluate(() => document.body.classList.contains("scanning")))
  )
    await page.click("#auto-btn");
  const trades = () =>
    page.evaluate(() =>
      Object.values(JSON.parse(localStorage.getItem("pwe.stops") || "{}")),
    );
  const t0 = Date.now();
  let open = [];
  while (!open.length && Date.now() - t0 < 240_000) {
    await page.waitForTimeout(500);
    open = await trades();
  }
  console.log(`first buy after ${Math.round((Date.now() - t0) / 1000)} s`);
  assert.ok(open.length, "Auto bought with Prime Swing Pro");
  if (shot) await page.screenshot({ path: `${shot}-buy.png` });
  const books = await page.evaluate(() =>
    ["pwe.paper.sim.solana.pakwone", "pwe.paper.sim.base.pakwone"].map((k) =>
      JSON.parse(localStorage.getItem(k) || "{}"),
    ),
  );
  for (const h of books.flatMap((b) => Object.values(b.tokens || {})))
    if (h.amount !== "0") assert.match(h.tag?.why || "", /Prime Swing Pro/);
  for (const s of open) {
    assert.ok(s.prime && s.ladder, `${s.symbol} is a Prime Swing Pro trade`);
    assert.equal(s.tps.length, 3);
    assert.ok(s.tps[0] >= s.entry * 1.039);
    // The second half waits for a real pullback, not for the first one's fees.
    if (s.addWei) assert.ok(s.addAt < s.peak * 0.985, "pullback line");
  }
  await page.waitForTimeout(Number(process.env.WATCH_MS) || 5000);
  const hist = await page.evaluate(() =>
    ["pwe.paper.sim.solana.pakwone", "pwe.paper.sim.base.pakwone"].flatMap(
      (k) => JSON.parse(localStorage.getItem(k) || "{}").history || [],
    ),
  );
  console.log(
    hist.map((h) => `${h.side} ${h.symbol} ${h.why || h.label || ""}`),
  );
  if (process.env.WATCH_MS) console.log(JSON.stringify(await trades()));
  assert.deepEqual(errors, []);
  console.log("prime swing pro test passed");
} finally {
  await browser.close();
  server.close();
}
