import { test } from "node:test";
import assert from "node:assert/strict";
import { getAddress } from "viem";
import { isLive, loadConfig } from "../src/config.mjs";
import { Bus } from "../src/lib/bus.mjs";
import { Store } from "../src/lib/store.mjs";
import {
  Gmgn,
  GMGN_NATIVE,
  conditionOrdersFor,
  gmgnSlippage,
  parseEnv,
  readGmgnCredentials,
} from "../src/lib/gmgn.mjs";
import { TradeExecutor } from "../src/agents/trader.mjs";
import { ExitManager } from "../src/agents/exits.mjs";
import { describe } from "../src/agents/herald.mjs";

const TOKEN = getAddress("0x1111111111111111111111111111111111111111");
const WALLET = getAddress("0x9999999999999999999999999999999999999999");
const cfg = (over = {}) => ({
  ...loadConfig({}),
  dataDir: "",
  executor: "gmgn",
  gmgnWallet: WALLET,
  ...over,
});
const liveCfg = (over = {}) => cfg({ dryRun: false, riskAck: true, ...over });

test("GMGN exits mirror the app's exit settings", () => {
  const o = conditionOrdersFor(
    cfg({
      takeProfitPct: 150,
      stopLossPct: 40,
      drawdownArmPct: 100,
      drawdownPct: 25,
    }),
  );
  assert.deepEqual(o, [
    {
      order_type: "profit_stop",
      side: "sell",
      price_scale: "150",
      sell_ratio: "100",
    },
    {
      order_type: "loss_stop",
      side: "sell",
      price_scale: "40",
      sell_ratio: "100",
    },
    {
      order_type: "profit_stop_trace",
      side: "sell",
      price_scale: "100",
      drawdown_rate: "25",
      sell_ratio: "100",
    },
  ]);
  assert.equal(conditionOrdersFor(cfg({ drawdownArmPct: 0 })).length, 2);
});

test("slippage converts from basis points to GMGN's whole percent", () => {
  assert.equal(gmgnSlippage(1500), 15);
  assert.equal(gmgnSlippage(5), 1);
  assert.equal(gmgnSlippage(99999), 100);
});

test("reads GMGN keys from its own .env, including a quoted multi-line PEM", () => {
  const p = parseEnv(
    'GMGN_API_KEY=abc\nOTHER=x\nGMGN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nAAA\n-----END PRIVATE KEY-----"\n',
  );
  assert.equal(p.GMGN_API_KEY, "abc");
  assert.match(
    p.GMGN_PRIVATE_KEY,
    /^-----BEGIN PRIVATE KEY-----\nAAA\n-----END/,
  );
  assert.equal(p.OTHER, undefined);
  const c = readGmgnCredentials(
    { GMGN_API_KEY: "k", GMGN_PRIVATE_KEY: "a\\nb" },
    "/nonexistent",
  );
  assert.equal(c.privateKeyPem, "a\nb");
});

test("live GMGN mode needs DRY_RUN=false, the risk acknowledgement and GMGN_WALLET (no PRIVATE_KEY)", () => {
  assert.equal(isLive(cfg()), false);
  assert.equal(isLive(liveCfg()), true);
  assert.equal(isLive(liveCfg({ gmgnWallet: "" })), false);
  assert.equal(isLive(liveCfg({ riskAck: false })), false);
});

test("Gmgn.swap sends GMGN's fields and waits for confirmed", async () => {
  const calls = [];
  const client = {
    swap: async (body) => (
      calls.push(["swap", body]),
      { order_id: "o1", status: "pending" }
    ),
    queryOrder: async (id, chain) => (
      calls.push(["get", id, chain]),
      {
        order_id: id,
        status: "confirmed",
        hash: "0xh",
        strategy_order_id: "s1",
        report: { output_amount: "5000" },
      }
    ),
  };
  const g = new Gmgn({
    client,
    creds: { apiKey: "k", privateKeyPem: "p" },
    sleepFn: async () => {},
  });
  const r = await g.swap({
    from: WALLET,
    inputToken: GMGN_NATIVE,
    outputToken: TOKEN,
    amount: 10n,
    slippageBps: 1500,
    conditionOrders: [{ order_type: "loss_stop" }],
  });
  assert.deepEqual(calls[0][1], {
    chain: "base",
    from_address: WALLET.toLowerCase(),
    input_token: GMGN_NATIVE,
    output_token: TOKEN,
    slippage: 15,
    input_amount: "10",
    condition_orders: [{ order_type: "loss_stop" }],
    sell_ratio_type: "hold_amount",
  });
  assert.deepEqual(calls[1], ["get", "o1", "base"]);
  assert.equal(r.outputAmount, 5000n);
  assert.equal(r.strategyOrderId, "s1");
});

