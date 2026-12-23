import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/app.js";
import { askWhop, checkLicense, looksLikeKey } from "../src/license.js";
import {
  LIST_MS,
  MAX_CALLS,
  newState,
  publicList,
  step,
} from "../src/collect.js";
import { toPool, toTrades } from "../src/market.js";

const KEY = "PWE-TEST-1111-2222"; // made up
const DEV = (n) => `device-000000000${n}`;
const PRODUCT = "prod_test";
const T0 = Date.parse("2026-12-23T00:00:00Z");
const memStore = () => {
  const m = new Map();
  return { m, get: async (k) => m.get(k), set: async (k, v) => m.set(k, v) };
};
const whop =
  (over = {}, status = 200) =>
  async (url, init) => {
    whop.last = { url, auth: init.headers.Authorization };
    return Response.json(
      { license_key: KEY, product_id: PRODUCT, status: "active", ...over },
      { status },
    );
  };
const askWith = (f) => (key) =>
  askWhop(key, { apiKey: "secret", product: PRODUCT }, f);

test("Whop: only a paid key of this product opens the list", async () => {
  assert.deepEqual(await askWith(whop())(KEY), { ok: true, why: "" });
  assert.match(whop.last.url, /memberships\/PWE-TEST-1111-2222$/);
  for (const [over, why] of [
    [{ status: "canceled" }, "ended"],
    [{ status: "expired" }, "ended"],
    [{ status: "past_due" }, "past_due"],
    [{ product_id: "prod_other" }, "unknown"],
    [{ license_key: "PWE-OTHER-KEY" }, "unknown"],
  ])
    assert.deepEqual(await askWith(whop(over))(KEY), { ok: false, why });
  assert.equal((await askWith(whop({}, 404))(KEY)).why, "unknown");
  await assert.rejects(askWith(whop({}, 500))(KEY));
});

test("membership ids and odd text never reach Whop", () => {
  for (const k of [
    "",
    "short",
    "mem_abc12345",
    "../../payments/1",
    "a b c d e f",
  ])
    assert.equal(looksLikeKey(k), false, k);
  assert.equal(looksLikeKey(KEY), true);
});

test("devices: two at a time, an unused one frees its place", async () => {
  const store = memStore();
  const go = (device, now = T0) =>
    checkLicense(
      { key: KEY, device },
      { store, ask: askWith(whop()), maxDevices: 2, now },
    );
  assert.equal((await go(DEV(1))).ok, true);
  assert.equal((await go(DEV(2))).ok, true);
  assert.equal((await go(DEV(3))).why, "devices");
  assert.equal((await go(DEV(1))).ok, true);
  assert.equal((await go(DEV(3), T0 + 8 * 86_400_000)).ok, true);
  assert.ok(![...store.m.keys()].join().includes(KEY), "key kept as a hash");
});

test("a cancelled key stops, a Whop outage doesn't lock payers out", async () => {
  const store = memStore();
  let f = whop();
  const go = (now) =>
    checkLicense(
      { key: KEY, device: DEV(1) },
      { store, ask: (k) => askWith(f)(k), now },
    );
  assert.equal((await go(T0)).ok, true);
  f = whop({}, 500);
  assert.equal((await go(T0 + 3_600_000)).ok, true);
  assert.equal((await go(T0 + 25 * 3_600_000)).why, "busy");
  f = whop({ status: "canceled" });
  assert.equal((await go(T0 + 26 * 3_600_000)).why, "ended");
});

const market = (calls = []) => ({
  pools: async () => {
    calls.push("pools");
    return ["A", "B", "C", "PWE"].map((n) => ({
      pool: `pool${n}`,
      token: { address: `${n}pump`, symbol: n },
      liquidity: 50_000,
      volume: { h24: 1e6 },
      txns: { h24: { buyers: 5_000 } },
    }));
  },
  trades: async (pool, token) => {
    calls.push(token);
    const t = (id, wallet, kind, usd, min) => ({
      id: `${pool}${id}`,
      wallet,
      kind,
      usd,
      amount: "100",
      time: new Date(T0 + min * 60_000).toISOString(),
    });
    return ["good", "mine"].flatMap((w) => [
      t(`${w}s`, w, "sell", 1500, 30),
      t(`${w}b`, w, "buy", 1000, 0),
    ]);
  },
});
const opts = { excludeTokens: "PWEpump", excludeWallets: "mine" };
async function filled() {
  const s = newState();
  const calls = [];
  for (let i = 0; i < 4; i++)
    await step(s, market(calls), { ...opts, now: T0 + 3.6e6 + i * 35_000 });
  return { s, calls };
}

