// Browser smoke test: runs the real page in headless Chromium with the market
// data, swap API, RPC and wallet replaced by local fakes, then walks through
// browse -> select -> connect -> quote -> buy. Usage: node test/smoke.mjs [screenshot.png]
import { createRequire } from "node:module";
// require() so a globally installed Playwright (NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const WETH = "0x4200000000000000000000000000000000000006";
const ROUTER = "0x6131b5fae19ea4f9d964eac0408e4408b66337b5";
const ACCOUNT = "0xabcabcabcabcabcabcabcabcabcabcabcabcabca";
const now = Date.now();
const hex40 = (n) => "0x" + n.toString(16).padStart(40, "0");

function pool(i, { evil = false, wethBase = false } = {}) {
  const tokenAddr = hex40(0x1000 + i);
  const tokenId = `base_${tokenAddr}`;
  const wethId = `base_${WETH}`;
  return {
    data: {
      id: `base_${hex40(0x9000 + i)}`,
      type: "pool",
      attributes: {
        address: hex40(0x9000 + i),
        name: `TKN${i} / WETH`,
        base_token_price_usd: wethBase ? "3500" : String(0.0000012 * (i + 1)),
        quote_token_price_usd: wethBase ? String(0.0000012 * (i + 1)) : "3500",
        pool_created_at: new Date(now - (i + 1) * 7 * 60_000).toISOString(),
        fdv_usd: String(50_000 * (i + 1)),
        market_cap_usd: null,
        reserve_in_usd: String(5_000 * (i + 1)),
        price_change_percentage: {
          m5: String(i % 2 ? -3.2 : 8.4),
          h1: "21.5",
          h6: "40",
          h24: "120",
        },
        transactions: {
          m5: { buys: 3, sells: 1 },
          h1: { buys: 30, sells: 12 },
          h24: { buys: 90, sells: 40 },
        },
        volume_usd: { m5: "800", h1: "12000", h6: "30000", h24: "90000" },
      },
      relationships: {
        base_token: { data: { id: wethBase ? wethId : tokenId } },
        quote_token: { data: { id: wethBase ? tokenId : wethId } },
        dex: { data: { id: "uniswap-v3-base" } },
      },
    },
    included: [
      {
        id: tokenId,
        type: "token",
        attributes: {
          address: tokenAddr,
          symbol: evil ? "<b>X" : `TKN${i}`,
          name: evil ? '<img src=x onerror="window.__xss=1">' : `Token ${i}`,
          image_url: "missing.png",
        },
      },
      {
        id: wethId,
        type: "token",
        attributes: {
          address: WETH,
          symbol: "WETH",
          name: "Wrapped Ether",
          image_url: "missing.png",
        },
      },
    ],
  };
}

const pools = [
  pool(0),
  pool(1, { evil: true }),
  pool(2, { wethBase: true }),
  pool(3),
];
const list = {
  data: pools.map((p) => p.data),
  included: pools.flatMap((p) => p.included),
};

function geckoResponse(url) {
  const u = new URL(url);
  const path = u.pathname.replace("/api/v2", "");
  if (
    path.endsWith("/new_pools") ||
    path.endsWith("/trending_pools") ||
    path.startsWith("/search/")
  )
    return list;
  if (path.includes(`/pools/${hex40(0x9003)}/ohlcv/`)) {
    // TKN3: flat, a +100% burst, ATR peak, then a pullback into the zone.
    const shape = [
      ...Array.from({ length: 40 }, () => [1, 1.01, 0.99, 1]),
      [1, 1.3, 1, 1.28],
      [1.28, 1.7, 1.27, 1.68],
      [1.68, 2, 1.66, 1.95],
      [1.95, 1.96, 1.9, 1.92],
      [1.92, 1.93, 1.75, 1.78],
      [1.78, 1.8, 1.6, 1.65],
      [1.65, 1.7, 1.6, 1.68],
    ];
    const t0 = Math.floor(now / 1000) - shape.length * 300;
    const rows = shape
      .map(([o, h, l, c], k) => [
        t0 + k * 300,
        o * 1e-6,
        h * 1e-6,
        l * 1e-6,
        c * 1e-6,
        1000,
      ])
      .reverse();
    return { data: { attributes: { ohlcv_list: rows } } };
  }
  if (/\/pools\/0x[0-9a-f]{40}\/ohlcv\//.test(path)) {
    const rows = Array.from({ length: 120 }, (_, k) => {
      const t = Math.floor(now / 1000) - (120 - k) * 300;
      const o = 0.000001 + k * 1e-8;
      return [t, o, o * 1.05, o * 0.97, o * 1.02, 1000 + k * 10];
    }).reverse();
    return { data: { attributes: { ohlcv_list: rows } } };
  }
  if (/\/pools\/0x[0-9a-f]{40}\/trades$/.test(path)) {
    const p = pools[0].data.attributes;
    return {
      data: Array.from({ length: 5 }, (_, k) => ({
        attributes: {
          block_timestamp: new Date(now - k * 30_000).toISOString(),
          kind: k % 2 ? "sell" : "buy",
          volume_in_usd: String(100 + k),
          from_token_amount: "0.03",
          to_token_amount: "25000",
          price_to_in_usd: k % 2 ? "3500" : "0.0000012",
          price_from_in_usd: k % 2 ? "0.0000012" : "3500",
          to_token_address: k % 2 ? WETH : hex40(0x1000),
          tx_from_address: ACCOUNT,
          tx_hash: "0x" + "ab".repeat(32),
          pool: p.address,
        },
      })),
    };
  }
  const single = path.match(/\/pools\/(0x[0-9a-f]{40})$/);
  if (single)
    return (
      pools.find((p) => p.data.attributes.address === single[1]) || {
        data: null,
      }
    );
  if (path.includes("/token_price/"))
    return {
      data: {
        attributes: {
          token_prices: {
            [WETH]: "3500",
            So11111111111111111111111111111111111111112: "180",
          },
        },
      },
    };
  const info = path.match(/\/tokens\/(0x[0-9a-f]{40})\/info$/);
  if (info)
    return info[1] === hex40(0x1003)
      ? {
          data: {
            attributes: {
              description: "TKN3 is a community meme about ".repeat(8),
              websites: ["https://tkn3.example"],
              twitter_handle: "tkn3",
              telegram_handle: "tkn3",
              categories: ["Meme"],
              gt_score: 80,
              holders: {
                count: 2500,
                distribution_percentage: { top_10: "25" },
              },
              is_honeypot: false,
            },
          },
        }
      : { data: {} };
  if (/\/tokens\/[^/]+$/.test(path))
    return { data: { attributes: { decimals: 6 } } };
  if (path.includes("/tokens/")) return list;
  return { data: [] };
}

