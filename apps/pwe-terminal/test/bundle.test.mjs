// 🔗 AutoBundle: originality, entry rules, ranking and which coin to follow.
import test from "node:test";
import assert from "node:assert/strict";
import * as b from "../js/bundlecore.js";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const H = 3_600_000;
const coin = (o = {}) => ({
  chain: "solana",
  mint: "M1",
  pool: "P1",
  symbol: "ZOGE",
  name: "Zoge",
  price: 0.01,
  mcap: 1e6,
  liq: 100_000,
  createdAt: NOW - 48 * H,
  change: { m5: 6, h1: 12, h24: 40 },
  txns: { m5: { buys: 70, sells: 30 }, h1: { buys: 70, sells: 30 } },
  links: { x: "zoge", site: "zoge.com" },
  ...o,
});
const J = (c, found = []) => b.judge(c, found, { now: NOW });

test("names: accents, look-alike characters and punctuation don't hide a copy", () => {
  assert.equal(b.norm("P3P€"), b.norm("pep"));
  assert.equal(b.norm("$B0NK"), "bonk");
  assert.equal(b.norm("Zögé"), "zoge");
  assert.equal(b.norm("420"), "420");
  assert.equal(b.norm("🐸"), "");
});

test("first of its name with its own pages is original", () => {
  const v = J(coin(), [
    coin(),
    coin({ mint: "M2", createdAt: NOW - H, liq: 5e5, links: {} }),
  ]);
  assert.equal(v.status, "original");
  assert.equal(v.score, 100);
});

test("a live older coin with the name makes it a copy, on any chain", () => {
  for (const chain of ["solana", "ethereum"]) {
    const v = J(coin(), [
      coin({
        chain,
        mint: "OLD",
        createdAt: NOW - 900 * H,
        liq: 60_000,
        links: {},
      }),
    ]);
    assert.equal(v.status, "copy");
    assert.match(v.reasons.at(-1).text, /used this name first/);
  }
});

test("a dead older namesake costs points but isn't a copy", () => {
  const v = J(coin(), [
    coin({ mint: "OLD", createdAt: NOW - 900 * H, liq: 20, links: {} }),
  ]);
  assert.equal(v.status, "original");
  assert.equal(v.score, 85);
});

test("the same team on another chain is not a rival", () => {
  assert.equal(
    J(coin(), [coin({ chain: "base", createdAt: NOW - 900 * H })]).status,
    "original",
  );
});

test("reusing an older coin's links is a copy even under a new name", () => {
  const v = J(coin(), [
    coin({ mint: "OLD", symbol: "ABC", name: "Abc", createdAt: NOW - 90 * H }),
  ]);
  assert.match(v.reasons.at(-1).text, /same links/);
});

test("borrowed names, remakes, big coins and companies are out", () => {
  const no = (o) => assert.equal(J(coin(o)).status, "copy", JSON.stringify(o));
  no({ symbol: "BABYDOGE", name: "Baby Doge" });
  no({ symbol: "PEPE2", name: "Pepe 2.0" });
  no({ symbol: "SOLC", name: "Solana Classic" });
  no({ symbol: "WETH", name: "Wrapped Ether" });
  no({ symbol: "OPENAI", name: "OpenAI PreStocks" });
  // Words that only contain a short famous name are fine.
  assert.equal(b.borrowed(coin({ symbol: "SMOG", name: "Smog" })), "");
});

test("no answer, unknown age or a brand-new coin is unproven, never original", () => {
  assert.equal(J(coin(), null).status, "unproven");
  assert.equal(J(coin({ createdAt: null })).status, "unproven");
  assert.equal(J(coin({ createdAt: NOW - 5 * 60_000 })).status, "unproven");
  assert.equal(
    J(coin(), [
      coin({ mint: "M9", createdAt: NOW - H, mcap: 5e7, liq: 5e6, links: {} }),
    ]).status,
    "unproven",
  );
});

test("a link to one post or a launchpad page is not the coin's own page", () => {
  assert.deepEqual(
    b.ownLinks({
      websites: [
        { url: "https://pump.fun/coin/x" },
        { url: "https://www.zoge.com/" },
      ],
      socials: [
        { url: "https://x.com/someone/status/12" },
        { url: "https://x.com/i/communities/3" },
      ],
    }),
    { x: "", site: "zoge.com" },
  );
});

