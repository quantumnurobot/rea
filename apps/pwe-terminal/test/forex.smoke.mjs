// Browser test: 💱 Forex practice opens over the terminal, trades long and
// short, fills a target, checks a rule and leaves the memecoin wallet alone.
// All prices are made up.
// Usage: node test/forex.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const price = {
  EURUSD: 1.0666,
  GBPUSD: 1.2736,
  AUDUSD: 0.6485,
  USDCAD: 1.4407,
  USDCHF: 0.867,
  USDJPY: 161.82,
};
const kName = { EURUSD: "ZEURZUSD", GBPUSD: "ZGBPZUSD", USDCAD: "ZUSDZCAD" };
// A wandering path that ends at the live price.
function path(id, sec, nowMs) {
  let seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), sec) >>> 0;
  const rnd = () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5;
  const last = Math.floor(nowMs / 1000 / sec) * sec;
  const out = [];
  let c = price[id];
  const step = c * 0.00012 * Math.sqrt(sec / 60);
  let drift = 0;
  for (let i = 0; i < 720; i++) {
    drift = drift * 0.95 + rnd() * step * 0.5;
    const o = c - drift - rnd() * step * 2;
    const h = Math.max(o, c) + Math.abs(rnd()) * step;
    const l = Math.min(o, c) - Math.abs(rnd()) * step;
    out.unshift([last - i * sec, o, h, l, c]);
    c = o;
  }
  return out;
}

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
const page = await browser.newPage({
  viewport: { width: 1500, height: 900 },
  deviceScaleFactor: shot ? 2 : 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (/Content Security Policy/.test(m.text())) errors.push(m.text());
});
const NOW = Date.parse("2026-12-23T15:00:00Z"); // a Wednesday
await page.clock.install({ time: NOW });
const json = (r, body, status = 200) =>
  r.fulfill({
    status,
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify(body),
  });
await page.route(/^https:|^wss:/, (r) => {
  const url = new URL(r.request().url());
  if (url.pathname.endsWith("/Ticker"))
    return json(r, {
      error: [],
      result: Object.fromEntries(
        url.searchParams
          .get("pair")
          .split(",")
          .map((id) => [
            kName[id] || id,
            { b: [String(price[id])], a: [String(price[id])] },
          ]),
      ),
    });
  if (url.pathname.endsWith("/OHLC")) {
    const id = url.searchParams.get("pair");
    const sec = Number(url.searchParams.get("interval")) * 60;
    return json(r, {
      error: [],
      result: { [kName[id] || id]: path(id, sec, NOW), last: 1 },
    });
  }
  if (url.host === "api.hyperliquid.xyz") {
    const q = r.request().postDataJSON();
    if (q.type === "l2Book")
      return json(r, {
        levels: [[{ px: "161.81" }], [{ px: "161.83" }]],
      });
    const sec = { m: 60, h: 3600, d: 86400 }[q.req.interval.at(-1)];
    return json(
      r,
      path("USDJPY", sec * parseInt(q.req.interval), NOW).map(
        ([t, o, h, l, c]) => ({ t: t * 1000, o, h, l, c }),
      ),
    );
  }
  if (url.host === "api.coinbase.com")
    return json(r, { data: { rates: { USD: "0.5367" } } });
  if (url.host === "api.frankfurter.dev")
    return json(r, {
      rates: Object.fromEntries(
        Array.from({ length: 200 }, (_, i) => [
          new Date(NOW - (200 - i) * 86400_000).toISOString().slice(0, 10),
          { USD: 0.53 + 0.01 * Math.sin(i / 9) },
        ]),
      ),
    });
  return json(r, { data: [] }, 404);
});
await page.goto(`http://127.0.0.1:${port}/`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("pwe.hype.read", "false");
});
await page.reload();
const wallet = () =>
  page.evaluate(() =>
    JSON.stringify(
      Object.entries(localStorage).filter(([k]) => /paper|stops/i.test(k)),
    ),
  );
const view = () => page.evaluate(() => window.pweForex());
const rowsIn = () =>
  page.waitForFunction(() => window.pweForex().rows.length > 50, null, {
    timeout: 30_000,
  });
