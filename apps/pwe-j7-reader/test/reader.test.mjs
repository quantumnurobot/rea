import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handle } from "../src/app.js";
import { cleanLogin, FEEDS, J7, LOGIN } from "../src/j7.js";
import { namesIn, Posts } from "../src/posts.js";

const MINT = "DjUNWtkd13X9WArBXYnS4qjpRw5hic95665ZWcKvpump";
const T0 = Date.parse("2026-12-24T18:00:00Z");
const MIN = 60_000;
const H = 3_600_000;
const post = (id, handle, text, over = {}) => ({
  id,
  createdAt: new Date(T0 - 5 * MIN).toISOString(),
  text,
  author: { handle, bio: "" },
  ...over,
});

test("names: contracts and tickers, but not from someone's profile", () => {
  const n = namesIn(
    post("1", "a", `$catz up, pump.fun/${MINT}? cost $5`, {
      author: { handle: "a", bio: `my coin 0x${"Ab".repeat(20)}` },
      card: { url: `https://x.example/0x${"Cd".repeat(20)}` },
    }),
  );
  assert.deepEqual(n.mints, [MINT, `0x${"cd".repeat(20)}`]);
  assert.deepEqual(n.tickers, ["CATZ"]);
});

test("posts: counted once, by account, fuller copies only add", () => {
  const p = new Posts();
  p.link("2", MINT, T0); // the coin link came before its post
  p.add(post("1", "Ann", `buying ${MINT}`), T0);
  p.add({ id: "1", text: "" }, T0); // a later, thinner copy
  p.add(post("2", "bob", "look at this"), T0);
  p.add(post("3", "ann", `again ${MINT}`), T0);
  p.add(post("4", "cat", "$CATZ soon"), T0);
  p.add(post("5", "old", MINT, { createdAt: T0 - 2 * H }), T0);
  const c = () => p.count({ mint: MINT, symbol: "catz" }, T0);
  assert.deepEqual(c(), { posts: 3, named: 2, ticker: 1, first: T0 - 2 * H });
  p.remove("2");
  assert.equal(c().named, 1);
  assert.equal(p.count({ mint: MINT, symbol: "" }, T0 + 7 * H).first, null);
});

// ---- a stand-in J7 --------------------------------------------------------

function rig({ secret = "cookie-1", login } = {}) {
  const r = {
    t: T0,
    secret,
    saved: undefined,
    calls: [],
    socks: [],
    n: 1,
    answer: login || (() => ({ status: 200 })),
  };
  r.j7 = new J7({
    now: () => r.t,
    posts: new Posts(),
    store: {
      get: async () => r.saved && structuredClone(r.saved),
      set: async (x) => (r.saved = structuredClone(x)),
    },
    fetcher: async (url, init) => {
      r.calls.push([url, init.headers.Cookie, init.headers.Origin]);
      const { status } = r.answer();
      if (status !== 200) return Response.json({}, { status });
      const n = ++r.n;
      const h = new Headers();
      h.append("Set-Cookie", `__Secure-j7_at=jwt-${n}; Path=/`);
      h.append("Set-Cookie", `__Host-j7_rt=cookie-${n}; Path=/; HttpOnly`);
      return Response.json(
        { success: true, token: `jwt-${n}`, expiresAt: r.t + 12 * H },
        { headers: h },
      );
    },
    open: async (url) => {
      const s = { url, sent: [], send: (x) => s.sent.push(x), close() {} };
      s.close = () => (s.closed = true);
      r.socks.push(s);
      return s;
    },
  });
  r.tick = (ms = 0) => ((r.t += ms), r.j7.tick(r.secret));
  r.sock = () => r.socks.at(-1);
  r.say = (name, d) => r.sock().onmessage(`42${JSON.stringify([name, d])}`);
  r.join = async () => {
    await r.tick();
    r.sock().onmessage('0{"sid":"a","pingInterval":30000}');
    r.sock().onmessage('40{"sid":"b"}');
  };
  return r;
}

test("feed: renews the login, joins, and is live only once a post came", async () => {
  const r = rig();
  await r.join();
  assert.deepEqual(r.calls, [
    [LOGIN, "__Host-j7_rt=cookie-1", "https://j7tracker.io"],
  ]);
  assert.equal(r.saved.login, "cookie-2", "the newest login is stored");
  assert.ok(FEEDS.some((h) => r.sock().url.startsWith(`${h}/socket.io/`)));
  assert.deepEqual(r.sock().sent, [
    '40{"token":"jwt-2"}',
    '42["user_connected","jwt-2"]',
  ]);
  assert.equal(r.j7.status().state, "open");
  r.say("initialTweets", []);
  assert.equal(r.j7.status().state, "open", "an empty list proves nothing");
  r.say("tweet", post("1", "ann", MINT));
  assert.equal(r.j7.status().state, "live");
  r.sock().onmessage("2");
  assert.equal(r.sock().sent.at(-1), "3");
});

test("login: renewed halfway with the newest cookie, feed stays open", async () => {
  const r = rig();
  await r.join();
  r.say("tweet", post("1", "ann", MINT));
  for (let i = 0; i < 13; i++) {
    r.sock().onmessage("2");
    await r.tick(30 * MIN);
    r.j7.heardAt = r.t;
  }
  assert.equal(r.calls.length, 2);
  assert.equal(r.calls[1][1], "__Host-j7_rt=cookie-2");
});

test("login: the bare value or the whole cookie can be pasted", () => {
  assert.equal(cleanLogin(" abc.d-e_f== \n"), "abc.d-e_f==");
  assert.equal(cleanLogin("a=1; __Host-j7_rt=abc; Path=/"), "abc");
  assert.equal(cleanLogin("two words"), "");
  assert.equal(cleanLogin(undefined), "");
});

