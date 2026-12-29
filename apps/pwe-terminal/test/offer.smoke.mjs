// 📋 "call it Terminal offer setting and set it up for trend and migration and
// my pwecoins are just practice" (Eugenius, 2026-12-29). One click changes to
// real prices with practice money; ↩ Undo brings every setting back, and no
// other account loses a trade. Prices are made up; nothing leaves the page.
// node test/offer.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";
import { COINS, answer } from "./fakemarket.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const dir = process.argv[2];
const origin = `http://127.0.0.1:${server.address().port}`;
const SIM = "pwe.paper.sim.solana.quick";
const won = {
  token: "So1won",
  symbol: "WON",
  entryWhy: "Auto · 🎯 Agents snipe WON",
  exitWhy: "🎯 Agents take profit",
  costUsd: 50,
  pnlUsd: 40,
  pnlPct: 80,
  openedAt: "2026-12-29T10:00:00Z",
  closedAt: "2026-12-29T10:05:00Z",
};
// Two ways he could come from: made-up launches with Begin, or real prices.
const CASES = {
  quick: {
    "pwe.source": "sim",
    "pwe.sim.quick": true,
    "pwe.book": "quick",
    "pwe.begin": true,
    "pwe.scanMode": "agents",
  },
  real: {
    "pwe.source": "gecko",
    "pwe.book": "pakwone",
    "pwe.scanMode": "strategy",
    "pwe.focus": true,
    "pwe.gatesOff": false,
    "pwe.closeBy": "wave",
  },
};

async function open(saved) {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: dir ? 2 : 1,
  });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.stack));
  await page.route(
    (u) => u.origin !== origin,
    (route) => {
      const u = new URL(route.request().url());
      const json = /tokens\/v2\/top/.test(u.pathname)
        ? [
            {
              id: COINS.new.mint,
              graduatedAt: new Date(Date.now() - 600_000).toISOString(),
            },
          ]
        : answer(u);
      return json ? route.fulfill({ json }) : route.abort();
    },
  );
  await page.addInitScript(
    ([saved, SIM, won]) => {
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
      set("pwe.live.limits", { trade: 0.03 });
      set("pwe.signals", { auto: true, maxOpen: 7, on: false });
      set(SIM, {
        eth: "5000000000000000000",
        startEth: "5",
        tokens: {},
        history: [],
        closed: [won],
      });
      for (const [k, v] of Object.entries(saved)) set(k, v);
    },
    [saved, SIM, won],
  );
  await page.goto(origin, { waitUntil: "commit" });
  await page.waitForFunction(() => window.pweOffer);
  await page.waitForTimeout(3000);
  return page;
}
const read = (page) =>
  page.evaluate((SIM) => {
    const get = (k) => JSON.parse(localStorage.getItem(k));
    const on = (a) =>
      document.querySelector(`[data-${a}]`)?.getAttribute("aria-pressed");
    return {
      source: document.querySelector("#source").value,
      auto: on("begin") + document.querySelector("#auto-btn").ariaPressed,
      flags: [
        "original",
        "onestrat",
        "smartplan",
        "forecast",
        "mevguard",
        "flowbuy",
        "maxloss",
        "rugonly",
        "secexits",
        "strictbuy",
        "pakalways",
        "gatesoff",
        "focus",
        "myexits",
        "selltargets",
      ].map((a) => `${a} ${on(a)}`),
      closeBy: document.querySelector("#close-by").value,
      scan: document.querySelector("#scan-mode").value,
      book: get("pwe.book"),
      max: get("pwe.signals").maxOpen,
      live: get("pwe.live.limits"),
      simWon: get(SIM).closed.filter((t) => t.symbol === "WON").length,
    };
  }, SIM);
const strip = (page) => page.locator("#auto-block-text").textContent();
const click = (page) =>
  page.evaluate(() => document.querySelector("[data-offer]").click());
const running = (page) =>
  page.waitForFunction(() => window.pweOffer().runs, null, { timeout: 40_000 });

async function check(name) {
  const page = await open(CASES[name]);
  const before = await read(page);
  assert.equal(before.source, name === "quick" ? "sim" : "gecko");
  await click(page);
  await running(page);
  const on = await read(page);
  assert.equal(on.source, "gecko");
  assert.equal(on.book, "offer");
  assert.equal(on.scan, "offer");
  assert.equal(on.max, 3);
  assert.equal(on.closeBy, "targets");
  for (const f of ["smartplan true", "flowbuy false", "secexits false"])
    assert.ok(on.flags.includes(f), f);
  assert.ok(await page.evaluate(() => document.body.matches(".practice")));
  // Both lists are read: the coin that migrated and the trending one.
  await page.waitForFunction(
    () => window.pweOffer().migrated === 1 && window.pweOffer().coins >= 2,
    null,
    { timeout: 30_000 },
  );
  assert.match(await strip(page), /Terminal offer setting is on: real prices/);
  if (dir) await page.screenshot({ path: `${dir}/offer-${name}.png` });

  // Changed by hand: the strip says so, and one click sets it up again.
  await page.evaluate(() => document.querySelector("#auto-btn").click());
  const again = page.locator("#auto-block-go");
  await again.waitFor();
  assert.match(await strip(page), /Auto is off/);
  assert.match(await again.textContent(), /Set it up again/);
  await page.evaluate(() => document.querySelector("#auto-block-go").click());
  await running(page);

  // It stays after a reload, and Undo still knows the settings before it.
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => window.pweOffer?.().on);
  await page.waitForTimeout(3000);
  assert.equal((await read(page)).scan, "offer");
  if (name === "quick")
    await page.evaluate(() =>
      document.querySelector("#auto-block-undo").click(),
    );
  else await click(page);
  await page.waitForFunction(() => !window.pweOffer().on);
  await page.waitForTimeout(6000); // opening a book waits for prices
  assert.deepEqual(await read(page), before, `${name}: everything is back`);

  // Made-up coins picked in the Data menu end it too.
  if (name === "real") {
    await click(page);
    await running(page);
    await page.locator("#source").selectOption("pwe");
    await page.waitForFunction(
      () => document.querySelector("#source").value === "pwe",
    );
    await page.waitForTimeout(6000);
    const end = await read(page);
    assert.equal(end.source, "pwe");
    assert.equal(end.book, before.book);
    assert.deepEqual(end.flags, before.flags);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
}

try {
  await Promise.all(Object.keys(CASES).map(check));
  console.log("offer smoke ok");
} finally {
  await browser.close();
  server.close();
}
