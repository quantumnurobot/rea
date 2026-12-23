import test from "node:test";
import assert from "node:assert/strict";
import * as cap from "../js/livecap.js";
import { createLive } from "../js/liveengine.js";
import { rugAlarm } from "../js/rugguard.js";

const DAY = new Date(2026, 11, 23, 12).getTime();
const POOL = {
  pool: "pool1",
  token: { address: "tok1", symbol: "AAA" },
  priceUsd: 0.001,
  liquidity: 100_000,
};

// A desk with a wallet of its own; `desk.next` changes how the next order goes.
function rig({ limits = {}, sol = 0.5, saved = null } = {}) {
  const r = {
    t: DAY,
    saved,
    said: [],
    stops: 0,
    twins: new Map(),
    marks: {},
    c: {
      onChain: true,
      split: false,
      mevGuard: true,
      rugGate: true,
      begin: false,
      connected: true,
      address: "wallet1",
    },
    wallet: { sol, tokens: {} },
    sent: [],
    slips: [],
    impact: 0.4,
    back: 0.98,
    sellAt: 1, // share of what was paid that a sell brings back
    onSign: null, // runs while the wallet is asked
    fail: null, // "decline" | "lost" (sent, no answer, landed) | "dead"
  };
  const PER = 1e6; // coins per SOL
  const sign = async () => {
    await r.onSign?.();
    if (r.fail === "decline") throw new Error("You declined it");
  };
  const lost = (landed) => {
    landed?.();
    throw Object.assign(new Error("timeout"), { sent: true });
  };
  r.live = createLive({
    now: () => r.t,
    load: () => (r.saved ? JSON.parse(r.saved) : null),
    save: (b) => (r.saved = JSON.stringify(b)),
    limits: () => cap.readLimits(limits),
    ctx: () => r.c,
    bookKey: () => "book",
    twin: (t) => r.twins.get(t.token) || null,
    marks: async () => r.marks,
    alarm: (pos) => rugAlarm(pos, r.t, { retracePct: Infinity }),
    solUsd: async () => 100,
    say: (m) => r.said.push(m),
    onStop: () => r.stops++,
    onChange: () => {},
    desk: {
      balance: async () => r.wallet.sol,
      held: async (k) => BigInt(r.wallet.tokens[k] || 0),
      quoteBuy: async (p, s) => ({
        sol: s,
        token: p.token.address,
        amountOut: BigInt(Math.round(s * PER)),
        impactPct: r.impact,
        feeSol: 0.002,
      }),
      quoteBack: async (_, raw) => (Number(raw) / PER) * r.back,
      async buy(q, beforeSend) {
        await sign();
        beforeSend();
        const land = () => {
          r.sent.push(["buy", q.sol]);
          r.wallet.sol -= q.sol;
          r.wallet.tokens[q.token] = Number(q.amountOut);
        };
        if (r.fail === "lost") lost(land);
        if (r.fail === "dead") lost();
        land();
        return { hash: "h", spentSol: q.sol, amountOut: q.amountOut };
      },
      async sell(t, raw, { asks, rugged, onSend }) {
        r.slips.push(cap.sellSlippage(100, asks, rugged));
        await sign();
        const got = (Number(raw) / PER) * r.sellAt;
        onSend({ minSol: got * 0.9, feeSol: 0.001 });
        const land = () => {
          r.sent.push(["sell", Number(raw)]);
          r.wallet.tokens[t.token] -= Number(raw);
        };
        if (r.fail === "lost") lost(land);
        if (r.fail === "dead") lost();
        land();
        return { hash: "h", gotSol: got };
      },
    },
  });
  r.practice = (k = "tok1", amount = 1000n, openedAt = "a") =>
    r.twins.set(k, { amount, openedAt });
  r.later = async (ms) => {
    r.t += ms;
    await r.live.tick();
  };
  r.book = () => r.live.view().book;
  return r;
}
const coin = (n) => ({
  ...POOL,
  pool: `pool${n}`,
  token: { address: `tok${n}`, symbol: `C${n}` },
});