test("login ended: says so, stops asking, a newly typed one takes over", async () => {
  const r = rig({ login: () => ({ status: 401 }) });
  await r.tick();
  await r.tick(H);
  assert.equal(r.calls.length, 1);
  assert.equal(r.j7.status().state, "login_ended");
  assert.equal(r.saved.login, null);
  r.answer = () => ({ status: 200 });
  r.secret = "cookie-new";
  await r.tick();
  assert.equal(r.calls[1][1], "__Host-j7_rt=cookie-new");
  assert.equal(r.socks.length, 1);
});

test("J7's login server is down: the running feed is kept", async () => {
  const r = rig();
  await r.join();
  r.say("tweet", post("1", "ann", MINT));
  r.answer = () => ({ status: 503 });
  r.j7.heardAt = r.t + 7 * H;
  await r.tick(7 * H);
  assert.equal(r.j7.status().state, "live");
  r.j7.heardAt = r.t + 6 * H;
  await r.tick(6 * H);
  assert.equal(r.j7.status().state, "down", "until the token itself is over");
});

test("refusals: no hammering, no endless renewals", async () => {
  for (const [msg, state, wait] of [
    ["Too many connections", "too_many", 4 * MIN],
    ["Account disabled", "disabled", 100 * H],
    ["Invalid token", "refused", 29 * MIN],
  ]) {
    const r = rig();
    await r.tick();
    r.sock().onmessage(`44${JSON.stringify({ message: msg })}`);
    assert.equal(r.j7.status().state, state);
    await r.tick(wait);
    assert.equal(r.socks.length, 1, msg);
    assert.equal(r.calls.length, 1, msg);
  }
});

test("a silent or closed feed reconnects, on the other host", async () => {
  const r = rig();
  await r.join();
  await r.tick(80_000);
  assert.equal(r.socks.length, 2);
  assert.notEqual(r.socks[0].url, r.socks[1].url);
  assert.equal(r.socks[0].closed, true);
  r.sock().onclose();
  assert.equal(r.j7.status().state, "down");
  await r.tick(30_000);
  assert.equal(r.socks.length, 3);
});

test("the kill switch closes everything and survives a restart", async () => {
  const r = rig();
  await r.join();
  r.say("tweet", post("1", "ann", MINT));
  await r.j7.stop();
  assert.equal(r.sock().closed, true);
  assert.equal(r.j7.posts.byId.size, 0);
  await r.tick(H);
  assert.equal(r.j7.status().state, "stopped");
  const again = rig();
  again.saved = r.saved;
  await again.tick();
  assert.equal(again.calls.length + again.socks.length, 0);
  await r.j7.start();
  await r.tick();
  assert.equal(r.socks.length, 2);
});

test("stop pressed while J7 answers a renewal still wins, login kept", async () => {
  const r = rig();
  const real = r.j7.fetcher;
  r.j7.fetcher = async (...a) => {
    await r.j7.stop();
    return real(...a);
  };
  await r.tick();
  assert.equal(r.socks.length, 0);
  assert.equal(r.j7.status().state, "stopped");
  assert.equal(r.saved.login, "cookie-2");
});

const CODE = "a-long-made-up-code";
const ask = (r, path, { method = "GET", code = CODE, env = {} } = {}) =>
  handle(
    new Request(`https://j.example${path}`, {
      method,
      headers: {
        Origin: "https://pwe.example",
        Authorization: `Bearer ${code}`,
      },
    }),
    {
      env: {
        ALLOWED_ORIGINS: "https://pwe.example",
        ACCESS_CODE: CODE,
        J7_LOGIN: r.secret,
        ...env,
      },
      j7: r.j7,
      fails: new Map(),
      now: r.t,
    },
  );

test("answers: counts only, never the login, a token or an account", async () => {
  const r = rig();
  await r.join();
  const path = `/v1/read?c=${MINT}.CATZ&c=nonsense.X`;
  assert.deepEqual((await (await ask(r, path)).json()).coins, {});
  r.say("tweet", post("1", "annhandle", `hello ${MINT}`));
  const text = await (await ask(r, path)).text();
  assert.deepEqual(JSON.parse(text).coins, {
    [MINT]: { posts: 1, named: 1, ticker: 0, first: T0 - 5 * MIN },
  });
  assert.doesNotMatch(text, /cookie|jwt|annhandle|hello/);
});

test("the code guards reading and the kill switch", async () => {
  const r = rig();
  for (const [path, method] of [
    ["/v1/read", "GET"],
    ["/v1/stop", "POST"],
  ]) {
    assert.equal((await ask(r, path, { method, code: "no" })).status, 403);
    const res = await ask(r, path, { method, env: { ACCESS_CODE: "" } });
    assert.equal(res.status, 503);
  }
  await ask(r, "/v1/stop", { method: "POST" });
  assert.equal(r.saved.stopped, true);
  assert.equal((await ask(r, "/v1/stop")).status, 404, "GET can't stop it");
  const res = await ask(r, "/v1/start", { method: "POST" });
  assert.equal(r.socks.length, 1);
  assert.equal(
    res.headers.get("Access-Control-Allow-Origin"),
    "https://pwe.example",
  );
});

test("no J7 address but the login and the feed appears in the app", () => {
  const all = ["j7", "app", "posts", "worker"]
    .map((f) =>
      readFileSync(new URL(`../src/${f}.js`, import.meta.url), "utf8"),
    )
    .join("\n");
  const urls = all.match(/https:\/\/[a-z.]*j7tracker\.io[^"`\s]*/g);
  assert.deepEqual(
    [...new Set(urls)].sort(),
    [...FEEDS, LOGIN, "https://j7tracker.io"].sort(),
  );
  // The feed can be told three things and nothing else.
  assert.throws(() => rig().j7.send("submit"));
});
