import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  encodeAbiParameters,
  encodeEventTopics,
  getAddress,
  parseEther,
  zeroAddress,
} from "viem";
import {
  BASE,
  isLive,
  loadConfig,
  parseOperators,
  validateConfig,
} from "../src/config.mjs";
import { EVENTS } from "../src/lib/abi.mjs";
import { decodeLaunch } from "../src/lib/launch.mjs";
import { readGoPlus, readHoneypot, verdict } from "../src/lib/safety.mjs";
import { decideExit } from "../src/lib/exitRules.mjs";
import {
  flattenCalls,
  fundingMatches,
  predictDeployments,
} from "../src/lib/funding.mjs";
import { Bus } from "../src/lib/bus.mjs";
import { Store } from "../src/lib/store.mjs";
import { LaunchScout } from "../src/agents/scout.mjs";
import { FundingTracker } from "../src/agents/tracker.mjs";
import { TradeExecutor } from "../src/agents/trader.mjs";
import { describe } from "../src/agents/herald.mjs";
import {
  PlayFinder,
  peaks,
  suggestOperator,
} from "../src/agents/playFinder.mjs";
import { runDemo } from "../src/demo.mjs";

const fixture = (n) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8"));
const TOKEN = getAddress("0x1111111111111111111111111111111111111111");
const OTHER = getAddress("0x2222222222222222222222222222222222222222");
const POOL = getAddress("0x3333333333333333333333333333333333333333");
const WETH = getAddress(BASE.weth);
const cfg = (over = {}) => ({ ...loadConfig({}), dataDir: "", ...over });

// ---------- config ----------
test("defaults are dry-run with small caps", () => {
  const c = loadConfig({});
  assert.equal(c.dryRun, true);
  assert.equal(isLive(c), false);
  assert.ok(c.buyEth <= 0.005 && c.maxTotalEth <= 0.02);
  assert.equal(c.scoutAll, false);
});

test("live needs DRY_RUN=false, the risk acknowledgement and a key", () => {
  const pk = "0x" + "1".repeat(64);
  assert.equal(
    isLive(loadConfig({ DRY_RUN: "false", PRIVATE_KEY: pk })),
    false,
  );
  assert.equal(
    isLive(loadConfig({ DRY_RUN: "false", I_UNDERSTAND_THE_RISK: "yes" })),
    false,
  );
  assert.equal(
    isLive(
      loadConfig({
        DRY_RUN: "false",
        I_UNDERSTAND_THE_RISK: "yes",
        PRIVATE_KEY: pk,
      }),
    ),
    true,
  );
  assert.match(
    validateConfig(loadConfig({ DRY_RUN: "false" })).join(" "),
    /I_UNDERSTAND_THE_RISK/,
  );
});

test("WATCH_OPERATORS parses ranges and freshness", () => {
  const [op] = parseOperators(`${OTHER}:0.01-0.25:fresh:sprayer`);
  assert.equal(op.address, OTHER);
  assert.equal(op.minWei, parseEther("0.01"));
  assert.equal(op.maxWei, parseEther("0.25"));
  assert.equal(op.freshOnly, true);
  assert.equal(op.label, "sprayer");
  assert.throws(() => parseOperators("nope:1-2"), /bad address/);
});

// ---------- launch decoding ----------
function log(event, args, data) {
  return {
    topics: encodeEventTopics({ abi: [event], eventName: event.name, args }),
    data,
    blockNumber: 1n,
    transactionHash: "0x" + "ab".repeat(32),
  };
}

test("decodes a Uniswap V2 pair against WETH", () => {
  const l = log(
    EVENTS.univ2,
    { token0: TOKEN, token1: WETH },
    encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [POOL, 7n]),
  );
  const launch = decodeLaunch("univ2", l);
  assert.equal(launch.token, TOKEN);
  assert.equal(launch.pool, POOL);
  assert.equal(launch.dex, "Uniswap V2");
});