test("entry rules: liquidity, move, buyers and the longer trend", () => {
  const ok = (o, cfg = {}) => b.moving(coin(o), { ...b.BUNDLE, ...cfg });
  assert.ok(ok({}).ok);
  assert.ok(!ok({ liq: 9_000 }).ok);
  assert.ok(!ok({ change: { m5: 1, h1: 9 } }).ok);
  assert.ok(!ok({ change: { m5: 9, h1: -1 } }).ok);
  assert.ok(!ok({ txns: { m5: { buys: 40, sells: 60 } } }).ok);
  assert.ok(!ok({ change: { m5: null, h1: 9 } }).ok);
});

const finder = (coins, search, opt = {}) =>
  b.createFinder(
    {
      trending: async () => coins.map((c) => c.mint),
      coins: async () => coins,
      search,
    },
    { now: () => NOW, ...opt },
  );

test("the finder puts the strongest original first and never passes a copy", async () => {
  const best = coin({
    mint: "A",
    symbol: "AAA",
    name: "Aaa",
    links: { x: "aaa", site: "" },
  });
  const copy = coin({
    mint: "B",
    symbol: "BBB",
    name: "Bbb",
    change: { m5: 80, h1: 90 },
    links: {},
  });
  const f = finder([copy, best], async (q) =>
    /b/i.test(q)
      ? [
          coin({
            mint: "OLD",
            symbol: "BBB",
            name: "Bbb",
            createdAt: NOW - 999 * H,
            links: {},
          }),
        ]
      : [best],
  );
  const r = await f.scan(b.BUNDLE);
  assert.equal(r.rows[0].coin.symbol, "AAA");
  assert.ok(r.rows[0].ok);
  assert.ok(!r.rows[1].ok);
});

test("a failed search blocks the coin and is retried after a minute", async () => {
  let t = NOW,
    calls = 0,
    fail = true;
  const f = finder(
    [coin()],
    async () => {
      calls++;
      if (fail) throw new Error("429");
      return [];
    },
    { now: () => t },
  );
  assert.ok(!(await f.scan(b.BUNDLE)).rows[0].ok);
  fail = false;
  t += 61_000;
  assert.ok((await f.scan(b.BUNDLE)).rows[0].ok);
  const n = calls;
  await f.scan(b.BUNDLE);
  assert.equal(calls, n, "kept for 10 minutes");
});

const row = (mint, score, o = {}) => ({
  coin: coin({ mint, symbol: mint }),
  move: { ok: true, change: 5, why: "+5%" },
  orig: { status: "original", score: 90 },
  ok: true,
  score,
  ...o,
});

test("follow: picks the best, holds it through a trade, then moves on", () => {
  let r = b.follow(
    b.newLead(),
    [row("A", 70), row("B", 60)],
    null,
    b.BUNDLE,
    NOW,
  );
  assert.equal(r.event, "pick");
  assert.equal(r.lead.pick.mint, "A");
  // Held: nothing moves it, not even a far better coin or a long wait.
  r = b.follow(
    r.lead,
    [row("C", 99)],
    { mint: "A", holding: true },
    b.BUNDLE,
    NOW + 2 * H,
  );
  assert.equal(r.lead.pick.mint, "A");
  r = b.follow(
    r.lead,
    [row("A", 99), row("B", 60)],
    { mint: "A", holding: false, closedAt: NOW + 2 * H },
    b.BUNDLE,
    NOW + 2 * H,
  );
  assert.equal(r.lead.pick.mint, "B", "A rests after its trade");
});

test("follow: gives up on time, switches only for a clear lead", () => {
  const a = b.follow(b.newLead(), [row("A", 70)], null, b.BUNDLE, NOW).lead;
  assert.equal(
    b.follow(a, [row("A", 70), row("B", 75)], null, b.BUNDLE, NOW + 1000).lead
      .pick.mint,
    "A",
  );
  assert.equal(
    b.follow(a, [row("B", 90), row("A", 70)], null, b.BUNDLE, NOW + 1000).lead
      .pick.mint,
    "B",
  );
  const late = b.follow(a, [row("A", 70)], null, b.BUNDLE, NOW + 13 * 60_000);
  assert.equal(late.event, "drop");
  assert.equal(late.lead.pick, null);
});

test("follow: a coin found to be a copy is dropped", () => {
  const a = b.follow(b.newLead(), [row("A", 70)], null, b.BUNDLE, NOW).lead;
  const r = b.follow(
    a,
    [row("A", 70, { ok: false, orig: { status: "copy", score: 0 } })],
    null,
    b.BUNDLE,
    NOW + 1000,
  );
  assert.equal(r.lead.pick, null);
});
