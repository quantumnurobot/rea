// Browser test for 🔕 Hide notifications, in the launch simulator (no market
// data needed). Usage: node test/notes.smoke.mjs [screenshot-prefix]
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
  const load = async () => {
    await page.goto(`http://127.0.0.1:${port}/?sim=1`);
    await page.waitForSelector("#feed-list .row .chain-tag");
  };
  // Read the whole New pairs list, not the 🌱 Early one, which can be empty.
  await ctx.addInitScript(() => localStorage.setItem("pwe.early", "false"));
  await load();
  const btn = page.locator("#notes-btn");
  const cards = page.locator("#toasts .toast:not(.error)");
  // Changing the practice book posts a card each time.
  let book = "";
  const post = async () => {
    const next = await page.$$eval(
      "#book-pick option",
      (l, cur) => l.map((o) => o.value).find((v) => v !== cur),
      book || (await page.locator("#book-pick").inputValue()),
    );
    book = next;
    await page.selectOption("#book-pick", next);
  };

  // Some cards wait for a price check, so wait for the count, not a moment.
  const hiddenCount = (n) =>
    page.waitForFunction((min) => {
      const t = document.querySelector("#notes-btn").textContent;
      return Number(t.match(/(\d+) hidden/)?.[1]) >= min;
    }, n);

  await post();
  await post();
  await cards.first().waitFor();
  if (shot) await page.screenshot({ path: `${shot}-shown.png` });
  // Nothing (a right-edge tab, a card) sits on top of the button.
  const onTop = () =>
    btn.evaluate((b) => {
      const r = b.getBoundingClientRect();
      return [r.left + 3, r.right - 3].every((x) =>
        b.contains(document.elementFromPoint(x, r.top + r.height / 2)),
      );
    });
  assert.ok(await onTop(), "button is not covered");

  await btn.click();
  assert.equal(await cards.count(), 0, "cards gone at once");
  await post();
  await post();
  await hiddenCount(2);
  assert.equal(await cards.count(), 0, "new cards stay hidden");
  if (shot) await page.screenshot({ path: `${shot}-hidden.png` });

  // An error still shows: SELL NOW with no coin open.
  await page.keyboard.press("Shift+S");
  assert.equal(await page.locator("#toasts .toast.error").count(), 1);

  await load();
  assert.match(await btn.innerText(), /hidden/i, "remembered after a reload");
  await post();
  await hiddenCount(1);
  assert.equal(await cards.count(), 0);

  await page.focus("#search");
  await page.keyboard.press("Shift+N");
  assert.equal(
    await btn.getAttribute("aria-pressed"),
    "true",
    "typing is safe",
  );
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("Shift+N");
  assert.equal(await btn.getAttribute("aria-pressed"), "false");
  assert.ok((await cards.count()) >= 1, "hidden cards come back");
  assert.match(await btn.innerText(), /Hide notifications/);
  assert.ok(await onTop(), "button is not covered");
  assert.deepEqual(errors, []);
  console.log("notes test passed");
} finally {
  await browser.close();
  server.close();
}