test("decodes a Uniswap V3 pool with its fee", () => {
  const l = log(
    EVENTS.univ3,
    { token0: WETH, token1: TOKEN, fee: 10000 },
    encodeAbiParameters([{ type: "int24" }, { type: "address" }], [200, POOL]),
  );
  const launch = decodeLaunch("univ3", l);
  assert.equal(launch.token, TOKEN);
  assert.equal(launch.fee, 10000);
});

test("decodes a Uniswap V4 pool with native ETH", () => {
  const id = "0x" + "cd".repeat(32);
  const l = log(
    EVENTS.univ4,
    { id, currency0: zeroAddress, currency1: TOKEN },
    encodeAbiParameters(
      [
        { type: "uint24" },
        { type: "int24" },
        { type: "address" },
        { type: "uint160" },
        { type: "int24" },
      ],
      [3000, 60, OTHER, 1n << 96n, 0],
    ),
  );
  const launch = decodeLaunch("univ4", l);
  assert.equal(launch.token, TOKEN);
  assert.equal(launch.pool, id);
  assert.equal(launch.hooks, OTHER);
});

test("ignores pools without exactly one ETH side, and Aerodrome stable pools", () => {
  const noEth = log(
    EVENTS.univ2,
    { token0: TOKEN, token1: OTHER },
    encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [POOL, 1n]),
  );
  assert.equal(decodeLaunch("univ2", noEth), null);
  const stable = log(
    EVENTS.aerodrome,
    { token0: TOKEN, token1: WETH, stable: true },
    encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [POOL, 1n]),
  );
  assert.equal(decodeLaunch("aerodrome", stable), null);
  const volatile = log(
    EVENTS.aerodrome,
    { token0: TOKEN, token1: WETH, stable: false },
    encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [POOL, 1n]),
  );
  assert.equal(decodeLaunch("aerodrome", volatile).token, TOKEN);
});

// ---------- safety ----------
test("a real honeypot.is + GoPlus reply for a clean token passes", () => {
  const hp = readHoneypot(fixture("honeypot-brett.json"));
  const gp = readGoPlus(
    fixture("goplus-brett.json"),
    "0x532f27101965dd16442E59d40670FaF5eBB142E4",
  );
  assert.equal(hp.status, "pass");
  assert.equal(gp.status, "pass");
  const v = verdict({ honeypot: hp, goplus: gp, liquidityEth: 300 }, cfg());
  assert.equal(v.pass, true, JSON.stringify(v));
});

test("honeypots, high tax and thin liquidity are rejected", () => {
  const c = cfg();
  assert.equal(
    verdict(
      {
        honeypot: readHoneypot({ honeypotResult: { isHoneypot: true } }),
        liquidityEth: 5,
      },
      c,
    ).pass,
    false,
  );
  const taxed = readHoneypot({
    simulationSuccess: true,
    honeypotResult: { isHoneypot: false },
    simulationResult: { buyTax: 2, sellTax: 30 },
  });
  assert.match(
    verdict({ honeypot: taxed, liquidityEth: 5 }, c).reasons.join(),
    /sell tax 30/,
  );
  const clean = readHoneypot({
    simulationSuccess: true,
    honeypotResult: { isHoneypot: false },
    simulationResult: { buyTax: 0, sellTax: 0 },
  });
  assert.match(
    verdict({ honeypot: clean, liquidityEth: 0.2 }, c).reasons.join(),
    /liquidity/,
  );
  const gp = readGoPlus(
    {
      result: {
        [TOKEN.toLowerCase()]: {
          is_blacklisted: "1",
          slippage_modifiable: "1",
        },
      },
    },
    TOKEN,
  );
  assert.equal(gp.status, "fail");
  assert.match(gp.why, /blacklist/);
});

test("unknown checks block a buy unless ALLOW_UNKNOWN_CHECKS", () => {
  const c = {
    honeypot: readHoneypot(null),
    goplus: readGoPlus(null, TOKEN),
    liquidityEth: 5,
  };
  assert.equal(verdict(c, cfg()).pass, false);
  assert.equal(verdict(c, cfg({ allowUnknownChecks: true })).pass, true);
});