test("Gmgn.swap sells a percentage and reports a failed order", async () => {
  let body;
  const client = {
    swap: async (b) => (
      (body = b),
      { order_id: "o2", status: "failed", error_status: "insufficient balance" }
    ),
  };
  const g = new Gmgn({
    client,
    creds: { apiKey: "k", privateKeyPem: "p" },
    sleepFn: async () => {},
  });
  await assert.rejects(
    g.swap({
      from: WALLET,
      inputToken: TOKEN,
      outputToken: GMGN_NATIVE,
      percent: 100,
      slippageBps: 1500,
    }),
    /failed: insufficient balance/,
  );
  assert.equal(body.input_amount, "0");
  assert.equal(body.input_amount_bps, "10000");
});

function fakeGmgn({ canTrade = true } = {}) {
  const swaps = [];
  return {
    swaps,
    hasApiKey: canTrade,
    canTrade,
    quote: async ({ amount }) => ({ amountOut: amount * 1000n, via: "GMGN" }),
    swap: async (p) => (
      swaps.push(p),
      {
        orderId: "o",
        hash: "0xabc",
        strategyOrderId: "s",
        outputAmount: p.amount ? p.amount * 900n : undefined,
      }
    ),
  };
}
const launch = { source: "univ4", token: TOKEN, pool: "0x" + "ab".repeat(32) };

function setup(c, gmgn, balance = 1n) {
  const bus = new Bus();
  const events = [];
  bus.on("*", (m) => events.push(m));
  const store = new Store("");
  const client = {
    getBalance: async () => 10n ** 18n,
    readContract: async () => balance,
  };
  const trader = new TradeExecutor({
    bus,
    cfg: c,
    client,
    store,
    gmgn,
    deps: {
      kyberQuote: async ({ amountIn }) => ({
        amountOut: amountIn / 1000n,
        via: "test",
      }),
    },
  });
  return { bus, events, store, trader, client };
}

test("practice mode with GMGN never places an order but shows the GMGN exits it would set", async () => {
  const g = fakeGmgn();
  const { trader, events } = setup(cfg(), g);
  const p = await trader.buy(launch);
  assert.equal(p.mode, "DRY-RUN");
  assert.equal(p.via, "GMGN");
  assert.equal(p.exitsBy, "local");
  assert.equal(g.swaps.length, 0);
  assert.match(
    describe(events.find((e) => e.type === "bought")),
    /GMGN orders \(practice\): TP \+150%, SL -40%, trail 25% after \+100%/,
  );
});

test("live GMGN buy attaches GMGN's TP / SL / trailing orders", async () => {
  const g = fakeGmgn();
  const { trader } = setup(liveCfg(), g);
  const p = await trader.buy(launch);
  assert.equal(p.mode, "LIVE");
  assert.equal(p.exitsBy, "gmgn");
  assert.equal(g.swaps.length, 1);
  assert.equal(g.swaps[0].from, WALLET);
  assert.equal(g.swaps[0].conditionOrders.length, 3);
  assert.equal(p.tokens, (BigInt(3e15) * 900n).toString());
});

test("without GMGN keys, live GMGN mode falls back to practice", async () => {
  const g = fakeGmgn({ canTrade: false });
  const { trader, events } = setup(liveCfg(), g);
  assert.equal(trader.live, false);
  assert.ok(events.some((e) => /staying in practice mode/.test(e.text ?? "")));
  await trader.buy(launch);
  assert.equal(g.swaps.length, 0);
});

test("exit manager: GMGN's order sold it -> recorded; time limit -> sells 100% through GMGN", async () => {
  const g = fakeGmgn();
  const a = setup(liveCfg(), g, 0n);
  const p = await a.trader.buy(launch);
  const exitsA = new ExitManager({
    bus: a.bus,
    cfg: a.trader.cfg,
    store: a.store,
    trader: a.trader,
  });
  await exitsA.tick(p.openedAt + 5);
  assert.equal(p.status, "closed");
  assert.match(p.exitReason, /closed by GMGN/);

  const g2 = fakeGmgn();
  const b = setup(liveCfg({ maxHoldSec: 60 }), g2, 5n);
  const p2 = await b.trader.buy(launch);
  const exitsB = new ExitManager({
    bus: b.bus,
    cfg: b.trader.cfg,
    store: b.store,
    trader: b.trader,
  });
  await exitsB.tick(p2.openedAt + 5); // nothing yet: GMGN owns TP/SL even if the price moved
  assert.equal(p2.status, "open");
  await exitsB.tick(p2.openedAt + 61);
  assert.equal(p2.status, "closed");
  assert.match(p2.exitReason, /time limit/);
  assert.equal(g2.swaps.at(-1).percent, 100);
  assert.equal(g2.swaps.at(-1).outputToken, GMGN_NATIVE);
});
