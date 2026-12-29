import { test } from "node:test";
import assert from "node:assert/strict";
import * as ag from "../js/agents.js";

const cfg = { ...ag.AGENT_DEFAULTS };

test("exit rules: take profit, stop, drawdown, time limit", () => {
  const pos = { costEth: 1, openedAt: 0 };
  assert.match(ag.decideExit(pos, 2.5, 10, cfg).reason, /take profit/);
  assert.match(ag.decideExit(pos, 0.6, 10, cfg).reason, /stop loss/);
  // Peak +120% armed the drawdown; 2.2 -> 1.6 is −27% from the peak.
  const dd = ag.decideExit({ ...pos, peakPct: 120 }, 1.6, 10, cfg);
  assert.match(dd.reason, /drawdown/);
  // Not armed below +100%: no drawdown exit.
  assert.equal(
    ag.decideExit({ ...pos, peakPct: 80 }, 1.3, 10, cfg).exit,
    false,
  );
  assert.match(ag.decideExit(pos, 1.1, 600, cfg).reason, /time limit/);
});

test("operator list parses the .env format", () => {
  const ops = ag.parseOperators(
    "0xAbCdEf0123456789abcdef0123456789ABCDEF01:0.057-0.174:fresh:sprayer\nnot-an-address",
  );
  assert.equal(ops.length, 1);
  assert.equal(ops[0].address, "0xabcdef0123456789abcdef0123456789abcdef01");
  assert.equal(ops[0].minEth, 0.057);
  assert.equal(ops[0].maxEth, 0.174);
  assert.equal(ops[0].freshOnly, true);
  assert.equal(ops[0].label, "sprayer");
});

test("guard: GoPlus flags and taxes fail, clean pass", () => {
  const t = "0x1111111111111111111111111111111111111111";
  const gp = (r) => ({ result: { [t]: r } });
  const hpOk = {
    simulationSuccess: true,
    simulationResult: { buyTax: 1, sellTax: 2 },
  };
  const ok = ag.verdict(
    {
      honeypot: ag.readHoneypot(hpOk),
      goplus: ag.readGoPlus(gp({ is_honeypot: "0" }), t),
    },
    cfg,
  );
  assert.equal(ok.pass, true);
  const bad = ag.verdict(
    {
      honeypot: ag.readHoneypot(hpOk),
      goplus: ag.readGoPlus(gp({ hidden_owner: "1", sell_tax: "0.3" }), t),
    },
    cfg,
  );
  assert.equal(bad.pass, false);
  assert.ok(bad.reasons.some((r) => /hidden owner/.test(r)));
  assert.ok(bad.reasons.some((r) => /sell tax 30/.test(r)));
  const none = ag.verdict(
    { honeypot: ag.readHoneypot(null), goplus: ag.readGoPlus({}, t) },
    cfg,
  );
  assert.equal(none.pass, false, "no check ran: no buy");
  assert.equal(
    ag.verdict({ honeypot: ag.readHoneypot(hpOk), excluded: true }, cfg).pass,
    false,
  );
});

test("funding tracker arms a fresh dev wallet and the token it creates", async () => {
  const op = "0x00000000000000000000000000000000000000aa";
  const dev = "0x00000000000000000000000000000000000000bb";
  const tok = "0x00000000000000000000000000000000000000cc";
  const now = Date.parse("2026-12-12T15:00:00Z");
  const iso = (s) => new Date(now - s * 1000).toISOString();
  const replies = {
    [`/addresses/${op}/transactions?filter=from`]: [
      {
        hash: "0x1",
        from: { hash: op },
        to: { hash: dev },
        value: "100000000000000000",
        timestamp: iso(60),
        block_number: 100,
      },
      {
        hash: "0x2",
        from: { hash: op },
        to: { hash: "0x00000000000000000000000000000000000000dd" },
        value: "5000000000000000000",
        timestamp: iso(60),
        block_number: 100,
      },
    ],
    [`/addresses/${dev}/transactions?filter=from`]: [
      {
        hash: "0x3",
        from: { hash: dev },
        to: null,
        created_contract: { hash: tok },
        value: "0",
        timestamp: iso(30),
        block_number: 150,
      },
    ],
    [`/addresses/${dev}/token-transfers?type=ERC-20`]: [],
  };
  const fetchFn = async (url) => {
    const path = url.replace(ag.BLOCKSCOUT, "");
    return { ok: true, json: async () => ({ items: replies[path] || [] }) };
  };
  const tr = ag.createTracker({ fetchFn, now: () => now });
  const armed = await tr.poll({
    operators: ag.parseOperators(`${op}:0.05-0.2:fresh:sprayer`),
    deployers: [],
    tokens: [],
  });
  assert.deepEqual(
    tr.devs().map((d) => d.wallet),
    [dev],
  );
  assert.deepEqual(
    armed.map((a) => a.token),
    [tok],
  );
  assert.ok(tr.events.some((e) => /armed dev wallet/.test(e.text)));
});

test("🏁 Begin on: Auto buys only its own snipes, your own buys still work", () => {
  assert.ok(
    ag.mayBuyInBegin(`${ag.SNIPE_WHY} TOKEN: Launch Scout: new pool 2m old`),
  );
  for (const why of [
    "Auto practice buy on 📣 PWE CALL LONG +5",
    "Auto practice buy on 📈 price over the EMAs 34/89",
    "Auto practice buy on ⚡ Flow: X 20 buys / 3 sells",
    "Auto practice buy on 🎭 Copy: a wallet bought X",
    "Auto practice buy on signal",
  ])
    assert.equal(ag.mayBuyInBegin(why), false, why);
  assert.ok(ag.mayBuyInBegin("Practice buy on signal"));
  assert.ok(ag.mayBuyInBegin("Voice practice buy"));
});

test("a snipe's targets split its own take profit", () => {
  assert.deepEqual(ag.snipeTargets(2, { takeProfitPct: 150 }), [3, 4, 5]);
  assert.equal(ag.snipeTargets(2, { takeProfitPct: 0 }), null);
  assert.equal(ag.snipeTargets(0, { takeProfitPct: 150 }), null);
});