test("EXCLUDE_TOKENS always wins", () => {
  const hp = readHoneypot(fixture("honeypot-brett.json"));
  assert.equal(
    verdict({ honeypot: hp, liquidityEth: 50, excluded: true }, cfg()).pass,
    false,
  );
});

// ---------- exits ----------
test("exit rules: take profit, stop loss, drawdown, time limit", () => {
  const c = cfg({
    takeProfitPct: 150,
    stopLossPct: 40,
    drawdownArmPct: 100,
    drawdownPct: 25,
    maxHoldSec: 600,
  });
  const pos = { costEth: 1, openedAt: 0, peakPct: 0 };
  assert.match(decideExit(pos, 2.6, 10, c).reason, /take profit/);
  assert.match(decideExit(pos, 0.55, 10, c).reason, /stop loss/);
  assert.equal(decideExit(pos, 1.5, 10, c).exit, false);
  // peaked at +120% (2.2 ETH); 1.6 is 27% below the peak
  assert.match(
    decideExit({ ...pos, peakPct: 120 }, 1.6, 10, c).reason,
    /drawdown/,
  );
  assert.equal(decideExit({ ...pos, peakPct: 120 }, 1.8, 10, c).exit, false);
  assert.match(decideExit(pos, 1.1, 600, c).reason, /time limit/);
});

// ---------- funding tracker ----------
test("funding match needs the operator, the range and a fresh wallet", () => {
  const [op] = parseOperators(`${OTHER}:0.01-0.25:fresh`);
  const tr = { from: OTHER, to: TOKEN, value: parseEther("0.1") };
  assert.equal(fundingMatches(op, tr, true), true);
  assert.equal(fundingMatches(op, tr, false), false);
  assert.equal(
    fundingMatches(op, { ...tr, value: parseEther("0.5") }, true),
    false,
  );
  assert.equal(fundingMatches(op, { ...tr, from: TOKEN }, true), false);
});

test("predicts CREATE addresses from a deployer nonce", () => {
  // Well-known example: this deployer's nonce-0 contract address.
  const [a0] = predictDeployments(
    "0x6ac7ea33f8831ea9dcc53393aaa88b25a785dbf0",
    0,
    1,
  );
  assert.equal(a0, getAddress("0xcd234a471b72ba2f1ccf0a70fcaba648a5eecd8d"));
});

test("flattens internal ETH transfers from a call trace", () => {
  const trace = {
    type: "CALL",
    from: OTHER,
    to: POOL,
    value: "0x0",
    calls: [
      { type: "CALL", from: POOL, to: TOKEN, value: "0x16345785d8a0000" },
    ],
  };
  assert.deepEqual(flattenCalls(trace), [
    { from: POOL, to: TOKEN, value: parseEther("0.1") },
  ]);
});

test("tracker arms a funded fresh wallet, then the token it deploys, then the scout picks it", async () => {
  const dev = getAddress("0x4444444444444444444444444444444444444444");
  const newToken = getAddress("0x5555555555555555555555555555555555555555");
  const c = cfg({
    operators: parseOperators(`${OTHER}:0.01-0.25:fresh:sprayer`),
  });
  const bus = new Bus();
  const store = new Store("");
  const client = {
    getTransactionCount: async ({ address }) => (address === dev ? 0 : 9),
    getTransactionReceipt: async () => ({
      status: "success",
      contractAddress: newToken,
      logs: [],
    }),
  };
  const tracker = new FundingTracker({ bus, cfg: c, client, store });
  await tracker.onBlock({
    transactions: [
      {
        hash: "0x01",
        from: OTHER,
        to: dev,
        value: parseEther("0.05"),
        input: "0x",
      },
    ],
  });
  assert.equal(store.state.armedWallets[0].address, dev);
  await tracker.onBlock({
    transactions: [
      { hash: "0x02", from: dev, to: null, value: 0n, input: "0x60" },
    ],
  });
  assert.equal(store.state.armedTokens[0].token, newToken);
  const cands = [];
  bus.on("candidate", (m) => cands.push(m));
  const scout = new LaunchScout({ bus, cfg: c, client: {}, store });
  scout.onLaunch({
    source: "univ2",
    dex: "Uniswap V2",
    token: newToken,
    pool: POOL,
  });
  scout.onLaunch({
    source: "univ2",
    dex: "Uniswap V2",
    token: TOKEN,
    pool: POOL,
  });
  assert.equal(cands.length, 1);
  assert.equal(cands[0].priority, true);
});

