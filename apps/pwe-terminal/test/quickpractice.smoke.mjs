// "STILL NO FIRING" (Eugenius, 2026-12-28): settings saved over weeks could
// keep Auto silent while it read "Active". Whatever they are, the P&L box says
// why, and 🔥 Start practice buying above the coin list gets a practice buy; a
// second click puts the settings back. Nothing pops up about it (2026-12-29:
// "get rid of that altogether"). Trade records and Live settings are never touched.
// node test/quickpractice.smoke.mjs [shot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const NOW = Date.parse("2026-12-28T14:00:00Z");
const ago = (min) => new Date(NOW - min * 60_000).toISOString();

const losers = Array.from({ length: 6 }, (_, i) => ({
  token: `0x${String(i).padStart(40, "a")}`,
  symbol: `L${i}`,
  entryWhy: `Auto · 🎯 Agents snipe L${i}`,
  exitWhy: "🎯 Agents stop",
  costUsd: 50,
  pnlUsd: -30,
  pnlPct: -60,
  openedAt: ago(60 + i),
  closedAt: ago(40 + i),
}));
const book = (eth, more = {}) => ({
  eth,
  startEth: "33",
  tokens: {},
  history: [],
  closed: [],
  ...more,
});
const SOL = "pwe.paper.sim.solana.pakwone";
const BASE = "pwe.paper.sim.base.pakwone";
const LIVE = "pwe.paper.solana.pakwone";
const held = Object.fromEntries(
  Array.from({ length: 5 }, (_, i) => [
    `So1${i}${"1".repeat(39)}`,
    {
      amount: "1000000000000000000",
      decimals: 18,
      symbol: `H${i}`,
      costUsd: 10,
      openedAt: ago(5),
    },
  ]),
);
const begin = { "pwe.begin": true, "pwe.scanMode": "agents" };
const strategy = { "pwe.begin": false, "pwe.scanMode": "strategy" };

// name -> [saved settings, Data source, what the P&L box must say]
const CASES = {
  "Auto off": [{ ...begin, auto: false }, "gecko", /Auto is off/],
  "live data": [begin, "gecko", /waiting for a real launch|Not buying/, 200],
  "sim wallet open": [
    { ...begin, "pwe.book": "simw3" },
    "sim",
    /trades by itself/,
  ],
  "money gone": [
    { ...begin, [SOL]: book("1000"), [BASE]: book("1000") },
    "sim",
    /run out of money/,
  ],
  "slots full": [
    { ...begin, [LIVE]: book("9000000000000000000", { tokens: held }) },
    "gecko",
    /all 5 practice places are taken/,
  ],
  "losing streak": [
    { ...begin, [LIVE]: book("30000000000000000000", { closed: losers }) },
    "gecko",
    /self-tune paused/,
  ],
  "scan changed": [
    { ...begin, "pwe.scanMode": "strategy" },
    "sim",
    /another way of finding coins/,
  ],
  "scout off": [{ ...begin, "pwe.agents": { scout: false } }, "sim", /Scout/],
  "age 0": [{ ...begin, "pwe.agents": { scoutMaxAgeMin: 0 } }, "sim", /age/],
  "High-Cap Dip": [
    {
      ...strategy,
      "pwe.strategy": "highcap",
      "pwe.stratAuto.v2": true,
      "pwe.stratAuto": false,
    },
    "sim",
    /High-Cap Dip needs/,
  ],
  // His screenshot of 2026-12-28: quick book open, buy rules locked, GR/RG lit,
  // One coin off, PWE launches in the mix, full-page chart.
  "rules locked": [
    {
      ...begin,
      "pwe.gatesOff": false,
      "pwe.pakAlways.v1": true,
      "pwe.focus": false,
      "pwe.sim.pweLaunch": true,
      "pwe.sim.pweDay0": NOW - 5 * 864e5,
      "pwe.book": "quick",
    },
    "sim",
    /buy rules are locked/,
  ],
  "Begin off": [strategy, "gecko", /^Auto is |Not buying/, 200],
};
const SETTINGS = [
  "pwe.begin",
  "pwe.scanMode",
  "pwe.book",
  "pwe.strategy",
  "pwe.rugOnly",
  "pwe.myExits",
  "pwe.strictBuy",
  "pwe.pakAlways.v1",
  "pwe.gatesOff",
  "pwe.original.v1",
];

const EXITS = {
  "pwe.rugOnly": 1,
  "pwe.myExits": 1,
  "pwe.strictBuy": 1,
  "pwe.pakAlways.v1": 1,
  "pwe.gatesOff": 1,
  "pwe.original.v1": 1,
};

