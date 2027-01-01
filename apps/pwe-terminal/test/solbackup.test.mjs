import { test } from "node:test";
import assert from "node:assert/strict";
import * as sb from "../js/solbackup.js";
import * as rug from "../js/rugguard.js";

test("mint account: revoked authorities and Token-2022 traps", () => {
  const f = sb.factsFromMintAccount({
    result: {
      value: {
        data: {
          parsed: {
            type: "mint",
            info: {
              mintAuthority: null,
              freezeAuthority: null,
              extensions: [
                { extension: "permanentDelegate", state: { delegate: "X" } },
                {
                  extension: "transferFeeConfig",
                  state: { newerTransferFee: { transferFeeBasisPoints: 1500 } },
                },
              ],
            },
          },
        },
      },
    },
  });
  assert.equal(f.mintOff, true);
  assert.equal(f.freezeOff, true);
  assert.match(f.owner[0], /permanent delegate/);
  assert.equal(f.tax, 15);
  assert.equal(sb.factsFromMintAccount({ result: { value: null } }), null);
});

test("RugCheck: pools left out of top-10, creator share, LP, rugged", () => {
  const f = sb.factsFromRugCheck({
    mintAuthority: null,
    freezeAuthority: "F",
    creator: "dev",
    rugged: true,
    totalHolders: 50,
    knownAccounts: { pool: { type: "AMM" } },
    topHolders: [
      { owner: "pool", pct: 60 },
      { owner: "dev", pct: 12 },
      { owner: "a", pct: 5 },
    ],
    markets: [{ lp: { lpLockedPct: 30 } }, { lp: { lpLockedPct: 99 } }],
    creatorTokens: [{}, {}, {}],
    risks: [{ name: "Large Amount of LP Unlocked", level: "danger" }],
  });
  assert.equal(f.mintOff, true);
  assert.equal(f.freezeOff, false);
  assert.equal(f.top10, 17);
  assert.equal(f.dev, 12);
  assert.equal(f.lpSafe, 99);
  assert.equal(f.devLaunches, 3);
  assert.equal(f.rugged, true);
  const v = rug.rugVerdict(sb.mergeBackup(null, { rugcheck: f }));
  assert.equal(v.pass, false);
  assert.ok(v.fails.some((x) => /rugged/.test(x)));
  assert.ok(v.fails.some((x) => /freeze/.test(x)));
});

test("backup fills only the gaps, chain first", () => {
  const main = rug.factsFromJupiter({ audit: { topHoldersPercentage: 20 } });
  const m = sb.mergeBackup(main, {
    chain: { mintOff: true, freezeOff: true, owner: [] },
    rugcheck: { mintOff: false, top10: 90, dev: 2, lpSafe: 100 },
  });
  assert.equal(m.mintOff, true, "chain beats RugCheck");
  assert.equal(m.top10, 20, "main answer kept");
  assert.equal(m.dev, 2);
  assert.ok(m.filled.some((x) => x.what === "mint authority" && x.from === "Solana chain"));
  const v = rug.rugVerdict(m);
  assert.equal(v.pass, true, v.fails.join());
  assert.ok(v.backup.length);
});

test("Solana coin nobody can vouch for: skipped unless the switch is off", () => {
  const empty = sb.mergeBackup(null, {});
  const v = rug.rugVerdict(empty);
  assert.equal(v.pass, false);
  assert.ok(v.fails.some((x) => /vouch/.test(x)));
  const off = rug.rugVerdict(empty, { ...rug.RUG_DEFAULTS, vouch: false });
  assert.equal(off.pass, true);
  assert.ok(off.unknown.some((x) => /not vouched/.test(x)));
  // Base facts have no chain mark: the rule doesn't touch them.
  assert.equal(rug.rugVerdict({ top10: 20 }).pass, true);
});

test("liquidity drop inside the window", () => {
  const now = 1_000_000;
  const s = [
    { t: now - 120_000, usd: 10_000 },
    { t: now - 60_000, usd: 9_000 },
    { t: now, usd: 4_000 },
  ];
  assert.equal(Math.round(sb.liquidityDrop(s, now)), 60);
  assert.equal(sb.liquidityDrop([{ t: now, usd: 1 }], now), null);
  assert.equal(sb.liquidityFromDex([{ liquidity: { usd: 5 } }, { liquidity: { usd: 9 } }]), 9);
});