// ---------- trader ----------
function traderWith(over = {}, store = new Store("")) {
  const sent = [];
  const walletClient = {
    sendTransaction: async (x) => sent.push(x),
    writeContract: async (x) => sent.push(x),
  };
  const bus = new Bus();
  const events = [];
  bus.on("*", (m) => events.push(m));
  const trader = new TradeExecutor({
    bus,
    cfg: cfg(over),
    client: {},
    walletClient,
    account: { address: OTHER },
    store,
    deps: {
      kyberQuote: async ({ amountIn }) => ({
        amountOut: amountIn * 1000n,
        via: "test",
        routeSummary: {},
      }),
      kyberBuild: async () => ({ to: POOL, data: "0x", value: 0n }),
    },
  });
  return { trader, sent, events, store };
}
const launchOf = (t) => ({ source: "aerodrome", token: t, pool: POOL });
const addr = (i) => getAddress("0x" + i.toString(16).padStart(40, "0"));

test("dry-run never signs or sends anything, even with a key loaded", async () => {
  const { trader, sent } = traderWith({ privateKey: "0x" + "1".repeat(64) });
  const p = await trader.buy(launchOf(TOKEN));
  assert.equal(p.mode, "DRY-RUN");
  await trader.sell(p, "test", 0.004);
  assert.equal(sent.length, 0);
  await assert.rejects(trader.send({ to: POOL }), /not in live mode/);
});

test("one buy per token, ever", async () => {
  const { trader, events } = traderWith();
  await trader.buy(launchOf(TOKEN));
  assert.equal(await trader.buy(launchOf(TOKEN)), null);
  assert.match(events.at(-1).why, /already bought/);
});

test("caps: max open positions and max ETH at risk", async () => {
  const a = traderWith({ maxOpen: 2, maxTotalEth: 1, buyEth: 0.1 });
  await a.trader.buy(launchOf(addr(1)));
  await a.trader.buy(launchOf(addr(2)));
  assert.equal(await a.trader.buy(launchOf(addr(3))), null);
  assert.match(a.events.at(-1).why, /max 2 open/);
  const b = traderWith({ maxOpen: 10, maxTotalEth: 0.25, buyEth: 0.1 });
  await b.trader.buy(launchOf(addr(1)));
  await b.trader.buy(launchOf(addr(2)));
  assert.equal(await b.trader.buy(launchOf(addr(3))), null);
  assert.match(b.events.at(-1).why, /at risk/);
});

test("daily loss limit halts new buys", async () => {
  const { trader, events, store } = traderWith({
    dailyLossEth: 0.01,
    buyEth: 0.02,
    maxTotalEth: 1,
  });
  const p = await trader.buy(launchOf(addr(1)));
  await trader.sell(p, "stop loss", 0.005); // lost 0.015
  assert.ok(store.state.realizedTodayEth < -0.01);
  assert.equal(await trader.buy(launchOf(addr(2))), null);
  assert.match(events.at(-1).why, /daily loss/);
});

// ---------- herald ----------
test("herald lines are readable", () => {
  assert.match(
    describe({ type: "armed-wallet", address: TOKEN, why: "funded" }),
    /armed dev wallet/,
  );
  assert.equal(
    describe({ type: "launch", launch: { token: TOKEN }, watched: "" }),
    null,
  );
});

