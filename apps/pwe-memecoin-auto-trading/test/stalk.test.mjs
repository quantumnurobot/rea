import { test } from "node:test";
import assert from "node:assert/strict";
import { Desk } from "../src/desk.mjs";
import { SimFeed } from "../src/market/simFeed.mjs";
import { makeToken } from "../src/market/token.mjs";
import { StalkHub, fromPweStalk, pollPweStalk } from "../src/engine/stalk.mjs";
import { startWeb } from "../src/web/server.mjs";

const MINT = "So1anaMintAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

/** A minimal live-style feed holding one coin keyed by its mint, unix-second clock. */
function liveFeed(now = 1_800_000_000) {
  const tok = makeToken({
    id: MINT,
    symbol: "CAT",
    source: "live",
    priceUsd: 0.001,
    mcapUsd: 1_000_000,
    liquidityUsd: 200_000,
    createdAt: now - 3600,
  });
  tok.history.push({ t: now, price: tok.priceUsd });
  const tokens = new Map([[MINT, tok]]);
  return {
    kind: "live",
    tokens,
    now: () => now,
    poll: async () => [],
    tick: () => [],
  };
}

const pweTrade = (over = {}) => ({
  time_ms: 1_800_000_000_000 - 5000,
  wallet: "@alpha",
  label: "alpha",
  category: "kol",
  side: "buy",
  token_symbol: "$CAT",
  token_mint: MINT,
  size_sol: 0,
  amount_usd: 420,
  signature: "e1",
  source: "stalkchain",
  ...over,
});

test("S1. fromPweStalk normalises a PWE Stalk trade (ms -> s, key, category)", () => {
  const x = fromPweStalk(pweTrade());
  assert.equal(x.t, 1_800_000_000 - 5);
  assert.equal(x.key, "e1");
  assert.equal(x.side, "buy");
  assert.equal(x.usd, 420);
  assert.equal(fromPweStalk({ side: "thesis" }), null);
  assert.equal(fromPweStalk(pweTrade({ token_mint: "" })), null);
});

test("S2. Stalk buys on a desk coin become smartBuys that JEV and LT read; duplicates are ignored", () => {
  const d = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  assert.equal(d.stalk.simulated, false);
  const list = [
    fromPweStalk(pweTrade()),
    fromPweStalk(
      pweTrade({
        signature: "e2",
        wallet: "whale-9",
        label: "Whale 9",
        category: "whale",
      }),
    ),
  ];
  assert.equal(d.stalkIngest(list), 2);
  assert.equal(d.stalkIngest(list), 0);
  const tok = d.feed.tokens.get(MINT);
  assert.equal(tok.smartBuys.filter((b) => b.source === "stalk").length, 2);
  const s = d.snapshot();
  assert.equal(s.stalk.trades[0].tokenId, MINT);
  assert.equal(s.stalk.mostBought[0].buyers, 2);
  assert.equal(s.stalk.latestBuy.tokenId, MINT);
  assert.ok(
    d.log.some((l) => l.text.startsWith("Stalk: alpha (KOL) bought CAT")),
  );
  assert.equal(d.chartData(MINT).stalk.length, 2);
});

test("S3. Stalk Copy opens a paper position on the trader's buy and closes it on their sell", () => {
  const d = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  d.stalkFollow({ who: "@alpha", label: "alpha" });
  d.stalkIngest([fromPweStalk(pweTrade())]);
  const pos = d.broker.positions.get(MINT);
  assert.ok(pos, "copied buy opened a position");
  assert.equal(pos.strategy, "Stalk Copy");
  d.stalkIngest([fromPweStalk(pweTrade({ side: "sell", signature: "e3" }))]);
  assert.equal(d.broker.positions.has(MINT), false);
  assert.equal(d.broker.closed.at(-1).strategy, "Stalk Copy");
  assert.throws(() => d.stalkFollow({ who: "private" }));
});

