import test from "node:test";
import assert from "node:assert/strict";
import { crowdCheck, themeOf } from "../js/crowdcheck.js";

const now = Date.parse("2026-12-28T20:00:00Z");
const metas = [
  { slug: "cat", name: "Cat", h1: 0.4 },
  { slug: "dog", name: "Dog", h1: -0.2 },
  { slug: "x402", name: "x402", h1: 1.2 },
];
const pool = (o = {}) => ({
  token: { symbol: "FARTCAT", name: "Fart Cat" },
  txns: { m5: { buys: 40, sells: 20 }, h1: { buys: 120, sells: 90 } },
  createdAt: "2026-12-28T17:00:00Z",
  ...o,
});
const of = (r, key) => r.list.find((q) => q.key === key);

test("a busy funny coin in a rising theme passes, with X unread", () => {
  const r = crowdCheck({ pool: pool(), metas, now, xOff: "no key" });
  assert.deepEqual(
    r.list.map((q) => [q.key, q.state]),
    [
      ["sentiment", "good"],
      ["funny", "good"],
      ["narrative", "good"],
      ["craze", "good"],
      ["x", "unknown"],
    ],
  );
  assert.deepEqual([r.read, r.good, r.ok], [4, 4, true]);
  assert.match(of(r, "x").value, /needs X key/);
});

test("nothing read is never a yes", () => {
  const r = crowdCheck({
    pool: { token: { symbol: "ZORP", name: "Zorp" } },
    now,
  });
  assert.equal(r.read, 0);
  assert.equal(r.ok, false);
  assert.ok(r.list.every((q) => q.state === "unknown"));
});

test("more sellers than buyers stops the buy whatever the rest says", () => {
  const r = crowdCheck({
    pool: pool(),
    metas,
    flow: { buys: 3, sells: 9 },
    now,
  });
  assert.equal(of(r, "sentiment").state, "bad");
  assert.equal(r.ok, false);
  assert.match(r.why, /sellers/);
});

test("a quiet last minute falls back to a longer window", () => {
  const r = crowdCheck({ pool: pool(), flow: { buys: 0, sells: 2 }, now });
  assert.match(of(r, "sentiment").why, /5 min/);
});

test("bot-like posts on X stop the buy, a busy name counts as unread", () => {
  const x = (key) => ({ key, why: ["30 posts in the last hour"] });
  assert.match(
    crowdCheck({ pool: pool(), metas, x: x("spam"), now }).why,
    /bot-like/,
  );
  const r = crowdCheck({ pool: pool(), metas, x: x("name"), now });
  assert.equal(of(r, "x").state, "unknown");
});

test("themes match whole words, and a falling one isn't good", () => {
  const t = (symbol, name, desc = "") =>
    themeOf({ token: { symbol, name } }, desc, metas)?.name ?? null;
  assert.equal(t("CASHCAT", "Cash Cat"), "Cat");
  assert.equal(t("EDU", "Education"), null);
  assert.equal(t("PAY", "Pay", "built on x402 rails"), "x402");
  const r = crowdCheck({
    pool: pool({ token: { symbol: "DOGE2", name: "Doge Two" } }),
    metas,
    now,
  });
  assert.equal(of(r, "narrative").state, "weak");
});

test("paid ads don't count as a craze", () => {
  const p = pool({
    boosts: 50,
    txns: { m5: { buys: 6, sells: 2 }, h1: { buys: 200, sells: 150 } },
  });
  const c = of(crowdCheck({ pool: p, metas, now }), "craze");
  assert.equal(c.state, "weak");
  assert.match(c.why, /not counted/);
});

test("a calm coin has no warning, mostly sellers is one", () => {
  const calm = (buys, sells) =>
    crowdCheck({
      pool: pool({
        token: { symbol: "ZZZ", name: "Zzz" },
        txns: { m5: { buys, sells }, h1: { buys: 200, sells: 150 } },
      }),
      metas,
      now,
    });
  const quiet = calm(5, 5);
  assert.equal(quiet.ok, false);
  assert.equal(quiet.stop, "");
  assert.match(calm(2, 8).stop, /mostly sellers/);
});