test("collector: reads coins in turn, skips PWE coins and own wallets", async () => {
  const { s, calls } = await filled();
  assert.deepEqual(calls, ["pools", "Apump", "Bpump", "Cpump"]);
  assert.deepEqual(
    publicList(s, opts).map((r) => [r.wallet, r.state, r.pnl]),
    [["good", "ranked", 1500]],
  );
  assert.ok(s.feed.length > 0 && s.feed.every((t) => t.wallet === "good"));
  await step(s, market(calls), { ...opts, now: T0 + 3.6e6 + LIST_MS + 1 });
  assert.equal(calls.at(-1), "pools");
  assert.equal(s.calls.n, 3 + 3 + 3);
});

test("collector: stops at the month's call limit and survives an outage", async () => {
  const s = newState();
  await step(
    s,
    {
      pools: async () => {
        throw new Error("CoinGecko error 429");
      },
    },
    { now: T0 },
  );
  assert.match(s.problem, /429/);
  s.calls.n = MAX_CALLS;
  const calls = [];
  await step(s, market(calls), { now: T0 });
  assert.deepEqual(calls, []);
  await step(s, market(calls), { now: Date.parse("2027-01-01T00:00:01Z") });
  assert.deepEqual(calls, ["pools"]);
});

test("a month of steps stays under the plan's 100,000 calls", () => {
  const month = 31 * 86_400_000;
  const calls = month / 35_000 + (month / LIST_MS) * 2;
  assert.ok(calls < MAX_CALLS, String(calls));
});

test("market shapes: the coin's own side decides buy or sell", () => {
  const p = toPool(
    {
      attributes: {
        address: "pool1",
        name: "AAA / SOL",
        reserve_in_usd: "1000.5",
        volume_usd: { h24: "20" },
        transactions: { h24: { buyers: 7 } },
      },
      relationships: { base_token: { data: { id: "solana_Apump" } } },
    },
    [],
  );
  assert.deepEqual(p.token, { address: "Apump", symbol: "AAA" });
  assert.equal(p.liquidity, 1000.5);
  const row = (from, to) => ({
    id: from,
    attributes: {
      from_token_address: from,
      to_token_address: to,
      from_token_amount: "1",
      to_token_amount: "2",
      volume_in_usd: "300",
      tx_from_address: "W",
      block_timestamp: "2026-12-23T00:00:00Z",
    },
  });
  const [buy, sell] = toTrades(
    { data: [row("SOL", "Apump"), row("Apump", "SOL")] },
    "Apump",
  );
  assert.deepEqual(
    [buy.kind, buy.amount, sell.kind, sell.amount],
    ["buy", "2", "sell", "1"],
  );
});

test("the list needs a key, and guessing is slowed down", async () => {
  const { s } = await filled();
  const ctx = {
    env: { ALLOWED_ORIGINS: "https://pwe.example", EXCLUDE_WALLETS: "mine" },
    state: s,
    fails: new Map(),
    licenses: memStore(),
    ask: async (k) =>
      k === KEY ? askWith(whop())(k) : { ok: false, why: "unknown" },
    now: T0,
  };
  const get = (path, key, origin = "https://pwe.example") =>
    handle(
      new Request(`https://x${path}`, {
        headers: {
          Origin: origin,
          "X-PWE-Device": DEV(1),
          ...(key ? { Authorization: `Bearer ${key}` } : {}),
        },
      }),
      ctx,
    );
  let r = await get("/v1/wallets", KEY);
  assert.equal(r.status, 200);
  assert.equal(
    r.headers.get("Access-Control-Allow-Origin"),
    "https://pwe.example",
  );
  const body = await r.json();
  assert.deepEqual(
    body.list.map((x) => x.wallet),
    ["good"],
  );
  r = await get("/v1/wallets", KEY, "https://evil.example");
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
  r = await get("/v1/wallets");
  assert.equal(r.status, 403);
  assert.equal((await r.json()).list, undefined);
  const health = await (await get("/health")).json();
  assert.equal(health.list, undefined);
  for (let i = 0; i < 20; i++)
    await get("/v1/wallets", `PWE-GUESS-${1000 + i}`);
  assert.equal((await get("/v1/wallets", KEY)).status, 429);
});
