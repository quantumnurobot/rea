// Browser test for 🔴 Live mode. The rehearsal runs in the launch simulator;
// the real path runs with a stand-in wallet and a faked Jupiter: nothing is
// ever sent to a chain. Usage: node test/live.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
const URL0 = `http://127.0.0.1:${port}`;

async function open({
  sim = true,
  flags = {},
  route = null,
  init = null,
} = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  if (route) {
    await page.route("https://api.jup.ag/**", route);
    // SOL at $100, for the size and the fee cap.
    await page.route("https://api.dexscreener.com/**", (r) => {
      const pair = {
        chainId: "solana",
        pairAddress: "solpool",
        baseToken: {
          address: "So11111111111111111111111111111111111111112",
          symbol: "SOL",
        },
        quoteToken: {
          address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
          symbol: "USDC",
        },
        priceUsd: "100",
        priceNative: "100",
        liquidity: { usd: 1e7 },
      };
      return r.fulfill({
        json: /\/latest\/dex/.test(r.request().url()) ? { pairs: [] } : [pair],
      });
    });
  }
  await page.goto(`${URL0}/js/config.js`);
  await page.evaluate(
    (f) => {
      for (const [k, v] of Object.entries(f))
        localStorage.setItem(k, JSON.stringify(v));
    },
    {
      "pwe.sim.realistic": false,
      "pwe.popout": false,
      "pwe.hype.read": false,
      "pwe.pumpLive": false,
      ...flags,
    },
  );
  if (init) await page.addInitScript(init);
  await page.goto(`${URL0}/${sim ? "?sim=1" : ""}`);
  if (sim) await page.waitForSelector("#feed-list .row .chain-tag");
  await page.waitForFunction(() => window.pweLive?.());
  return page;
}
const view = (page) => page.evaluate(() => window.pweLive());
const switchOn = async (page) => {
  if (await page.locator("#live-panel").isHidden())
    await page.click("#live-btn");
  await page.check("#live-ack");
  await page.click("#live-on");
  await page.waitForFunction(() => window.pweLive().on);
};

