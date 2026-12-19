import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveTyped } from "../js/hotkeys.js";

const tfs = [
  "1s",
  "2s",
  "3s",
  "5s",
  "15s",
  "30s",
  "1m",
  "5m",
  "15m",
  "30m",
  "1h",
  "4h",
  "1d",
];
const coins = [
  { pool: "a", symbol: "NETACO", name: "Neon Taco", liquidity: 20_000 },
  { pool: "b", symbol: "NEKITTY", name: "Neon Kitty", liquidity: 50_000 },
  { pool: "c", symbol: "EU", name: "Euro Coin", liquidity: 1_000 },
  { pool: "d", symbol: "EUROPA", name: "Europa", liquidity: 90_000 },
];

test("timeframes", () => {
  assert.deepEqual(resolveTyped("1m", { tfs }), { kind: "tf", tf: "1m" });
  assert.deepEqual(resolveTyped("2S", { tfs }), { kind: "tf", tf: "2s" });
  assert.equal(resolveTyped("7m", { tfs }).kind, "none");
  assert.equal(resolveTyped("15", { tfs }).kind, "partial");
});

test("coins by first letters: exact symbol first, then most liquidity", () => {
  assert.equal(resolveTyped("ne", { coins }).pool, "b");
  assert.equal(resolveTyped("neta", { coins }).pool, "a");
  assert.equal(resolveTyped("eu", { coins }).pool, "c");
  assert.equal(resolveTyped("zz", { coins }).kind, "none");
  assert.equal(resolveTyped("f", { coins }).kind, "full");
});
