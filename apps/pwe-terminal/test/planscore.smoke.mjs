// Browser test for 🏁 plan points in the simulator: the large notification,
// Keep, Get rid of (lines gone, Auto stays away, survives other coins), Undo.
// node test/planscore.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const ctx = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    localStorage.setItem("pwe.hype.read", "false");
    localStorage.setItem("pwe.early", "false"); // the full list of coins
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  await page.waitForSelector("#feed-list .row[data-pool]", {
    state: "attached",
  });
  await page.evaluate(() =>
    document.querySelector('.tab[data-feed="new"]').click(),
  );
  await page.waitForTimeout(3000);
  const read = () => page.evaluate(() => window.pwePlanScore());
  const lines = () =>
    page.evaluate(
      () =>
        window.pwePlan().lines.filter((l) => l.title.startsWith("📋")).length,
    );
  const go = (pool) =>
    page.evaluate(
      (k) =>
        document.querySelector(`#feed-list .row[data-pool="${k}"]`)?.click(),
      pool,
    );
  const picks = await page.evaluate(() =>
    [
      ...new Set(
        [...document.querySelectorAll("#feed-list .row[data-pool]")].map(
          (e) => e.dataset.pool,
        ),
      ),
    ].slice(0, 16),
  );
  const n = { keep: 0, drop: 0, none: 0 };
  const first = {};
  let lined = null;
  for (const pool of picks) {
    if (lined && Object.keys(first).length > 1) break;
    await go(pool);
    await page
      .waitForFunction(() => window.pwePlanScore().shown, null, {
        timeout: 7000,
      })
      .catch(() => {});
    const r = await read();
    n[r.shown || "none"]++;
    if (process.env.LOG)
      console.log(
        r.shown,
        r.points,
        r.why,
        r.parts?.map((p) => `${p.key} ${p.points}`).join(" "),
      );
    if (!r.shown) continue;
    assert.ok(r.points >= 0 && r.points <= 100);
    await page.waitForSelector("#plan-score.big", { timeout: 3000 });
    assert.equal(
      await page.textContent("#plan-score .ps-word strong"),
      r.shown === "keep" ? "KEEP" : "GET RID OF",
    );
    // The top bar stays free: Auto can always be reached.
    assert.ok(
      await page.evaluate(() => {
        const b = document.querySelector("#auto-btn");
        const q = b.getBoundingClientRect();
        const at = document.elementFromPoint(
          q.left + q.width / 2,
          q.top + q.height / 2,
        );
        return b.contains(at);
      }),
      "the notification doesn't cover the Auto button",
    );
    if (shot && !first[r.shown])
      await page.screenshot({ path: `${shot}-${r.shown}.png` });
    first[r.shown] ??= pool;
    if (!lined && (await lines()) > 0) lined = pool;
  }
  console.log("plans", n);
  // Which verdicts come up depends on the random coins; the unit tests hold both.
  assert.ok(lined, "a plan with points and lines");
  const other = Object.values(first).find((k) => k !== lined);

  // Keep: the card makes room and stays small.
  await go(lined);
  await page.waitForSelector("#plan-score.big");
  if (shot) {
    await page.evaluate(() => document.querySelector("#chart-full").click());
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${shot}-full.png` });
  }
  await page.waitForTimeout(800);
  await page.click('[data-ps="keep"]');
  await page.waitForSelector("#plan-score:not(.big)");

  // Get rid of: the plan's lines go, and Auto never buys that coin.
  await page.waitForTimeout(800);
  await page.click('[data-ps="open"]');
  await page.waitForSelector("#plan-score.big");
  await page.waitForTimeout(800);
  await page.click('[data-ps="drop"]');
  await page.waitForSelector("#plan-score.gone");
  assert.equal(await lines(), 0, "the plan's lines are gone");
  assert.equal((await read()).dropped.length, 1);
  if (shot) await page.screenshot({ path: `${shot}-gone.png` });
  await go(other || picks.find((k) => k !== lined));
  await page.waitForTimeout(1500);
  await go(lined);
  await page.waitForSelector("#plan-score.gone");
  await page.waitForTimeout(2500);
  assert.equal(await lines(), 0, "still gone after another coin");

  // Auto on: it moves off the coin he picked and doesn't come back to it.
  const auto = () =>
    page.evaluate(() => document.querySelector("#sig-auto").click());
  await auto();
  await page.waitForFunction((k) => window.pweFocus().pool !== k, lined, {
    timeout: 45_000, // it leaves after 30 seconds (js/focus.js LOOK_MIN_MS)
  });
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    seen.add(await page.evaluate(() => window.pweFocus().pool));
    await page.waitForTimeout(1000);
  }
  assert.ok(!seen.has(lined), "Auto stays away");
  console.log(`Auto looked at ${seen.size} other coins`);
  await auto();
  await go(lined);
  await page.waitForSelector("#plan-score.gone");
  await page.waitForTimeout(800);

  await page.click('[data-ps="undo"]');
  assert.equal((await read()).dropped.length, 0);
  // A coin can be without a plan by now, so any coin will do from here.
  for (const pool of [lined, ...picks]) {
    if ((await read()).shown) break;
    await go(pool);
    await page
      .waitForFunction(() => window.pwePlanScore().shown, null, {
        timeout: 7000,
      })
      .catch(() => {});
  }
  if (!(await page.locator("#plan-score.big").count()))
    await page.click('[data-ps="open"]');
  await page.waitForSelector("#plan-score.big");

  // 🔕 keeps the large card away, the small button stays.
  await page.keyboard.press("Shift+N");
  await page.waitForSelector("#plan-score:not(.big)");
  await page.click('[data-ps="open"]');
  await page.waitForSelector("#plan-score.big");

  // Off.
  const flip = () =>
    page.evaluate(() =>
      document.querySelector("#tf-float [data-planscore]").click(),
    );
  await flip();
  await page.waitForSelector("#plan-score", { state: "hidden" });
  await flip();
  await page.waitForSelector("#plan-score", { state: "visible" });
  if (shot) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(2500);
    await page.evaluate(() =>
      document.querySelector("#chart-area").scrollIntoView(),
    );
    await page.screenshot({ path: `${shot}-phone.png` });
  }
  assert.deepEqual(errors, []);
  console.log("plan points smoke ok");
} finally {
  await browser.close();
  server.close();
}
