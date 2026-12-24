// Browser test for 🔗 AutoBundle in the launch simulator: it finds an original
// coin, Auto buys that coin and no other, and stopping leaves nothing running.
// Usage: node test/bundle.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
const ctx = await browser.newContext({
  viewport: { width: 1500, height: 900 },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route(/^https:|^wss:/, (r) => r.abort());
const URL0 = `http://127.0.0.1:${port}`;
await page.goto(`${URL0}/js/config.js`);
await page.evaluate(() => {
  for (const [k, v] of Object.entries({
    "pwe.sim.realistic": false,
    "pwe.popout": false,
    "pwe.hype.read": false,
    "pwe.pumpLive": false,
  }))
    localStorage.setItem(k, JSON.stringify(v));
});
await page.goto(`${URL0}/?sim=1`);
await page.waitForFunction(() => window.pweBundle?.());
const st = () => page.evaluate(() => window.pweBundle());

// Off at first; the coin turns.
assert.equal((await st()).on, false);
assert.ok(await page.locator("#bundle-bar").isHidden());
const turn = () =>
  page.evaluate(
    () => getComputedStyle(document.querySelector(".pwe-coin-spin")).transform,
  );
const t0 = await turn();
await page.waitForTimeout(300);
assert.notEqual(await turn(), t0, "the coin rotates");

// Create it with a name. The picks are noted from the start.
await page.evaluate(() => {
  window.followed = new Set();
  setInterval(() => {
    const p = window.pweBundle().lead.pick;
    if (p) window.followed.add(p.mint);
  }, 20);
});
await page.click("#bundle-btn");
await page.fill("#bundle-name", "My <b>Bundle</b>");
await page.click("#bundle-go");
let s = await st();
assert.ok(s.on);
assert.match(await page.locator("#auto-btn").innerText(), /ON/);
assert.equal(
  await page.locator("#bundle-name-out b").count(),
  0,
  "name is text",
);
await page.waitForFunction(() => window.pweBundle().lead.pick, null, {
  timeout: 90_000,
});
if (shot) await page.screenshot({ path: `${shot}-panel.png` });
await page.click("#bundle-close");

// Every Auto buy is the coin it followed at the time.
await page.waitForFunction(() => window.pweBundle().term?.holding, null, {
  timeout: 240_000,
});
if (shot) await page.screenshot({ path: `${shot}-hold.png` });
const held = await page.evaluate(() =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith("pwe.paper.sim"))
    .flatMap((k) => JSON.parse(localStorage[k]).history || [])
    .filter((h) => h.side === "buy")
    .map((h) => h.token),
);
assert.ok(held.length);
const followed = new Set(await page.evaluate(() => [...window.followed]));
for (const t of held)
  assert.ok(followed.has(t), "bought only what it followed");

// Stop: AutoBundle and Auto are off, the old scan list is back, trade kept.
await page.click("#bundle-stop");
s = await st();
assert.equal(s.on, false);
assert.match(await page.locator("#auto-btn").innerText(), /OFF/);
assert.equal(await page.locator("#scan-mode").inputValue(), "strategy");
// Auto's own button ends it as well.
await page.click("#bundle-btn");
await page.click("#bundle-go");
assert.ok((await st()).on);
await page.click("#auto-btn");
assert.equal((await st()).on, false);
assert.deepEqual(errors, []);
await browser.close();
server.close();
console.log("bundle smoke: ok");
