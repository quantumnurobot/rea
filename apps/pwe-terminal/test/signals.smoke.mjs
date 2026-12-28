// Browser test for 📡 Signals and the 𝕏 flag.
// Usage: [ONLY=sim|live] node test/signals.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const shot = process.argv[2];
const SERVER = "https://pwe-x-server.test.workers.dev";
const J7_SERVER = "https://pwe-j7-reader.test.workers.dev";
const MINT = "DjUNWtkd13X9WArBXYnS4qjpRw5hic95665ZWcKvpump";

async function newPage(answer = (r) => r.abort()) {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.hosts = new Set();
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => {
    page.hosts.add(new URL(r.request().url()).hostname);
    return answer(r);
  });
  return page;
}

// The simulator: flags on the list, the panel says simulated, the journal
// keeps the flag of a practice buy.
async function simulator() {
  const page = await newPage();
  await page.goto(base);
  await page.evaluate(() => {
    // These checks read the whole New pairs list, not the 🌱 Early one.
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.emaWave.v1", "true");
    localStorage.setItem("pwe.sim.realistic", "false");
    localStorage.setItem("pwe.paperMode", "true");
  });
  await page.goto(`${base}?sim=1`);
  await page.waitForSelector("#feed-list .xf");
  const titles = await page.$$eval("#feed-list .xf", (l) =>
    l.map((x) => x.title),
  );
  assert.ok(titles.length > 3);
  assert.ok(titles.every((t) => /simulated.*not a buy signal/s.test(t)));
  assert.match(await page.locator("#signals-btn").innerText(), /simulated/);
  await page.click("#signals-btn");
  const text = await page.locator("#signals-box").innerText();
  assert.match(text, /DEX Screener[\s\S]*X posts[\s\S]*J7 Tracker/);
  assert.match(text, /J7 Tracker\s*not connected/);
  if (shot) await page.screenshot({ path: `${shot}-panel.png` });
  await page.click("#signals-x");

  // A coin with early hype when this session has one, for the picture.
  const early = page.locator("#feed-list .row:has(.xf-early)");
  await ((await early.count()) ? early : page.locator("#feed-list .row"))
    .first()
    .click();
  await page.click("[data-hype]");
  await page.waitForSelector("#hype-pop .xf-facts");
  assert.match(
    await page.locator("#hype-pop .xf-facts").innerText(),
    /posts? in the last hour/,
  );
  if (shot) await page.screenshot({ path: `${shot}-card.png` });

  // Auto's own practice buy carries the flag it was bought with.
  await page.click("#auto-btn");
  // The coin clicked above would keep the chart (🎯 One coin): let Auto move on.
  await page.evaluate(() => document.querySelector("#scan-skip").click());
  await page.waitForSelector("#journal-rows .xf", {
    state: "attached",
    timeout: 240_000,
  });
  assert.match(
    await page.locator("#journal-rows .xf").first().getAttribute("title"),
    /when bought \(simulated\)/,
  );
  if (shot) {
    await page.addStyleTag({
      content: ".toast,.edge-tab,[id$=-tab]{visibility:hidden!important}",
    });
    await page.locator("#journal").scrollIntoViewIfNeeded();
    await page.locator("#journal").screenshot({ path: `${shot}-journal.png` });
  }
  assert.ok(![...page.hosts].some((h) => /workers|j7tracker|x\.com/.test(h)));
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// Live coins with a made-up server: off at first, then a flag, then a refusal.
async function live() {
  let reply = {
    status: 200,
    body: {
      h1: 40,
      m10: 25,
      prev50: 15,
      beforePerH: 0,
      sample: { posts: 10, authors: 10, copies: 0, weak: 1, named: 5 },
      left: 1.84,
    },
  };
  let j7State = "open";
  const j7Asked = [];
  const asked = [];
  const pair = {
    chainId: "solana",
    dexId: "raydium",
    url: "https://dexscreener.com/solana/x",
    pairAddress: "9".repeat(40),
    baseToken: { address: MINT, symbol: "CATZ", name: "Cat Zone" },
    quoteToken: {
      address: "So11111111111111111111111111111111111111112",
      symbol: "SOL",
      name: "SOL",
    },
    priceUsd: "0.001",
    priceNative: "0.00001",
    txns: { m5: {}, h1: { buys: 50, sells: 20 }, h24: { buys: 50, sells: 20 } },
    volume: { h1: 9000, h24: 9000, m5: 900 },
    priceChange: { m5: 4, h1: 30 },
    liquidity: { usd: 60_000 },
    marketCap: 200_000,
    pairCreatedAt: Date.now() - 3_600_000,
    info: { socials: [] },
  };
  const cors = { "access-control-allow-origin": "*" };
  const page = await newPage((r) => {
    const req = r.request();
    const u = new URL(req.url());
    if (u.origin === SERVER) {
      if (req.method() === "OPTIONS")
        return r.fulfill({
          status: 204,
          headers: { ...cors, "access-control-allow-headers": "authorization" },
        });
      asked.push([u.searchParams.get("mint"), req.headers().authorization]);
      return r.fulfill({
        status: reply.status,
        headers: cors,
        json: reply.body,
      });
    }
    if (u.origin === J7_SERVER) {
      if (req.method() === "OPTIONS")
        return r.fulfill({
          status: 204,
          headers: { ...cors, "access-control-allow-headers": "authorization" },
        });
      j7Asked.push(`${req.method()} ${u.pathname}`);
      if (u.pathname === "/v1/stop") j7State = "stopped";
      const coins =
        j7State === "live"
          ? { [MINT]: { posts: 4, named: 3, ticker: 1, first: 1 } }
          : {};
      return r.fulfill({ headers: cors, json: { state: j7State, coins } });
    }
    if (u.hostname !== "api.dexscreener.com") return r.abort();
    const json = /profiles|boosts/.test(u.pathname)
      ? [{ chainId: "solana", tokenAddress: MINT }]
      : u.pathname.startsWith("/latest")
        ? { pairs: [pair] }
        : [pair];
    return r.fulfill({ headers: cors, json });
  });
  await page.goto(base);
  await page.evaluate(() => {
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.emaWave.v1", "true");
    localStorage.setItem("pwe.source", '"dexscreener"');
    localStorage.setItem("pwe.chain", '"solana"');
  });
  await page.goto(base);
  await page.waitForSelector(`#feed-list .xf-cell[data-xf="${MINT}"]`, {
    state: "attached",
  });
  assert.match(await page.locator("#signals-btn").innerText(), /off/);
  await page.waitForTimeout(4000);
  assert.equal(await page.locator("#feed-list .xf").count(), 0, "no flag");
  assert.equal(asked.length, 0, "nothing asked while off");

  await page.click("#signals-btn");
  await page.fill("#sg-url", "https://evil.example");
  await page.fill("#sg-code", "code");
  await page.click("#signals-form [type=submit]");
  assert.match(await page.locator("#sg-msg").innerText(), /workers\.dev/);
  await page.fill("#sg-url", SERVER);
  await page.fill("#sg-code", "code");
  await page.click("#signals-form [type=submit]");
  await page.waitForSelector("#feed-list .xf-early");
  assert.deepEqual(asked[0], [MINT, "Bearer code"]);
  assert.match(await page.locator("#signals-list").innerText(), /\$1\.84/);
  if (shot) await page.screenshot({ path: `${shot}-live.png` });

  // J7: not active until a real post came, then a count, then the kill switch.
  await page.fill("#sj-url", J7_SERVER);
  await page.fill("#sj-code", "j7code");
  await page.click("#j7-form [type=submit]");
  const line = (re) =>
    page.waitForFunction(
      (s) =>
        new RegExp(s).test(document.querySelector("#signals-list").innerText),
      re,
    );
  await line("J7 Tracker\\s*connected · no post yet");
  assert.equal(await page.locator("#feed-list .j7f").count(), 0);
  j7State = "live";
  await line("J7 Tracker\\s*active");
  await page.waitForSelector("#feed-list .j7f");
  assert.equal(
    (await page.locator("#feed-list .j7f").innerText()).trim(),
    "J7 3",
  );
  if (shot) await page.screenshot({ path: `${shot}-j7.png` });
  await page.click("#sj-stop");
  await line("J7 Tracker\\s*stopped");
  assert.ok(j7Asked.includes("POST /v1/stop"));
  assert.equal(await page.locator("#feed-list .j7f").count(), 0);

  // A refused key pauses the reader and says why.
  reply = { status: 502, body: { error: "x_key" } };
  await page.fill("#sg-code", "code2");
  await page.click("#sg-off");
  assert.equal(await page.locator("#feed-list .xf").count(), 0);
  await page.fill("#sg-url", SERVER);
  await page.fill("#sg-code", "code2");
  await page.click("#signals-form [type=submit]");
  await page.waitForFunction(() =>
    /X refused the key/.test(
      document.querySelector("#signals-list").textContent,
    ),
  );
  const n = asked.length;
  await page.waitForTimeout(7000);
  assert.equal(asked.length, n, "no more tries after a refused key");
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

try {
  const only = process.env.ONLY;
  await Promise.all([only !== "live" && simulator(), only !== "sim" && live()]);
  console.log("signals: ok");
} finally {
  await browser.close();
  server.close();
}
