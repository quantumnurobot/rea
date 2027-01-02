// The GeckoTerminal line: requests for a coin that is no longer on screen
// leave it unsent, so the next coin's trades don't wait behind them.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as api from "../js/api.js";

test("requests only the open coin needs leave the line when it closes", async () => {
  const sent = [];
  globalThis.fetch = async (url) => {
    sent.push(url.split("/pools/")[1].split(/[/?]/)[0]);
    return { status: 200, ok: true, json: async () => ({ data: [] }) };
  };
  let open = "OLD";
  const keep = (pool) => () => open === pool;
  const ask = (pool) =>
    api.trades(pool, "T", { keep: keep(pool) }).then(
      () => "sent",
      (e) => e.status,
    );

  await ask("OLD"); // the first call goes out at once; the rest wait
  const old = ask("OLD");
  const chart = api
    .ohlcv("OLD", "1m", "base", api.PRIO.chart, keep("OLD"))
    .catch((e) => e.status);
  // The same request without `keep` (a coin you hold) stays in line.
  const held1 = api.trades("HELD", "T", { keep: keep("HELD") });
  const held2 = api.trades("HELD", "T");
  assert.equal(api.apiQueueStats().waiting, 3);
  open = "NEW";
  assert.equal(api.apiQueueStats().waiting, 1, "only HELD is left");
  const fresh = ask("NEW");
  assert.equal(await old, 0);
  assert.equal(await chart, 0);
  assert.equal(await fresh, "sent");
  await Promise.all([held1, held2]);
  assert.deepEqual(sent, ["OLD", "HELD", "NEW"]);
});

test("one refusal pauses the line for seconds, and the chart goes first", async () => {
  let refuse = true;
  const sent = [];
  globalThis.fetch = async (url) => {
    if (refuse) {
      refuse = false;
      throw new TypeError("Failed to fetch"); // a 429 without a CORS header
    }
    sent.push(url.includes("ohlcv") ? "chart" : "list");
    return { status: 200, ok: true, json: async () => ({ data: [] }) };
  };
  const list = api.newPools();
  await new Promise((r) => setTimeout(r, 2_500));
  const { coolMs } = api.apiQueueStats();
  assert.ok(coolMs > 0 && coolMs <= api.COOL_MS[0], `cooling ${coolMs} ms`);
  const chart = api.ohlcv("P", "1m", "base", api.PRIO.chart);
  await Promise.all([chart, list]);
  assert.deepEqual(sent, ["chart", "list"]);
});
