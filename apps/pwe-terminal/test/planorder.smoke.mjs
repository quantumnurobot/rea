// 📋 The trade plan in the simulator: entry, targets, profit check, and the
// stop loss last, in the panel and on the chart, before and after a buy.
// node test/planorder.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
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
  const plan = () => page.evaluate(() => window.pwePlan());
  const picks = await page.evaluate(() =>
    [
      ...new Set(
        [...document.querySelectorAll("#feed-list .row[data-pool]")].map(
          (e) => e.dataset.pool,
        ),
      ),
    ].slice(0, 14),
  );
  const seen = { pays: 0, refused: 0 };
  let good = null;
  for (const pool of picks) {
    await page.evaluate(
      (k) =>
        document.querySelector(`#feed-list .row[data-pool="${k}"]`)?.click(),
      pool,
    );
    await page.waitForTimeout(3500);
    const d = await plan();
    if (!d?.check) continue;
    const at = (re) => d.lines.find((l) => l.shown && re.test(l.title))?.price;
    const row = (k) => d.rows.find((r) => r.k === k)?.v;
    if (d.check.ok) {
      seen.pays++;
      assert.ok(row("Stop loss") < row("Entry"), "stop under the entry");
      assert.ok(row("Entry") < row("TP1") && row("TP1") <= row("TP2"));
      assert.ok(at(/^📋.*Stop loss −/) > 0, "stop loss drawn");
      for (const k of ["Entry", "TP1", "TP2", "TP3"])
        assert.ok(at(new RegExp(`^📋.*${k}`)) > 0, `${k} drawn`);
      good ??= pool;
    } else {
      seen.refused++;
      assert.equal(row("Stop loss"), undefined);
      assert.equal(at(/^📋.*Stop loss/), undefined, "no stop on a bad plan");
    }
  }
  console.log("plans", seen);
  assert.ok(good, "one coin has a plan that pays");

  await page.evaluate(
    (k) => document.querySelector(`#feed-list .row[data-pool="${k}"]`)?.click(),
    good,
  );
  await page.waitForTimeout(3500);
  await page.evaluate(() => document.querySelector("#chart-full")?.click());
  await page.waitForTimeout(1500);
  if (shot) await page.screenshot({ path: `${shot}-before.png` });

  // After a practice buy the trade's own stop loss takes over on the chart.
  await page.evaluate(() => document.querySelector("#ot-buy").click());
  await page.waitForFunction(() => window.pwePlan().pos, null, {
    timeout: 15_000,
  });
  await page.waitForTimeout(1500);
  const held = await plan();
  const stopRow = held.rows.find((r) => /stop/i.test(r.k));
  const line = held.lines.find((l) => /^🛑 Stop loss −/.test(l.title));
  assert.ok(line?.shown, "the open trade's stop loss is on the chart");
  assert.ok(Math.abs(line.price / stopRow.v - 1) < 1e-6);
  assert.ok(line.price >= held.pos.entry * 0.799, "inside the 20% cap");
  assert.ok(!held.lines.some((l) => l.title.startsWith("📋")), "no double set");
  if (shot) await page.screenshot({ path: `${shot}-after.png` });
  assert.deepEqual(errors, []);
  console.log("planorder smoke ok");
} finally {
  await browser.close();
  server.close();
}
