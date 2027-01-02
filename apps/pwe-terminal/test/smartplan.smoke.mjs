// 🌺 Sell at targets in the simulator: with 🚨 Rug-only on, a practice trade
// sells 50%, 25% and 25% at targets 1, 2 and 3; switched off, it holds.
// node test/smartplan.smoke.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.address().port}/?sim=1`;

// Buys a coin, then moves its targets under the price, so all three are met.
async function run(sellTargets) {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript((on) => {
    localStorage.setItem("pwe.hype.read", "false");
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.secExits", "false"); // only the targets may sell
    localStorage.setItem("pwe.holdGain", "false"); // the part sales
    localStorage.setItem("pwe.sellTargets", String(on));
  }, sellTargets);
  await page.goto(url);
  await page.waitForSelector("#feed-list .row[data-pool]", {
    state: "attached",
  });
  // A coin can fall to its stop loss within seconds: then try the next one.
  let all = {};
  for (let i = 0; i < 6 && !Object.keys(all).length; i++) {
    await page.evaluate(
      (k) =>
        document.querySelectorAll("#feed-list .row[data-pool]")[k]?.click(),
      i,
    );
    await page.waitForTimeout(3500);
    await page.evaluate(() => document.querySelector("#ot-buy").click());
    await page.waitForTimeout(4000);
    all = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("pwe.stops") || "{}"),
    );
  }
  const [s] = Object.values(all);
  assert.equal(s?.tps?.length, 3, "a bought coin has three targets");
  Object.assign(s, {
    tps: [0.3, 0.31, 0.32].map((k) => k * s.entry),
    planStop: 0,
    entry: s.entry * 0.25,
    peak: s.entry * 0.25, // no trailing stop yet
  });
  await page.evaluate(
    (v) => localStorage.setItem("pwe.stops", v),
    JSON.stringify(all),
  );
  await page.goto(url);
  await page.waitForTimeout(sellTargets ? 25_000 : 15_000);
  const text = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  const sold = [1, 2, 3].map(
    (n) => text.match(new RegExp(`TP${n} hit \\(sold (\\d+%)`))?.[1],
  );
  assert.deepEqual(errors, []);
  await page.close();
  return sold;
}
try {
  const on = await run(true);
  const off = await run(false);
  assert.deepEqual(on, ["50%", "25%", "25%"]);
  assert.deepEqual(off, [undefined, undefined, undefined]);
  console.log("smartplan smoke ok");
} finally {
  await browser.close();
  server.close();
}
