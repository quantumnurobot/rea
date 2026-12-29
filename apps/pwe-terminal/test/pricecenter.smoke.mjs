// Browser test: a new chart opens with the current price in the middle and
// both axes scaled, on the terminal and in 🟢 Buy practice, and leaves your own
// drag and zoom alone for 10 seconds. Usage: node test/pricecenter.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
const base = `http://127.0.0.1:${server.address().port}/`;

async function open(path, flags = {}, clock = false) {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  if (clock)
    await page.clock.install({ time: new Date("2026-12-29T13:00:00Z") });
  await page.goto(base);
  await page.evaluate((f) => {
    for (const [k, v] of Object.entries({
      "pwe.early": false,
      "pwe.sim.realistic": false,
      "pwe.hype.read": false,
      "pwe.popout": false,
      ...f,
    }))
      localStorage.setItem(k, JSON.stringify(v));
  }, flags);
  await page.goto("about:blank");
  await page.goto(base + path);
  return page;
}
// No trade: the price is in the middle, or, once a move has a plan, the chart
// runs from the plan's entry to now and says so.
let plans = 0;
const middle = (f, what) => {
  if (!f.plan)
    return assert.ok(
      Math.abs(f.y / f.h - 0.5) < 0.02,
      `${what}: price at ${f.y} of ${f.h}`,
    );
  plans++;
  assert.ok(
    f.vis.from <= f.buy && f.vis.to >= f.n - 1,
    `${what}: entry to now`,
  );
  assert.ok(f.y >= 0 && f.y <= f.h, `${what}: live price in view`);
  assert.ok(f.top >= 0 && f.bottom <= f.h, `${what}: ${f.top}-${f.bottom}`);
};

// Every candle from the buy to now is in view, and its highs and lows use most
// of the height.
const wholeTrade = (f, what) => {
  assert.equal(f.trade, true, `${what}: shows the trade`);
  assert.ok(f.vis.from <= f.buy, `${what}: from ${f.vis.from}, buy ${f.buy}`);
  assert.ok(f.vis.to >= f.n - 1, `${what}: the newest candle is in view`);
  assert.ok(f.y >= 0 && f.y <= f.h, `${what}: live price at ${f.y} of ${f.h}`);
  assert.ok(f.top >= 0 && f.bottom <= f.h, `${what}: ${f.top}-${f.bottom}`);
  const used = (f.bottom - f.top) / f.h;
  assert.ok(
    used > 0.45,
    `${what}: candles use ${used.toFixed(2)} of the height`,
  );
};

