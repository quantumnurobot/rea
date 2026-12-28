// 🟢 Buy zone only: sells leave the 3D and the Quantum view, one switch for
// both, and its button takes no room from the split layout. Simulator data.
// node test/buyonly.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    localStorage.setItem("pwe.hype.read", "false");
    localStorage.setItem("pwe.early", "false");
  });
  const click = (s) =>
    page.evaluate((q) => document.querySelector(q).click(), s);
  const sells = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll("#chart3d .trade-dot.sell")].filter(
          (e) => !e.hidden,
        ).length,
    );
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  await page.waitForSelector("#feed-list .row[data-pool]", {
    state: "attached",
  });
  await click('.tab[data-feed="new"]');
  await page.waitForTimeout(3000);
  await click("#feed-list .row[data-pool]");
  await page.waitForTimeout(3000);

  // Split: the chart on the left, Quantum on the right, the button over it.
  await click('[data-view="split"]');
  await page.waitForTimeout(800);
  const box = (s) =>
    page.evaluate((q) => {
      const r = document.querySelector(q).getBoundingClientRect();
      return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width };
    }, s);
  const [c, q, b] = [
    await box("#chart-area > .chart"),
    await box("#quantum"),
    await box(".q-buyonly"),
  ];
  assert.ok(c.w > 200 && q.w > 200, "both halves have room");
  assert.ok(c.r <= q.l + 1, "the chart stays left of the Quantum view");
  assert.ok(b.l >= q.l && b.r <= q.r && b.t >= q.t && b.b <= q.b);
  if (shot) await page.screenshot({ path: `${shot}-split.png` });

  await click("#top-chart-full");
  await page.waitForTimeout(500);
  assert.equal((await box(".q-buyonly")).w, (await box("#quantum")).w && b.w);
  await click('[data-view="3d"]');
  await page.waitForFunction(
    () => document.querySelector("#chart3d .trade-dot.buy"),
    null,
    { timeout: 20_000 },
  );
  assert.equal(await sells(), 0, "no seller tags");
  // The 2D chart's status, P&L and Buy button stand on the 3D chart too.
  await click("#ot-buy");
  await page.waitForFunction(
    () => document.querySelector("#ot-pos").classList.contains("held"),
    null,
    { timeout: 20_000 },
  );
  await page.waitForTimeout(3500);
  const inside = await box("#chart3d");
  assert.equal((await box("#chart-rail")).w, 0, "no empty side panel");
  assert.equal((await box("#chart-popout")).w, 0, "no full-page marker here");
  for (const s of ["#chart-badge", "#chart-pnl", "#ot-buy"]) {
    const r = await box(s);
    assert.ok(r.w > 50 && r.r <= inside.r && r.t >= inside.t, `${s} shows`);
  }
  assert.match(
    await page.$eval("#chart-badge", (e) => e.innerText),
    /IN TRADE/,
  );
  assert.equal((await box("#ot-sell")).w, 0, "no sell button in buy only");
  if (shot) await page.screenshot({ path: `${shot}-3d.png` });
  await click("#chart3d [data-buyonly]");
  await page.waitForTimeout(300);
  assert.ok((await box("#ot-sell")).w > 50, "sell is back with it off");
  await page.waitForFunction(
    () => document.querySelector("#chart3d .trade-dot.sell"),
    null,
    { timeout: 20_000 },
  );
  assert.deepEqual(
    await page.$$eval("[data-buyonly]", (l) =>
      l.map((e) => e.getAttribute("aria-pressed")),
    ),
    ["false", "false"],
  );
  if (shot) await page.screenshot({ path: `${shot}-3doff.png` });
  // Back on the 2D chart the cards are back in their own places.
  await click('[data-view="candles"]');
  assert.equal(
    await page.$eval("#c3-dock", (e) => e.childElementCount),
    0,
    "the cards went back",
  );
  await page.waitForTimeout(1500);
  if (shot) await page.screenshot({ path: `${shot}-2d.png` });
  await page.reload();
  assert.equal(
    await page.getAttribute(".q-buyonly", "aria-pressed"),
    "false",
    "remembered",
  );
  assert.deepEqual(errors, []);
  console.log("buy zone only: ok");
} finally {
  await browser.close();
  server.close();
}