async function check(name, [saved, source, says, wait = 3]) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date(NOW) });
  const { auto = true, ...rest } = saved;
  await page.addInitScript(
    ([auto, rest, start]) => {
      if (localStorage.getItem("seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of [
        "seeded",
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v2",
        "pwe.sig.offv1",
        "pwe.maxOpen.v2",
        "pwe.maxOpen.v3",
        "pwe.maxOpen.v5",
        "pwe.maxOpen.v10",
      ])
        set(k, true);
      set("pwe.hype.read", false);
      // How often Auto looks and fires, without the gates on a single coin
      // (holdgain.smoke.mjs and crowdcheck.smoke.mjs test those).
      for (const k of [
        "buyMedium",
        "emaGate",
        "pocGate",
        "feeGuard",
        "crowdGate",
      ])
        set(`pwe.${k}`, false);
      set("pwe.book", "pakwone");
      set("pwe.signals", { auto, maxOpen: 5, on: false });
      set("pwe.sim", { start, seed: 14, realistic: true, pwe: false });
      for (const [k, v] of Object.entries(rest)) set(k, v);
    },
    [auto, rest, NOW / 1000 - 60],
  );
  const run = async (s) => {
    for (let i = 0; i < s; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await run(3);
  if (source !== "gecko") await page.locator("#source").selectOption(source);
  await run(wait);
  const quick = page.locator("[data-quick]");
  const quiet = async () =>
    assert.doesNotMatch(
      await page.locator("body").innerText(),
      /No buy yet|Auto can't buy|Auto skips nearly/,
      `${name}: no notice`,
    );
  assert.match(await page.evaluate(() => window.pweStandby()), says, name);
  await quiet();
  if (process.argv[2] && name === "money gone")
    await page.screenshot({ path: `${process.argv[2]}-why.png` });

  const read = () =>
    page.evaluate((keys) => {
      const out = { set: {}, live: {}, books: {}, buys: 0 };
      for (const k of keys) out.set[k] = localStorage.getItem(k);
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^pwe\.live/.test(k)) out.live[k] = localStorage.getItem(k);
        if (!/^pwe\.paper/.test(k)) continue;
        const b = JSON.parse(localStorage.getItem(k));
        out.books[k] = (b.closed || []).length + (b.history || []).length;
        if (/\.sim\./.test(k) && !/simw/.test(k))
          out.buys += (b.history || []).filter((h) => h.side === "buy").length;
      }
      out.source = document.querySelector("#source").value;
      out.auto = document
        .querySelector("#auto-btn")
        .getAttribute("aria-pressed");
      return out;
    }, SETTINGS);
  const before = await read();
  const full = name === "rules locked";
  if (full) {
    await page.locator("#top-chart-full").click();
    // The P&L box comes with the first coin on the chart.
    for (let i = 0; i < 40; i++) {
      await run(6);
      if (await page.locator(".cp-wait").count()) break;
    }
    assert.match(await page.locator(".cp-wait").textContent(), /Not buying/);
    await quiet();
    if (process.argv[2])
      await page.screenshot({ path: `${process.argv[2]}-full.png` });
    await page.locator("#chart-full-exit").click();
    await run(2);
  }
  assert.equal(await quick.getAttribute("aria-pressed"), "false", name);
  await quick.click();
  let r;
  let took = 0;
  do {
    await run(10);
    took += 10;
    r = await read();
  } while (!(r.buys > before.buys) && took < 300);
  assert.ok(r.buys > before.buys, `${name}: no practice buy in ${took} s`);
  await quiet();
  assert.equal(await quick.getAttribute("aria-pressed"), "true", name);
  assert.match(
    await quick.getAttribute("title"),
    /What it changed: .*Data is Simulated/,
  );
  if (process.argv[2] && name === "money gone")
    await page.screenshot({ path: `${process.argv[2]}-on.png` });

  // It stays after a reload, and a second click still puts everything back.
  await page.reload();
  await run(3);
  assert.equal(await page.locator("#source").inputValue(), "sim", name);
  await quick.click();
  await run(8); // opening a book waits up to 4 s for prices
  const after = await read();
  // Never saved means the default, which is on for the four exit rules.
  const norm = (o) =>
    Object.fromEntries(
      Object.entries(o).map(([k, v]) => [k, v ?? (k in EXITS ? "true" : v)]),
    );
  assert.deepEqual(norm(after.set), norm(before.set), `${name}: settings back`);
  assert.equal(after.source, before.source, name);
  assert.equal(after.auto, before.auto, name);
  assert.deepEqual(after.live, before.live, `${name}: Live untouched`);
  for (const [k, n] of Object.entries(before.books))
    assert.ok(after.books[k] >= n, `${name}: ${k} kept its record`);
  assert.deepEqual(errors, [], name);
  await ctx.close();
  return `${name} ${took}s`;
}

try {
  const only = process.env.ONLY;
  const all = Object.entries(CASES).filter(([k]) => !only || k === only);
  const res = [];
  // Four pages at a time.
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      for (let c; (c = all.shift());) res.push(await check(...c));
    }),
  );
  console.log(`quickpractice smoke ok: first buy after ${res.join(", ")}`);
} finally {
  await browser.close();
  server.close();
}
