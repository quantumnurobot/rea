// ⏱ The chart stays on one coin for at least 30 seconds before Auto moves on,
// and for at least 30 seconds after a trade on it closes (Eugenius,
// 2026-12-29), in each way Auto scans. A rug alarm is the one exception.
// node test/focushold.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.address().port}/`;
const NOW = Date.parse("2026-12-28T14:40:00Z");

async function check({ name, seed, minutes, ...flags }) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(
    ([start, flags, seed]) => {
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
        "pwe.emaWave.v1",
        "pwe.focus",
        "pwe.sim.quick",
        "pwe.stratAuto",
        "pwe.stratAuto.v2",
      ])
        set(k, true);
      set("pwe.hype.read", false);
      set("pwe.strategy", "atr");
      set("pwe.tfLock", "2s");
      set("pwe.tf", "2s");
      set("pwe.source", "sim");
      set("pwe.book", "quick");
      set("pwe.signals", { auto: true, maxOpen: 5, on: false });
      for (const [k, v] of Object.entries(flags)) set(k, v);
      set("pwe.sim", { start, seed, realistic: true, pwe: true, quick: true });
    },
    [NOW / 1000 - 300, flags, seed],
  );
  await page.clock.install({ time: new Date(NOW) });
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const look = () =>
    page.evaluate(() => {
      const f = window.pweFocus();
      const out = { pool: f.pool, held: false, rugged: f.rugged, buys: 0 };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^pwe\.paper\.sim/.test(k) || /simw/.test(k)) continue;
        const b = JSON.parse(localStorage.getItem(k));
        const closed = b.closed || [];
        if (BigInt(b.tokens?.[f.token]?.amount || 0) > 0n) out.held = true;
        out.buys += closed.length;
        out.buys += Object.values(b.tokens || {}).filter(
          (h) => BigInt(h.amount || 0) > 0n,
        ).length;
      }
      out.text = document.querySelector("#scan-text").textContent;
      return out;
    });

  await page.goto(url);
  await run(3);
  let was = await look();
  let came = null; // when this coin came up; the first one was there already
  let shut = null; // when the trade on it closed
  let closes = 0;
  let buys = 0;
  let shot = false;
  const looks = [];
  const afters = [];
  for (let t = 1; t <= minutes * 60; t++) {
    await run(1);
    const now = await look();
    buys = Math.max(buys, now.buys);
    if (now.pool !== was.pool) {
      const rug = was.rugged;
      if (shut !== null && !rug) afters.push(t - shut);
      if (came !== null && !rug) looks.push(t - came);
      [came, shut] = [t, null];
    } else if (was.held && !now.held) {
      shut = t;
      closes++;
    }
    if (shut !== null && t - shut === 5 && !shot && process.argv[2]) {
      shot = true;
      await page.screenshot({ path: `${process.argv[2]}-${name}.png` });
    }
    was = now;
  }
  const least = (list) => (list.length ? `${Math.min(...list)} s` : "none");
  const line = `${name}: ${looks.length} coins left, shortest stay ${least(looks)}; ${closes} closes on the chart, shortest stay after one ${least(afters)}; ${buys} buys in ${minutes} min`;
  console.log(line);
  await ctx.close();
  assert.deepEqual(errors, []);
  assert.ok(looks.length, `${name}: Auto still moves on`);
  // One second of slack: the page's clock and this loop tick separately.
  for (const s of [...looks, ...afters]) assert.ok(s >= 29, line);
  return { closes, afters: afters.length };
}

try {
  const all = await Promise.allSettled([
    check({ name: "ema-waves", seed: 22, minutes: 10, "pwe.emaWave": true }),
    check({ name: "strategy", seed: 23, minutes: 10 }),
    check({
      name: "begin",
      seed: 34,
      minutes: 4,
      "pwe.begin": true,
      "pwe.scanMode": "agents",
    }),
  ]);
  for (const x of all) if (x.reason) throw x.reason;
  assert.ok(
    all.some((x) => x.value.afters),
    "a close was followed by a move",
  );
  console.log("focushold smoke ok");
} finally {
  await browser.close();
  server.close();
}
