// "show win rate larger font" (Eugenius, 2026-12-28): the win rate is the
// largest number in the P&L box, left of the open coins, marked practice.
// 🧠 Auto-pick leads the menu row on top of the chart, also after a rebuild,
// and stands beside the strategy picker in 3D ("add this to the top of the
// chart where the menu is", same day).
// node test/winrate.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const NOW = Date.parse("2026-12-28T20:00:00Z");
const SIM = "pwe.paper.sim.solana.pakwone";
const closed = (wins, n) =>
  Array.from({ length: n }, (_, i) => ({
    token: `t${i}`,
    symbol: `C${i}`,
    amount: "1000000",
    decimals: 6,
    costUsd: 50,
    pnlUsd: i < wins ? 60 : -30,
    openedAt: new Date(NOW - 7_200_000 + i * 1000).toISOString(),
    closedAt: new Date(NOW - 3_600_000 + i * 1000).toISOString(),
  }));
// Real simulator coins (same seed every run): it closes trades on others.
let coins = [];
const held = (names) =>
  Object.fromEntries(
    names.map((symbol, i) => [
      coins[i],
      {
        symbol,
        amount: "1000000",
        decimals: 6,
        costUsd: 50,
        costWei: "300000000000000000",
        openedAt: new Date(NOW - 60_000).toISOString(),
      },
    ]),
  );

async function box({ wins, n, open = [], width = 1440, height = 900 }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date(NOW) });
  await page.addInitScript(
    ([key, book, start]) => {
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      set("pwe.hype.read", false);
      set("pwe.source", "sim");
      set("pwe.sim.quick", true);
      for (const k of [
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v2",
      ])
        set(k, true);
      set("pwe.book", "pakwone");
      set("pwe.signals", { auto: false, maxOpen: 5, on: false });
      set("pwe.sim", { start, seed: 14, realistic: true, pwe: false });
      // The open trades belong to the chain of the coin on screen (Base here),
      // the record counts both chains.
      set(key, { ...book, tokens: {} });
      set(key.replace("solana", "base"), { ...book, closed: [] });
    },
    [
      SIM,
      {
        eth: "30000000000000000000",
        startEth: "33",
        tokens: held(open),
        history: [],
        closed: closed(wins, n),
      },
      NOW / 1000 - 600,
    ],
  );
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  const run = async (s) => {
    for (let i = 0; i < s; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  await run(12);
  if (!coins.length)
    coins = await page.evaluate(async () =>
      (await (await import("./js/sim.js")).newPools())
        .filter((p) => p.chain === "base")
        .map((p) => p.token.address),
    );
  return { page, run, errors, el: page.locator("#chart-pnl") };
}
const size = (el, s) =>
  el
    .locator(s)
    .first()
    .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));

try {
  const dir = process.argv[2];
  const probe = await box({ wins: 0, n: 0 });
  await probe.page.context().close();
  assert.ok(coins.length >= 5, "enough simulated coins");
  for (const c of [
    {
      name: "five",
      wins: 103,
      n: 178,
      open: ["PITACO", "COTACO", "SAPANDA", "TIPUP", "NEWHALE"],
      pct: "58%",
      cls: "up",
    },
    {
      name: "phone",
      wins: 103,
      n: 178,
      open: ["PITACO", "LONGESTCOINNAMEHERE"],
      pct: "58%",
      cls: "up",
      width: 390,
      height: 844,
    },
    { name: "none", wins: 3, n: 8, pct: "38%", cls: "down" },
    { name: "empty", wins: 0, n: 0, pct: "–", cls: "" },
  ]) {
    const { page, run, errors, el } = await box(c);
    await page.waitForSelector("#feed-list .row[data-pool]");
    const tap = (q) =>
      page.evaluate((q) => document.querySelector(q).click(), q);
    await tap("#feed-list .row[data-pool]");
    await run(3);
    await tap("#top-chart-full");
    await run(4);
    if (dir) await el.screenshot({ path: `${dir}/${c.name}.png` });
    if (dir) await page.screenshot({ path: `${dir}/${c.name}-page.png` });
    const win = el.locator(".cp-win b");
    assert.equal(await win.textContent(), c.pct);
    assert.equal(await win.getAttribute("class"), c.cls);
    assert.match(await el.locator(".cp-win").textContent(), /practice/);
    assert.ok((await size(el, ".cp-win b")) > (await size(el, ".cp-total b")));
    // Nothing overlaps or spills out of the box.
    const w = await el.locator(".cp-win").boundingBox();
    const s = await el.locator(".cp-sym").boundingBox();
    const b = await el.boundingBox();
    if (c.open)
      assert.equal(await el.locator(".cp-symrow").count(), c.open.length);
    assert.ok(w.x + w.width <= s.x, "win rate is left of the coins");
    assert.ok(s.x + s.width <= b.x + b.width && w.x >= b.x);
    // Auto-pick: first in the row, in view without scrolling, one line.
    const row = await page.locator("#tf-float").boundingBox();
    const pick = await page.locator("#strat-auto").boundingBox();
    const first = () =>
      page.evaluate(
        () => document.querySelector("#tf-float").firstElementChild.id,
      );
    assert.equal(await first(), "strat-auto");
    assert.ok(pick.x >= row.x && pick.x + pick.width <= row.x + row.width + 1);
    if (c.name === "five") {
      await tap('#tf [data-tf="5s"]');
      await run(2);
      assert.equal(await first(), "strat-auto");
      const was = await page.textContent("#strat-auto");
      await tap("#strat-auto");
      assert.notEqual(await page.textContent("#strat-auto"), was);
      await tap('[data-view="3d"]');
      await run(3);
      assert.ok(await page.locator("#chart3d #strat-auto").isVisible());
      if (dir) await page.screenshot({ path: `${dir}/3d.png` });
      await tap('[data-view="chart"], [data-view="candles"]');
      await run(3);
      assert.equal(await first(), "strat-auto");
    }
    assert.deepEqual(errors, []);
    await page.context().close();
  }
  console.log("winrate smoke ok");
} finally {
  await browser.close();
  server.close();
}
