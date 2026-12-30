// 🌊 EMA waves in the set-up Eugenius had on screen on 2026-12-28 when nothing
// was bought: 🔥 quick practice, chart locked on 2s, 🏁 Begin on, 🧠 Auto-pick,
// 🎯 One coin off (and on), then ❄️ Freeze. The plan switches on by itself, keeps the 2s
// chart, and buys the coins whose candle closed above the EMA 34 and 89.
// node test/emawave2s.smoke.mjs [shot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.address().port}/`;
const NOW = Date.parse("2026-12-28T14:40:00Z");

async function check({ focus, seed }) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(
    ([start, focus, seed]) => {
      if (localStorage.getItem("pwe.seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of [
        "pwe.seeded",
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.resetAll.v2",
        "pwe.sig.offv1",
        "pwe.maxOpen.v2",
        "pwe.maxOpen.v3",
        "pwe.maxOpen.v5",
        "pwe.begin",
        "pwe.sim.quick",
        "pwe.stratAuto",
        "pwe.stratAuto.v2",
      ])
        set(k, true);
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
      set("pwe.scanMode", "agents");
      set("pwe.strategy", "atr");
      set("pwe.tfLock", "2s");
      set("pwe.tf", "2s");
      set("pwe.focus", focus);
      set("pwe.source", "sim");
      set("pwe.book", "quick");
      set("pwe.signals", { auto: true, maxOpen: 5, on: false });
      set("pwe.sim", { start, seed, realistic: true, pwe: true, quick: true });
    },
    [NOW / 1000 - 300, focus, seed],
  );
  await page.clock.install({ time: new Date(NOW) });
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

  await page.goto(url);
  await run(3);
  const on = page.locator("[data-emawave]").first();
  assert.equal(await on.getAttribute("aria-pressed"), "true", "on by itself");
  const kept = await page.evaluate(() => [
    localStorage.getItem("pwe.tfLock"),
    localStorage.getItem("pwe.begin"),
    localStorage.getItem("pwe.source"),
  ]);
  assert.deepEqual(kept, ['"2s"', "false", '"sim"']);

  let b;
  let first = 0;
  const entries = new Map();
  let shot = false;
  for (let i = 0; i < 60; i++) {
    await run(5);
    b = await book();
    for (const x of [b.plan.on_coin, b.plan.last])
      if (x?.entry) entries.set(x.entry.px, x.entry);
    const n = b.open.length + b.closed.length;
    if (n && !first) first = (i + 1) * 5;
    if (n && !shot && process.argv[2]) {
      shot = true;
      await page.evaluate(() =>
        document.querySelector("#top-chart-full").click(),
      );
      await run(4);
      await page.screenshot({
        path: `${process.argv[2]}-${focus ? "one" : "all"}.png`,
      });
      await page.evaluate(() =>
        document.querySelector("#top-chart-full").click(),
      );
    }
  }
  const whys = [...b.open.map((x) => x.why), ...b.closed.map((x) => x.why)];
  const line = `focus ${focus}: first buy after ${first} s, ${whys.length} buys in 5 min, ${b.closed.length} closed`;
  if (!first) console.log(b.text, JSON.stringify(b.plan));
  assert.ok(first && first <= 60, line);
  // Bought above both EMAs, never after a fall back under them.
  assert.ok(entries.size);
  for (const x of entries.values())
    assert.ok(
      Math.max(...x.emas) < x.px,
      `bought under an EMA: ${JSON.stringify(x)}`,
    );
  for (const w of whys)
    assert.match(
      w,
      /^Auto practice buy on 🌊 EMA wave (0: 2s candle closed above the EMA 34 and 89|2 end)/,
    );

  // ❄️ Frozen: no new buys, and the strip says so.
  await page.evaluate(() => document.querySelector("#freeze-btn").click());
  await run(5);
  const was = await book();
  const count = (x) => x.open.length + x.closed.length;
  await run(60);
  assert.ok(count(await book()) <= count(was), "no buys while frozen");
  assert.match(
    await page.locator("#auto-block-text").textContent(),
    /Freeze is on/,
  );
  assert.deepEqual(errors, []);
  await ctx.close();
  return line;
}

try {
  const lines = await Promise.all([
    check({ focus: false, seed: 21 }),
    check({ focus: true, seed: 22 }),
  ]);
  console.log(`emawave2s smoke ok\n${lines.join("\n")}`);
} finally {
  await browser.close();
  server.close();
}
