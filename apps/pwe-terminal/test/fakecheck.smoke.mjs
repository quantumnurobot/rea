// Browser test for 🚫 FAKE marks in the simulator: buy signals that fail the
// strategy in use get a red mark that is drawn on the chart, the switch takes
// it off, and a developer's buy is named.
// Usage: node test/fakecheck.smoke.mjs [screenshot-prefix]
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
    viewport: { width: 1700, height: 1300 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/js/config.js`);
  await page.evaluate(
    (more) => {
      for (const [k, v] of Object.entries({
        "pwe.beginOnly.v1": true,
        "pwe.emaWave.v1": true,
        "pwe.emaWave": false,
        "pwe.early": false,
        "pwe.hype.read": false,
        "pwe.popout": false,
        "pwe.stratAuto": false, "pwe.birdTalk": false,
        "pwe.stratAuto.v2": true,
        "pwe.scanMode": "strategy",
        "pwe.strategy": "elliott",
        "pwe.elliott.mode": "w1",
        ...more,
      }))
        localStorage.setItem(k, JSON.stringify(v));
    },
    JSON.parse(process.env.SET || "{}"),
  );
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row");
  await page.waitForTimeout(3000); // the list fills up
  const read = () => page.evaluate(() => window.pweFakes());

  // The list moves all the time, so click whatever is in that place now.
  const pick = (i) =>
    page.evaluate(
      (k) => [...document.querySelectorAll("#feed-list .row")][k]?.click(),
      i,
    );

  await pick(0);
  await page.click("[data-view='candles']");
  if (shot) await page.click("#chart-full");
  let signals = 0;
  let marks = 0;
  let found = null;
  let dev = null;
  const n = await page.locator("#feed-list .row").count();
  for (let i = 0; i < Math.min(n, 14); i++) {
    await pick(i);
    await page.waitForTimeout(2500);
    const f = await read();
    signals += new Set(f.signals).size;
    marks += f.marks.length;
    if (process.env.LOG) console.log(i, f.signals.length, JSON.stringify(f));
    if (f.drawn && !found) {
      found = i;
      if (shot) await page.screenshot({ path: `${shot}-chart.png` });
    }
    const named = f.marks.find((m) => /DEVELOPER/.test(m.lines.join()));
    if (named && !dev) {
      dev = named;
      if (shot) await page.screenshot({ path: `${shot}-dev.png` });
    }
  }
  console.log(`${marks} of ${signals} signals FAKE, developer:`, dev?.lines);
  assert.ok(marks > 0 && found !== null, "a mark is drawn");
  assert.ok(marks < signals, "a signal that meets the rules has no mark");

  // Any coin with a mark on screen will do for the switch.
  for (let i = 0; i < n && !(await read()).drawn; i++) {
    await pick(i);
    await page.waitForTimeout(2500);
  }
  await page.waitForFunction(() => window.pweFakes().drawn > 0);
  const flip = () =>
    page.evaluate(() =>
      document.querySelector("#tf-float [data-fakemarks]").click(),
    );
  await flip();
  await page.waitForFunction(() => window.pweFakes().drawn === 0);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.fakeMarks")),
    "false",
  );
  await flip();
  await page.waitForFunction(() => window.pweFakes().drawn > 0);
  // The 3D chart says it too.
  if (shot) await page.keyboard.press("Escape");
  await page.click("[data-view='3d']");
  await page.waitForTimeout(3000);
  if (shot) await page.screenshot({ path: `${shot}-3d.png` });
  assert.deepEqual(errors, []);
  console.log("fake marks test passed");
} finally {
  await browser.close();
  server.close();
}
