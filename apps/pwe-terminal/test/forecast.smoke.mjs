// Browser test: 🔮 the forecast shows on every coin, Auto's queue leaves out
// coins with a high crash chance, and the switch turns both off. Simulator only.
// Usage: node test/forecast.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const shot = process.argv[2];
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: shot ? 2 : 1,
});
ctx.setDefaultTimeout(8_000);
const errors = [];
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(e.message));
await ctx.route("**/*", (r) =>
  r.request().url().startsWith(base) ? r.continue() : r.abort(),
);
const snap = async (name) => {
  if (shot) await page.screenshot({ path: `${shot}-${name}.png` });
};

try {
  await page.addInitScript(() => {
    if (localStorage.getItem("pwe.sim")) return;
    localStorage.setItem(
      "pwe.sim",
      JSON.stringify({
        start: Math.floor(Date.now() / 1000) - 2400,
        seed: 11,
        realistic: true,
      }),
    );
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.hype.read", "false");
  });
  await page.goto(`${base}/?sim=1`);
  await page.locator("#feed-list .row .fc-line").first().waitFor();
  const lines = await page.$$eval("#feed-list .fc-line", (a) =>
    a.map((x) => x.textContent.trim()),
  );
  assert.ok(lines.length >= 5, `${lines.length} coins show a forecast`);
  for (const l of lines)
    assert.match(l, /^🔮 ▲ .+% · ▼ .+% · 💥 .+% · (low|medium|high)$/);

  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector(".fc-card .fc-bar");
  assert.match(await page.textContent(".fc-card"), /Next 10 min · confidence/);
  await snap("list");

  // Auto's queue: no coin the forecast says to avoid.
  const read = () => page.evaluate(() => window.pweForecast());
  const on = await read();
  const bad = on.coins.filter((c) => c.avoid).map((c) => c.sym);
  assert.ok(bad.length > 0, "this session has coins with a high crash chance");
  assert.deepEqual(
    on.queue.filter((s) => bad.includes(s)),
    [],
  );

  // Off: no forecast anywhere, and Auto orders as before.
  await page.evaluate(() =>
    document.querySelector("#tf-float [data-forecast]").click(),
  );
  assert.equal(await page.locator(".fc-line, .fc-card").count(), 0);
  assert.equal((await read()).coins.filter((c) => c.avoid).length, 0);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.forecast")),
    "false",
  );
  await page.evaluate(() =>
    document.querySelector("#tf-float [data-forecast]").click(),
  );
  assert.ok((await page.locator(".fc-line").count()) >= 5);

  // Forecasts that keep missing: the confidence drops and Auto ignores them.
  await page.evaluate(() => {
    localStorage.setItem(
      "pwe.forecast.log.sim",
      JSON.stringify({ done: Array(60).fill(["down", 1.2, 0.6]), lost: 0 }),
    );
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "pwe.forecast.log.sim",
      JSON.stringify({ done: Array(60).fill(["down", 1.2, 0.6]), lost: 0 }),
    ),
  );
  await page.reload();
  await page.locator("#feed-list .row .fc-line").first().waitFor();
  const low = await read();
  assert.ok(low.coins.every((c) => !c.confidence || c.confidence === "low"));
  assert.equal(low.coins.filter((c) => c.avoid).length, 0);
  assert.equal(low.sim.n, 60);

  await page.setViewportSize({ width: 390, height: 844 });
  await snap("phone");
  assert.deepEqual(errors, []);
  console.log("forecast smoke ok");
} finally {
  await browser.close();
  server.close();
}