test("limits: defaults, ceilings and nonsense", () => {
  assert.equal(cap.readLimits(null).perTrade, 0.05);
  const l = cap.readLimits({
    perTrade: 50,
    dailyLoss: 99,
    walletMax: 500,
    maxOpen: 40,
    stopPct: "x",
  });
  assert.deepEqual(l, {
    perTrade: 0.25,
    dailyLoss: 1,
    walletMax: 2,
    maxOpen: 3,
    stopPct: 25,
  });
  assert.equal(cap.readLimits({ perTrade: -1 }).perTrade, 0.01);
});

test("size: the smallest of his max, depth, daily room and balance", () => {
  const lim = cap.readLimits(null);
  const book = cap.blankBook(DAY);
  const base = { book, lim, liquidity: 1e6, solUsd: 100, balance: 0.5 };
  assert.equal(cap.liveSize(base).sol, 0.05);
  assert.equal(cap.liveSize({ ...base, ratio: 0.5 }).sol, 0.025);
  assert.equal(cap.liveSize({ ...base, ratio: 9 }).sol, 0.05, "never bigger");
  // $5,000 pool = 25 SOL a side at $100: 1% impact is about 0.25 SOL.
  assert.ok(
    Math.abs(cap.depthSol({ liquidity: 5000, solUsd: 100 }) - 0.2525) < 1e-3,
  );
  const thin = cap.liveSize({ ...base, liquidity: 600 });
  assert.ok(thin.sol < 0.031 && /depth/.test(thin.by));
  assert.match(cap.liveSize({ ...base, liquidity: 100 }).no, /depth/);
  for (const bad of [null, undefined, 0, NaN])
    assert.ok(cap.liveSize({ ...base, liquidity: bad }).no, String(bad));
  for (const bad of [null, NaN])
    assert.ok(cap.liveSize({ ...base, balance: bad }).no);
  assert.ok(cap.liveSize({ ...base, solUsd: 0 }).no);
  assert.ok(cap.liveSize({ ...base, ratio: NaN }).no);
  assert.match(cap.liveSize({ ...base, balance: 0.03 }).no, /balance/);
  assert.match(
    cap.liveSize({ ...base, book: { ...book, lost: 0.14 } }).no,
    /daily|loss limit/,
  );
});

test("off by default; every condition blocks switching on", async () => {
  const r = rig();
  r.practice();
  assert.equal(await r.live.buy(POOL, 1), "off");
  assert.equal(r.sent.length, 0);
  for (const [k, v] of [
    ["onChain", false],
    ["split", true],
    ["mevGuard", false],
    ["rugGate", false],
    ["begin", true],
    ["connected", false],
  ]) {
    const was = r.c[k];
    r.c[k] = v;
    assert.ok((await r.live.arm()).length, k);
    r.c[k] = was;
  }
  r.wallet.sol = 5;
  assert.match((await r.live.arm())[0], /small separate wallet/);
  r.wallet.sol = 0.5;
  assert.deepEqual(await r.live.arm(), []);
  assert.ok(r.live.view().on);
});

test("buys small, follows the practice trade's part and full sells", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  assert.equal(await r.live.buy(POOL, 1), "");
  assert.deepEqual(r.sent, [["buy", 0.05]]);
  assert.equal(await r.live.buy(POOL, 1), "already holding it live");
  await r.later(5000);
  assert.equal(r.sent.length, 1, "holds while practice holds");
  r.practice("tok1", 750n);
  await r.later(5000);
  assert.deepEqual(r.sent[1], ["sell", 12500]);
  r.practice("tok1", 500n);
  await r.later(5000);
  assert.ok(Math.abs(r.sent[2][1] - 12500) < 2, "a quarter of the start again");
  r.twins.clear();
  await r.later(5000);
  assert.ok(Math.abs(r.sent[3][1] - 25000) < 3);
  assert.deepEqual(r.book().open, {});
});

