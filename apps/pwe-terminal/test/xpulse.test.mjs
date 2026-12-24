import test from "node:test";
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => mem.set(k, v),
  removeItem: (k) => mem.delete(k),
};
const x = await import("../js/xpulse.js");

const NOW = Date.parse("2026-12-24T18:00:00Z");
const createdAt = new Date(NOW - 3_600_000).toISOString();
const good = { posts: 10, authors: 10, copies: 0, weak: 1, named: 4 };
const read = (over = {}) => ({
  h1: 40,
  m10: 20,
  prev50: 20,
  beforePerH: 0,
  sample: good,
  ...over,
});
const key = (over, at = createdAt) =>
  x.xFlag(read(over), { createdAt: at, now: NOW }).key;

test("early hype needs a new coin, speed, many accounts and the right coin", () => {
  assert.equal(key(), "early");
  assert.equal(key({ prev50: 0, h1: 20 }), "early");
  assert.equal(key({}, "2026-12-20T00:00:00Z"), "talk", "an old coin");
  assert.equal(key({}, null), "talk", "unknown age");
  assert.equal(key({ m10: 4, prev50: 36 }), "talk", "slowing down");
  assert.equal(key({ sample: { ...good, authors: 5 } }), "talk", "same few");
  assert.equal(
    key({ beforePerH: null, sample: { ...good, named: 0 } }),
    "talk",
    "can't tell it is this coin",
  );
});

test("spam and a name in use before the coin are never early hype", () => {
  assert.equal(key({ sample: { ...good, copies: 6 } }), "spam");
  assert.equal(key({ sample: { ...good, weak: 7 } }), "spam");
  assert.equal(key({ beforePerH: 30 }), "name");
  assert.equal(key({ beforePerH: 30, h1: 90, m10: 45, prev50: 45 }), "early");
});

test("few posts, no posts, and posts nobody could check", () => {
  assert.equal(key({ h1: 0, m10: 0, prev50: 0, sample: null }), "quiet");
  assert.equal(key({ h1: 3, m10: 3, prev50: 0, sample: null }), "few");
  assert.equal(key({ sample: null }), "thin");
});

test("only a workers.dev https address is accepted", () => {
  assert.equal(
    x.cleanUrl(" https://pwe-x-server.me.workers.dev/health "),
    "https://pwe-x-server.me.workers.dev",
  );
  for (const u of [
    "",
    "http://a.workers.dev",
    "https://workers.dev.evil.example",
    "https://api.x.com",
    "javascript:alert(1)",
  ])
    assert.equal(x.cleanUrl(u), null, u);
});

const pool = (n, at = createdAt) => ({
  token: { address: `mint${n}`, symbol: `C${n}`, name: `Coin ${n}` },
  createdAt: at,
});
test("reader: off without a server, screen coin first, others once a minute", async () => {
  const asked = [];
  let answer = () => Response.json({ ...read(), left: 1.5 });
  globalThis.fetch = async (url, init) => {
    asked.push(new URL(url).searchParams.get("mint"));
    assert.equal(init.headers.Authorization, "Bearer code");
    return answer();
  };
  const others = [pool(2), pool(3), pool(4, "2026-12-01T00:00:00Z")];
  assert.equal(await x.xTick(pool(1), others, NOW), false);
  assert.equal(asked.length, 0);

  assert.equal(x.connect("https://a.b.workers.dev", "code"), true);
  const t = Date.now();
  const fresh = (n) => pool(n, new Date(t - 60_000).toISOString());
  const list = [fresh(2), fresh(3), pool(4, "2026-12-01T00:00:00Z")];
  await x.xTick(fresh(1), list, t);
  await x.xTick(fresh(1), list, t + 1000);
  await x.xTick(fresh(1), list, t + 4000); // too soon for another
  await x.xTick(fresh(1), list, t + 62_000);
  await x.xTick(fresh(1), list, t + 125_000); // only an old coin is left
  assert.deepEqual(asked, ["mint1", "mint2", "mint3"]);
  assert.equal(x.xRead("mint1").h1, 40);
  assert.equal(x.xStatus().left, 1.5);

  // The budget is used up: no more asking today, and it says why.
  answer = () => Response.json({ error: "budget", left: 0 }, { status: 429 });
  await x.xTick(fresh(5), [], t + 200_000);
  await x.xTick(fresh(6), [], t + 210_000);
  assert.equal(asked.length, 4);
  assert.match(x.xStatus().problem, /budget/);
  assert.equal(x.xRead("mint5"), null);

  x.disconnect();
  assert.equal(x.xRead("mint1"), null);
  assert.equal(x.xStatus().on, false);
});