// DEX Screener shape for the same pools.
function dsPair(p) {
  const a = p.data.attributes;
  const [tok, weth] = p.included;
  const wethBase = p.data.relationships.base_token.data.id.endsWith(WETH);
  const base = wethBase ? weth : tok;
  const quote = wethBase ? tok : weth;
  return {
    chainId: "base",
    dexId: "uniswap",
    url: `https://dexscreener.com/base/${a.address}`,
    pairAddress: a.address,
    baseToken: {
      address: base.attributes.address,
      name: base.attributes.name,
      symbol: base.attributes.symbol,
    },
    quoteToken: {
      address: quote.attributes.address,
      name: quote.attributes.name,
      symbol: quote.attributes.symbol,
    },
    priceNative: wethBase
      ? String(3500 / Number(a.quote_token_price_usd))
      : String(Number(a.base_token_price_usd) / 3500),
    priceUsd: wethBase ? "3500" : a.base_token_price_usd,
    txns: {
      m5: { buys: 2, sells: 1 },
      h1: { buys: 31, sells: 11 },
      h6: { buys: 60, sells: 20 },
      h24: { buys: 91, sells: 41 },
    },
    volume: { m5: 700, h1: 11000, h6: 29000, h24: 88000 },
    priceChange: { m5: 1, h1: 2, h6: 3, h24: 4 },
    liquidity: { usd: Number(a.reserve_in_usd) + 1, base: 1, quote: 1 },
    fdv: Number(a.fdv_usd),
    marketCap: Number(a.fdv_usd),
    pairCreatedAt: Date.parse(a.pool_created_at),
  };
}
const dsPairs = pools.map(dsPair);
const coinOf = (d) =>
  d.baseToken.symbol === "WETH" ? d.quoteToken.address : d.baseToken.address;
function dexscreenerResponse(url) {
  const path = new URL(url).pathname;
  if (
    path.startsWith("/token-profiles/latest/v1") ||
    path.startsWith("/token-boosts/top/v1")
  )
    return [
      ...dsPairs.map((d) => ({ chainId: "base", tokenAddress: coinOf(d) })),
      { chainId: "solana", tokenAddress: "So1ana" },
    ];
  if (path.startsWith("/tokens/v1/base/")) {
    const want = path.split("/").pop().split(",");
    return dsPairs.filter((d) => want.includes(coinOf(d)));
  }
  if (path.startsWith("/latest/dex/pairs/base/")) {
    const want = path.split("/").pop().split(",");
    return { pairs: dsPairs.filter((d) => want.includes(d.pairAddress)) };
  }
  if (path.startsWith("/latest/dex/search"))
    return { pairs: [...dsPairs, { ...dsPairs[0], chainId: "solana" }] };
  if (path.startsWith("/token-pairs/v1/base/"))
    return dsPairs.filter((d) => path.endsWith(coinOf(d)));
  return [];
}

