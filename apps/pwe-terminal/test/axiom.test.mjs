import test from "node:test";
import assert from "node:assert/strict";
import { axiomUrl } from "../js/axiom.js";

const POOL = "8sLbNZoA1cfnvMJLPfp98ZLAnFSYCFApfJKMbiXNLwxj";
const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

test("opens the pair page when the pool is known", () => {
  assert.equal(
    axiomUrl({ chain: "solana", pool: POOL, token: MINT }),
    `https://axiom.trade/meme/${POOL}?chain=sol`,
  );
});

test("falls back to the coin page without a pool", () => {
  assert.equal(
    axiomUrl({ chain: "solana", token: MINT }),
    `https://axiom.trade/t/${MINT}?chain=sol`,
  );
});

test("no link on Base, for simulated coins or for bad addresses", () => {
  assert.equal(axiomUrl({ chain: "base", pool: POOL }), null);
  assert.equal(axiomUrl({ chain: "solana", pool: POOL, sim: true }), null);
  assert.equal(
    axiomUrl({ chain: "solana", pool: '"><img src=x>', token: "0xabc" }),
    null,
  );
});