// Off at first and after a reload, needs the tick box, limits can't be typed
// past their ceiling and lock while it is on, one window at a time.
async function controls() {
  const page = await open();
  assert.match(await page.locator("#live-btn").innerText(), /OFF/);
  assert.ok(await page.locator("#live-bar").isHidden());
  await page.click("#live-btn");
  assert.ok(await page.locator("#live-on").isDisabled(), "needs the tick box");
  await page.fill("#live-perTrade", "50");
  await page.locator("#live-perTrade").blur();
  assert.equal((await view(page)).limits.perTrade, 0.25);
  await page.fill("#live-perTrade", "0.05");
  await page.locator("#live-perTrade").blur();
  if (shot) await page.screenshot({ path: `${shot}-panel.png` });
  // Without the MEV guard it can't be switched on.
  await page.evaluate(() => document.querySelector("#mev-on").click());
  await page.click("#live-btn");
  await page.click("#live-btn");
  await page.check("#live-ack");
  assert.match(await page.locator("#live-no-list").innerText(), /MEV guard/);
  assert.ok(await page.locator("#live-on").isDisabled());
  await page.evaluate(() => document.querySelector("#mev-on").click());
  await switchOn(page);
  assert.ok(await page.locator("#live-perTrade").isDisabled(), "locked");
  assert.match(await page.locator("#live-state").innerText(), /REHEARSAL/);
  const other = await page.context().newPage();
  await other.route(/^https:|^wss:/, (r) => r.abort());
  await other.goto(`${URL0}/?sim=1`);
  await other.waitForSelector("#feed-list .row .chain-tag");
  await other.click("#live-btn");
  await other.check("#live-ack");
  await other.click("#live-on");
  await other.waitForFunction(() =>
    /another window/.test(document.querySelector("#live-no-list").innerText),
  );
  await other.close();
  // The kill switch stops Auto as well, from the keyboard too.
  await page.click("#auto-btn");
  await page.keyboard.press("Shift+K");
  assert.ok(!(await view(page)).on);
  assert.match(await page.locator("#auto-btn").innerText(), /OFF/);
  await switchOn(page);
  await page.reload();
  await page.waitForFunction(() => window.pweLive?.());
  assert.ok(!(await view(page)).on, "off after a reload");
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// Auto itself: its simulated Solana buys ask, an approved one is followed out.
async function rehearsal() {
  const page = await open({
    flags: {
      "pwe.scanMode": "agents",
      "pwe.live.limits": { perTrade: 0.25, dailyLoss: 1 },
    },
  });
  await switchOn(page);
  await page.click("#live-close");
  await page.click("#auto-btn");
  await page.locator("#live-yes").waitFor({ timeout: 240_000 });
  assert.match(await page.locator("#live-ask").innerText(), /Approve BUY/);
  if (shot) await page.screenshot({ path: `${shot}-ask.png` });
  await page.evaluate(() => document.querySelector("#live-yes").click());
  await page.waitForFunction(() =>
    Object.values(window.pweLive().book.open).some((t) => t.state === "open"),
  );
  const v = await view(page);
  const t = Object.values(v.book.open)[0];
  assert.ok(t.costSol <= 0.25 + 0.005, "inside his max");
  if (shot) await page.screenshot({ path: `${shot}-open.png` });
  await page.evaluate(
    (k) => document.querySelector(`[data-livesell="${k}"]`).click(),
    t.token,
  );
  await page.waitForFunction(() => /SELL/.test(window.pweLive().asking));
  await page.evaluate(() => document.querySelector("#live-yes").click());
  await page.waitForFunction((k) => !window.pweLive().book.open[k], t.token);
  assert.ok((await view(page)).book.log.some((r) => r.side === "sell"));
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.live")),
    null,
    "the rehearsal never touches the real book",
  );
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// The real path: a fake Wallet Standard wallet and a fake Jupiter.
function fakeWallet() {
  window.__signs = 0;
  const account = {
    address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    publicKey: new Uint8Array(32),
    chains: ["solana:mainnet"],
    features: [],
  };
  const wallet = {
    version: "1.0.0",
    name: "Test Sol Wallet",
    icon: "data:image/svg+xml;base64,PHN2Zy8+",
    chains: ["solana:mainnet"],
    accounts: [],
    features: {
      "standard:connect": {
        version: "1.0.0",
        connect: async () => ({ accounts: [account] }),
      },
      "standard:events": { version: "1.0.0", on: () => () => {} },
      "solana:signTransaction": {
        version: "1.0.0",
        signTransaction: async ({ transaction }) => {
          window.__signs++;
          if (window.__killOnSign) window.__killOnSign();
          return [{ signedTransaction: transaction }];
        },
      },
    },
  };
  const cb = ({ register }) => register(wallet);
  window.addEventListener("wallet-standard:app-ready", (e) => cb(e.detail));
}
async function real() {
  const TOKEN = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
  const jup = {
    quotes: [],
    orders: [],
    executes: 0,
    held: 0n,
    sol: 500_000_000n,
  };
  const route = async (r) => {
    const u = new URL(r.request().url());
    const q = u.searchParams;
    if (u.pathname.startsWith("/ultra/v1/holdings/"))
      return r.fulfill({
        json: {
          amount: String(jup.sol),
          tokens: jup.held
            ? { [TOKEN]: [{ amount: String(jup.held), decimals: 5 }] }
            : {},
        },
      });
    if (u.pathname === "/swap/v2/order") {
      const amount = BigInt(q.get("amount"));
      const buy = q.get("outputMint") === TOKEN;
      const out = buy ? amount * 10n : (amount * 98n) / 1000n;
      if (q.get("taker")) jup.orders.push(Object.fromEntries(q));
      const id = `req-${jup.quotes.push({ buy, amount, out }) - 1}`;
      return r.fulfill({
        json: {
          inAmount: String(amount),
          outAmount: String(out),
          otherAmountThreshold: String((out * 99n) / 100n),
          priceImpactPct: "0.004",
          signatureFeeLamports: 5000,
          prioritizationFeeLamports: 100000,
          rentFeeLamports: 0,
          requestId: id,
          transaction: q.get("taker") ? btoa("unsigned") : null,
        },
      });
    }
    if (u.pathname === "/swap/v2/execute") {
      jup.executes++;
      const { requestId } = JSON.parse(r.request().postData());
      const done = jup.quotes[Number(requestId.slice(4))];
      if (done.buy) jup.held += done.out;
      else jup.held -= done.amount;
      return r.fulfill({
        json: {
          status: "Success",
          signature: "5ig",
          totalInputAmount: String(done.amount),
          totalOutputAmount: String(done.out),
        },
      });
    }
    return r.fulfill({ status: 404, json: {} });
  };
  const page = await open({
    sim: false,
    route,
    init: fakeWallet,
    flags: { "pwe.chain": "solana", "pwe.chainSol.v1": true },
  });
  await page.click("#live-btn");
  assert.match(await page.locator("#live-title").innerText(), /real SOL/);
  assert.match(await page.locator("#live-no-list").innerText(), /Connect/);
  await page.click("[data-livewallet]");
  // A big wallet is refused.
  jup.sol = 40_000_000_000n;
  await page.check("#live-ack");
  await page.click("#live-on");
  await page.waitForFunction(() =>
    /small separate wallet/.test(
      document.querySelector("#live-no-list").innerText,
    ),
  );
  jup.sol = 500_000_000n;
  await page.waitForTimeout(1600);
  await switchOn(page);
  if (shot) await page.screenshot({ path: `${shot}-real-on.png` });
  assert.match(await page.locator("#live-state").innerText(), /real SOL/);

  // What main.js does after an Auto practice buy, with a practice twin.
  const twin = (on) =>
    page.evaluate(
      async ([k, yes]) => {
        const paper = await import("/js/paper.js");
        paper.applyTrade({
          side: yes ? "buy" : "sell",
          token: k,
          symbol: "BONK",
          decimals: 18,
          amountIn: yes ? 10n ** 15n : 1000n,
          amountOut: yes ? 1000n : 10n ** 15n,
          usdIn: 1,
          usdOut: 1,
        });
      },
      [TOKEN, on],
    );
  await twin(true);
  const buy = () =>
    page.evaluate(
      async (k) =>
        (await import("/js/livedesk.js")).follow(
          {
            pool: "pool1",
            token: { address: k, symbol: "BONK" },
            priceUsd: 0.00001,
            liquidity: 5_000_000,
          },
          1,
        ),
      TOKEN,
    );
  // Killed while the wallet is open: signed, but never sent.
  await page.evaluate(async () => {
    const desk = await import("/js/livedesk.js");
    window.__killOnSign = () => desk.kill();
  });
  assert.match(await buy(), /switched off/);
  assert.equal(await page.evaluate(() => window.__signs), 1);
  assert.equal(jup.executes, 0, "nothing was sent");
  await page.evaluate(() => (window.__killOnSign = null));
  await switchOn(page);
  assert.equal(await buy(), "");
  assert.equal(jup.executes, 1);
  const o = jup.orders.at(-1);
  assert.equal(o.amount, "50000000", "0.05 SOL");
  assert.ok(Number(o.slippageBps) <= 100, "guarded slippage");
  assert.ok(Number(o.priorityFeeLamports) > 0);
  await twin(false);
  await page.waitForFunction(
    () => !Object.keys(window.pweLive().book.open).length,
    null,
    { timeout: 15_000 },
  );
  assert.equal(jup.executes, 2);
  assert.equal(jup.held, 0n, "all of it sold");
  const { book } = await view(page);
  assert.ok(book.lost > 0 && book.lost < 0.003, String(book.lost));
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

try {
  const parts = { controls, rehearsal, real };
  const only = process.env.ONLY; // one part by itself
  await Promise.all(
    only ? [parts[only]()] : Object.values(parts).map((f) => f()),
  );
  console.log("live mode test passed");
} finally {
  await browser.close();
  server.close();
}