const sent = [];
async function main() {
  const shot = process.argv[2];
  const server = await startServer(0);
  const { port } = server.address();
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.route("https://api.geckoterminal.com/**", (r) =>
    r.fulfill({ json: geckoResponse(r.request().url()) }),
  );
  await page.route("https://api.dexscreener.com/**", (r) =>
    r.fulfill({ json: dexscreenerResponse(r.request().url()) }),
  );
  await page.route("https://aggregator-api.kyberswap.com/**", async (r) => {
    const req = r.request();
    if (req.url().includes("/route/build")) {
      const body = JSON.parse(req.postData());
      assert.equal(body.sender, ACCOUNT);
      // 🛡 MEV guard: tighter than the 1% setting, and it expires in minutes.
      assert.equal(body.slippageTolerance, 50);
      const left = body.deadline - Date.now() / 1000;
      assert.ok(left > 60 && left < 200, `deadline ${left} s`);
      return r.fulfill({
        json: {
          code: 0,
          data: {
            amountIn: body.routeSummary.amountIn,
            routerAddress: ROUTER,
            data: "0xdeadbeef",
            transactionValue: body.routeSummary.amountIn,
          },
        },
      });
    }
    const u = new URL(req.url());
    return r.fulfill({
      json: {
        code: 0,
        data: {
          routerAddress: ROUTER,
          routeSummary: {
            tokenIn: u.searchParams.get("tokenIn"),
            tokenOut: u.searchParams.get("tokenOut"),
            amountIn: u.searchParams.get("amountIn"),
            amountOut: "28000000000000000000000",
            amountInUsd: "35",
            amountOutUsd: "34.3",
            gasUsd: "0.02",
          },
        },
      },
    });
  });
  // Fake public RPC (used before a wallet connects).
  // Raydium pool info for the trade card: no Raydium pool.
  await page.route("https://api-v3.raydium.io/**", (r) =>
    r.fulfill({ json: { success: true, data: { count: 0, data: [] } } }),
  );
  await page.route("https://mainnet.base.org/**", (r) =>
    r.fulfill({
      json: {
        jsonrpc: "2.0",
        id: 1,
        result: "0x" + (18).toString(16).padStart(64, "0"),
      },
    }),
  );

  // Fake Jupiter Swap API v2 (Solana).
  const jupCalls = [];
  await page.route("https://api.gopluslabs.io/**", (r) => {
    const t = (
      new URL(r.request().url()).searchParams.get("contract_addresses") || ""
    ).toLowerCase();
    return r.fulfill({
      json: {
        code: 1,
        result: {
          [t]: {
            is_honeypot: "0",
            is_mintable: "0",
            buy_tax: "0",
            sell_tax: "0",
            creator_percent: "0.01",
            lp_holders: [
              {
                address: "0x000000000000000000000000000000000000dead",
                percent: "1",
              },
            ],
            holders: [{ address: "0x1", percent: "0.05" }],
          },
        },
      },
    });
  });
  await page.route("https://api.honeypot.is/**", (r) =>
    r.fulfill({
      json: {
        simulationSuccess: true,
        honeypotResult: { isHoneypot: false },
        simulationResult: { buyTax: 0, sellTax: 0 },
      },
    }),
  );
  await page.route("https://base.blockscout.com/**", (r) =>
    r.fulfill({ json: { items: [] } }),
  );
  await page.route("https://api.rugcheck.xyz/**", (r) =>
    r.fulfill({ json: { topHolders: [], totalHolders: 0 } }),
  );
  const jupOrders = [];
  await page.route("https://api.jup.ag/**", async (r) => {
    const u = new URL(r.request().url());
    jupCalls.push(u.pathname);
    if (u.pathname === "/swap/v2/order") jupOrders.push(u.searchParams);
    if (u.pathname === "/swap/v2/order")
      return r.fulfill({
        json: {
          inAmount: u.searchParams.get("amount"),
          outAmount: "123450000",
          priceImpactPct: "0.004",
          requestId: "req-1",
          transaction: u.searchParams.get("taker") ? btoa("unsigned-tx") : null,
        },
      });
    if (u.pathname === "/swap/v2/execute") {
      const body = JSON.parse(r.request().postData());
      return r.fulfill({
        json:
          atob(body.signedTransaction) === "unsigned-tx+signed" &&
          body.requestId === "req-1"
            ? { status: "Success", signature: "5ig" }
            : { status: "Failed", error: "bad tx" },
      });
    }
    if (u.pathname === "/tokens/v2/search") return r.fulfill({ json: [] });
    if (u.pathname.startsWith("/ultra/v1/holdings/"))
      return r.fulfill({
        json: { amount: "2000000000", tokens: {} },
      });
    return r.fulfill({ status: 404, json: {} });
  });

  // The smoke test runs on the original practice book (1 ETH / 20 SOL),
  // not the one-time switch to the $300 PWE300 book.
  await page.addInitScript(() => {
    if (!localStorage.getItem("pwe.book.v1"))
      localStorage.setItem("pwe.book.v1", "true");
    // The smoke trades the original book, not the Pakwone book.
    if (!localStorage.getItem("pwe.bookPak.v1"))
      localStorage.setItem("pwe.bookPak.v1", "true");
    // The one-time switch to 🏁 Begin has its own check (begin.smoke.mjs).
    localStorage.setItem("pwe.beginOnly.v1", "true");
    localStorage.setItem("pwe.emaWave.v1", "true");
    // The cloud test box can't reach PumpPortal's websocket.
    if (localStorage.getItem("pwe.pumpLive") == null)
      localStorage.setItem("pwe.pumpLive", "false");
    // The smoke starts on Base, then switches to Solana itself.
    if (!localStorage.getItem("pwe.chainSol.v1")) {
      localStorage.setItem("pwe.chainSol.v1", "true");
      localStorage.setItem("pwe.chain", '"base"');
    }
    if (localStorage.getItem("pwe.hype.read") == null)
      localStorage.setItem("pwe.hype.read", "false");
    // These checks read the whole New pairs list, not the 🌱 Early one.
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.popout", "false");
    localStorage.setItem("pwe.autoTf", JSON.stringify("2m"));
    localStorage.setItem("pwe.tfLock", JSON.stringify(""));
    // ...and with the pullback marks shown (off by default), to test them.
    if (!localStorage.getItem("pwe.sig.offv1")) {
      localStorage.setItem("pwe.sig.offv1", "true");
      localStorage.setItem("pwe.signals", JSON.stringify({ on: true }));
    }
  });
  // Fake Solana wallet registered through the Wallet Standard.
  await page.addInitScript(() => {
    const account = {
      address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      publicKey: new Uint8Array(32),
      chains: ["solana:mainnet"],
      features: [],
    };
    const enc = new TextEncoder();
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
          signTransaction: async ({ transaction }) => [
            {
              signedTransaction: enc.encode(
                new TextDecoder().decode(transaction) + "+signed",
              ),
            },
          ],
        },
      },
    };
    const callback = ({ register }) => register(wallet);
    window.addEventListener("wallet-standard:app-ready", ({ detail }) =>
      callback(detail),
    );
    window.dispatchEvent(
      new CustomEvent("wallet-standard:register-wallet", { detail: callback }),
    );
  });

  // Fake EIP-1193 wallet announced through EIP-6963.
  await page.exposeFunction("__walletSent", (tx) => sent.push(tx));
  await page.addInitScript(
    ({ ACCOUNT }) => {
      const provider = {
        chainId: "0x1",
        async request({ method, params }) {
          switch (method) {
            case "eth_requestAccounts":
            case "eth_accounts":
              return [ACCOUNT];
            case "eth_chainId":
              return this.chainId;
            case "wallet_switchEthereumChain":
              this.chainId = params[0].chainId;
              (this.handlers.chainChanged || []).forEach((h) =>
                h(this.chainId),
              );
              return null;
            case "eth_getBalance":
              return "0x" + (5n * 10n ** 17n).toString(16);
            case "eth_call":
              return params[0].data.startsWith("0x313ce567")
                ? "0x" + "12".padStart(64, "0")
                : "0x" + "0".padStart(64, "0");
            case "eth_sendTransaction":
              window.__walletSent(params[0]);
              return "0x" + "cd".repeat(32);
            case "eth_feeHistory":
              return {
                baseFeePerGas: ["0x4c4b40", "0x4c4b40"],
                reward: [["0x1e8480"], ["0x1e8480"]],
              };
            case "eth_getTransactionReceipt":
              return { status: "0x1" };
            default:
              throw new Error("unsupported " + method);
          }
        },
        handlers: {},
        on(ev, h) {
          (this.handlers[ev] ||= []).push(h);
        },
      };
      window.addEventListener("eip6963:requestProvider", () =>
        window.dispatchEvent(
          new CustomEvent("eip6963:announceProvider", {
            detail: {
              info: { uuid: "test", name: "Test Wallet", icon: "" },
              provider,
            },
          }),
        ),
      );
    },
    { ACCOUNT },
  );

  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForSelector("#feed-list .row");
  assert.equal(
    await page.locator("#feed-list .row").count(),
    4,
    "feed shows 4 pairs",
  );
  assert.equal(
    await page.evaluate(() => window.__xss),
    undefined,
    "token name HTML is not executed",
  );
  assert.match(
    await page.locator("#feed-list .row").nth(1).innerText(),
    /<b>X/,
    "evil symbol shown as text",
  );
  // WETH-based pool is flipped so the meme coin is shown.
  assert.match(
    await page.locator("#feed-list .row").nth(2).innerText(),
    /TKN2/,
  );

  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector(".th-main h2");
  assert.match(await page.locator(".th-main h2").innerText(), /TKN0/);
  await page.waitForFunction(() =>
    document.querySelector("#chart-status").textContent.includes("candles"),
  );
  assert.ok(await page.locator("#chart canvas").count(), "chart drawn");
  await page.waitForSelector("#trades li.up");
  assert.ok(
    !(await page.locator("#risk").isHidden()),
    "young/low-liquidity warning shown",
  );

  // Watchlist toggle persists.
  await page.locator(".th-main .star").click();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("pwe.watch")).length,
    ),
    1,
  );

  // Connect wallet (starts on the wrong chain and is switched to Base).
  await page.click("#connect");
  await page.click("#wallet-list [data-wallet='0']");
  await page.waitForFunction(() =>
    document.querySelector("#connect").textContent.includes("Disconnect"),
  );
  await page.waitForFunction(() =>
    document.querySelector("#holdings").textContent.includes("ETH"),
  );
  assert.match(
    await page.locator("#portfolio-total").innerText(),
    /\$1,?750|\$1\.8K|\$1750/,
  );

  // Quote and buy.
  await page.click("#presets [data-preset='0.01']");
  await page.waitForFunction(() =>
    document.querySelector("#quote").textContent.includes("You receive"),
  );
  const quoteText = await page.locator("#quote").innerText();
  assert.match(quoteText, /28\.00K TKN0/);
  assert.match(quoteText, /Price impact\s+2\.00%/);
  assert.equal(await page.locator("#trade-btn").innerText(), "Buy TKN0");
  if (shot) await page.screenshot({ path: shot });
  // 🔎 A live buy of a coin without research is held until it's researched.
  await page.click("#trade-btn");
  await page.waitForFunction(() =>
    document.querySelector("#trade-status").textContent.includes("Research"),
  );
  await page.check("#research-done");
  await page.click("#trade-btn");
  await page
    .waitForFunction(
      () =>
        document.querySelector("#trade-status").textContent ===
        "Swap confirmed.",
      null,
      { timeout: 8000 },
    )
    .catch(async (e) => {
      console.log(
        "status:",
        await page.locator("#trade-status").innerText(),
        sent,
      );
      throw e;
    });
  assert.equal(sent.length, 1, "one transaction (no approval needed for ETH)");
  assert.equal(sent[0].to, ROUTER);
  assert.equal(sent[0].data, "0xdeadbeef");
  assert.equal(BigInt(sent[0].value), 10n ** 16n, "sends exactly 0.01 ETH");
  // 🛡 MEV guard: outbids the usual tip of the last blocks.
  assert.equal(BigInt(sent[0].maxPriorityFeePerGas), 2_000_000n);
  assert.equal(BigInt(sent[0].maxFeePerGas), 12_000_000n);
  assert.match(await page.locator("#mev-state").textContent(), /ON/);

  // Sell 50%: wallet holds 0 tokens -> the preset asks for a balance, no tx.
  await page.click("#side-sell");
  assert.equal(
    await page.locator("#amount-label").innerText(),
    "Amount (TKN0)",
  );

  // Cross-check line shows the same pool from DEX Screener.
  await page.waitForFunction(() =>
    document.querySelector("#xsrc").textContent.includes("DEX Screener:"),
  );
  assert.match(await page.locator("#xsrc").innerText(), /Liq \$5\.0K/);

  // DEX Screener as the feed source: 4 Base pairs (Solana entry dropped), WETH pair flipped.
  await page.selectOption("#source", "dexscreener");
  await page.waitForFunction(
    () => document.querySelectorAll("#feed-list .row").length === 4,
  );
  assert.match(await page.locator("#feed-list").innerText(), /TKN2/);
  await page.waitForFunction(() =>
    document.querySelector("#xsrc").textContent.includes("GeckoTerminal:"),
  );

  // Practice wallet: paper buy, then sell half, nothing sent to the wallet.
  await page.click("#connect"); // disconnect the real wallet
  await page.click("#connect");
  await page.click("#wallet-list [data-practice]");
  await page.waitForFunction(() =>
    document.querySelector("#connect").textContent.includes("Practice wallet"),
  );
  assert.ok(await page.locator("#practice-note").isVisible());
  // The mocked fill price is far above the mocked market price, so the stop
  // (checked every 10 s) would close this trade at once: off for this part.
  await page.evaluate(() => document.querySelector("#stop-on").click());
  await page.click("#side-buy");
  await page.click("#presets [data-preset='0.1']");
  await page.waitForFunction(
    () =>
      document.querySelector("#trade-btn").textContent === "Practice buy TKN0",
  );
  await page.click("#trade-btn");
  await page.waitForFunction(() =>
    document
      .querySelector("#trade-status")
      .textContent.startsWith("Practice trade filled"),
  );
  await page.waitForFunction(() =>
    document.querySelector("#holdings").textContent.includes("TKN0"),
  );
  await page.waitForFunction(() =>
    document
      .querySelector("#holdings [data-token]")
      ?.textContent.includes("TKN0"),
  );
  const book = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("pwe.paper")),
  );
  assert.equal(book.eth, String(9n * 10n ** 17n), "1 - 0.1 ETH left");
  assert.equal(Object.values(book.tokens)[0].amount, "28000000000000000000000");
  await page.click("#side-sell");
  await page.waitForFunction(() =>
    document.querySelector("#balance-line").textContent.includes("28.00K"),
  );
  await page.click("#presets [data-pct='50']");
  await page.waitForFunction(
    () =>
      document.querySelector("#trade-btn").textContent === "Practice sell TKN0",
  );
  if (process.argv[2])
    await page.screenshot({
      path: process.argv[2].replace(/\.png$/, "-practice.png"),
    });
  await page.click("#trade-btn");
  await page.waitForFunction(() =>
    document
      .querySelector("#trade-status")
      .textContent.startsWith("Practice trade filled"),
  );
  const after = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("pwe.paper")),
  );
  await page.evaluate(() => document.querySelector("#stop-on").click());
  assert.equal(
    Object.values(after.tokens)[0].amount,
    "14000000000000000000000",
    "half sold",
  );
  assert.equal(after.history.length, 2);
  assert.equal(sent.length, 1, "practice trades send nothing to the wallet");
  // Practice journal: the open trade, the closed half, totals, two-click reset.
  assert.ok(await page.locator("#pnl-pill").isVisible(), "P&L on the top bar");
  assert.match(await page.locator("#pnl-pill-v").innerText(), /\$/);
  assert.ok(await page.locator("#journal").isVisible(), "journal shown");
  await page.waitForFunction(() =>
    document.querySelector("#journal-rows").textContent.includes("TKN0"),
  );
  assert.match(await page.locator("#journal-sum").innerText(), /Total P&L/);
  await page.click("#journal-tab-closed");
  assert.match(
    await page.locator("#journal-rows").innerText(),
    /TKN0[\s\S]*part/,
  );
  assert.equal(after.closed.length, 1);
  // 🔜 Up next panel: shown by default, hides and comes back.
  // A short chart starts with the panel folded into its tab.
  if (await page.isVisible("#upnext-tab")) await page.click("#upnext-tab");
  await page.waitForFunction(
    () => document.querySelectorAll("#upnext-list li").length > 0,
  );
  await page.click("#upnext-hide");
  assert.ok(
    await page.isVisible("#upnext-tab"),
    "up next tab shown when hidden",
  );
  await page.click("#upnext-tab");
  assert.ok(await page.isVisible("#upnext"), "up next panel back");
  // Hide it again so the chart drag and click steps below hit the chart.
  await page.click("#upnext-hide");
  await page.click("#journal-tab-stats");
  assert.match(
    await page.locator("#journal-rows").innerText(),
    /toward proof|No finished/,
  );
  console.log(
    "journal by strategy:",
    (await page.locator("#journal-rows").innerText()).split("\n")[0],
  );
  await page.click("#journal-tab-closed");
  await page.click("#journal-reset");
  assert.match(await page.locator("#journal-reset").innerText(), /again/);
  await page.click("#journal-reset");
  await page.waitForFunction(() =>
    /No closed practice trades/.test(
      document.querySelector("#journal-rows").textContent,
    ),
  );
  await page.click("#journal-tab-open");
  await page.click("#paper-reset");
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("pwe.paper")).eth,
    ),
    String(10n ** 18n),
  );

  // Launch check: TKN0 has no published profile, so it waits for a review.
  await page.selectOption("#source", "gecko");
  await page.waitForSelector("#feed-list .row");
  await page.locator("#feed-list .row", { hasText: "TKN0" }).click();
  await page.waitForFunction(
    () => /\/100$/.test(document.querySelector("#launch-score").textContent),
    null,
    { timeout: 15000 },
  );
  assert.ok(await page.locator("#launch-gate").isVisible(), "review gate");
  assert.equal(await page.locator("#launch-parts li").count(), 4);
  assert.match(
    await page.locator("#launch-missing").innerText(),
    /X follower counts/,
  );
  assert.ok((await page.locator("#launch-state").innerText()).length > 5);
  await page.check("#launch-reviewed");
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem("pwe.reviewed"))),
    ["0x0000000000000000000000000000000000001000"],
  );
  // Launch scan tab lists new launches only.
  await page.click(".tab[data-feed='launch']");
  await page.waitForFunction(() =>
    document
      .querySelector("#feed-status")
      .textContent.includes("launches under 24h"),
  );
  assert.ok((await page.locator("#feed-list .row").count()) > 0);
  // Sound is off by default and the switch is remembered.
  await page.click("#mute");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.sound")),
    "on",
  );
  await page.click("#mute");

  // Pullback signal on TKN3: BUY marker, entry line, one-click practice buy.
  await page.locator("#feed-list .row", { hasText: "TKN3" }).click();
  await page
    .waitForFunction(
      () =>
        document
          .querySelector("#sig-status")
          .textContent.includes("BUY signal"),
      null,
      { timeout: 8000 },
    )
    .catch(async (e) => {
      console.log(
        "sig:",
        await page.locator("#sig-status").innerText(),
        "|",
        await page.locator("#chart-status").innerText(),
        "|",
        await page.locator(".th-main h2").innerText(),
      );
      throw e;
    });
  assert.match(
    await page.locator("#sig-status").innerText(),
    /entry .*50% .*stop .*top/,
  );
  assert.ok(await page.locator("#sig-buy").isVisible());
  await page
    .waitForFunction(
      () => /\/100$/.test(document.querySelector("#launch-score").textContent),
      null,
      { timeout: 60000 },
    )
    .catch(async (e) => {
      console.log("launch:", await page.locator("#launch-state").innerText());
      throw e;
    });
  assert.ok(
    await page.locator("#launch-gate").isHidden(),
    "TKN3 has a full profile and passes the scorecard",
  );
  // PWE Hummingbird Hover strategy panel, targets and the hummingbird sprite.
  assert.ok(await page.locator("#strat").isVisible(), "strategy panel");
  assert.ok((await page.locator("#strat-steps li").count()) >= 5);
  assert.ok(
    await page.locator("#strat-plan").isVisible(),
    "entry/stop/TP plan",
  );
  assert.match(
    await page.locator("#strat-plan").innerText(),
    /TP1[\s\S]*TP2[\s\S]*TP3/,
  );
  assert.ok(
    await page.locator(".hb-sprite").isVisible(),
    "hummingbird on chart",
  );
  await page.click("#bird-toggle");
  assert.ok(await page.locator(".hb-sprite").isHidden(), "bird can be hidden");
  await page.click("#bird-toggle");
  // Buy/sell signals reach the Quantum view.
  assert.ok(
    Number(await page.locator("#quantum").getAttribute("data-signals")) > 0,
    "Quantum view shows the buy signal",
  );
  // Adjustable splits: drag the side panel gutter and the trades row.
  {
    const side = page.locator(".side");
    const before = (await side.boundingBox()).width;
    const g = await page.locator('[data-split="side"]').boundingBox();
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
    await page.mouse.down();
    await page.mouse.move(g.x - 80, g.y + g.height / 2, { steps: 4 });
    await page.mouse.up();
    const after = (await side.boundingBox()).width;
    assert.ok(after > before + 50, `side panel widened ${before} -> ${after}`);
    assert.ok(
      JSON.parse(await page.evaluate(() => localStorage.getItem("pwe.layout")))
        .side > 0,
      "split saved",
    );
    await page.dblclick('[data-split="side"]');
    assert.ok(
      Math.abs((await side.boundingBox()).width - before) < 3,
      "double-click resets",
    );
    const tr = await page.locator('[data-split="trades"]').boundingBox();
    const tBefore = (await page.locator(".trades-wrap").boundingBox()).height;
    await page.mouse.move(tr.x + tr.width / 2, tr.y + 4);
    await page.mouse.down();
    await page.mouse.move(tr.x + tr.width / 2, tr.y + 64, { steps: 4 });
    await page.mouse.up();
    assert.ok(
      (await page.locator(".trades-wrap").boundingBox()).height < tBefore - 40,
      "trades row resized",
    );
    await page.dblclick('[data-split="trades"]');
  }
  // Chart: drag down moves the view, double-click fits it back.
  {
    const cb = await page.locator("#chart").boundingBox();
    const at = [cb.x + cb.width * 0.4, cb.y + cb.height * 0.5];
    const before = await page.locator("#chart").screenshot();
    await page.mouse.move(...at);
    await page.mouse.down();
    await page.mouse.move(at[0], at[1] + 80, { steps: 5 });
    await page.mouse.up();
    const moved = await page.locator("#chart").screenshot();
    assert.ok(!before.equals(moved), "chart moves when dragged");
    await page.mouse.dblclick(...at);
  }
  // Profiles: Low sets the conservative values, Mid puts the defaults back.
  await page.click("#profile [data-profile='low']");
  await page.click("#sig-settings summary");
  assert.equal(await page.locator("#sig-impulse").inputValue(), "80");
  assert.equal(await page.locator("#sig-size-sol").inputValue(), "0.1");
  assert.ok(await page.locator("#sopho-require").isChecked());
  assert.match(await page.locator("#profile-note").innerText(), /Conservative/);
  await page.click("#profile [data-profile='mid']");
  assert.equal(await page.locator("#sig-impulse").inputValue(), "50");
  assert.ok(!(await page.locator("#sopho-require").isChecked()));
  await page.click("#sig-settings summary");
  // Top-bar Auto button: on turns on the settings tick too, then off again.
  await page.click("#auto-btn");
  assert.match(await page.locator("#auto-btn").innerText(), /ON/);
  assert.ok(await page.locator("#sig-auto").isChecked());
  await page.click("#auto-btn");
  assert.match(await page.locator("#auto-btn").innerText(), /OFF/);
  // Auto-pick ticks once a second and may have changed the strategy in between;
  // the steps checked below are the Hummingbird's.
  if ((await page.locator("#strategy").inputValue()) !== "hummingbird")
    await page.selectOption("#strategy", "hummingbird");
  // Forex sessions strip and the voice toggle.
  assert.match(
    await page.locator("#fx-utc").innerText(),
    /^UTC \d\d:\d\d:\d\d$/,
  );
  assert.equal(await page.locator("#fx-list .fx-s").count(), 4);
  assert.match(
    (await page.locator("#chart").getAttribute("data-watermark")) || "",
    /^(long|short|neutral)$/,
  );
  assert.match(
    await page.locator("#fx-hub").innerText(),
    /^PWE Hub · Los Angeles \d\d:\d\d:\d\d P[SD]T$/,
  );
  assert.match(await page.locator("#fx-list").innerText(), / LA · in /);
  assert.ok(await page.locator("#voice").isVisible(), "voice toggle");
  // One overall call on the chart.
  assert.ok(await page.locator("#pwe-call").isVisible(), "PWE Call on chart");
  assert.match(
    await page.locator("#pwe-call-v").innerText(),
    /LONG|WAIT|SELL|REVIEW/,
  );
  // Big live price on the chart.
  assert.ok(await page.locator("#live-price").isVisible(), "live price badge");
  assert.match(await page.locator("#live-px").innerText(), /^\$/);
  // JEV Sophonics panel, score and the optional strategy step.
  assert.ok(await page.locator("#sopho").isVisible(), "Sophonics panel");
  assert.match(
    await page.locator("#sopho-score").innerText(),
    /^\d+\/100( · 5m)?$/,
  );
  assert.ok((await page.locator("#sopho-list dt").count()) >= 3);
  // Flip test: a verdict and one line per check.
  await page.click("#sopho-flip-run");
  const flipVerdict = await page.locator("#sopho-flip-verdict").innerText();
  assert.match(flipVerdict, /checks passed|swing leg|candles/, flipVerdict);
  if (/checks passed/.test(flipVerdict))
    assert.equal(await page.locator("#sopho-flip li").count(), 3);
  console.log("flip test:", flipVerdict);
  assert.match(await page.locator("#strat-steps").innerText(), /JEV Sophonics/);
  await page.click("#sopho-toggle");
  assert.ok(await page.locator("#sopho").isHidden(), "Sophonics can be hidden");
  assert.doesNotMatch(
    await page.locator("#strat-steps").innerText(),
    /JEV Sophonics/,
  );
  await page.click("#sopho-toggle");
  await page.check("#sopho-require");
  assert.match(
    await page.locator("#strat-steps").innerText(),
    /JEV Sophonics: geometric confluence 50\+ ·|JEV Sophonics: geometric confluence 50\+\n/,
  );
  await page.uncheck("#sopho-require");
  assert.ok(
    (await page.locator("#quantum").boundingBox()).width > 100,
    "quantum view drawn in split mode",
  );
  if (process.argv[2])
    await page.screenshot({
      path: process.argv[2].replace(/\.png$/, "-signal.png"),
    });
  await page.click("#sig-buy");
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("pwe.paper")).history.length === 1,
  );
  assert.equal(sent.length, 1, "signal practice buy sends nothing");
  assert.ok(
    await page
      .locator(".toast.soft", { hasText: "Practice buy: TKN3" })
      .count(),
    "emoji notification after a practice buy",
  );
  // Thresholds are adjustable: a 150% impulse rule finds nothing here.
  await page.locator("#sig-settings summary").click();
  await page.fill("#sig-impulse", "150");
  await page.dispatchEvent("#sig-impulse", "change");
  await page.waitForFunction(() =>
    document
      .querySelector("#sig-status")
      .textContent.startsWith("Watching for a 150%"),
  );
  // Sub-minute time frames come from the trades feed.
  await page.click("#tf [data-tf='2s']");
  await page.waitForFunction(() =>
    /2s candles .*live trades|1m candles for now: .*2s chart/.test(
      document.querySelector("#chart-status").textContent,
    ),
  );
  // Chart types.
  await page.click("#ctype [data-ctype='ha']");
  await page.waitForFunction(() =>
    /Heikin Ashi/.test(document.querySelector("#chart-status").textContent),
  );
  await page.click("#ctype [data-ctype='renko']");
  await page.waitForFunction(() =>
    /Renko · brick/.test(document.querySelector("#chart-status").textContent),
  );
  await page.click("#ctype [data-ctype='candles']");
  await page.click("#tf [data-tf='30m']");
  await page.waitForFunction(() =>
    document
      .querySelector("#chart-status")
      .textContent.startsWith("30m candles"),
  );
  await page.click("#tf [data-tf='5m']");
  await page.click("#view [data-view='quantum']");
  assert.ok(await page.locator("#chart").isHidden());

  // Solana: switch chains, practice with paper SOL, then a real Jupiter swap.
  await page.click("#chain [data-chain='solana']");
  await page.waitForFunction(() => location.hash.includes("chain=solana"));
  await page.waitForSelector("#feed-list .row");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.chain")),
    '"solana"',
  );
  assert.ok(await page.locator("#jup-box").isVisible(), "Jupiter key box");
  await page.locator("#feed-list .row").first().click();
  await page.waitForSelector(".th-main h2");
  assert.match(await page.locator("#token-head").innerText(), /Solscan/);
  // These fake coins have Base-style addresses, so there is no Axiom page.
  assert.equal(await page.locator("#token-head .axiom-link").count(), 0);
  if (
    !(await page.evaluate(() => document.body.classList.contains("practice")))
  ) {
    await page.click("#connect");
    await page.click("[data-practice]");
  }
  await page.waitForFunction(() =>
    /SOL\)?$/.test(document.querySelector("#amount-label").textContent),
  );
  await page.fill("#amount", "0.2");
  await page.waitForFunction(() =>
    /^Practice buy /.test(document.querySelector("#trade-btn").textContent),
  );
  await page.click("#trade-btn");
  await page.waitForFunction(() =>
    document
      .querySelector("#trade-status")
      .textContent.startsWith("Practice trade filled"),
  );
  assert.ok(
    await page.evaluate(() => !!localStorage.getItem("pwe.paper.solana")),
    "Solana practice book",
  );
  // Real wallet: exit practice, connect the Wallet Standard wallet, swap.
  await page.click("#connect"); // exits practice
  await page.click("#connect"); // opens the picker
  await page
    .locator("#wallet-list [data-wallet]", { hasText: "Test Sol Wallet" })
    .click();
  await page.waitForFunction(() =>
    /7xKX/.test(document.querySelector("#connect").textContent),
  );
  await page.click("#side-buy");
  await page.fill("#amount", "0.1");
  await page
    .waitForFunction(() =>
      /^Buy /.test(document.querySelector("#trade-btn").textContent),
    )
    .catch(async (e) => {
      console.log("sol quote:", await page.locator("#quote").innerText());
      throw e;
    });
  await page.click("#trade-btn");
  await page
    .waitForFunction(
      () =>
        document.querySelector("#trade-status").textContent ===
        "Swap confirmed.",
      null,
      { timeout: 8000 },
    )
    .catch(async (e) => {
      console.log(
        "sol trade:",
        await page.locator("#trade-status").innerText(),
        jupCalls,
      );
      throw e;
    });
  assert.ok(jupCalls.includes("/swap/v2/execute"), "sent through Jupiter");
  // 🛡 MEV guard: tight slippage, fees capped at 1% of 0.1 SOL.
  {
    const o = jupOrders.at(-1);
    const bps = Number(o.get("slippageBps"));
    assert.ok(bps >= 50 && bps < 100, `slippage ${bps}`);
    assert.equal(o.get("broadcastFeeType"), "maxCap");
    const fees =
      Number(o.get("priorityFeeLamports")) + Number(o.get("jitoTipLamports"));
    assert.ok(fees > 0 && fees <= 1_000_000, `fees ${fees}`);
    // Turbo sends exact fees; off sends the plain order.
    const n = jupOrders.length;
    await page.fill("#amount", "1");
    await page.click("#mev-box summary");
    await page.selectOption("#mev-level", "turbo");
    await page.fill("#amount", "1.5");
    await page.waitForTimeout(1500);
    assert.ok(jupOrders.length > n);
    assert.equal(jupOrders.at(-1).get("broadcastFeeType"), "exactFee");
    assert.equal(jupOrders.at(-1).get("jitoTipLamports"), "2000000");
    await page.evaluate(() =>
      document.querySelector("#tf-float [data-mevguard]").click(),
    );
    assert.equal(await page.locator("#mev-on").isChecked(), false);
    await page.fill("#amount", "1.6");
    await page.waitForTimeout(1500);
    assert.equal(jupOrders.at(-1).get("slippageBps"), "100");
    assert.equal(jupOrders.at(-1).get("jitoTipLamports"), null);
    await page.evaluate(() =>
      document.querySelector("#tf-float [data-mevguard]").click(),
    );
    await page.selectOption("#mev-level", "auto");
    await page.fill("#amount", "");
  }
  const orderAmount = jupCalls.length;
  assert.ok(orderAmount >= 2);
  await page.click("#chain [data-chain='base']");
  await page.waitForFunction(() => location.hash.includes("chain=base"));
  await page.waitForSelector("#feed-list .row");

  // Launch simulator: works with no market data at all. The smoke test uses
  // the classic mode so fills never fail at random (realistic mode has unit
  // tests); the toggle itself is checked here.
  await page.evaluate(() => {
    localStorage.setItem("pwe.sim.realistic", "false");
    localStorage.removeItem("pwe.sim");
  });
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");
  assert.ok(await page.locator("#sim-banner").isVisible(), "sim banner");
  assert.equal(
    await page.locator("#sim-realistic").isChecked(),
    false,
    "classic simulator in smoke",
  );
  assert.ok(
    (await page.locator("#feed-list .row").count()) >= 8,
    "simulated launches listed",
  );
  await page.locator("#feed-list .row").first().click();
  await page.waitForFunction(() =>
    /candles/.test(document.querySelector("#chart-status").textContent),
  );
  assert.match(await page.locator("#xsrc").innerText(), /SIMULATED/);
  await page.waitForFunction(() =>
    /\/100$/.test(document.querySelector("#launch-score").textContent),
  );
  const simPresets = await page.locator("#presets button").first().innerText();
  await page.locator("#presets button").first().click();
  await page.waitForFunction(() =>
    /^Practice buy /.test(document.querySelector("#trade-btn").textContent),
  );
  await page.click("#trade-btn");
  await page.waitForFunction(() =>
    document
      .querySelector("#trade-status")
      .textContent.startsWith("Practice trade filled"),
  );
  const simBook = await page.evaluate(() =>
    Object.keys(localStorage).filter((k) => k.startsWith("pwe.paper.sim.")),
  );
  assert.equal(simBook.length, 1, "simulator uses its own practice book");
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(JSON.parse(localStorage.getItem("pwe.stops"))).filter((k) =>
          k.startsWith("pwe.paper.sim."),
        ).length,
    ),
    1,
    "practice buy gets a stop-loss",
  );
  if (process.argv[2])
    await page.screenshot({
      path: process.argv[2].replace(/\.png$/, "-simulator.png"),
    });
  await page.click("#side-sell");
  await page.click("#presets [data-pct='100']");
  await page.waitForFunction(() =>
    /^Practice sell /.test(document.querySelector("#trade-btn").textContent),
  );
  await page.click("#trade-btn");
  await page.waitForFunction(
    () =>
      document.querySelectorAll(".toast.soft").length > 0 &&
      [...document.querySelectorAll(".toast")].some((t) =>
        t.textContent.includes("was a simulated"),
      ),
    null,
    { timeout: 5000 },
  );
  assert.equal(sent.length, 1, "simulator sends nothing to the wallet");
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(JSON.parse(localStorage.getItem("pwe.stops"))).filter((k) =>
          k.startsWith("pwe.paper.sim."),
        ).length,
    ),
    0,
    "stop removed once the position is sold",
  );
  console.log("sim preset", simPresets);

  // Auto scan: with Auto on, the terminal opens screener coins by itself.
  const startSym = await page.locator("#token-head").innerText();
  await page.click("#auto-btn");
  assert.ok(await page.locator("#scan-bar").isVisible(), "scan status shown");
  await page.waitForFunction(
    (s) => document.querySelector("#token-head").innerText !== s,
    startSym,
    { timeout: 15000 },
  );
  assert.match(
    await page.locator("#scan-text").innerText(),
    /practice wallet only/,
  );
  await page.click("#scan-stop");
  assert.match(await page.locator("#scan-text").innerText(), /🎯 staying on/);
  await page.click("#auto-btn");
  assert.ok(
    await page.locator("#scan-bar").isHidden(),
    "scan stops with Auto off",
  );

  // 📉 Paper short: sell first, then cover; the journal shows it as SHORT.
  if (await page.locator("#short-box").isVisible()) {
    await page.fill("#short-size", "0.01");
    await page.click("#short-btn");
    await page.waitForSelector("#short-list [data-cover]", { timeout: 8000 });
    await page.waitForTimeout(4500);
    await page.click("#short-list [data-cover]");
    await page.waitForFunction(
      () => !document.querySelector("#short-list [data-cover]"),
      null,
      { timeout: 8000 },
    );
    console.log("paper short: opened and covered");
  } else console.log("paper short: box hidden, skipped");

  // ✅/⚠️/⛔ research badges fill in the coin list.
  await page.waitForFunction(
    () => document.querySelectorAll("#feed-list .rb:not(.muted)").length >= 2,
    null,
    { timeout: 15000 },
  );
  console.log(
    "list badges:",
    (await page.locator("#feed-list .rb:not(.muted)").allInnerTexts())
      .slice(0, 5)
      .join(" | "),
  );

  // 👥 Who's buying: logo, pulse meters and top buyer wallets.
  await page.waitForFunction(
    () => document.querySelectorAll("#who-pulse li").length === 4,
    null,
    { timeout: 10000 },
  );
  console.log(
    "who:",
    (await page.locator("#who-pulse small").allInnerTexts()).join(" | "),
    "|",
    await page.locator("#who-list li").count(),
    "buyers",
  );
  // 🐾 Early-wallet watch: the simulator knows every launch block.
  await page.waitForFunction(
    () =>
      /\d+ · (no sells|\d+ sold)|besides/.test(
        document.getElementById("who-early").textContent,
      ),
    null,
    { timeout: 10000 },
  );
  console.log("early:", await page.locator("#who-early").innerText());
  // 👑 Top holders: ten thumbnails in two sides, a profile card, and the
  // saved on/off switch.
  // Read the coin on screen, not the ranking: coins Auto passed through sit in
  // the ranking with only some wallets read.
  await page.evaluate(() => document.getElementById("holders-open").click());
  await page.waitForFunction(
    () =>
      document.querySelectorAll("#holders-strip .hold-pic").length === 10 &&
      document.querySelectorAll("#holders-list .hold-card dl").length === 5,
    null,
    { timeout: 20000 },
  );
  await page.evaluate(() => document.getElementById("holders-off").click());
  assert.ok(await page.locator("#holders-strip").isHidden());
  assert.ok(await page.locator("#holders-pop").isHidden());
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.holderPics")),
    "false",
  );
  await page.evaluate(() =>
    document.querySelector("#tf-float [data-holderpics]").click(),
  );
  assert.equal(await page.locator("#holders-strip .hold-pic").count(), 10);
  // Each size/hold button switches its own setting.
  const both = () =>
    page.evaluate(() =>
      ["capsize", "highhold"].map((k) =>
        document
          .querySelector(`#tf-float [data-${k}]`)
          .getAttribute("aria-pressed"),
      ),
    );
  const [cap, high] = await both();
  await page.evaluate(() =>
    document.querySelector("#tf-float [data-capsize]").click(),
  );
  assert.deepEqual(await both(), [cap === "true" ? "false" : "true", high]);
  await page.evaluate(() =>
    document.querySelector("#tf-float [data-capsize]").click(),
  );
  console.log("holders: 10 thumbnails, 5 profiles, switch off/on ok");
  // ↕ Sort the coin list by a header.
  await page.click(".feed-head [data-sort='liq']");
  const liqs = await page.$$eval("#feed-list .row:not(.placeholder)", (rs) =>
    rs.map((r) => r.children[3].textContent.trim()),
  );
  console.log("sorted by liq:", liqs.slice(0, 4).join(" > "));
  assert.equal(
    await page.locator(".feed-head [data-sort='liq']").getAttribute("data-dir"),
    "desc",
  );
  await page.click(".feed-head [data-sort='liq']");
  await page.click(".feed-head [data-sort='liq']");
  assert.equal(await page.locator(".feed-head .sorted").count(), 0);

  // 🌊 / 📏 more strategies in the Strategy dropdown.
  for (const v of ["elliott", "breakout"]) {
    await page.selectOption("#strategy", v);
    await page.waitForTimeout(800);
    console.log(
      "strategy",
      await page.locator("#strat-title").textContent(),
      "→",
      await page.locator("#strat-phase").textContent(),
    );
    assert.ok((await page.locator("#strat-steps li").count()) >= 1, v);
  }
  await page.selectOption("#strategy", "hummingbird");

  // 📈 ERP as a chart view.
  await page.click("#view [data-view='erp']");
  assert.ok(await page.locator("#erp-view-canvas").isVisible(), "ERP view");
  assert.ok(
    !(await page.locator("#chart").isVisible()),
    "chart hidden in ERP view",
  );
  await page.click("#view [data-view='split']");

  // 🔎 Research card scores the selected coin.
  await page.waitForFunction(
    () =>
      /\/100/.test(
        document.querySelector("#research-score")?.textContent || "",
      ),
    null,
    { timeout: 15000 },
  );
  console.log(
    "research:",
    await page.locator("#research-score").textContent(),
    await page.locator("#research-verdict").textContent(),
  );

  // 🌡 Mood panel and ⛶ full-page chart.
  assert.ok(await page.locator("#mood").isVisible(), "mood panel shown");
  await page.click("#chart-full");
  assert.ok(
    await page.locator("#chart-area.fullpage").isVisible(),
    "full page chart",
  );
  await page.keyboard.press("Escape");
  await page
    .locator("body")
    .click({ position: { x: 5, y: 5 } })
    .catch(() => {});
  await page.keyboard.press("f");
  assert.ok(
    await page.locator("#chart-area.fullpage").isVisible(),
    "F opens the full page chart",
  );
  await page.click("#chart-full-exit");
  assert.equal(
    await page.locator(".fullpage").count(),
    0,
    "Esc exits full page",
  );
  // 📈 ERP: the entry response profile is drawn for the open coin.
  assert.ok(await page.locator("#erp").isVisible(), "ERP panel shown");
  await page.selectOption("#erp-entries", "every");
  assert.match(
    await page.locator("#erp-note").innerText(),
    /entries replayed|Waiting|Only/,
  );
  await page.selectOption("#erp-entries", "signals");

  // 🎯 PWE AI Agents snipe: in the simulator the Launch Scout paper-snipes a
  // fresh launch after the guard, and the playbook exits take over.
  await page.click("#auto-btn");
  await page.selectOption("#scan-mode", "agents");
  assert.ok(await page.locator("#agents").isVisible(), "agents panel shown");
  await page.waitForFunction(
    () =>
      /Practice snipe|Guard blocked|already open|Pakwone skipped/.test(
        document.querySelector("#agents-log").innerText,
      ),
    null,
    { timeout: 30000 },
  );
  const agentLog = await page.locator("#agents-log").innerText();
  if (/Practice snipe/.test(agentLog))
    assert.ok(
      await page.evaluate(
        () =>
          Object.keys(JSON.parse(localStorage.getItem("pwe.rugwatch") || "{}"))
            .length > 0,
      ),
      "rug-watch guards the snipe",
    );
  assert.match(
    await page.locator("#agents-live").innerText(),
    /Last check|running|Auto/,
  );
  console.log("agents log:", agentLog.split("\n")[0]);
  assert.equal(await page.locator("#ag-tp").inputValue(), "150");
  await page.selectOption("#scan-mode", "strategy");
  await page.click("#auto-btn");
  assert.ok(await page.locator("#agents").isHidden(), "agents panel hides");

  if (errors.length) console.log("console errors:", errors);
  assert.deepEqual(errors, [], "no console errors");
  await browser.close();
  server.close();
  console.log("smoke test passed");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