async function trade() {
  const page = await open("?sim=1", { "pwe.tfLock": "1s" });
  await page.waitForSelector("#feed-list .row .chain-tag");
  await page.evaluate(() =>
    document.querySelectorAll("#feed-list .row")[1].click(),
  );
  await page.waitForFunction(() => window.pweFit().times[2] > 20);
  await page.locator("button", { hasText: "Full chart" }).first().click();
  const order = (side) =>
    page.evaluate((q) => document.querySelector(`#ot-${q}`).click(), side);
  const fit = () => page.evaluate(() => window.pweFit());
  await order("buy");
  await page.waitForFunction(() => window.pweFit().trade, null, {
    timeout: 20_000,
  });
  await page.waitForTimeout(12_000);
  wholeTrade(await fit(), "open trade");
  // Nothing on the left side of the chart covers the buy candle.
  const f = await fit();
  const hidden = await page.evaluate(() => {
    const { buyX, buyY } = window.pweFit();
    const c = document.querySelector("#chart").getBoundingClientRect();
    return document
      .elementsFromPoint(c.x + buyX, c.y + buyY + 20)
      .some((e) => e.closest("#quick-order, #pwe-call, .draw-bar"));
  });
  assert.equal(hidden, false, "the ENTRY BUY mark is not under a card");
  if (f.held) assert.ok(f.buyX >= f.room - 2, `buy at ${f.buyX}, ${f.room}`);
  // Nor does a FAKE box, and the live candle is clear of the 📋 Trade plan.
  const over = f.fakes.filter(
    (b) =>
      b.left < f.buyX + 38 &&
      b.left + b.width > f.buyX - 38 &&
      b.top < f.buyY + 48 &&
      b.top + b.height > f.buyY,
  );
  if (f.held) assert.deepEqual(over, [], "no FAKE box on the ENTRY BUY mark");
  const liveHidden = await page.evaluate(() => {
    const { liveX, y } = window.pweFit();
    const c = document.querySelector("#chart").getBoundingClientRect();
    return document
      .elementsFromPoint(c.x + liveX, c.y + y)
      .some((e) => e.closest("#plan-panel"));
  });
  assert.equal(liveHidden, false, "the live candle is not under the plan");
  // Scaled by hand: double-click and ◎ Live show the trade at once, and after
  // a zoom it comes back by itself.
  const box = await page.locator("#chart").boundingBox();
  const send = (type, extra = {}) =>
    page.evaluate(
      ([t, o]) => {
        const c = [...document.querySelectorAll("#chart canvas")].at(-1);
        const E = t === "wheel" ? WheelEvent : MouseEvent;
        c.dispatchEvent(new E(t, { bubbles: true, cancelable: true, ...o }));
      },
      [type, { clientX: box.x + 500, clientY: box.y + 400, ...extra }],
    );
  const zoomIn = async () => {
    for (let i = 0; i < 8; i++) await send("wheel", { deltaY: -200 });
    await page.waitForTimeout(300);
  };
  const width = (v) => v.vis.to - v.vis.from;
  for (const how of ["double-click", "Live", "wait"]) {
    const before = width(await fit());
    await zoomIn();
    assert.ok(width(await fit()) < before * 0.9, `${how}: zoomed in`);
    if (how === "double-click") await send("dblclick");
    if (how === "Live")
      await page.evaluate(() => document.querySelector("#chart-live").click());
    await page.waitForTimeout(how === "wait" ? 12_500 : 400);
    wholeTrade(await fit(), `after ${how}`);
  }
  if (shot) await page.screenshot({ path: `${shot}-trade.png` });
  await order("sell");
  await page.waitForFunction(() => !window.pweFit().held, null, {
    timeout: 20_000,
  });
  await page.waitForTimeout(4000);
  wholeTrade(await fit(), "closed trade");
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function terminal() {
  const page = await open("?sim=1", { "pwe.tfLock": "5s" });
  await page.waitForSelector("#feed-list .row .chain-tag");
  const fit = () => page.evaluate(() => window.pweFit());
  const show = async (n) => {
    const was = await page.evaluate(() => location.hash);
    // In the page: the full-size chart covers the list.
    await page.evaluate(
      (k) => document.querySelectorAll("#feed-list .row")[k].click(),
      n,
    );
    await page.waitForFunction((h) => location.hash !== h, was);
    await page.waitForFunction(() =>
      document.querySelector("#chart-status").textContent.includes("candles ·"),
    );
    await page.waitForTimeout(400);
    return fit();
  };
  await show(0);
  await page.locator("button", { hasText: "Full chart" }).first().click();
  await page.waitForTimeout(600);
  // A spot on the candles that no card or tag covers.
  const free = () =>
    page.evaluate(() => {
      const c = document.querySelector("#chart").getBoundingClientRect();
      for (let y = 0.85; y > 0.3; y -= 0.03)
        for (let x = 0.1; x < 0.7; x += 0.03) {
          const at = { x: c.x + c.width * x, y: c.y + c.height * y };
          if (document.elementFromPoint(at.x, at.y)?.closest("#chart canvas"))
            return at;
        }
      throw new Error("the chart is covered");
    });
  for (const n of [1, 3]) {
    const f = await show(n);
    middle(f, `coin ${n}`);
    assert.ok(f.vis.to >= f.times[2], "the newest candle is in view");
    await page.waitForTimeout(2500);
    middle(await fit(), `coin ${n}, a moment later`);
    if (shot) await page.screenshot({ path: `${shot}-coin${n}.png` });
  }
  // A drag is his: the price stays where he put it.
  let at = await free();
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y - 120, { steps: 6 });
  await page.mouse.up();
  let f = await fit();
  assert.ok(f.y / f.h < 0.42, `dragged up, price at ${f.y} of ${f.h}`);
  await page.waitForTimeout(4000);
  assert.equal((await fit()).centered, false, "the drag is kept");
  // After 10 seconds the chart scales itself again, on every candle movement.
  await page.waitForTimeout(8500);
  const moves = await page.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 100; i++) {
      out.push(window.pweFit());
      await new Promise((ok) => setTimeout(ok, 200));
    }
    return out;
  });
  assert.ok(new Set(moves.map((m) => m.px)).size > 1, "the price moved");
  assert.ok(new Set(moves.map((m) => m.n)).size > 1, "a new candle came");
  for (const m of moves) {
    middle(m, "on every movement");
    assert.ok(m.vis.to >= m.n - 1, "the newest candle stays in view");
    assert.ok(m.top >= 0 && m.bottom <= m.h, "highs and lows stay in view");
  }
  // Double-click, or the next coin, puts it back in the middle.
  at = await free();
  await page.mouse.dblclick(at.x, at.y);
  await page.waitForTimeout(400);
  middle(await fit(), "after a double-click");
  // The wheel zooms the time axis and auto-fit leaves it for a while.
  const width = (v) => v.vis.to - v.vis.from;
  const before = width(await fit());
  at = await free();
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(3500);
  f = await fit();
  assert.ok(width(f) < before * 0.95, `zoom kept: ${before} to ${width(f)}`);
  middle(await show(5), "the next coin");
  assert.equal(await page.locator("#tf-tag b").textContent(), "🔒 5s");
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function practice() {
  const page = await open("#buy-practice", {}, true);
  await page.waitForSelector("#bl-chart canvas", { state: "attached" });
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i += 5) {
      await page.clock.fastForward(5000);
      await page.evaluate(() => 0);
    }
  };
  await run(420);
  const fit = () => page.evaluate(() => window.pweBuyLoop().fit());
  let seen = 0;
  for (let n = 0; n < 10; n++) {
    await page.locator(".bl-coin").nth(n).click();
    await run(5);
    await page.waitForTimeout(200);
    const f = await fit();
    if (f.trade) wholeTrade(f, `practice coin ${n}`);
    else middle(f, `practice coin ${n}`);
    if (shot && f.trade && !seen)
      await page.screenshot({ path: `${shot}-practice.png` });
    seen += f.trade ? 1 : 0;
  }
  assert.ok(seen > 0, "a practice coin is in a trade");
  const box = await page.locator("#bl-chart").boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.7);
  const before = await fit();
  await page.mouse.wheel(0, -400);
  await run(5);
  const f = await fit();
  assert.ok(
    f.vis.to - f.vis.from < (before.vis.to - before.vis.from) * 0.95,
    "zoom kept",
  );
  await run(15);
  const again = await fit();
  assert.ok(
    again.vis.to - again.vis.from > (before.vis.to - before.vis.from) * 0.95,
    "scaled again after 10 seconds",
  );
  assert.deepEqual(page.errors, []);
  await page.close();
}

try {
  await Promise.all([terminal(), trade(), practice()]);
  console.log("pricecenter smoke ok");
} finally {
  await browser.close();
  server.close();
}
