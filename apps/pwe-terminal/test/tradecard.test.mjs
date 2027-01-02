import { test } from "node:test";
import assert from "node:assert/strict";

const tc = await import("../js/tradecard.js");

test("durations read like a clock", () => {
  assert.equal(tc.fmtDuration(134_000), "02:14");
  assert.equal(tc.fmtDuration(3_723_000), "01:02:03");
  assert.equal(tc.fmtDuration(90_061_000), "1d 01:01:01");
  assert.equal(tc.fmtDuration(-1), "–");
});

test("Jupiter audit becomes safety facts and flags", () => {
  const s = tc.safetyFromJupiter({
    id: "M",
    holderCount: 150,
    audit: {
      mintAuthorityDisabled: true,
      freezeAuthorityDisabled: false,
      topHoldersPercentage: 45.2,
      devBalancePercentage: 1.5,
      devMints: 40,
    },
    organicScore: 12,
    organicScoreLabel: "low",
    firstPool: { createdAt: "2026-12-12T10:00:00Z" },
  });
  assert.equal(s.top10, 45.2);
  assert.equal(s.createdAt, "2026-12-12T10:00:00Z");
  const flags = tc.safetyFlags(s, { liquidity: 1000, marketCap: 100000 });
  const by = (re) => flags.find((f) => re.test(f.text));
  assert.equal(by(/Mint authority off/).level, "ok");
  assert.equal(by(/Freeze authority is ON/).level, "bad");
  assert.equal(by(/Top 10/).level, "bad");
  assert.equal(by(/Developer holds/).level, "ok");
  assert.equal(by(/serial launcher/).level, "warn");
  assert.equal(by(/150 holders/).level, "warn");
  assert.equal(by(/Liquidity/).level, "warn");
});

test("missing data is reported, not invented", () => {
  assert.equal(tc.safetyFromJupiter(null), null);
  assert.equal(tc.safetyFlags(null)[0].level, "warn");
  const g = tc.safetyFromGecko({
    data: {
      attributes: {
        holders: { count: "900", distribution_percentage: { top_10: "22.5" } },
        gt_score: 61,
      },
    },
  });
  assert.deepEqual(g, { holders: 900, top10: 22.5, gtScore: 61 });
});

test("phase wording for the waiting clock", () => {
  assert.equal(tc.waitText("hover"), "waiting for the pullback zone");
  assert.equal(tc.waitText("nope"), "watching");
});

test("agent lines show the armed token, dev wallets, guard and events", () => {
  const now = Date.parse("2026-12-12T15:00:00Z");
  const lines = tc.agentLines(
    {
      armed: [
        {
          token: "0xABC",
          why: "dev wallet funded by operator",
          by: "Funding Tracker",
          at: now - 65_000,
        },
      ],
      devs: [{ wallet: "0xdev", label: "dev-1", eth: 0.5, at: now - 120_000 }],
      events: [{ at: now - 5_000, kind: "guard", text: "🛡 Guard checking X…" }],
    },
    { pass: false, reasons: ["honeypot"], buyTax: 0, sellTax: 99 },
    { token: { address: "0xabc" } },
    now,
  );
  assert.match(
    lines[0].text,
    /Armed token: dev wallet funded by operator \(by Funding Tracker\) 01:05 ago/,
  );
  assert.match(
    lines[1].text,
    /1 armed dev wallet, latest dev-1 funded 0.5 ETH 02:00 ago/,
  );
  assert.equal(lines[2].level, "bad");
  assert.match(lines[2].text, /blocked · tax 0% buy \/ 99% sell: honeypot/);
  assert.equal(lines.length, 4);
  assert.deepEqual(tc.agentLines(null, null, {}), []);
});

test("rug gate verdict lists fails, unknowns and passes", () => {
  const lines = tc.rugLines(
    {
      pass: false,
      fails: ["honeypot: sells fail"],
      unknown: ["LP lock unknown"],
      ok: ["tax 0.0%"],
      ms: 1234,
      sources: ["honeypot.is"],
    },
    null,
  );
  assert.equal(lines[0].level, "bad");
  assert.match(lines[0].text, /Rug gate blocked in 1.2 s \(honeypot.is\)/);
  assert.deepEqual(
    lines.slice(1).map((l) => l.level),
    ["bad", "warn", "ok"],
  );
  assert.equal(
    tc.rugLines(null, "LP pulled")[0].text,
    "🚨 Rug-watch sold: LP pulled",
  );
  assert.deepEqual(tc.rugLines(null, null), []);
});
