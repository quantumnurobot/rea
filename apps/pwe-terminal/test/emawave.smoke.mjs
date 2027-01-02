// 🌊 EMA waves in the browser, on simulated coins: on once in a browser that
// used the terminal before, buys only on a close above the EMA and at the end
// of wave 2, closes everything itself, marks the coin as finished in the
// 🚀 Launch only list, then goes to another coin. Switching it off puts the
// settings back. The seed's PWELOCK goes through all its waves 35 minutes in.
// node test/emawave.smoke.mjs [shot-prefix]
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
  await page.route(/^https:|^wss:/, (r) => r.abort());
  const NOW = Date.parse("2026-12-28T14:00:00Z");
  await page.addInitScript(
    (start) => {
      if (localStorage.getItem("pwe.seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      set("pwe.seeded", 1);
      set("pwe.hype.read", false);
      // The buy gates have their own tests (holdgain, crowdcheck).
      for (const k of [
        "buyMedium",
        "emaGate",
        "pocGate",
        "feeGuard",
        "crowdGate",
      ])
        set(`pwe.${k}`, false);
      set("pwe.bookPak.v1", true);
      set("pwe.resetAll.v2", true);
      set("pwe.sim.pweOnly", true);
      set("pwe.tfLock", "15s");
      set("pwe.tf", "15s");
      set("pwe.sim", {
        start,
        seed: 15,
        realistic: true,
        pwe: true,
        only: true,
        pace: "fast",
      });
    },
    NOW / 1000 - 2040,
  );
  await page.clock.install({ time: new Date(NOW) });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const get = (k) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  const book = () =>
    page.evaluate(() => {
      const out = { open: [], closed: [], text: "", plan: pweEmaWave() };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^pwe\.paper\.sim/.test(k) || /simw/.test(k)) continue;
        const b = JSON.parse(localStorage.getItem(k));
        for (const [token, h] of Object.entries(b.tokens || {}))
          if (BigInt(h.amount || 0) > 0n)
            out.open.push({ token, why: h.tag?.why, label: h.tag?.label });
        for (const c of b.closed || [])
          out.closed.push({
            token: c.token,
            why: c.entryWhy,
            exit: c.exitWhy,
            pnl: c.pnlUsd,
          });
      }
      out.text = document.querySelector("#scan-text").textContent;
      return out;
    });

  await page.goto(url);
  await run(5);
  const btn = page.locator("[data-emawave]").first();
  const begin = page.locator("[data-begin]").first();
  assert.equal(await btn.getAttribute("aria-pressed"), "true", "on once");
  assert.equal(await begin.getAttribute("aria-pressed"), "false");
  assert.equal(await get("pwe.scanMode"), "strategy");
  assert.equal(await get("pwe.tfLock"), "15s");
  const auto = page.locator("#auto-btn");
  assert.equal(await auto.getAttribute("aria-pressed"), "false", "Auto as is");

  // 🚀 Launch only: the nine simulated PWE coins and nothing else.
  await page.locator('[data-feed="pwelaunch"]').click();
  await run(2);
  assert.equal(await page.locator("#feed-list li.row").count(), 9);
  assert.match(await page.locator("#feed-status").textContent(), /of 9 launch/);
  const row = page.locator("#feed-list li[data-pool]", { hasText: "PWELOCK" });
  await row.click();
  await page.evaluate(() => document.querySelector("#auto-btn").click());

  // One coin through all its waves.
  const shot = async (name) => {
    if (!process.argv[2]) return;
    await page.evaluate(() =>
      document.querySelector("#top-chart-full").click(),
    );
    await run(3);
    await page.screenshot({ path: `${process.argv[2]}-${name}.png` });
    await page.evaluate(() =>
      document.querySelector("#top-chart-full").click(),
    );
  };
  const seen = [];
  let b = null;
  for (let i = 0; i < 80; i++) {
    await run(5);
    b = await book();
    assert.ok(b.open.length <= 1, "one trade at a time");
    const phase = b.plan.on_coin?.run.phase;
    if (phase && !seen.includes(phase)) {
      seen.push(phase);
      await shot(phase);
    }
    if (b.plan.last?.run.w2) break;
  }
  assert.deepEqual(seen, ["w1", "w2", "w3"]);
  assert.match(b.text, /🌊 EMA waves only/);
  // It may be in the next coin already.
  assert.ok(!b.open.some((x) => x.token === b.plan.last?.p.token.address));
  assert.equal(b.closed.length, 2);
  // Newest or oldest first, whichever way the book keeps them.
  const [one, two] = b.closed.sort((x, y) => (x.why < y.why ? -1 : 1));
  assert.match(one.why, /^Auto practice buy on 🌊 EMA wave 0/);
  assert.match(one.exit, /^🌊 EMA waves: end of wave 1/i);
  assert.match(two.why, /^Auto practice buy on 🌊 EMA wave 2/);
  assert.match(two.exit, /^🌊 EMA waves: end of wave 3/i);
  assert.match(await row.textContent(), /Waves done/);
  assert.match(await page.locator("#feed-status").textContent(), /1 finished/);
  await shot("done");

  // Then the next one by itself, never the finished coin again, although the
  // finished one was picked by hand.
  for (let i = 0; i < 120; i++) {
    await run(5);
    b = await book();
    if (b.plan.on_coin) break;
  }
  if (!b.plan.on_coin) console.log(b.text);
  assert.ok(b.plan.on_coin, "bought another coin");
  assert.notEqual(b.plan.on_coin.p.token.symbol, "PWELOCK");

  await page.evaluate(() => document.querySelector("[data-emawave]").click());
  await run(2);
  assert.equal(await btn.getAttribute("aria-pressed"), "false");
  assert.equal(await begin.getAttribute("aria-pressed"), "true", "Begin back");
  await page.goto(url);
  await run(5);
  assert.equal(await btn.getAttribute("aria-pressed"), "false", "stays off");
  assert.deepEqual(errors, []);
  console.log(`emawave smoke ok: ${b.closed.length} closed`);
} finally {
  await browser.close();
  server.close();
}
