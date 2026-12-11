import { test } from "node:test";
import assert from "node:assert/strict";
import { fastRead, padOf, LaunchRadar } from "../src/engine/launchRadar.mjs";

const good = {
  id: "g", symbol: "GOOD", createdAt: 0, stage: "new", curvePct: 30,
  dev: { history: { launches: 10, migrated: 4, rugged: 0 } },
  bundlePct: 4, devPct: 2, top10Pct: 20, sameFunderPct: 3, priorDeploys: 0,
  smartBuys: [{ wallet: "a" }, { wallet: "b" }], buys5m: 60, sells5m: 20,
  socials: { x: true }, history: [{ t: 0, price: 1 }], priceUsd: 1.2,
};

test("padOf maps launchpads and DexScreener dex ids", () => {
  assert.equal(padOf("pumpfun"), "pump.fun");
  assert.equal(padOf("pumpswap"), "pump.fun");
  assert.equal(padOf("launchlab"), "LaunchLab");
  assert.equal(padOf("bonk"), "Bonk");
  assert.equal(padOf("meteora"), "Meteora");
  assert.equal(padOf(""), "other");
});

test("a clean, fast launch grades A; a rugging dev is RED whatever the score", () => {
  assert.equal(fastRead(good, 60).grade, "A");
  const bad = { ...good, dev: { history: { launches: 10, migrated: 4, rugged: 5 } } };
  const r = fastRead(bad, 60);
  assert.equal(r.grade, "RED");
  assert.match(r.red[0], /rugged/);
  assert.equal(fastRead({ ...good, bundlePct: 40 }, 60).grade, "RED");
});

test("the radar rings the sign once for an A grade inside 3 minutes", () => {
  const rad = new LaunchRadar();
  const toks = new Map([["g", good]]);
  assert.equal(rad.observe(toks, 5).length, 0); // too young (under 10 s)
  assert.equal(rad.observe(toks, 60).length, 1);
  assert.equal(rad.observe(toks, 61).length, 0); // only once
  const v = rad.view(61);
  assert.equal(v.sign.symbol, "GOOD");
  assert.equal(v.launches[0].grade, "A");
  rad.hear({ mint: "m1", symbol: "LIVE", pool: "bonk", devBuySol: 1 }, 62);
  assert.equal(rad.view(62).launches[0].pad, "Bonk");
});
