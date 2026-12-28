// Browser test for the 🌱 four-question start: start.html, how.html,
// invite.html and the plain screen in the terminal, all in the simulator.
// Usage: node test/starter.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
const URL0 = `http://127.0.0.1:${port}`;

async function open(path, { flags = {}, phone = false } = {}) {
  const ctx = await browser.newContext({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1400, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
    isMobile: phone, // a real phone zooms out when the page is too wide
    hasTouch: phone,
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.outside = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => {
    page.outside.push(r.request().url());
    return r.abort();
  });
  await page.goto(`${URL0}/js/config.js`);
  await page.evaluate((f) => {
    for (const [k, v] of Object.entries(f))
      localStorage.setItem(k, JSON.stringify(v));
  }, flags);
  await page.goto(URL0 + path);
  return page;
}
const read = (page, key) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const pic = (page, name, opt = {}) =>
  shot && page.screenshot({ path: `${shot}-${name}.png`, ...opt });
const wide = (page) => page.evaluate(() => innerWidth - screen.width);

async function answer(page, list) {
  await page.click("#serious");
  for (const a of list) await page.click(`[data-answer=${a}]`);
}
async function start(page) {
  await page.check("#accept");
  await page.click("#start");
  await page.waitForSelector("#starter:not([hidden])");
}
const running = (page) =>
  page.waitForFunction(
    () =>
      document.querySelector("#starter-state").textContent ===
      "Auto is running",
    null,
    { timeout: 30_000 },
  );

// A new person on a phone: answers, risk notice, Auto on, trades in $ limits.
async function newcomer() {
  const page = await open("/start.html?sim=1", { phone: true });
  await pic(page, "1-welcome");
  await page.click("#serious");
  await pic(page, "2-question");
  await page.click("[data-answer=practice]");
  assert.match(await page.textContent("#step"), /\$25 a day of practice money/);
  await pic(page, "3-loss");
  for (const a of ["mid", "runs", "new"])
    await page.click(`[data-answer=${a}]`);
  assert.equal(await page.isDisabled("#start"), true, "needs the risk tick");
  assert.equal(await read(page, "pwe.starter"), null, "nothing saved yet");
  assert.deepEqual(page.outside, [], "the questions call nobody");
  await pic(page, "4-review", { fullPage: true });
  assert.ok((await wide(page)) <= 0, "fits a phone");
  await start(page);
  await running(page);
  assert.equal(await read(page, "pwe.strategy"), "hummingbird");
  assert.equal(await read(page, "pwe.rugOnly"), false);
  assert.equal(await page.isHidden("#starter-real"), true);
  assert.match(await page.textContent("#live-btn"), /OFF/);
  // A $1,000 book at the simulator's SOL price, $20 a trade.
  // The simulator has coins on both chains.
  const buys = () =>
    page.evaluate(() =>
      ["solana", "base"].flatMap(
        (c) =>
          JSON.parse(localStorage.getItem(`pwe.paper.sim.${c}.starter`))
            ?.history.filter((h) => h.side === "buy")
            .map((h) => h.usdIn) ?? [],
      ),
    );
  for (let i = 0; i < 240 && !(await buys()).length; i++)
    await page.waitForTimeout(1000);
  const spent = await buys();
  assert.ok(spent.length, "Auto bought something in four minutes");
  for (const v of spent) assert.ok(v > 0 && v <= 20.5, `buy of $${v}`);
  await page.waitForTimeout(1500);
  await pic(page, "5-running");
  assert.ok((await wide(page)) <= 0);
  await page.click("#starter-auto");
  assert.equal(await page.textContent("#starter-state"), "Auto is stopped");
  // A reload keeps the set-up and starts nothing by itself.
  await page.reload();
  await page.waitForSelector("#starter:not([hidden])");
  await page.waitForTimeout(1500);
  assert.equal(await page.textContent("#starter-state"), "Auto is stopped");
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// The daily stop ends Auto, and pressing Start again doesn't get round it.
async function dailyStop() {
  const page = await open("/start.html?sim=1");
  await answer(page, ["practice", "low", "quick", "new"]);
  await start(page);
  await running(page);
  const key = "pwe.paper.sim.base.starter"; // the book not on screen
  await page.evaluate((k) => {
    localStorage.setItem(
      k,
      JSON.stringify({
        eth: "1",
        startEth: "1",
        tokens: {},
        history: [],
        closed: [
          {
            token: "0xlost",
            symbol: "LOST",
            closedAt: new Date().toISOString(),
            openedAt: new Date().toISOString(),
            pnlUsd: -24.5,
            costUsd: 25,
          },
        ],
      }),
    );
  }, key);
  await page.waitForFunction(() =>
    /daily stop is reached/.test(
      document.querySelector("#starter-doing").textContent,
    ),
  );
  assert.equal((await read(page, "pwe.signals")).auto, false);
  assert.equal(await page.isDisabled("#starter-auto"), true);
  // Even switched on in the full terminal it goes off again.
  await page.click("#starter-full");
  await page.click("#auto-btn");
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("pwe.signals")).auto === false,
  );
  await pic(page, "6-full");
  await page.click("#starter-open");
  await pic(page, "7-stopped");
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// Someone with settings of their own: real-SOL answer, then back out.
async function realAndLeave() {
  const mine = {
    "pwe.book": "pakwone",
    "pwe.book.v1": true,
    "pwe.bookPak.v1": true,
    "pwe.book5000.v1": true,
    "pwe.emaWave.v1": true,
    "pwe.beginOnly.v1": true, // already switched to 🏁 Begin once, and back
    "pwe.resetAll.v1": true,
    "pwe.resetAll.v2": true,
    "pwe.chainSol.v1": true,
    "pwe.chain": "solana",
    "pwe.strategy": "elliott",
    "pwe.rugOnly": true,
    "pwe.live.limits": { perTrade: 0.2, dailyLoss: 0.8 },
  };
  const page = await open("/start.html?sim=1", { flags: mine });
  await answer(page, ["real", "high", "runs", "trending"]);
  assert.match(await page.textContent("#step"), /Real SOL stays off/);
  // Another terminal is open: say so, change nothing.
  const other = await page.context().newPage();
  await other.route(/^https:|^wss:/, (r) => r.abort());
  await other.goto(`${URL0}/?sim=1`);
  await other.waitForFunction(async () =>
    (await navigator.locks.query()).held.some((l) => l.name === "pwe.terminal"),
  );
  await page.check("#accept");
  await page.click("#start");
  await page.waitForSelector("#problem:not([hidden])");
  assert.equal(await read(page, "pwe.starter"), null);
  await other.close();
  await page.click("#start");
  await page.waitForSelector("#starter:not([hidden])");
  await running(page);
  const lim = await read(page, "pwe.live.limits");
  assert.equal(lim.perTrade, 0.05);
  assert.equal(lim.dailyLoss, 0.15);
  // Live is offered, never switched on.
  await page.click("#starter-live");
  await page.waitForSelector("#live-panel:not([hidden])");
  assert.match(await page.textContent("#live-btn"), /OFF/);
  assert.equal(await page.isChecked("#live-ack"), false);
  assert.equal(await page.isDisabled("#live-on"), true);
  await pic(page, "8-real");
  await page.click("#live-close");
  // Change answers comes back to the questions with this terminal closed.
  await page.click("#starter-change");
  await page.waitForURL(/start\.html\?sim=1/);
  await answer(page, ["practice", "low", "quick", "trending"]);
  await start(page);
  await running(page);
  assert.equal(await read(page, "pwe.strategy"), "breakout");
  assert.equal((await read(page, "pwe.live.limits")).dailyLoss, 0.8);
  await page.click("#starter-leave");
  await page.waitForFunction(() => document.querySelector("#starter")?.hidden);
  for (const [k, v] of Object.entries(mine))
    assert.deepEqual(await read(page, k), v, k);
  assert.equal((await read(page, "pwe.signals"))?.auto ?? false, false);
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// Without the questions the terminal is as it was; the two other pages work.
async function pages() {
  const page = await open("/?sim=1");
  await page.waitForSelector("#feed-list li");
  assert.equal(await page.isHidden("#starter"), true);
  assert.equal(await page.isHidden("#starter-open"), true);
  assert.equal(
    await page.locator('#book-pick option[value="starter"]').count(),
    0,
  );
  assert.deepEqual(page.errors, []);
  await page.context().close();
}
async function sidePages() {
  const page = await open("/start.html", { phone: true });
  // Curious, or skipping half way: the video, nothing saved, no Auto.
  await page.click("#curious");
  await page.waitForURL(/watch\.html/);
  await page.click("text=I'm serious");
  await answer(page, ["practice"]);
  await page.click("#skip");
  await page.waitForURL(/watch\.html/);
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert.match(await page.textContent("main"), /16 of 57/);
  for (const f of ["mp4", "jpg"])
    assert.ok(
      (await page.request.head(`${URL0}/assets/pwe-auto-video.${f}`)).ok(),
    );
  for (const p of ["watch", "how", "invite"]) {
    await page.goto(`${URL0}/${p}.html`);
    assert.ok((await wide(page)) <= 0, `${p} fits a phone`);
    await pic(page, `9-${p}`, { fullPage: true });
  }
  assert.deepEqual(page.outside, []);
  assert.match(await page.inputValue("#reply"), /rea\/start\.html/);
  if (shot)
    await page.locator(".card img").screenshot({ path: `${shot}-qr.png` });
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

const jobs = { newcomer, dailyStop, realAndLeave, pages, sidePages };
try {
  const only = process.env.ONLY;
  await Promise.all(
    only ? [jobs[only]()] : Object.values(jobs).map((f) => f()),
  );
  console.log("starter set-up test passed");
} finally {
  await browser.close();
  server.close();
}