// ---------- play finder ----------
test("peaks are measured from the first minute's open", () => {
  const c = [
    [1000, 1, 1.5, 1, 1.4, 0],
    [1060, 1.4, 3, 1.3, 2.5, 0],
    [1400, 2.5, 4, 2, 2, 0],
  ];
  const p = peaks(c);
  assert.equal(p.peak1m, 50);
  assert.equal(p.peak5m, 200);
  assert.equal(p.peak15m, 300);
  assert.equal(p.athPct, 300);
});

test("operator suggestion widens the seen range by half", () => {
  const s = suggestOperator(OTHER, [parseEther("0.06"), parseEther("0.17")]);
  assert.equal(s, `${OTHER}:0.03-0.255:fresh:play`);
});

test("play finder unravels a token into its dev, operator and sibling tokens", async () => {
  const dev = getAddress("0x4444444444444444444444444444444444444444");
  const sib = getAddress("0x6666666666666666666666666666666666666666");
  const sibToken = getAddress("0x7777777777777777777777777777777777777777");
  const lc = (a) => a.toLowerCase();
  const fetchJson = async (url) => {
    if (url.includes("gopluslabs"))
      return {
        json: { result: { [lc(TOKEN)]: { creator_address: lc(dev) } } },
      };
    if (url.includes("geckoterminal")) return { json: null };
    const q = new URL(url).searchParams;
    const a = lc(q.get("address") ?? "");
    if (q.get("action") === "txlist" && a === lc(dev))
      return {
        json: {
          result: [
            {
              from: lc(OTHER),
              to: lc(dev),
              value: "50000000000000000",
              timeStamp: "1",
            },
            {
              from: lc(dev),
              to: "",
              contractAddress: lc(TOKEN),
              value: "0",
              timeStamp: "2",
            },
          ],
        },
      };
    if (q.get("action") === "txlist" && a === lc(OTHER))
      return {
        json: {
          result: [
            {
              from: lc(OTHER),
              to: lc(sib),
              value: "120000000000000000",
              timeStamp: "9",
            },
            {
              from: lc(OTHER),
              to: lc(dev),
              value: "50000000000000000",
              timeStamp: "1",
            },
          ],
        },
      };
    if (q.get("action") === "txlist" && a === lc(sib))
      return {
        json: {
          result: [
            {
              from: lc(sib),
              to: "",
              contractAddress: lc(sibToken),
              value: "0",
              timeStamp: "10",
            },
          ],
        },
      };
    return { json: { result: [] } };
  };
  const client = {
    getCode: async ({ address }) => (address === TOKEN ? "0x60" : "0x"),
    readContract: async ({ functionName, address }) =>
      functionName === "symbol" ? (address === TOKEN ? "AAA" : "BBB") : "x",
  };
  const pf = new PlayFinder({
    cfg: cfg({ dataDir: "/tmp/pwe-test" }),
    client,
    fetchJson,
    log: () => {},
    sleepFn: async () => {},
  });
  const r = await pf.run(TOKEN);
  assert.equal(r.dev, dev);
  assert.equal(r.operator, OTHER);
  assert.deepEqual(
    r.rows.map((x) => x.symbol),
    ["AAA", "BBB"],
  );
  assert.match(r.suggestion, /^0x2222.*:0.025-0.18:fresh:play$/);
});

// ---------- whole team ----------
test("offline demo: buys the clean tokens, rejects honeypot and high tax, exits by the rules", async () => {
  const lines = [];
  const { store } = await runDemo({ log: (l) => lines.push(l) });
  assert.equal(store.state.positions.length, 2);
  assert.ok(lines.some((l) => /rejected .* honeypot/.test(l)));
  assert.ok(lines.some((l) => /sell tax 25/.test(l)));
  assert.ok(lines.some((l) => /take profit/.test(l)));
  assert.ok(lines.some((l) => /stop loss/.test(l)));
  assert.ok(store.state.positions.every((p) => p.mode === "DRY-RUN"));
});
