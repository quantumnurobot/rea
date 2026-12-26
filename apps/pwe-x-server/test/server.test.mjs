import test from "node:test";
import assert from "node:assert/strict";
import { handle, newState } from "../src/app.js";
import { corsHeaders } from "../src/gate.js";
import {
  buildQuery,
  readCounts,
  readSample,
  sampleCost,
  weakAccount,
} from "../src/x.js";

const MINT = "DjUNWtkd13X9WArBXYnS4qjpRw5hic95665ZWcKvpump";
const NOW = Date.parse("2026-12-24T18:00:00Z");
const MIN = 60_000;
const DAY = 86_400_000;

test("the query: address, $ticker and name with a crypto word", () => {
  assert.equal(
    buildQuery({ mint: MINT, symbol: "CATZ", name: "Cat Zone" }),
    `("${MINT}" OR $CATZ OR ("Cat Zone" (solana OR pumpfun OR memecoin OR crypto))) -is:retweet`,
  );
  // Not a possible $tag: searched as a word next to a crypto word.
  assert.match(buildQuery({ mint: MINT, symbol: "67" }), /OR \("67" \(solana/);
});

test("a hostile coin name can't add search words, and the query fits", () => {
  const q = buildQuery({
    mint: MINT,
    symbol: 'A" OR from:x',
    name: `x" OR (from:someone) \\" ${"long ".repeat(50)}`,
  });
  assert.equal((q.match(/"/g) || []).length, 6);
  assert.ok(q.length <= 512, String(q.length));
});

const bucket = (minAgo, n) => ({
  start: new Date(NOW - minAgo * MIN).toISOString(),
  tweet_count: n,
});
test("counts: last 10 minutes, last hour, and before the coin existed", () => {
  const json = { data: [bucket(300, 30), bucket(40, 5), bucket(5, 20)] };
  assert.deepEqual(readCounts(json, { now: NOW, createdAt: NOW - 60 * MIN }), {
    m10: 20,
    h1: 25,
    prev50: 5,
    beforePerH: 6,
  });
  // Older than the window: nothing to compare with.
  assert.equal(
    readCounts(json, { now: NOW, createdAt: NOW - DAY }).beforePerH,
    null,
  );
});

const user = (id, days = 900, followers = 500, posts = 3000) => ({
  id,
  created_at: new Date(NOW - days * DAY).toISOString(),
  public_metrics: { followers_count: followers, tweet_count: posts },
});
test("throwaway accounts: new, unfollowed or posting nonstop", () => {
  assert.equal(weakAccount(user("a"), NOW), false);
  assert.equal(weakAccount(user("a", 5), NOW), true);
  assert.equal(weakAccount(user("a", 900, 2), NOW), true);
  assert.equal(weakAccount(user("a", 100, 500, 50_000), NOW), true);
  assert.equal(weakAccount(undefined, NOW), true);
});

test("sample: copy-paste is found through links, tags and numbers", () => {
  const s = readSample(
    {
      data: [
        {
          author_id: "1",
          text: `$CATZ to the moon 100x https://t.co/a ${MINT}`,
        },
        { author_id: "2", text: "$DOGZ to the MOON 500x!! https://t.co/b" },
        { author_id: "3", text: "just found this cat, the art is great" },
        {
          author_id: "3",
          text: "chart https://t.co/c",
          entities: { urls: [{ expanded_url: `https://pump.fun/${MINT}` }] },
        },
      ],
      includes: { users: [user("1", 3), user("2"), user("3")] },
    },
    { mint: MINT, now: NOW },
  );
  assert.deepEqual(s, { posts: 4, authors: 3, copies: 2, weak: 1, named: 2 });
});

const CODE = "a-long-made-up-code";
function setup({ perHour = 0, env = {}, status = 200 } = {}) {
  const calls = [];
  const ctx = {
    env: {
      ALLOWED_ORIGINS: "https://pwe.example",
      X_BEARER_TOKEN: "x-secret",
      ACCESS_CODE: CODE,
      ...env,
    },
    state: newState(),
    save: async () => {},
    kept: new Map(),
    busy: new Map(),
    fails: new Map(),
    now: NOW,
    fetcher: async (url, init) => {
      const u = new URL(url);
      calls.push(u);
      assert.equal(init.headers.Authorization, "Bearer x-secret");
      if (status !== 200) return Response.json({}, { status });
      return Response.json(
        u.pathname.includes("counts")
          ? { data: [bucket(5, perHour)] }
          : {
              data: Array.from({ length: 10 }, (_, i) => ({
                author_id: `${i}`,
                text: `words ${"abcdefghij"[i]}`,
              })),
              includes: {
                users: Array.from({ length: 10 }, (_, i) => user(`${i}`)),
              },
            },
      );
    },
  };
  const get = (mint = MINT, code = CODE, path = "/v1/coin") =>
    handle(
      new Request(
        `https://x.example${path}?mint=${mint}&symbol=CATZ&name=Cat&created=${NOW - 60 * MIN}`,
        {
          headers: {
            Origin: "https://pwe.example",
            Authorization: `Bearer ${code}`,
          },
        },
      ),
      ctx,
    );
  return { ctx, calls, get };
}
const mint = (i) => `${"1".repeat(31)}${"ABCDEFGH"[i]}`;

test("a quiet coin costs one count; a busy one is looked into, once", async () => {
  let s = setup({ perHour: 2 });
  let body = await (await s.get()).json();
  assert.equal(body.h1, 2);
  assert.equal(body.sample, null);
  assert.equal(s.calls.length, 1);

  s = setup({ perHour: 40 });
  const both = await Promise.all([s.get(), s.get()]);
  body = await both[1].json();
  assert.equal(body.sample.authors, 10);
  assert.equal(s.calls.length, 2, "two windows share one reading");
  await s.get();
  assert.equal(s.calls.length, 2, "kept for 10 minutes");
  assert.ok(Math.abs(s.ctx.state.spent - (0.005 + sampleCost(10))) < 1e-9);
  assert.ok(!JSON.stringify(body).includes("words"), "no post texts leave");
});

test("the day's limit stops paid calls until the next UTC day", async () => {
  const s = setup({ perHour: 40, env: { DAILY_USD: "0.01" } });
  let r = await s.get(mint(0));
  assert.equal((await r.json()).sample, null, "no money left for the sample");
  await s.get(mint(1));
  r = await s.get(mint(2));
  assert.equal(r.status, 429);
  assert.equal((await r.json()).error, "budget");
  assert.equal(s.calls.length, 2);
  s.ctx.now = NOW + DAY;
  assert.equal((await s.get(mint(2))).status, 200);
  // $0 means off, not "use the default".
  const off = setup({ env: { DAILY_USD: "0" } });
  assert.equal((await off.get()).status, 429);
  assert.equal(off.calls.length, 0);
});

test("a wrong code spends nothing and guessing is slowed down", async () => {
  const s = setup();
  for (let i = 0; i < 20; i++)
    assert.equal((await s.get(MINT, "wrong")).status, 403);
  assert.equal((await s.get(MINT, "wrong")).status, 429);
  assert.equal(s.calls.length, 0);
});

test("without its secrets the server says so and never calls X", async () => {
  for (const env of [{ ACCESS_CODE: "" }, { X_BEARER_TOKEN: "" }]) {
    const s = setup({ env });
    assert.equal((await s.get(MINT, "")).status, 503);
    assert.equal(s.calls.length, 0);
  }
});

test("X's refusals are named, and not kept as a reading", async () => {
  for (const [status, why] of [
    [401, "x_key"],
    [402, "x_credits"],
    [429, "x_busy"],
    [500, "x_down"],
  ]) {
    const s = setup({ status });
    assert.equal((await (await s.get()).json()).error, why);
    assert.equal(s.ctx.kept.size, 0);
  }
});

test("a ticker X refuses as a $tag is searched as a word", async () => {
  const s = setup();
  const real = s.ctx.fetcher;
  s.ctx.fetcher = async (url, init) =>
    new URL(url).searchParams.get("query").includes("$CATZ")
      ? Response.json({}, { status: 400 })
      : real(url, init);
  assert.equal((await s.get()).status, 200);
  assert.match(s.calls[0].searchParams.get("query"), /"CATZ" \(solana/);
});

test("only the terminal's own address may read it in a browser", () => {
  const h = (o) => corsHeaders(o, "https://pwe.example, https://two.example");
  assert.equal(
    h("https://two.example")["Access-Control-Allow-Origin"],
    "https://two.example",
  );
  assert.equal(
    h("https://evil.example")["Access-Control-Allow-Origin"],
    undefined,
  );
});