test("a practice re-buy of the same coin still closes the first live trade", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  await r.live.buy(POOL, 1);
  r.practice("tok1", 1000n, "b");
  await r.later(5000);
  assert.equal(r.sent.at(-1)[0], "sell");
});

test("the day can never lose more than the limit, even if every coin dies", async () => {
  const r = rig({ limits: { dailyLoss: 0.15, maxOpen: 3 } });
  await r.live.arm();
  r.sellAt = 0;
  let spent = 0;
  for (let i = 1; i <= 30; i++) {
    r.practice(`tok${i}`);
    await r.live.buy(coin(i), 1);
    const b = r.book();
    assert.ok(b.lost + cap.atRisk(b) <= 0.15 + 1e-9, `trade ${i}`);
    if (i % 2 === 0) {
      r.twins.clear();
      for (let k = 0; k < 4; k++) await r.later(5000);
    }
  }
  r.twins.clear();
  for (let k = 0; k < 6; k++) await r.later(5000);
  for (const [side, v] of r.sent) if (side === "buy") spent += v;
  assert.ok(spent > 0.1 && spent <= 0.15, String(spent));
  const v = r.live.view();
  assert.ok(!v.on && v.book.stopped, "stopped for the day");
  assert.ok(r.stops >= 1, "Auto stopped too");
  assert.match((await r.live.arm()).join(), /Stopped for today/);
  // Winning back or a clock set back doesn't reopen it; tomorrow does.
  r.t -= 48 * 3600_000;
  assert.ok((await r.live.arm()).length);
  r.t = DAY + 24 * 3600_000;
  assert.deepEqual(await r.live.arm(), []);
});

test("an open loss alone reaches the limit and stops", async () => {
  const r = rig({ limits: { dailyLoss: 0.06, stopPct: 50 } });
  await r.live.arm();
  r.practice();
  await r.live.buy(POOL, 1);
  assert.ok(r.live.view().on);
  r.fail = "decline";
  r.marks = { tok1: { px: 0, liq: 1 } };
  const b = r.book();
  b.open.tok1.px = 1e-9;
  b.lost = 0.02;
  r.saved = JSON.stringify(b);
  await r.later(5000);
  assert.ok(!r.live.view().on);
});

test("wins don't buy extra room", () => {
  const b = cap.blankBook(DAY);
  b.open.a = { amount: "10", costSol: 0.05, symbol: "A" };
  cap.bookSell(b, "a", 10n, 0.5, DAY);
  assert.equal(b.lost, 0);
  assert.ok(Math.abs(b.net - 0.45) < 1e-9);
  assert.equal(cap.roomToday(b, cap.readLimits(null)), 0.15);
});

test("kill while the wallet is asking: the signed buy is never sent", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  r.onSign = () => r.live.kill();
  assert.match(await r.live.buy(POOL, 1), /switched off/);
  assert.deepEqual(r.sent, []);
  assert.deepEqual(r.book().open, {});
  assert.equal(r.stops, 1);
});

test("a late approval, a changed wallet or a closed practice trade: not sent", async () => {
  for (const [name, fn] of [
    ["late", (r) => (r.t += 25_000)],
    ["wallet", (r) => (r.c.address = "other")],
    ["guard off", (r) => (r.c.mevGuard = false)],
    ["twin gone", (r) => r.twins.clear()],
  ]) {
    const r = rig();
    await r.live.arm();
    r.practice();
    r.onSign = () => fn(r);
    assert.ok(await r.live.buy(POOL, 1), name);
    assert.deepEqual(r.sent, [], name);
  }
});

test("refuses a bad quote", async () => {
  for (const [k, v] of [
    ["impact", 5],
    ["impact", null],
    ["back", 0.8],
    ["back", 0],
    ["back", NaN],
  ]) {
    const r = rig();
    await r.live.arm();
    r.practice();
    r[k] = v;
    assert.ok(await r.live.buy(POOL, 1), `${k} ${v}`);
    assert.deepEqual(r.sent, []);
  }
  const r = rig();
  await r.live.arm();
  r.practice();
  assert.match(await r.live.buy(POOL, 0.25), /fees would be 16%/);
  assert.deepEqual(r.sent, []);
});

