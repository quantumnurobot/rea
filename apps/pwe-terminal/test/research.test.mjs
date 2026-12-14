import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../js/research.js";

const trade = (wallet, usd, kind = "buy") => ({
  wallet,
  usd,
  kind,
  time: "2026-12-14T00:00:00Z",
});

test("link pages are not a project website", () => {
  assert.ok(R.isLinkPage("https://linktr.ee/coin"));
  assert.ok(R.isLinkPage("pump.fun/abc"));
  assert.ok(!R.isLinkPage("https://pwe3d.com"));
  assert.equal(R.hostOf("www.Example.com/x"), "example.com");
});

test("many different buyers read as real, one bot wallet as fake", () => {
  const real = R.buyerFacts([
    ...Array.from({ length: 20 }, (_, i) => trade(`0x${i}`, 10 + i * 3)),
    trade("0xs1", 50, "sell"),
  ]);
  assert.equal(real.uniqueBuyers, 20);
  assert.ok(real.top3Share < 0.4);
  const bot = R.buyerFacts(
    Array.from({ length: 20 }, (_, i) =>
      trade(i < 18 ? "0xbot" : `0x${i}`, 25),
    ),
  );
  assert.equal(bot.uniqueBuyers, 3);
  assert.ok(bot.sameSizeShare > 0.8);
  const fresh = R.freshFacts([1, 2, 900, 40]);
  const rReal = R.researchScore({
    buyers: real,
    fresh: R.freshFacts([300, 120, 80, 2]),
    project: R.projectFacts({
      info: {
        websites: ["https://coin.xyz"],
        twitter_handle: "coin",
        telegram_handle: "c",
        description: "x".repeat(150),
      },
    }),
    market: { liquidity: 60000, holders: 1500, sells: 10 },
  });
  assert.equal(rReal.verdict, "real");
  const rBot = R.researchScore({
    buyers: bot,
    fresh,
    project: R.projectFacts({
      links: { websites: [{ url: "https://linktr.ee/x" }] },
    }),
    market: { liquidity: 2000 },
  });
  assert.equal(rBot.verdict, "gibberish");
  assert.ok(rBot.parts[1].notes.some((n) => /link page/.test(n)));
});

test("Solana uses Jupiter organic score when wallet ages are missing", () => {
  const j = R.jupBuyerFacts({
    organicScore: 80,
    organicScoreLabel: "high",
    stats1h: { numBuyers: 100, numOrganicBuyers: 70 },
  });
  assert.equal(j.organicShare, 0.7);
  const r = R.researchScore({
    jupBuyers: j,
    project: R.projectFacts({
      jup: {
        website: "https://a.io",
        twitter: "https://x.com/a",
        isVerified: true,
      },
    }),
  });
  assert.ok(r.parts[0].notes.some((n) => /organic score 80/.test(n)));
  assert.ok(r.parts[1].notes.includes("Jupiter verified"));
});

test("Hermes learns research weights from wins and losses", () => {
  const f = { website: 1, whale: -1 };
  let w = R.hermesLearnResearch(R.START_WEIGHTS, f, 40);
  assert.ok(w.website > 0 && w.whale < 0);
  assert.ok(R.hermesLean(w, f) > 0);
  w = R.hermesLearnResearch(w, { website: 1 }, -60);
  assert.ok(w.website < 0.15);
});

test("wallet tx counts read Blockscout counters", async () => {
  const fetchFn = async (url) => ({
    ok: true,
    json: async () => ({
      transactions_count: url.includes("0xa") ? "3" : "250",
    }),
  });
  const c = await R.walletTxCounts(["0xa", "0xb"], {
    fetchFn,
    base: "https://b",
  });
  assert.deepEqual(c, [3, 250]);
});
