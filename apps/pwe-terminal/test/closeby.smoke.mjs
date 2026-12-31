// 🚪 How Auto closes, in the browser on simulated coins: Rug only holds past
// the end of wave 1, Targets sells at targets, and neither uses the waves to
// close. The choice stays after a reload and matches 🌺 Sell at targets.
// node test/closeby.smoke.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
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

  const pick = (v) =>
    page.evaluate((v) => {
      const el = document.querySelector("#close-by");
      el.value = v;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, v);
  const kept = (k) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);

  for (const mode of ["rug", "targets"]) {
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.clock.setSystemTime(new Date(NOW));
    await page.goto(url);
    await run(5);
    assert.equal(await page.locator("#close-by").inputValue(), "wave");
    assert.equal(await page.locator("#close-by option").count(), 4);
    await pick(mode);
    assert.equal(await kept("pwe.closeBy"), mode);
    assert.equal(await kept("pwe.sellTargets"), mode !== "rug");
    await page.goto(url);
    await run(5);
    assert.equal(await page.locator("#close-by").inputValue(), mode, "kept");

    await page.locator('[data-feed="pwelaunch"]').click();
    await run(2);
    await page
      .locator("#feed-list li[data-pool]", { hasText: "PWELOCK" })
      .click();
    await page.evaluate(() => document.querySelector("#auto-btn").click());
    let bought = 0;
    let b = null;
    // The waves plan sells within 3 minutes of its first buy on this coin.
    for (let i = 0; i < 80 && bought < 45; i++) {
      await run(5);
      b = await book();
      if (b.open.length || b.closed.length) bought++;
    }
    assert.ok(bought, `${mode}: bought`);
    const exits = b.closed.map((c) => c.exit);
    console.log(mode, "open", b.open.length, "exits", exits);
    assert.ok(!exits.some((x) => /EMA waves/.test(x)), "no wave close");
    if (mode === "targets")
      for (const x of exits) assert.match(x, /🌺|🚨|⌛|rug|stop|trail/i);
    if (mode === "rug")
      for (const x of exits) assert.match(x, /🚨|⌛|rug|stop/i);
  }
  assert.deepEqual(errors, []);
  console.log("closeby smoke ok");
} finally {
  await browser.close();
  server.close();
}