test("a declined sell keeps the trade, asks three times, then waits for him", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  await r.live.buy(POOL, 1);
  r.twins.clear();
  r.fail = "decline";
  for (let i = 0; i < 10; i++) await r.later(20_000);
  assert.equal(r.slips.length, 3);
  assert.deepEqual(r.slips, [100, 200, 400], "wider each time");
  assert.match(r.book().open.tok1.exit, /practice trade closed/);
  r.fail = null;
  assert.ok(await r.live.sellNow("tok1"));
  assert.deepEqual(r.book().open, {});
});

test("rug alarm and live stop sell with live off, before other sells", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  r.practice("tok2");
  await r.live.buy(POOL, 1);
  await r.live.buy(coin(2), 1);
  r.live.kill();
  r.marks = {
    tok1: { px: 0.0007, liq: 100_000 }, // −30%: live stop
    tok2: { px: 0.001, liq: 20_000 }, // liquidity pulled
  };
  // One mark only: a −30% dump inside a minute needs two.
  r.sellAt = 0.7;
  await r.later(5000);
  assert.deepEqual(r.slips, [1000], "the rug goes first, with wide slippage");
  assert.ok(!r.book().open.tok2 && r.book().open.tok1);
  await r.later(5000);
  assert.deepEqual(r.book().open, {});
  assert.ok(r.book().lost > 0.02);
});

test("a buy without an answer is read from the wallet, never sent twice", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  r.fail = "lost";
  assert.equal(await r.live.buy(POOL, 1), "checking");
  assert.ok(cap.atRisk(r.book()) > 0.05, "counted meanwhile");
  r.fail = null;
  await r.later(5000);
  assert.equal(r.book().open.tok1.state, "open");
  assert.equal(r.sent.length, 1);

  const d = rig();
  await d.live.arm();
  d.practice();
  d.fail = "dead";
  await d.live.buy(POOL, 1);
  await d.later(5000);
  assert.ok(d.book().open.tok1, "still counted before it can have expired");
  await d.later(90_000);
  assert.deepEqual(d.book().open, {});
  assert.ok(d.book().lost > 0, "only the fee");
  assert.deepEqual(d.sent, []);
});

test("a sell without an answer: settled once, from what is left", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  await r.live.buy(POOL, 1);
  r.twins.clear();
  r.fail = "lost";
  await r.later(5000);
  await r.later(5000);
  assert.deepEqual(r.book().open, {});
  assert.equal(r.sent.filter((s) => s[0] === "sell").length, 1);

  const d = rig();
  await d.live.arm();
  d.practice();
  await d.live.buy(POOL, 1);
  d.twins.clear();
  d.fail = "dead";
  await d.later(5000);
  await d.later(5000);
  assert.ok(d.book().open.tok1.selling);
  d.fail = null;
  await d.later(95_000);
  await d.later(16_000);
  assert.deepEqual(d.book().open, {});
});

test("a reload while the wallet was asking counts the money until checked", async () => {
  const a = rig();
  await a.live.arm();
  a.practice();
  let mid;
  a.onSign = () => (mid = a.saved);
  await a.live.buy(POOL, 1);
  const b = rig({ saved: mid });
  assert.ok(!b.live.view().on, "off after a reload");
  b.practice();
  assert.ok(cap.atRisk(b.book()) > 0.05);
  await b.later(95_000);
  assert.deepEqual(b.book().open, {});
});

test("another wallet can't sell or be asked for these trades", async () => {
  const r = rig();
  await r.live.arm();
  r.practice();
  await r.live.buy(POOL, 1);
  r.twins.clear();
  r.c.address = "other";
  await r.later(5000);
  assert.equal(await r.live.sellNow("tok1"), false);
  assert.equal(r.sent.length, 1);
  assert.ok(!r.live.view().on);
});
