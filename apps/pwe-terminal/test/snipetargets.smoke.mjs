// 🎯 Begin's snipes carry targets 1-4, show them in the trades table and sell
// at them. A trade without targets says why instead of showing a dash.
// node test/snipetargets.smoke.mjs [screenshot]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    if (localStorage.getItem("pwe.seeded")) return;
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    set("pwe.seeded", 1);
    set("pwe.hype.read", false);
    set("pwe.bookPak.v1", true);
    set("pwe.emaWave.v1", true);
    set("pwe.trades.open", true);
    set("pwe.holdGain", false); // this one tests the part sales
    // The buy gates have their own test (holdgain.smoke.mjs).
    for (const k of [
      "buyMedium",
      "emaGate",
      "pocGate",
      "feeGuard",
      "crowdGate",
    ])
      set(`pwe.${k}`, false);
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
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const read = () =>
    page.evaluate(() => {
      const sells = [];
      let left = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^pwe\.paper\.sim/.test(k) || /simw/.test(k)) continue;
        const b = JSON.parse(localStorage.getItem(k));
        for (const h of Object.values(b.tokens || {})) left += Number(h.amount);
        for (const t of b.history || []) if (t.side === "sell") sells.push(t);
      }
      return {
        sells,
        left,
        stops: Object.values(
          JSON.parse(localStorage.getItem("pwe.stops")) || {},
        ),
        rows: [...document.querySelectorAll("#trades-body tr")].map((r) =>
          [...r.children].map((c) => c.innerText.trim()),
        ),
      };
    });
  await page.goto(url);
  await run(5);
  await page.evaluate(() => document.querySelector("#auto-btn").click());
  let seen = null;
  for (let i = 0; i < 45 && !seen; i++) {
    await run(10);
    const t = await read();
    if (t.stops.length && t.rows[0]?.length === 10) seen = t;
  }
  assert.ok(seen, "a snipe is open and listed");
  if (process.argv[2])
    await page.locator("#trades-panel").screenshot({ path: process.argv[2] });
  const s = seen.stops[0];
  assert.ok(s.agents && s.tps.length === 3 && s.tp4 > s.tps[2], "targets 1-4");
  for (const c of seen.rows[0].slice(6)) assert.match(c, /\$/, "a price");
  console.log(seen.rows[0].join(" | ").replaceAll("\n", " "));

  // A snipe opened before targets existed gets them when the page opens, and
  // is sold in part once the price is past target 1 (far past it here).
  await page.evaluate(() => {
    const stops = JSON.parse(localStorage.getItem("pwe.stops"));
    for (const s of Object.values(stops)) {
      delete s.tps;
      delete s.tp4;
      s.entry *= 0.5;
      s.agents.openedAt = Date.now() / 1000;
    }
    localStorage.setItem("pwe.stops", JSON.stringify(stops));
  });
  await page.goto(url);
  let sold = [];
  for (let i = 0; i < 20 && !sold.length; i++) {
    await run(4);
    sold = (await read()).sells;
  }
  assert.ok(sold.length, "sold at a target");
  // Newest first: the first sale is half of the position.
  const part = Number(sold.at(-1).amountIn) / Number(seen.left);
  assert.ok(Math.abs(part - 0.5) < 0.01, `target 1 sells half: ${part}`);
  assert.deepEqual(errors, []);
  console.log("snipe targets smoke ok");
} finally {
  await browser.close();
  server.close();
}
