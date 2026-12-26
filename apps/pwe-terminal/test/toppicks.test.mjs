import test from "node:test";
import assert from "node:assert/strict";
import * as tp from "../js/toppicks.js";

const coin = (sym, h1, m5, extra = {}) => ({
  pool: sym,
  token: { symbol: sym, name: sym, address: sym },
  liquidity: 20_000,
  change: { h24: h1 * 2, h6: h1, h1, m5 },
  ...extra,
});

test("categories from the name", () => {
  assert.equal(tp.category(coin("SAPUP", 1, 1)).key, "dogs");
  assert.equal(tp.category(coin("COKITTY", 1, 1)).key, "cats");
  assert.equal(tp.category(coin("ZEWHALE", 1, 1)).key, "sea");
  assert.equal(tp.category(coin("XYZ", 1, 1)).key, "other");
});

test("rank: safety drops coins, uptrend with a red pullback ranks high", () => {
  const pools = [
    coin("APUP", 40, -3),
    coin("BPUP", 10, 2),
    coin("CKITTY", -30, -5),
    coin("DKITTY", -10, 1),
    coin("THIN", 50, 5, { liquidity: 100 }),
    coin("JUNK", 80, 10),
  ];
  const r = tp.rank(pools, {
    verdictOf: (p) => (p.token.symbol === "JUNK" ? "gibberish" : null),
  });
  const syms = r.list.map((x) => x.p.token.symbol);
  assert.ok(!syms.includes("THIN") && !syms.includes("JUNK"));
  assert.equal(syms[0], "APUP");
  assert.equal(r.list[0].code, "GR");
  // RG (1h down, 5m up) is the short trend and ranks last; CKITTY is RR,
  // which follows no trend (Eugenius: only GR and RG count).
  assert.equal(syms.at(-1), "DKITTY");
  assert.equal(r.list.at(-1).code, "RG");
  const ck = r.cats.map((c) => c.key);
  assert.ok(ck.indexOf("dogs") < ck.indexOf("cats"));
});

test("weakest: sellers in charge in a red category", () => {
  const sells = { m5: { buys: 3, sells: 12 } };
  const pools = [
    coin("APUP", 40, 3),
    coin("BPUP", 30, 2),
    coin("CKITTY", -30, 2, { txns: sells }),
    coin("DKITTY", -10, 1, { txns: { m5: { buys: 12, sells: 3 } } }),
    coin("EKITTY", -12, 1, { txns: sells }),
    coin("FKITTY", -20, -3, { txns: sells }), // RR: not the short trend
  ];
  const r = tp.rank(pools);
  const w = tp.weakest(r.list).map((x) => x.p.token.symbol);
  assert.deepEqual(w, ["CKITTY", "EKITTY"]);
  assert.match(tp.weakest(r.list)[0].why[0], /sellers 80%/);
});
