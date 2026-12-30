// 💎 Hold the gain (Eugenius, 2026-12-29): a snipe past its targets sells
// nothing in parts, its stop tightens, and it ends in one sale. The second page
// checks what Begin says while a launch waits for its green candle, its five
// checks or its move.
// node test/holdgain.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const open = async (gates) => {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript((gates) => {
    if (localStorage.getItem("pwe.seeded")) return;
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    set("pwe.seeded", 1);
    set("pwe.hype.read", false);
    set("pwe.bookPak.v1", true);
    set("pwe.emaWave.v1", true);
    set("pwe.trades.open", true);
    // Only the first page's buys come without the gates.
    if (!gates)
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
  }, gates);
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
      const closed = [];
      let left = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^pwe\.paper\.sim/.test(k) || /simw/.test(k)) continue;
        const b = JSON.parse(localStorage.getItem(k));
        for (const h of Object.values(b.tokens || {})) left += Number(h.amount);
        closed.push(...(b.closed || []));
        for (const t of b.history || []) if (t.side === "sell") sells.push(t);
      }
      return {
        sells,
        closed,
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
  return { page, run, read, url, errors };
};
const hold = async () => {
  const { page, run, read, url, errors } = await open(false);
  let seen = null;
  for (let i = 0; i < 90 && !seen; i++) {
    await run(10);
    const t = await read();
    if (t.stops.length) seen = t;
  }
  assert.ok(seen, "a snipe is open");
  // Its buy price is halved, so the trade is far past its first target.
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
  const token = seen.stops[0].token;
  let held = null;
  let last = null;
  for (let i = 0; i < 90; i++) {
    await run(5);
    const t = await read();
    const s = t.stops.find((x) => x.token === token);
    if (!s) {
      last = t;
      break;
    }
    if (s.tpHit && !held) {
      held = s;
      if (process.argv[2])
        await page.screenshot({ path: `${process.argv[2]}/hold-open.png` });
    }
    if (!t.sells.some((x) => x.token === token)) continue;
    // The final sale is saved a moment before its stop goes; a part sale's
    // stop stays.
    await run(2);
    last = await read();
    assert.ok(
      !last.stops.some((x) => x.token === token),
      "nothing is sold in parts",
    );
    break;
  }
  assert.ok(held, "a target was reached and the trade held");
  assert.ok(last, "the held trade closed");
  const mine = last.sells.filter((x) => x.token === token);
  const why = last.closed.find((x) => x.token === token)?.exitWhy;
  console.log(why);
  assert.equal(mine.length, 1, "one sale for the whole trade");
  assert.match(why, /^(💎|🚨|🎯 Agents time)/u);
  if (process.argv[2])
    await page.screenshot({ path: `${process.argv[2]}/hold-closed.png` });
  assert.deepEqual(errors, []);
};
// ema: also the EMA rule, which speaks before the fees do.
const wait = async (ema) => {
  const { page, run, errors } = await open(true);
  const want = [ema ? "ema" : "fees", "green"];
  // Only the rule this page is about, besides the buy shade.
  for (const k of ema ? [] : ["emagate", "pocgate"])
    await page.locator(`[data-${k}]`).first().dispatchEvent("click");
  // Click: one deeper, right-click: one paler, and it is kept.
  const btn = page.locator("[data-buyshade]").first();
  assert.match(await btn.textContent(), /Buy shade 1\/7/);
  for (const n of [2, 3]) {
    await btn.dispatchEvent("click");
    assert.match(await btn.textContent(), new RegExp(`Buy shade ${n}/7`));
  }
  await btn.dispatchEvent("contextmenu");
  assert.match(await btn.textContent(), /Buy shade 2\/7/);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.buyShade")),
    "2",
  );
  const said = new Set();
  for (let i = 0; i < 45 && !want.every((w) => said.has(w)); i++) {
    await run(5);
    const w = await page.evaluate(() => Object.keys(window.pweWhy()));
    for (const x of w) {
      if (/a green candle of 2\/7/.test(x)) said.add("green");
      if (/close above EMA 20 and EMA 50/.test(x)) said.add("ema");
      if (/the fees need \d+%/.test(x)) said.add("fees");
    }
  }
  assert.deepEqual([...said].sort(), want);
  assert.deepEqual(errors, []);
};
try {
  await Promise.all([hold(), wait(true), wait(false)]);
  console.log("hold the gain smoke ok");
} finally {
  await browser.close();
  server.close();
}
