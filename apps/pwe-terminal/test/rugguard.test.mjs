import { test } from "node:test";
import assert from "node:assert/strict";
import * as rug from "../js/rugguard.js";

const holder = (address, percent, extra = {}) => ({
  address,
  percent: String(percent),
  ...extra,
});

test("Base: burned LP, revoked mint and spread holders pass", () => {
  const f = rug.factsFromGoPlus({
    is_honeypot: "0",
    is_mintable: "0",
    buy_tax: "0",
    sell_tax: "0.02",
    creator_percent: "0.01",
    lp_holders: [
      holder("0x000000000000000000000000000000000000dEaD", 0.98),
      holder("0xabc", 0.02),
    ],
    holders: Array.from({ length: 12 }, (_, i) => holder(`0x${i}`, 0.02)),
  });
  const v = rug.rugVerdict(f);
  assert.equal(v.pass, true, v.fails.join());
  assert.ok(v.ok.some((x) => /LP 98%/.test(x)));
});

test("Base: pullable LP, mintable, whale holders and dev bag fail", () => {
  const f = rug.factsFromGoPlus({
    is_mintable: "1",
    owner_change_balance: "1",
    creator_percent: "0.25",
    lp_holders: [holder("0xdev", 1)],
    holders: [holder("0xdev", 0.5), holder("0xb", 0.1)],
  });
  const v = rug.rugVerdict(f);
  assert.equal(v.pass, false);
  for (const re of [
    /mint authority/,
    /LP burned/,
    /top-10/,
    /dev holds/,
    /change balances/,
  ])
    assert.ok(
      v.fails.some((x) => re.test(x)),
      re,
    );
});

test("Solana: freeze on and serial dev fail; unknown LP passes unless strict", () => {
  const item = {
    holderCount: 900,
    audit: {
      mintAuthorityDisabled: true,
      freezeAuthorityDisabled: false,
      topHoldersPercentage: 20,
      devBalancePercentage: 1,
      devMints: 40,
    },
  };
  const v = rug.rugVerdict(rug.factsFromJupiter(item));
  assert.ok(v.fails.some((x) => /freeze/.test(x)));
  assert.ok(v.fails.some((x) => /serial/.test(x)));
  const clean = {
    audit: {
      mintAuthorityDisabled: true,
      freezeAuthorityDisabled: true,
      topHoldersPercentage: 20,
      devBalancePercentage: 1,
    },
  };
  assert.equal(rug.rugVerdict(rug.factsFromJupiter(clean)).pass, true);
  assert.equal(
    rug.rugVerdict(rug.factsFromJupiter(clean), {
      ...rug.RUG_DEFAULTS,
      strict: true,
    }).pass,
    false,
  );
  assert.equal(rug.rugVerdict(null).pass, false, "no data: no buy");
});

test("rug-watch fires on a liquidity pull or a fast dump", () => {
  const now = 100_000;
  assert.match(
    rug.rugAlarm({ liqEntry: 10_000, liqNow: 3_000 }, now),
    /liquidity pulled −70%/,
  );
  assert.equal(rug.rugAlarm({ liqEntry: 10_000, liqNow: 9_000 }, now), null);
  const px = [
    { t: now - 50_000, px: 1 },
    { t: now - 20_000, px: 0.9 },
    { t: now, px: 0.6 },
  ];
  assert.match(
    rug.rugAlarm({ liqEntry: 0, pxHistory: px }, now),
    /inside a minute/,
  );
  // An old high outside the minute doesn't count.
  assert.equal(
    rug.rugAlarm(
      {
        pxHistory: [
          { t: now - 120_000, px: 2 },
          { t: now, px: 1 },
        ],
      },
      now,
    ),
    null,
  );
});

test("rug-watch: slow retrace from the high, and Pakwone RG exits sooner", () => {
  const now = 1_000_000;
  const px = [{ t: now - 5_000, px: 0.6 }];
  assert.match(
    rug.rugAlarm({ liqEntry: 0, pxHistory: px, peak: 1 }, now),
    /retraced −40%/,
  );
  const px2 = [{ t: now - 5_000, px: 0.8 }];
  assert.equal(
    rug.rugAlarm({ pxHistory: px2, peak: 1, pakCode: "GR" }, now),
    null,
  );
  assert.match(
    rug.rugAlarm({ pxHistory: px2, peak: 1, pakCode: "RG" }, now),
    /Pakwone RG/,
  );
});
