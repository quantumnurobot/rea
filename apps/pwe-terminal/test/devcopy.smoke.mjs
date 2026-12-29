// 👨‍💻 The developer wallet copies what Auto buys and sells in the simulator.
// node test/devcopy.smoke.mjs [shot.png]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  page.on("console", (m) => {
    if (m.type() === "error" && !/ERR_FAILED/.test(m.text()))
      errors.push(m.text());
  });
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    if (localStorage.getItem("seeded")) return;
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    set("seeded", true);
    set("pwe.hype.read", false);
    set("pwe.bookPak.v1", true);
    set("pwe.emaWave.v1", true);
    set("pwe.sim.pweOnly", true);
    set("pwe.sim", {
      start: Date.parse("2026-12-24T16:00:00Z") / 1000,
      seed: 11,
      realistic: true,
      pwe: true,
      only: true,
      pace: "fast",
    });
  });
  await page.clock.install({ time: new Date("2026-12-24T16:00:00Z") });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const run = async (s) => {
    for (let i = 0; i < s; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const books = () =>
    page.evaluate(() => {
      const out = { auto: [], dev: [], devKeys: [] };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const dev = k.startsWith("pwe.devcopy.book.");
        if (!dev && (!/^pwe\.paper\.sim/.test(k) || /simw/.test(k))) continue;
        if (dev) out.devKeys.push(k);
        const b = JSON.parse(localStorage.getItem(k));
        for (const h of b.history)
          out[dev ? "dev" : "auto"].push(`${h.side} ${h.symbol}`);
      }
      return out;
    });
  await page.goto(url);
  await run(5);
  await page.evaluate(() => document.querySelector("#auto-btn").click());
  await page.evaluate(() => (document.querySelector("#devcopy").open = true));
  let b;
  for (let i = 0; i < 60; i++) {
    await run(15);
    b = await books();
    if (b.dev.filter((x) => x.startsWith("sell")).length >= 2) break;
  }
  assert.ok(
    b.dev.some((x) => x.startsWith("sell")),
    JSON.stringify(b),
  );
  assert.deepEqual(b.dev, b.auto, "every trade of Auto's, in the same order");
  assert.ok(
    b.devKeys.every((k) => /book\.1\./.test(k)),
    "wallets 2, 3 are off",
  );
  await run(3);
  assert.match(
    await page.locator("#devcopy-sum").textContent(),
    /1 copying Auto · \d+ open · [1-9]\d* closed/,
  );

  // Settings: a public address is kept, a seed phrase never is.
  const put = async (k, v) => {
    await page.locator(`[data-dcw="1"] [data-dc="${k}"]`).fill(v);
    await page.locator(`[data-dcw="1"] [data-dc="${k}"]`).blur();
  };
  const seed = "apple banana cherry dog egg fish goat hat ice jam kite lamp";
  await put("address", seed);
  const all = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  assert.ok(!all.includes("banana"), "the seed phrase is saved nowhere");
  assert.equal(
    await page.locator('[data-dcw="1"] [data-dc="address"]').inputValue(),
    "",
  );
  await put("address", "So11111111111111111111111111111111111111112");
  assert.equal(await page.locator(".dc-wallet a").count(), 1);
  await put("name", "PWE dev <b>");
  if (process.argv[2]) {
    await run(2);
    await page.locator("#devcopy").screenshot({ path: process.argv[2] });
  }
  await page.goto(url);
  await run(3);
  assert.equal(
    await page.locator('[data-dcw="1"] [data-dc="name"]').inputValue(),
    "PWE dev <b>",
  );
  assert.deepEqual(errors, []);
  console.log(`devcopy smoke ok: ${b.dev.length} trades copied`);
} finally {
  await browser.close();
  server.close();
}
