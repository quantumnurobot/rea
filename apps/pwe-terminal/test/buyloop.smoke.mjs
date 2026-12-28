// Browser test: 🟢 Buy practice opens over the terminal, starts by
// itself, buys for the whole round, starts the next one, resumes after a
// reload, stops on Stop, and leaves the practice books alone.
// Usage: node test/buyloop.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date("2026-12-28T13:00:00Z") });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i += 5) {
      await page.clock.fastForward(5000);
      await page.evaluate(() => 0);
    }
  };
  const look = () =>
    page.evaluate(() => {
      const v = window.pweBuyLoop();
      return {
        on: v.timer.on,
        n: v.timer.round,
        t: v.round.t,
        seed: v.round.seed,
        buys: v.round.buys.length,
        past: v.past,
        sel: v.sel,
        offered: v.round.offered,
        open: v.round.open.size,
      };
    });
  const books = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("pwe.paper"))
        .map((k) => [k, (JSON.parse(localStorage[k]).history || []).length]),
    );

  await page.goto(url);
  await run(5);
  assert.equal(await page.locator("#bl").isHidden(), true);
  assert.equal((await look()).on, false, "nothing runs until it is opened");
  await page.locator("#bl-btn").click();
  assert.equal(await page.locator("#bl").isVisible(), true);
  await run(240);
  let v = await look();
  assert.equal(v.on, true);
  assert.ok(v.buys >= 8, `${v.buys} buys in 4 minutes`);
  assert.equal(await page.locator(".bl-coin").count(), 10);
  assert.equal(await page.locator("#bl-list div").count(), 9);
  assert.equal(await page.locator("#bl-log tr").count(), v.buys);
  if (shot) {
    await page.evaluate(() => document.querySelector("#bl-follow").click());
    await page.evaluate(() => document.querySelector("#bl-follow").click());
    await page.screenshot({ path: `${shot}.png` });
  }

  // 🌊 Elliott waves: on at first, hidden and shown by the button.
  const wavesBtn = page.locator("#bl-waves");
  assert.match(await wavesBtn.textContent(), /Hide/);
  await wavesBtn.click();
  assert.match(await wavesBtn.textContent(), /Show/);
  if (shot) await page.screenshot({ path: `${shot}-hidden.png` });

  // A coin picked by hand stays on the chart.
  await page.locator('.bl-coin[data-blcoin="PWELOCK"]').click();
  await run(60);
  assert.equal((await look()).sel, "PWELOCK");

  // 1 to 10 coins, and which ones.
  await page.locator("#bl-count").selectOption("3");
  assert.deepEqual((await look()).offered, ["PWE3D", "PWEDATING", "PWEBFP"]);
  await page.locator('[data-bloffer="SAI"]').click();
  await page.locator('[data-bloffer="PWEDATING"]').click();
  assert.deepEqual((await look()).offered, ["PWE3D", "PWEBFP", "SAI"]);
  assert.equal(await page.locator("#bl-count").inputValue(), "3");
  await page.locator("#bl-count").selectOption("1");
  await page.locator('[data-bloffer="PWE3D"]').click();
  assert.deepEqual((await look()).offered, ["PWE3D"], "never none");
  const before = (await look()).buys;
  await run(120);
  const late = await page.evaluate(
    (k) =>
      window
        .pweBuyLoop()
        .round.buys.slice(k)
        .map((b) => b.symbol),
    before,
  );
  assert.ok(late.every((q) => q === "PWE3D"));

  // A reload goes on where the round was.
  v = await look();
  await page.goto(`${url}?again#buy-practice`);
  await run(5);
  const w = await look();
  assert.equal(w.seed, v.seed);
  assert.match(await wavesBtn.textContent(), /Show/, "still hidden");
  await wavesBtn.click();
  assert.match(await wavesBtn.textContent(), /Hide/);
  assert.deepEqual(w.offered, ["PWE3D"], "the picked coins are kept");
  assert.ok(w.buys >= v.buys, "and so are the buys");
  await page.locator("#bl-count").selectOption("10");
  assert.ok(w.t >= v.t - 5 && w.t <= v.t + 12, `${v.t}s, then ${w.t}s`);
  assert.equal(await page.locator("#bl").isVisible(), true, "opened by link");

  // The full round, then the next one by itself, also with the screen closed.
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#bl").isHidden(), true);
  await run(700);
  v = await look();
  assert.equal(v.n, 2, "round 2 runs");
  assert.ok(v.past[0].buys >= 40, `${v.past[0].buys} buys in round 1`);
  assert.equal(v.past[0].closed, v.past[0].buys);
  await page.locator("#bl-btn").click();
  await run(5);
  assert.equal(await page.locator("#bl-past tr").count(), 1);

  // Stop stays stopped, and Start goes on from the same second.
  await page.locator("#bl-start").click();
  v = await look();
  await run(30);
  assert.equal((await look()).t, v.t);
  await page.locator("#bl-start").click();
  await run(10);
  assert.ok((await look()).t > v.t && (await look()).t <= v.t + 12);

  // Rounds of 30 and 60 minutes; a shorter length ends a longer round.
  await page.locator('[data-blmin="60"]').click();
  await run(5);
  assert.match(await page.locator("#bl-clock").textContent(), /^5\d:\d\d$/);
  await run(1000);
  assert.equal((await look()).n, 2, "still round 2");
  await page.locator('[data-blmin="15"]').click();
  await run(5);
  v = await look();
  assert.equal(v.n, 3);
  assert.equal(v.past[0].closed, v.past[0].buys, "all sold at the end");

  // One desk at a time.
  await page.locator("#fxd-btn").click();
  assert.equal(await page.locator("#bl").isHidden(), true);
  assert.equal(await page.locator("#fxd").isVisible(), true);
  await page.locator("#bl-btn").click();
  assert.equal(await page.locator("#fxd").isHidden(), true);
  assert.equal(await page.locator("#bl").isVisible(), true);

  // Small screens: nothing wider than the window.
  await page.setViewportSize({ width: 390, height: 844 });
  await run(5);
  assert.ok(
    await page.evaluate(
      () => document.querySelector("#bl").scrollWidth <= window.innerWidth,
    ),
    "fits a phone",
  );
  if (shot) await page.screenshot({ path: `${shot}-phone.png` });

  for (const [k, trades] of await books())
    assert.equal(trades, 0, `${k} untouched`);
  assert.deepEqual(errors, []);
  console.log(`buy loop smoke ok: ${v.past.at(-1).buys} buys in round 1`);
} finally {
  await browser.close();
  server.close();
}