test("S4. Send to LT pins the coin on the LT tab", () => {
  const d = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  d.stalkLt({ tokenId: MINT, why: "buy by alpha" });
  const lt = d.snapshot().lt;
  assert.equal(lt.fromStalk[0].symbol, "CAT");
  assert.equal(lt.fromStalk[0].why, "buy by alpha");
  assert.throws(() => d.stalkLt({ tokenId: "nope" }));
});

test("S5. In the simulator, simulated Stalk traders feed the desk and are labelled sim", () => {
  const d = new Desk({
    feed: new SimFeed({ seed: 9 }),
    config: { auto: { enabled: false } },
  });
  d.simTick(600);
  const s = d.snapshot();
  assert.equal(s.stalk.source.kind, "sim");
  assert.ok(s.stalk.trades.length > 20);
  assert.ok(
    s.stalk.trades.every(
      (x) =>
        x.source === "sim" &&
        (x.who.startsWith("@sim_") || x.who.startsWith("sim-")),
    ),
  );
  const onCoins = [...d.feed.tokens.values()].reduce(
    (a, t) => a + t.smartBuys.filter((b) => b.source === "stalk").length,
    0,
  );
  assert.ok(onCoins > 0);
});

test("S6. A hub that is not simulated never invents trades", () => {
  const h = new StalkHub({ simulated: false });
  const tokens = new Map([["x", makeToken({ id: "x", symbol: "X" })]]);
  for (let i = 0; i < 200; i++) assert.deepEqual(h.simStep(tokens, i), []);
});

test("S7. The web server reads PWE Stalk over HTTP and shows an error when it is down", async () => {
  // fake PWE Stalk server
  const http = await import("node:http");
  const fake = http.createServer((req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify([pweTrade()]));
  });
  await new Promise((r) => fake.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${fake.address().port}`;
  const got = await pollPweStalk(url);
  assert.equal(got[0].mint, MINT);

  const d = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  const web = startWeb(d, {
    port: 0,
    step: async () => {},
    stalkUrl: url,
    stalkEveryMs: 60_000,
  });
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(d.stalk.source.kind, "pwe-stalk");
  assert.equal(d.stalk.source.ok, true);
  assert.equal(d.snapshot().stalk.trades.length, 1);
  await web.close();
  fake.close();

  const d2 = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  const web2 = startWeb(d2, {
    port: 0,
    step: async () => {},
    stalkUrl: "http://127.0.0.1:9",
    stalkEveryMs: 60_000,
  });
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(d2.stalk.source.ok, false);
  assert.match(d2.stalk.source.error, /Is it running/);
  await web2.close();
});

test("S8. Research is proxied to PWE Stalk, and says what to do when PWE Stalk is not set up", async () => {
  const http = await import("node:http");
  const seen = [];
  const fake = http.createServer((req, res) => {
    seen.push(req.url);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      req.url.startsWith("/api/research/")
        ? JSON.stringify({ title: "Coin check", parts: { safety: { ok: 1 } } })
        : "[]",
    );
  });
  await new Promise((r) => fake.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${fake.address().port}`;
  const get = async (port, path) => {
    const r = await fetch(`http://127.0.0.1:${port}${path}`);
    return [r.status, await r.json()];
  };
  const d = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  const web = startWeb(d, {
    port: 0,
    step: async () => {},
    stalkUrl: url,
    stalkEveryMs: 60_000,
  });
  await new Promise((r) => setTimeout(r, 200));
  const [st, body] = await get(
    web.port ?? web.server.address().port,
    `/api/research/coin?mint=${MINT}`,
  );
  assert.equal(st, 200);
  assert.equal(body.title, "Coin check");
  assert.ok(seen.includes(`/api/research/coin?mint=${MINT}`));
  await web.close();
  fake.close();

  const d2 = new Desk({
    feed: liveFeed(),
    config: { auto: { enabled: false } },
  });
  const web2 = startWeb(d2, { port: 0, step: async () => {} });
  await new Promise((r) => setTimeout(r, 100));
  const [st2, b2] = await get(
    web2.port ?? web2.server.address().port,
    "/api/research/coin?mint=x",
  );
  assert.equal(st2, 503);
  assert.match(b2.error, /PWE Stalk/);
  await web2.close();
});
