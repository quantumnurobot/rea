// Browser test: 🧪 the 12 practices at every run length, the loop, a reload
// mid-round and the saved results. Every outside request is refused.
// Usage: node test/practices.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
ctx.setDefaultTimeout(15_000);
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(e.message));
await ctx.route("**/*", (r) =>
  r.request().url().startsWith(base) ? r.continue() : r.abort(),
);
const snap = async (name) => {
  if (shot) await page.screenshot({ path: `${shot}-${name}.png` });
};
const log = () =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("pwe.practices.log") || "[]"),
  );
const run = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("pwe.practices.run")));
// Moves the round's start back, as if that much time had gone by.
const skip = (s) =>
  page.evaluate((s) => {
    const r = JSON.parse(localStorage.getItem("pwe.practices.run"));
    r.startedAt -= (s * 1000) / r.speed;
    localStorage.setItem("pwe.practices.run", JSON.stringify(r));
  }, s);
const rounds = (n) =>
  page.waitForFunction(
    (n) =>
      JSON.parse(localStorage.getItem("pwe.practices.log") || "[]").length ===
      n * 12,
    n,
  );

try {
  // 1. The top bar's button opens the table.
  await page.goto(`${base}/?sim=1`);
  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 1200 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
      "the full top bar doesn't make the page wider than the window",
    );
  }
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.click("#practices-btn");
  assert.equal(await page.locator("#pl-table > tbody").count(), 12);
  assert.match(await page.textContent("#practice-lab"), /SIMULATED/);
  await page.click('[data-pl="role:trader"]');
  assert.equal(await page.locator("#pl-table > tbody").count(), 4);
  await page.click('[data-pl="role:all"]');

  // 2. Every length: one round each, all 12 kept.
  await page.click('[data-pl="loop:false"]');
  const lengths = [
    [15, 45],
    [30, 90],
    [60, 180],
  ];
  for (const [i, [minutes, n]] of lengths.entries()) {
    await page.click(`[data-pl="minutes:${minutes}"]`);
    await page.click("#pl-go");
    assert.equal((await log()).length, i * 12);
    await skip(minutes * 60 - 40);
    await page.waitForFunction(
      (t) => document.querySelector("#pl-time").textContent.includes(t),
      `${n - 2} of ${n} results`,
    );
    assert.equal((await log()).length, i * 12, "not over yet");
    if (minutes === 15) await snap("running");
    await skip(60);
    await rounds(i + 1);
    const last = (await log()).slice(-12);
    assert.ok(last.every((x) => x.minutes === minutes && x.n === n));
    assert.equal(await run(), null, "once: it stops");
  }
  assert.match(await page.textContent("#pl-table"), /Hidden answer/);
  await page.click('[data-open="rugs"]');
  assert.match(await page.textContent(".pl-detail"), /Rugs avoided/);
  assert.match(await page.textContent(".pl-detail"), /3 finished rounds/);
  await snap("finished");

  // 3. The loop goes on by itself and survives a reload mid-round.
  await page.click('[data-pl="loop:true"]');
  await page.click('[data-pl="minutes:15"]');
  await page.click("#pl-go");
  await skip(890);
  await rounds(4);
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("pwe.practices.run"))?.round === 2,
  );
  await skip(300);
  const before = await run();
  await page.goto(`${base}/?sim=1&practices`);
  await page.waitForFunction(() =>
    /Round 2 .* 1[5-6] of 45/.test(
      document.querySelector("#pl-time").textContent,
    ),
  );
  assert.equal((await run()).seed, before.seed);
  // Closed for five hours: that round is kept, the missed ones aren't made up.
  await skip(5 * 3600);
  await rounds(5);
  await page.waitForTimeout(600);
  assert.equal((await log()).length, 60);
  assert.equal((await run()).round, 3);

  // 4. 60 times faster, with the panel closed, in real seconds.
  await page.click('[data-pl="speed:60"]');
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#practice-lab"), false);
  assert.match(await page.textContent("#practices-btn"), /\d+:\d\d/);
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("pwe.practices.log")).length === 72,
    null,
    { timeout: 30_000 },
  );

  // 5. The CSV, a stop that keeps nothing unfinished, and two clicks to delete.
  await page.click("#practices-btn");
  await page.click("#pl-go");
  const kept = (await log()).length;
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#pl-csv"),
  ]);
  const csv = (await readFile(await file.path(), "utf8")).trim().split("\n");
  assert.ok(csv.length > kept * 4);
  assert.match(csv[0], /^finished,role,practice,category/);
  await page.click("#pl-clear");
  assert.equal((await log()).length, kept);
  await page.click("#pl-clear");
  assert.equal((await log()).length, 0);

  // 6. A phone: nothing wider than the screen.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('[data-open="size"]');
  const over = await page.$eval(
    ".pl-card",
    (e) => e.scrollWidth - e.clientWidth,
  );
  assert.ok(over <= 1, `card is ${over}px too wide on a phone`);
  await snap("phone");
  assert.deepEqual(errors, []);
  console.log("practices smoke ok");
} finally {
  await browser.close();
  server.close();
}
