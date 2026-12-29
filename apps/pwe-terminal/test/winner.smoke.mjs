// "save the beginners strategy as the best % gained and put a winning flag on
// it" (Eugenius, 2026-12-29): the flag in the journal, the strategies folder
// and on the chart's button; it survives Reset and a reload, Use it switches,
// and simulated results never put a flag on real prices.
// node test/winner.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const dir = process.argv[2];
const NOW = Date.parse("2026-12-29T20:00:00Z");
const SIM = "pwe.paper.sim.solana.quick";
const rows = (n, wins, more, from) =>
  Array.from({ length: n }, (_, i) => ({
    token: `t${from + i}`,
    symbol: `C${from + i}`,
    costUsd: 50,
    pnlUsd: i < wins ? 30 : -20,
    openedAt: new Date(NOW - 7_200_000 + (from + i) * 1000).toISOString(),
    closedAt: new Date(NOW - 3_600_000 + (from + i) * 1000).toISOString(),
    rules: 2,
    ...more,
  }));
const book = (closed) => ({
  eth: "6000000000000000000",
  startEth: "6",
  tokens: {},
  history: [],
  closed,
});

try {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: dir ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date(NOW) });
  await page.addInitScript(
    ([key, sol, base, start]) => {
      if (localStorage.getItem("pwe.book")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of [
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v1",
        "pwe.resetAll.v2",
        "pwe.practice",
      ])
        set(k, true);
      set("pwe.hype.read", false);
      set("pwe.source", "sim");
      set("pwe.sim.quick", true);
      set("pwe.book", "quick");
      set("pwe.begin", false);
      set("pwe.emaWave", false);
      set("pwe.signals", { auto: false, maxOpen: 5, on: false });
      set("pwe.sim", { start, seed: 14, realistic: true, pwe: false });
      set(key, sol);
      set(key.replace("solana", "base"), base);
    },
    [
      SIM,
      // Begin's snipes the way they were saved until now: no strategy.
      book(rows(100, 86, { entryWhy: "Auto · 🎯 Agents snipe C: fresh" }, 0)),
      book(
        rows(
          40,
          20,
          {
            entryWhy: "Auto practice buy on signal",
            preset: "elliott",
            presetLabel: "🌊 Elliott Wave",
          },
          200,
        ),
      ),
      NOW / 1000 - 600,
    ],
  );
  const run = async (s) => {
    for (let i = 0; i < s; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(`${url}?sim=1`);
  await run(12);
  const box = page.locator("#journal-winner");
  const flagged = () =>
    page.evaluate(
      () =>
        getComputedStyle(document.querySelector("[data-begin]"), "::after")
          .content,
    );

  await page.evaluate(
    () => (document.getElementById("journal").hidden = false),
  );
  const text = await box.textContent();
  assert.match(text, /Winning · simulated/);
  assert.match(text, /Begin/);
  assert.match(text, /\+46\.0% a trade on average · 86 of 100 won \(86%\)/);
  assert.match(await flagged(), /Winning · sim/);

  // Results by strategy: the flag on one row, and Begin under its own name.
  await page.evaluate(() =>
    document.getElementById("journal-tab-stats").click(),
  );
  assert.equal(await page.locator("#journal-rows .win-flag").count(), 1);
  assert.match(
    await page
      .locator("#journal-rows tr", { has: page.locator(".win-flag") })
      .textContent(),
    /Begin/,
  );
  if (dir) {
    await box.scrollIntoViewIfNeeded();
    await page.locator("#journal").screenshot({ path: `${dir}/journal.png` });
    await page.evaluate(() =>
      document
        .querySelector("[data-begin]")
        .scrollIntoView({ inline: "center" }),
    );
    await page.screenshot({ path: `${dir}/page.png` });
  }

  // Use it: Begin goes on, and nothing starts Auto.
  await page.evaluate(() => document.querySelector("[data-winuse]").click());
  await run(2);
  assert.match(await box.textContent(), /In use/);
  assert.deepEqual(
    await page.evaluate(() => [
      JSON.parse(localStorage.getItem("pwe.begin")),
      JSON.parse(localStorage.getItem("pwe.signals")).auto,
    ]),
    [true, false],
  );

  // Reset clears the journal, the flag stays, also after a reload.
  await page.evaluate(() => {
    const b = document.getElementById("journal-reset");
    b.click();
    b.click();
  });
  await run(12);
  const left = () =>
    page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).closed.length,
      SIM,
    );
  assert.equal(await left(), 0);
  assert.match(await box.textContent(), /86 of 100 won/);
  await page.reload();
  await run(12);
  assert.match(await box.textContent(), /86 of 100 won/);

  // Real prices have a flag of their own.
  await page.evaluate(() => localStorage.setItem("pwe.source", '"gecko"'));
  await page.goto(url);
  await run(12);
  assert.match(
    await box.textContent(),
    /No winning strategy yet on real prices/,
  );
  assert.doesNotMatch(await flagged(), /Winning/);

  assert.deepEqual(errors, []);
  console.log("winner smoke: ok");
} finally {
  await browser.close();
  server.close();
}
