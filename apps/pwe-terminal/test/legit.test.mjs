import test from "node:test";
import assert from "node:assert/strict";
import { jupRecord, legitCheck, ownSite, xLink } from "../js/legit.js";

const NOW = Date.parse("2026-12-29T12:00:00Z");
const day = 86_400_000;
const project = {
  websites: ["https://agenc.tech"],
  x: "https://www.x.com/tetsuoai",
  socials: ["x"],
  verified: false,
};
const market = {
  liquidity: 300_000,
  holders: 10_000,
  born: NOW - 30 * day,
  buys: 400,
  sells: 300,
};
const jup = (audit, more) =>
  jupRecord({
    audit,
    launchpad: "pump.fun",
    graduatedAt: "2026-02-24T00:00:00Z",
    organicScore: 63,
    ...more,
  });
const check = (o) => legitCheck({ project, market, ...o }, NOW);
const part = (r, key) => r.parts.find((p) => p.key === key);

test("an own site, not a link page, a video or a news story", () => {
  assert.equal(ownSite(["https://linktr.ee/a", "https://a.fun/"]), "https://a.fun/");
  assert.ok(ownSite(["https://claudia.gallery/"]));
  for (const u of [
    "https://www.youtube.com/watch?v=o",
    "https://www.ilgiornale.it/news/vaticano/bianco.html",
    "https://meme.fandom.com/wiki/Ao_Oni",
    "https://x.com/a/status/1",
    "",
  ])
    assert.equal(ownSite([u]), null, u);
});

test("an X account is not somebody's post or a community", () => {
  assert.deepEqual(xLink("https://x.com/punch_on_sol?s=21"), {
    kind: "account",
    name: "punch_on_sol",
  });
  assert.equal(xLink("@pwe").kind, "account");
  assert.equal(xLink("https://x.com/toly/status/2137754960691675313").kind, "post");
  assert.equal(xLink("https://x.com/i/communities/2026209").kind, "post");
  assert.equal(xLink("https://x.com/search?q=a").kind, "post");
  assert.equal(xLink(""), null);
});

test("a good offering, market and developer record is 3 of 3", () => {
  const r = check({ rec: jup({ devMints: 3, devMigrations: 2 }) });
  assert.equal(r.state, "yes");
  assert.equal(r.short, "LEGIT CAUSE 3 OF 3");
  assert.match(part(r, "developer").notes[0], /2 coins before this one, 1 graduated/);
});

test("a developer's first coin is unknown, never good", () => {
  const r = check({ rec: jup({ devMints: 1, devMigrations: 1 }) });
  assert.equal(part(r, "developer").state, "unknown");
  assert.equal(r.short, "LEGIT CAUSE 2 OF 3");
  assert.equal(part(check({}), "developer").state, "unknown");
});

test("one bad group and the cause isn't proven", () => {
  const serial = check({ rec: jup({ devMints: 4783, devMigrations: 37 }) });
  assert.equal(part(serial, "developer").state, "bad");
  assert.equal(serial.state, "no");
  const holds = check({ rec: jup({ devMints: 1, devBalancePercentage: 27.5 }) });
  assert.equal(holds.state, "no");
  const sold = check({ dev: { buys: 0, sells: 2 } });
  assert.equal(sold.state, "no");
  const thin = check({ market: { ...market, liquidity: 5_000 } });
  assert.equal(thin.state, "no");
  const stuck = check({ market: { ...market, sells: 0 } });
  assert.match(part(stuck, "market").notes[0], /nobody has sold/);
  const print = check({ rec: jup({ mintAuthorityDisabled: false }) });
  assert.equal(print.state, "no");
});

test("a developer who buys doesn't count against the coin", () => {
  const r = check({
    rec: jup({ devMints: 3, devMigrations: 2 }),
    dev: { buys: 3, sells: 0 },
  });
  assert.equal(r.state, "yes");
  assert.ok(part(r, "developer").notes.some((n) => /3 buys, no sells/.test(n)));
});

test("many launches with many graduates is mixed, not good", () => {
  const r = check({ rec: jup({ devMints: 13, devMigrations: 7 }) });
  assert.equal(part(r, "developer").state, "mixed");
});

test("someone else's post as the only link is no offering", () => {
  const r = check({
    project: {
      websites: [],
      x: "https://x.com/toly/status/2137754960691675313",
      socials: ["x"],
    },
  });
  assert.equal(part(r, "offering").state, "bad");
  const none = { websites: [], x: null, socials: [] };
  const early = check({ project: none, early: true });
  assert.equal(part(early, "offering").state, "unknown");
});

test("what isn't read is unknown or not yet proven, never legit", () => {
  assert.equal(legitCheck({}, NOW).state, "unknown");
  assert.equal(check({ project: null }).state, "unknown");
  const young = check({ market: { ...market, born: NOW - 3_600_000 * 5 } });
  assert.equal(young.state, "partly");
  const noHolders = check({ market: { ...market, holders: null } });
  assert.equal(noHolders.state, "partly");
  // An organic score of 0 mostly means not rated.
  assert.equal(check({ rec: jup({}, { organicScore: 0 }) }).state, "yes");
});

test("a verified coin that no launchpad made isn't judged by its launch wallet", () => {
  const r = check({
    project: { ...project, websites: [], verified: true },
    rec: jupRecord({ audit: { devMints: 1151 }, organicScore: 90 }),
  });
  assert.equal(part(r, "developer").state, "unknown");
  assert.equal(r.state, "yes");
});
