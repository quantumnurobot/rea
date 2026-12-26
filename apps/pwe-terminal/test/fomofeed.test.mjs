import test from "node:test";
import assert from "node:assert/strict";

globalThis.location ??= { hash: "", search: "", hostname: "localhost" };
const f = await import("../js/fomofeed.js");

const T0 = Date.parse("2026-12-22T12:00:00Z");
const pair = (mint, o = {}) => ({
  token: { address: mint, symbol: mint },
  priceUsd: 1,
  liquidity: 20e3,
  marketCap: 300e3,
  ...o,
});
const wallet = (o) => ({ balances: new Map(Object.entries(o)) });

test("the first read of a wallet is a baseline, later additions are new", () => {
  const a = new Map([["A", 1]]);
  const b = new Map([
    ["A", 1],
    ["B", 2],
  ]);
  assert.deepEqual(f.newMints(undefined, b), []);
  assert.deepEqual(f.newMints(a, b), ["B"]);
});

test("new marks are dropped after 6 hours", () => {
  const marks = { "A|@leo": T0 };
  assert.deepEqual(f.keepRecent(marks, T0 + 3600_000), marks);
  assert.deepEqual(f.keepRecent(marks, T0 + 7 * 3600_000), {});
});

test("rows: new first, then most holders; dust, thin and huge coins dropped", () => {
  const held = f.heldBy(
    new Map([
      ["@a", wallet({ ONE: 900, TWO: 100, THIN: 900, HUGE: 900, DUST: 1 })],
      ["@b", wallet({ TWO: 400, ONE: 2 })],
      ["@c", wallet({ NEW: 60 })],
    ]),
    { "NEW|@c": T0 - 240_000 },
  );
  const rows = f.fomoRows(
    [
      pair("ONE"),
      pair("TWO"),
      pair("NEW"),
      pair("THIN", { liquidity: 100 }),
      pair("HUGE", { marketCap: 1e9 }),
      pair("DUST"),
      pair("NOBODY"),
    ],
    held,
    { now: T0 },
  );
  assert.deepEqual(
    rows.map((r) => r.token.symbol),
    ["NEW", "TWO", "ONE"],
  );
  assert.equal(f.fomoLine(rows[0].fomo, T0), "🔥 @c · $60 · 🆕 4 min ago");
  assert.equal(f.fomoLine(rows[1].fomo, T0), "🔥 @b, @a · $500");
  assert.deepEqual(rows[2].fomo.names, ["@a"], "a $2 bag is not a holder");
});

test("the FOMO trending rank shows only while the snapshot is fresh", () => {
  const held = f.heldBy(new Map([["@a", wallet({ A: 100 })]]));
  const snap = {
    fetchedAt: new Date(T0).toISOString(),
    trending: [{ rank: 3, mint: "A" }],
  };
  const at = (now) => f.fomoRows([pair("A")], held, { snap, now })[0].fomo.rank;
  assert.equal(at(T0 + 3600_000), 3);
  assert.equal(at(T0 + 13 * 3600_000), null);
});

test("the status line says when wallets were last read, and when reads fail", () => {
  const now = 1e12;
  const base = { coins: 0, read: 0, total: 13, list: "list", now };
  assert.match(
    f.fomoStatus({ ...base, lastAt: 0 }),
    /^Reading FOMO wallets: 0 of 13/,
  );
  assert.match(
    f.fomoStatus({ ...base, lastAt: 0, error: "Jupiter rate limit" }),
    /^⚠️ No FOMO data coming in: Jupiter rate limit/,
  );
  const live = { ...base, coins: 40, read: 13, lastAt: now - 20_000 };
  assert.match(
    f.fomoStatus(live),
    /^🟢 40 coins .* 13 top FOMO traders · last wallet read 20 s ago/,
  );
  // One refusal between good reads is normal; ten silent minutes are not.
  assert.match(f.fomoStatus({ ...live, error: "x" }), /^🟢/);
  assert.match(
    f.fomoStatus({ ...live, lastAt: now - 10 * 60_000, error: "x" }),
    /^⚠️ FOMO data stopped 10 min ago: x/,
  );
});
