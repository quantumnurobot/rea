import test from "node:test";
import assert from "node:assert/strict";

const kept = new Map();
globalThis.localStorage = {
  getItem: (k) => kept.get(k) ?? null,
  setItem: (k, v) => kept.set(k, v),
  removeItem: (k) => kept.delete(k),
};
const j7 = await import("../js/j7.js");
const MINT = "DjUNWtkd13X9WArBXYnS4qjpRw5hic95665ZWcKvpump";
const pool = { token: { address: MINT, symbol: "CATZ" } };
const coins = { [MINT]: { posts: 2, named: 2, ticker: 0, first: 1 } };

test("off without a server; only a workers.dev address is accepted", async () => {
  globalThis.fetch = () => assert.fail("nothing may be asked");
  assert.equal(await j7.j7Tick([pool]), false);
  assert.equal(j7.j7Line().on, false);
  assert.equal(j7.connect("https://j7tracker.io", "code"), false);
  assert.equal(j7.connect("https://a.b.workers.dev", ""), false);
});

test("active only when the server is live, and counts only then", async () => {
  let body = { state: "open", coins };
  const urls = [];
  globalThis.fetch = async (url) => (urls.push(url), Response.json(body));
  j7.connect("https://a.b.workers.dev", "code");
  let t = Date.now();
  await j7.j7Tick([pool, pool, { token: { address: "bad" } }], t);
  assert.deepEqual(new URL(urls[0]).searchParams.getAll("c"), [`${MINT}.CATZ`]);
  assert.doesNotMatch(j7.j7Line().state, /active/);
  assert.equal(j7.j7Read(MINT), null);
  assert.equal(await j7.j7Tick([pool], t + 3000), false, "not too often");
  body = { state: "live", coins };
  await j7.j7Tick([pool], (t += 13_000));
  assert.equal(j7.j7Line().state, "active");
  assert.equal(j7.j7Read(MINT).named, 2);
  body = { state: "login_ended", coins: {} };
  await j7.j7Tick([pool], (t += 13_000));
  assert.match(j7.j7Line().text, /J7_LOGIN/);
  assert.equal(j7.j7Read(MINT), null);
});

test("a wrong code stops the asking and drops old counts", async () => {
  let n = 0;
  globalThis.fetch = async () => (
    n++,
    Response.json({ error: "code" }, { status: 403 })
  );
  j7.connect("https://a.b.workers.dev", "wrong");
  await j7.j7Tick([pool]);
  await j7.j7Tick([pool], Date.now() + 3_600_000);
  assert.equal(n, 1);
  assert.match(j7.j7Line().text, /Wrong access code/);
  j7.disconnect();
  assert.equal(kept.size, 0);
});