const before = await wallet();

await page.click("#fxd-btn");
assert.ok(await page.locator("#fxd").isVisible());
assert.equal(await page.locator("#fxd-major button").count(), 7);
assert.equal(await page.locator("#fxd-minor button").count(), 21);
await rowsIn();
assert.match(await page.locator("#fxd-market").innerText(), /Market open/);

// Long, then short, on the same pair.
await page.waitForSelector('[data-fxside="long"]:not([disabled])');
await page.click("#fxd-risk");
assert.equal(await page.inputValue('#fxd-ticket [name="lots"]'), "0.5");
await page.fill('#fxd-ticket [name="lots"]', "0.10");
await page.click('[data-fxside="long"]');
await page.click('[data-fxside="short"]');
let s = await view();
assert.deepEqual(
  s.acct.open.map((t) => t.side),
  ["long", "short"],
);
// A fall of 35 pips stops the long and fills the short's target.
price.EURUSD -= 0.0035;
await page.waitForFunction(() => window.pweForex().acct.closed.length === 2);
s = await view();
const by = Object.fromEntries(s.acct.closed.map((t) => [t.side, t]));
assert.equal(by.long.why, "stop");
assert.equal(by.short.why, "target");
assert.ok(by.long.profit < 0 && by.short.profit > 0);

// A minor, and the keys of the memecoin side stay quiet here.
await page.click('[data-fxpair="GBPJPY"]');
await rowsIn();
await page.click('[data-fxside="short"]');
await page.click('[data-fxpair="EURUSD"]');
await rowsIn();
await page.click('[data-fxside="long"]');
await page.locator("#fxd-name").click();
await page.keyboard.press("f");
await page.waitForTimeout(1_000);
assert.equal(await page.locator(".fullpage").count(), 0);
// On a short window the open trades keep their full height.
await page.setViewportSize({ width: 1024, height: 640 });
assert.ok(
  await page
    .locator("#fxd-open")
    .evaluate((el) => el.closest(".dt-scroll").clientHeight >= el.clientHeight),
  "the open trades must not be squeezed",
);
await page.setViewportSize({ width: 1500, height: 900 });
await page.click("#fxd-run");
assert.match(
  await page.locator("#fxd-check").innerText(),
  /past trades on \d+ candles|No finished trades/,
);
await page.waitForFunction(
  () =>
    [...document.querySelectorAll(".fxd-pair")].every((b) =>
      b.innerText.includes("%"),
    ),
  null,
  { timeout: 30_000 },
);
if (shot) {
  await page.waitForTimeout(8_000); // the pop-ups leave
  await page.screenshot({ path: `${shot}.png` });
}

// NZD only has daily candles.
await page.click('[data-fxpair="NZDUSD"]');
await rowsIn();
assert.equal(await page.locator("#fxd-tfs button").count(), 1);
assert.match(await page.locator("#fxd-note").innerText(), /one price a day/);
await page.click("#fxd-run");
assert.match(await page.locator("#fxd-check").innerText(), /Not possible/);

// Back to memecoins: nothing there moved, and the trades are still open.
await page.keyboard.press("Escape");
assert.ok(await page.locator("#fxd").isHidden());
assert.equal(await page.locator("#fxd-top-count").innerText(), "2");
assert.equal(await wallet(), before, "the memecoin wallets must not change");
await page.reload();
await page.waitForFunction(() => window.pweForex?.().acct.open.length === 2);

// Saturday: no orders.
await page.clock.setSystemTime(Date.parse("2026-12-26T15:00:00Z"));
await page.click("#fxd-btn");
await page.waitForTimeout(1_500);
assert.match(await page.locator("#fxd-market").innerText(), /closed/);
assert.ok(await page.locator('[data-fxside="long"]').isDisabled());
if (shot) {
  await page.setViewportSize({ width: 420, height: 900 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${shot}-phone.png` });
}
assert.deepEqual(errors, []);
console.log("forex: both directions, stops, targets, minors and weekend work");
await browser.close();
server.close();
