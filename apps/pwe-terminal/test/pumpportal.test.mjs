import test from "node:test";
import assert from "node:assert/strict";
import { parsePump, toTerminalTrade } from "../js/pumpportal.js";

test("parsePump reads a new pump.fun launch", () => {
  const p = parsePump(
    {
      txType: "create",
      mint: "Mint111",
      symbol: "FROG",
      name: "Frog",
      traderPublicKey: "Dev111",
      solAmount: 1.5,
      initialBuy: 5e7,
      marketCapSol: 30,
      signature: "sig1",
    },
    200,
    1000,
  );
  assert.equal(p.kind, "new");
  assert.equal(p.symbol, "FROG");
  assert.equal(p.devBuySol, 1.5);
  assert.equal(p.mcUsd, 6000);
  assert.equal(p.trader, "Dev111");
});

test("parsePump reads a trade and prices it in USD", () => {
  const t = parsePump(
    {
      txType: "sell",
      mint: "Mint111",
      solAmount: 0.5,
      tokenAmount: 1000,
      traderPublicKey: "W1",
      marketCapSol: 40,
      signature: "sig2",
    },
    200,
    5000,
  );
  assert.equal(t.kind, "trade");
  assert.equal(t.side, "sell");
  assert.equal(t.usd, 100);
  assert.equal(t.priceUsd, 0.1);
  const tt = toTerminalTrade(t);
  assert.equal(tt.kind, "sell");
  assert.equal(tt.id, "pp-sig2");
  assert.equal(tt.time, new Date(5000).toISOString());
});

test("parsePump ignores other messages", () => {
  assert.equal(parsePump({ message: "Successfully subscribed" }), null);
  assert.equal(parsePump(null), null);
  assert.equal(parsePump({ mint: "x", txType: "other" }), null);
});
