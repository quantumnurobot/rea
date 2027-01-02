// "nothing is firing" (Eugenius, 2026-12-28): with 🏁 Begin on, Auto went
// quiet for good once the 2-hour simulator session had no launches left, and
// while a coin you picked stayed on the chart.
// node test/keepfiring.smoke.mjs [shot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const NOW = Date.parse("2026-12-28T13:00:00Z");
const BOOK = "pwe.paper.sim.solana";

// A page with Begin and Auto on, in a session that began ageS seconds ago.
async function open(ageS, extra = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date(NOW) });
  await page.addInitScript(
    ([start, extra]) => {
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
      set("pwe.beginOnly.v1", true);
      set("pwe.emaWave.v1", true);
      set("pwe.resetAll.v2", true); // keeps the seeded trade
      set("pwe.sim", { start, seed: 14, realistic: true, pwe: false });
      for (const [k, v] of Object.entries(extra)) set(k, v);
    },
    [NOW / 1000 - ageS, extra],
  );
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  await page.locator("#source").selectOption("sim");
  await run(5);
  await page.evaluate(() => document.querySelector("[data-begin]").click());
  await run(1);
  assert.equal(
    await page.locator("#auto-btn").getAttribute("aria-pressed"),
    "true",
  );
  const read = () =>
    page.evaluate(() => {
      const out = {
        start: JSON.parse(localStorage.getItem("pwe.sim")).start,
        focus: window.pweFocus(),
        text: document.querySelector("#scan-text").textContent,
        buys: [],
        closed: [],
        open: 0,
      };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^pwe\.paper\.sim/.test(k)) continue;
        const b = JSON.parse(localStorage.getItem(k));
        for (const [token, h] of Object.entries(b.tokens || {}))
          if (BigInt(h.amount || 0) > 0n) {
            out.open++;
            out.buys.push({ token, why: h.tag?.why, usd: h.costUsd });
          }
        for (const c of b.closed || [])
          out.closed.push({ why: c.entryWhy, exitWhy: c.exitWhy });
      }
      return out;
    });
  const until = async (seconds, ok) => {
    let r = await read();
    for (let t = 0; t < seconds && !ok(r); t += 5) {
      await run(5);
      r = await read();
    }
    return r;
  };
  return { page, run, read, until, errors, close: () => ctx.close() };
}

try {
  // A coin you picked stays on the chart, and Begin buys launches beside it.
  const beside = async () => {
    const t = await open(60);
    await t.page.locator('[data-feed="new"]').click();
    await t.run(2);
    await t.page.locator("#feed-list .row[data-pool]").last().click();
    await t.run(2);
    const mine = (await t.read()).focus.pool;
    assert.ok(mine);
    let r = await t.until(1500, (x) => x.buys.length || x.closed.length);
    assert.ok(r.buys.length || r.closed.length, "bought beside the pick");
    assert.equal(r.focus.pool, mine, "the chart didn't move");
    assert.equal(r.focus.pick, mine);
    assert.match(r.text, /you picked it.*still buying new launches/);
    if (process.argv[2])
      await t.page.screenshot({ path: `${process.argv[2]}.png` });
    r = await t.until(1500, (x) => x.closed.length);
    assert.ok(r.closed.length, "and its exits run off screen");
    assert.equal(r.focus.pool, mine);
    for (const c of [...r.buys, ...r.closed])
      assert.match(c.why, /^Auto · 🎯 Agents snipe/);
    for (const c of r.closed) assert.match(c.exitWhy, /^(🎯 Agents |🚨 )/);

    // ❄️ Freeze still stops every new buy.
    await t.page.keyboard.press("Shift+F");
    await t.run(2);
    const n = (x) => x.open + x.closed.length;
    const before = n(await t.read());
    await t.run(400);
    assert.equal(n(await t.read()), before, "frozen: no new buys");
    assert.deepEqual(t.errors, []);
    await t.close();
  };

  // A session with no launches left: the next one starts, and Begin buys.
  const renewed = async () => {
    const t = await open(7500);
    const old = NOW / 1000 - 7500;
    let r = await t.until(90, (x) => x.start !== old);
    assert.ok(r.start > old, "a new session started by itself");
    r = await t.until(1200, (x) => x.buys.length || x.closed.length);
    assert.ok(r.buys.length || r.closed.length, "and Begin bought in it");
    assert.deepEqual(t.errors, []);
    await t.close();
  };

  // An open practice trade is never cut short: the session waits for it.
  const waits = async () => {
    const old = NOW / 1000 - 7500;
    const { token } = await (async () => {
      globalThis.localStorage = {
        getItem: (k) =>
          k === "pwe.sim"
            ? JSON.stringify({ start: old, seed: 14, realistic: true })
            : null,
        setItem() {},
        removeItem() {},
      };
      const real = Date.now;
      Date.now = () => NOW;
      try {
        const sim = await import("../js/sim.js");
        return (await sim.newPools())[0];
      } finally {
        Date.now = real;
      }
    })();
    const t = await open(7500, {
      [BOOK]: {
        eth: "10000000000000000000",
        startEth: "20",
        tokens: {
          [token.address]: {
            amount: (10n ** 21n).toString(),
            decimals: 18,
            symbol: token.symbol,
            costUsd: 5,
            openedAt: new Date(NOW - 60_000).toISOString(),
          },
        },
        history: [],
        closed: [],
      },
    });
    await t.run(60);
    const r = await t.read();
    assert.equal(r.start, old, "still the same session");
    assert.equal(r.open, 1, "the trade is still open");
    assert.match(r.text, /a new one starts when your open trades close/);
    assert.deepEqual(t.errors, []);
    await t.close();
  };
  await Promise.all([beside(), renewed(), waits()]);
  console.log("keepfiring smoke ok");
} finally {
  await browser.close();
  server.close();
}
