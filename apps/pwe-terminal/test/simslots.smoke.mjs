// Browser test for "NO FIRING IN 2 HR DATA" (Eugenius, 2026-12-23): practice
// coins left over from an ended 2-hour simulator session have no price, so no
// exit could close them and they held every Auto slot.
// Usage: node test/simslots.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];

const BOOKS = ["pwe.paper.sim.solana.pakwone", "pwe.paper.sim.base.pakwone"];
// Five coins a book, bought in a session that is over. Two have a last seen
// price (half and double what they cost); the others were never priced again.
function leftovers() {
  const out = { "pwe.stops": {}, "pwe.sim.last": {} };
  for (const [b, key] of BOOKS.entries()) {
    const tokens = {};
    for (let i = 0; i < 5; i++) {
      const token = `0x${String(b)}${String(i)}`.padEnd(42, "a");
      tokens[token] = {
        amount: (10n ** 24n).toString(), // 1,000,000 coins
        decimals: 18,
        symbol: `OLD${b}${i}`,
        costUsd: 600,
        openedAt: "2026-12-22T20:42:02.639Z",
      };
      if (i < 2) out["pwe.sim.last"][token] = i ? 0.0012 : 0.0003;
      // Some had lost their stop record as well.
      if (i % 2 === 0)
        out["pwe.stops"][`${key}|${token}`] = {
          book: key,
          start: b ? "1.428571" : "27.777778",
          token,
          pool: `0x${b}${i}`.padEnd(42, "b"),
          symbol: `OLD${b}${i}`,
          sim: true,
          chain: "sim",
          liq: 10_000,
          entry: 0.0006,
          peak: 0.0006,
        };
    }
    out[key] = {
      eth: b ? "571428000000000000" : "11111111000000000000",
      startEth: b ? "1.428571" : "27.777778",
      tokens,
      history: [],
      closed: [],
    };
  }
  return out;
}

async function open(flags = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/js/config.js`);
  await page.evaluate(
    (f) => {
      for (const [k, v] of Object.entries(f))
        localStorage.setItem(k, JSON.stringify(v));
    },
    {
      "pwe.book": "pakwone",
      "pwe.book.v1": true,
      "pwe.resetAll.v1": true,
      "pwe.resetAll.v2": true,
      "pwe.hype.read": false,
      // The buy gates have their own tests (holdgain, crowdcheck).
      "pwe.buyMedium": false,
      "pwe.emaGate": false,
      "pwe.pocGate": false,
      "pwe.feeGuard": false,
      "pwe.crowdGate": false,
      "pwe.popout": false,
      ...flags,
    },
  );
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list li");
  return page;
}
const books = (page) =>
  page.evaluate(
    (keys) => keys.map((k) => JSON.parse(localStorage.getItem(k) || "null")),
    BOOKS,
  );
const openIn = (b) =>
  Object.values(b?.tokens || {}).filter((h) => h.amount !== "0");

// His settings on the day: AI Agents snipe, realistic simulator, both books
// full of coins from the sessions before.
async function firesAgain() {
  const page = await open({
    "pwe.scanMode": "agents",
    "pwe.strategy": "highcap",
    "pwe.sim.realistic": true,
    ...leftovers(),
  });
  await page.click("#auto-btn");
  await page.waitForFunction(
    (keys) =>
      keys.every((k) =>
        Object.values(JSON.parse(localStorage.getItem(k)).tokens).every(
          (h) => h.amount === "0" || !h.symbol.startsWith("OLD"),
        ),
      ),
    BOOKS,
    { timeout: 20_000 },
  );
  const [sol] = await books(page);
  const old = sol.closed.filter((t) => t.symbol.startsWith("OLD"));
  // Only coins with a last seen price are trades with a result.
  assert.deepEqual(old.map((t) => t.symbol).sort(), ["OLD00", "OLD01"]);
  assert.ok(old.find((t) => t.symbol === "OLD00").pnlUsd < -290);
  assert.ok(old.find((t) => t.symbol === "OLD01").pnlUsd > 400);
  const left = await page.evaluate(() => localStorage.getItem("pwe.stops"));
  assert.ok(!left.includes("OLD"), "old stop records are gone");
  await page.waitForFunction(
    (keys) =>
      keys.some((k) =>
        JSON.parse(localStorage.getItem(k)).history.some(
          (h) => h.side === "buy" && !h.symbol.startsWith("OLD"),
        ),
      ),
    BOOKS,
    { timeout: 120_000 },
  );
  if (shot) await page.screenshot({ path: `${shot}-firing.png` });
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// 🏔 High-Cap Dip needs coins 3+ hours old; simulated ones live 2 hours. The
// scan line says so, and 🧠 Auto-pick never settles on it there.
async function highCapInSim() {
  const page = await open({
    "pwe.scanMode": "strategy",
    "pwe.strategy": "highcap",
    "pwe.stratAuto": false,
    "pwe.stratAuto.v2": true,
  });
  await page.click("#auto-btn");
  await page.waitForFunction(
    () =>
      /High-Cap Dip can't buy/.test(
        document.querySelector("#scan-text").textContent,
      ),
    null,
    { timeout: 15_000 },
  );
  await page.evaluate(() =>
    localStorage.setItem("pwe.stratAuto", JSON.stringify(true)),
  );
  await page.reload();
  await page.waitForSelector("#feed-list li");
  if (
    !(await page.evaluate(() => document.body.classList.contains("scanning")))
  )
    await page.click("#auto-btn");
  await page.waitForFunction(
    () => document.querySelector("#strategy").value !== "highcap",
    null,
    { timeout: 60_000 },
  );
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

try {
  await Promise.all([firesAgain(), highCapInSim()]);
  console.log("simulator slots test passed");
} finally {
  await browser.close();
  server.close();
}
