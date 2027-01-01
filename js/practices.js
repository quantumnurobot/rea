// 🧪 The 12 practices (Eugenius, 2026-12-28: "a table of practices ... for
// creators and developers and traders and tell me what categories they are in
// for data observing purposes", then "yes and even for 30 minutes to 1 hour").
//
// Each practice compares two or three choices side by side. Every 20 seconds of
// a run it adds one made-up result per choice, so a longer run holds more data:
// 45 results per choice in 15 minutes, 90 in 30, 180 in an hour.
//
// Where the numbers come from (`basis`):
//   pool      the pool arithmetic every real pool of this kind follows
//   coins     the simulator's own made-up coins, with its fees and delay
//   buyers    made-up buyers. How they react is drawn at random each round and
//             kept hidden until the round ends. Sometimes the choices are
//             truly equal. So these six train reading data; they can't
//             say which story or posting time works for real people.
//
// Pure functions of (practice, seed, step): no clock, no storage, no network.

import { AGENT_DEFAULTS, decideExit } from "./agents.js?v=10b6c9e6";
import { launchBundle } from "./devwatch.js?v=10b6c9e6";
import { rugVerdict } from "./rugguard.js?v=10b6c9e6";
import { NATIVE, PWE_POOL_SOL, pathCoin } from "./sim.js?v=10b6c9e6";

export const LENGTHS_MIN = [15, 30, 60];
export const STEP_S = 20;
export const stepsIn = (minutes) => Math.floor((minutes * 60) / STEP_S);
export const FEW = 15; // fewer results than this: no reading yet

export const ROLES = {
  creator: "Creator",
  developer: "Developer",
  trader: "Trader",
};
export const BASIS = {
  buyers: "Made-up buyers",
  pool: "Pool arithmetic",
  coins: "Simulator coins",
};

// ---------- random numbers ----------
function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
// One stream per practice, seed and step, so step 50 is the same whether or not
// steps 1-49 were ever looked at.
function stream(id, seed, k) {
  let a = hash(`${id}|${seed}|${k}`);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (r) =>
  Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
const count = (r, mean) => {
  const stop = Math.exp(-mean);
  let n = 0;
  for (let p = r(); p > stop; p *= r()) n++;
  return n;
};
const pick = (r, list) => list[Math.floor(r() * list.length)];

// ---------- trading one simulator coin ----------
const BOT_FEE = 0.01;
const POOL_FEE = 0.003;
const NET_FEE = [0.3, 1.5]; // dollars, each way
const DELAY_S = 2;
const SEEN_S = 30; // new coins showed up 7 to 38 s after launch (checked 2026-12-26)
const LAST = 7200;

// Buys `usd` of a coin `at` seconds after launch and sells when rule() says so,
// at the price 2 seconds later. net: dollars made or lost.
export function tradeCoin(coin, { usd, at, rule, maxS = 1800 }, r) {
  const net = () => NET_FEE[0] + r() * (NET_FEE[1] - NET_FEE[0]);
  const i = Math.min(LAST, at + DELAY_S);
  const slipIn = Math.min(0.9, usd / Math.max(1, coin.liquidity(i)));
  const paid = usd * (1 - BOT_FEE - POOL_FEE) * (1 - slipIn);
  const tokens = paid / coin.price[i];
  const entry = usd / tokens; // costs included, as the wallet sees it
  let peak = coin.price[i];
  let out = Math.min(LAST, i + maxS);
  for (let t = i + 1; t < out; t++) {
    peak = Math.max(peak, coin.price[t]);
    if (
      rule({ px: coin.price[t], peak, bought: coin.price[i], entry, s: t - i })
    )
      out = t;
  }
  const j = Math.min(LAST, out + DELAY_S);
  const worth = tokens * coin.price[j];
  const slipOut = Math.min(0.9, worth / Math.max(1, coin.liquidity(j)));
  const back = Math.max(
    0,
    worth * (1 - BOT_FEE - POOL_FEE) * (1 - slipOut) - net(),
  );
  let top = 0;
  for (let t = i; t <= Math.min(LAST, i + maxS); t++)
    top = Math.max(top, coin.price[t]);
  return {
    net: back - usd - net(),
    slipPct: slipIn * 100,
    keptPct: Math.min(100, (coin.price[j] / top) * 100),
  };
}

// 🏁 Begin's own exit.
const beginExit = ({ px, peak, entry, s }) =>
  decideExit(
    {
      costEth: entry,
      peakPct: (peak / entry - 1) * 100,
      openedAt: 0,
    },
    px,
    s,
    AGENT_DEFAULTS,
  ).exit;
const stopLoss = ({ px, bought }) => px <= bought * 0.6;

// What a careful buyer can see at launch; the coin's fate is not among it.
export function launchCheck(coin) {
  const b = launchBundle(coin.firstBuys);
  if (b.bundled) return { pass: false, why: "bundled launch" };
  if (!coin.info) return { pass: false, why: "no published profile" };
  const top10 = Number(coin.info.holders.distribution_percentage.top_10);
  const v = rugVerdict({ top10 });
  return { pass: v.pass, why: v.fails[0] || "" };
}
const BAD = new Set(["rug", "slowrug", "bundle"]);
const GOOD = new Set(["runner", "pullback"]);

const POOL_USD = PWE_POOL_SOL * NATIVE.solana.usd; // the SOL side
const x3 = 60 / STEP_S; // per step -> per minute

// extra: the other numbers to observe. f(rows) reads one choice's results.
const sum = (rows, k) => rows.reduce((s, o) => s + (o[k] || 0), 0);
const avg = (k) => (rows) => sum(rows, k) / rows.length;

// ---------- the table ----------
// draw(r): the round's hidden reaction, { best: [choices that truly lead] , … }.
// step(r, hidden): one result per choice; v is the number compared.
export const PRACTICES = [
  {
    id: "story",
    role: "creator",
    name: "Test two stories for one coin",
    category: "Narrative",
    observe: "Which story draws more buyers",
    basis: "buyers",
    arms: ["Story A", "Story B"],
    metric: "Buyers per minute",
    unit: "num",
    better: "high",
    how: "Each story is shown to about 120 visitors a minute. About 5 in 100 buy; one story may get more.",
    draw(r) {
      const lift = pick(r, [1, 1.35, 1.7]);
      const win = r() < 0.5 ? 0 : 1;
      return { lift, win, best: lift === 1 ? [0, 1] : [win] };
    },
    step: (r, h) =>
      [0, 1].map((a) => {
        const seen = count(r, 40);
        const buys = count(r, seen * 0.05 * (a === h.win ? h.lift : 1));
        return { v: buys * x3, seen, buys };
      }),
    extra: [
      {
        label: "Buyers per 100 visitors",
        unit: "num",
        f: (o) => (sum(o, "buys") / sum(o, "seen")) * 100,
      },
    ],
  },
  {
    id: "hype",
    role: "creator",
    name: "Launch with high vs low hype",
    category: "Sentiment",
    observe: "Mentions against buys",
    basis: "buyers",
    arms: ["High hype", "Low hype"],
    metric: "Buys per minute",
    unit: "num",
    better: "high",
    how: "High hype always gets about 5 times the mentions. In some rounds that brings buyers, in others the mentions are only noise.",
    draw(r) {
      const lift = pick(r, [1, 1, 1.4, 1.7]);
      return { lift, best: lift === 1 ? [0, 1] : [0] };
    },
    step: (r, h) =>
      [30, 6].map((mean, a) => {
        const mentions = count(r, mean);
        const buys = count(r, 2 * (a ? 1 : h.lift));
        return { v: buys * x3, mentions, buys };
      }),
    extra: [
      {
        label: "Mentions per minute",
        unit: "num",
        f: (o) => avg("mentions")(o) * x3,
      },
      {
        label: "Buys per 100 mentions",
        unit: "num",
        f: (o) => (sum(o, "buys") / sum(o, "mentions")) * 100,
      },
    ],
  },
  {
    id: "posttime",
    role: "creator",
    name: "Post at different times",
    category: "Attention",
    observe: "Minutes from post to first buys",
    basis: "buyers",
    arms: ["9 AM", "1 PM", "8 PM"],
    metric: "Minutes to first buy",
    unit: "min",
    better: "low",
    how: "Each result is one made-up post at that time of day. In some rounds one time is faster, in others all three are the same.",
    draw(r) {
      const speed = pick(r, [1, 1.6, 2.2]);
      const win = Math.floor(r() * 3);
      return { speed, win, best: speed === 1 ? [0, 1, 2] : [win] };
    },
    step: (r, h) =>
      [0, 1, 2].map((a) => {
        const mean = 6 / (a === h.win ? h.speed : 1);
        const v = Math.min(30, -Math.log(1 - r()) * mean);
        return { v, fast: v <= 2 ? 1 : 0 };
      }),
    extra: [
      {
        label: "Posts with a buy inside 2 minutes",
        unit: "pct",
        f: (o) => avg("fast")(o) * 100,
      },
    ],
  },
  {
    id: "community",
    role: "creator",
    name: "Keep holders after day 1",
    category: "Community",
    observe: "Holders who stay or leave",
    basis: "buyers",
    arms: ["Daily updates", "No updates"],
    metric: "Holders still in after day 1",
    unit: "pct",
    better: "high",
    how: "Each result is a group of 25 made-up holders one made-up day later. About 3 in 10 stay; updates may keep more.",
    draw(r) {
      const lift = pick(r, [0, 0.07, 0.12]);
      return { lift, best: lift ? [0] : [0, 1] };
    },
    step: (r, h) =>
      [h.lift, 0].map((lift) => {
        let stay = 0;
        for (let i = 0; i < 25; i++) if (r() < 0.3 + lift) stay++;
        return { v: stay * 4, left: 25 - stay };
      }),
    extra: [
      {
        label: "Left, out of 25 holders",
        unit: "num",
        f: avg("left"),
      },
    ],
  },
  {
    id: "pool",
    role: "developer",
    name: "Start with small vs large pools",
    category: "Liquidity",
    observe: "Price move per $100 bought",
    basis: "pool",
    arms: ["2 SOL pool", "10 SOL pool", "50 SOL pool"],
    metric: "Price move from a $100 buy",
    unit: "pct",
    better: "low",
    how: `Exact arithmetic of a standard pool (SOL at $${NATIVE.solana.usd}), while other people's trades move the pool up and down.`,
    step(r) {
      const drift = Math.exp(normal(r) * 0.35);
      return [2, 10, 50].map((sol) => {
        const x = sol * NATIVE.solana.usd * drift;
        const after = x + 100 * (1 - POOL_FEE);
        const tokens = 1 - x / after;
        const y = 1 - tokens;
        const back = after - (after * y) / (y + tokens * (1 - POOL_FEE));
        return { v: ((after / x) ** 2 - 1) * 100, back };
      });
    },
    extra: [
      {
        label: "$100 bought and sold straight back",
        unit: "usd",
        f: avg("back"),
      },
    ],
  },
  {
    id: "team",
    role: "developer",
    name: "Compare team shares",
    category: "Token supply",
    observe: "Share held by the top 10 wallets",
    basis: "pool",
    arms: ["Team holds 5%", "Team holds 20%", "Team holds 40%"],
    metric: "Held by the top 10 wallets",
    unit: "pct",
    better: "low",
    how: "Each result is one made-up coin: 3 team wallets, 30% of the supply in the pool, the rest spread over 150 buyers of uneven size. The rug check is the terminal's own.",
    step(r) {
      const weights = Array.from({ length: 150 }, () => (1 - r()) ** -0.7);
      const all = weights.reduce((s, w) => s + w, 0);
      return [5, 20, 40].map((team) => {
        const wallets = [
          team * 0.5,
          team * 0.3,
          team * 0.2,
          ...weights.map((w) => (w / all) * (70 - team)),
        ].sort((a, b) => b - a);
        const top10 = wallets.slice(0, 10).reduce((s, w) => s + w, 0);
        const pass = rugVerdict({ top10, dev: team, lpSafe: 100 }).pass;
        return {
          v: top10,
          pass: pass ? 100 : 0,
          drop: (1 - (30 / (30 + team)) ** 2) * 100,
        };
      });
    },
    extra: [
      { label: "Passes the rug check", unit: "pct", f: avg("pass") },
      {
        label: "Price fall if the team sells it all",
        unit: "pct",
        f: avg("drop"),
      },
    ],
  },
  {
    id: "lock",
    role: "developer",
    name: "Lock or burn liquidity, or neither",
    category: "Trust and safety",
    observe: "Rug check result, buyer count",
    basis: "buyers",
    arms: ["Locked", "Burned", "Neither"],
    metric: "Buyers per coin",
    unit: "num",
    better: "high",
    how: "The rug check is the terminal's own. How many buyers look at it before buying is made up and changes each round.",
    draw(r) {
      const careful = pick(r, [0, 0.3, 0.6]);
      return { careful, best: careful ? [0, 1] : [0, 1, 2] };
    },
    step: (r, h) =>
      [95, 100, 0].map((lpSafe) => {
        const pass = rugVerdict({ lpSafe, top10: 25, dev: 5 }).pass;
        return {
          v: count(r, 20 * (pass ? 1 : 1 - h.careful)),
          pass: pass ? 100 : 0,
        };
      }),
    extra: [{ label: "Passes the rug check", unit: "pct", f: avg("pass") }],
  },
  {
    id: "devsell",
    role: "developer",
    name: "Sell on a published schedule",
    category: "Developer activity",
    observe: "Price before and after each sell",
    basis: "buyers",
    arms: ["Published, in 5 steps", "Unannounced, at once"],
    metric: "Price change, before to after",
    unit: "pct",
    better: "high",
    how: "Both sell the same 5% of the pool's tokens. Holders may sell after a surprise, or sell ahead of a published date. How many do is made up and changes each round.",
    draw(r) {
      const [ahead, scared] = pick(r, [
        [0.3, 1.5],
        [0.8, 0.8],
        [1.5, 0.3],
      ]);
      return {
        ahead,
        scared,
        best: ahead === scared ? [0, 1] : ahead < scared ? [0] : [1],
      };
    },
    step(r, h) {
      // Tokens in the pool, 1 at the start; price goes with 1 / tokens².
      const run = (sells, extra) => {
        let y = 1;
        let worst = 0;
        for (const s of sells) {
          const before = y;
          y += s;
          worst = Math.min(worst, (before / y) ** 2 - 1);
          y *= Math.exp(normal(r) * 0.02); // everyone else, in between
        }
        y += 0.05 * extra * (0.5 + r());
        return { v: ((1 / y) ** 2 - 1) * 100, worst: worst * 100 };
      };
      return [
        run([0.01, 0.01, 0.01, 0.01, 0.01], h.ahead),
        run([0.05, 0, 0, 0, 0], h.scared),
      ];
    },
    extra: [
      {
        label: "Fall from the biggest single sell",
        unit: "pct",
        f: avg("worst"),
      },
    ],
  },
  {
    id: "entry",
    role: "trader",
    name: "Buy at 0, 60 and 120 seconds",
    category: "Entry timing",
    observe: "Result by delay",
    basis: "coins",
    arms: ["At once", "After 60 s", "After 120 s"],
    metric: "Result per $30 trade",
    unit: "usd±",
    better: "high",
    how: "All three buy the same made-up coin and use Begin's exits. Fees, price impact and a 2 second delay are taken off.",
    step(r, _h, coin) {
      return [0, 60, 120].map((at) => {
        const t = tradeCoin(coin, { usd: 30, at, rule: beginExit }, r);
        return { v: t.net, won: t.net > 0 ? 100 : 0 };
      });
    },
    extra: [{ label: "Trades that made money", unit: "pct", f: avg("won") }],
  },
  {
    id: "exit",
    role: "trader",
    name: "Sell at wave 1 vs trailing stop",
    category: "Exits",
    observe: "Gain kept from the top",
    basis: "coins",
    arms: ["Sell at wave 1", "Trailing stop"],
    metric: "Sold at, as % of the top price",
    unit: "pct",
    better: "high",
    how: "Wave 1 sells on the first 8% dip once the coin is up 25%. The trailing stop sells 25% under the highest price. Both cut a 40% loss, and both buy 30 seconds after launch.",
    step(r, _h, coin) {
      const rules = [
        (o) =>
          stopLoss(o) || (o.peak >= o.bought * 1.25 && o.px <= o.peak * 0.92),
        (o) => stopLoss(o) || o.px <= o.peak * 0.75,
      ];
      return rules.map((rule) => {
        const t = tradeCoin(coin, { usd: 30, at: SEEN_S, rule }, r);
        return { v: t.keptPct, net: t.net };
      });
    },
    extra: [{ label: "Result per $30 trade", unit: "usd±", f: avg("net") }],
  },
  {
    id: "size",
    role: "trader",
    name: "Trade $10, $30 and $150",
    category: "Risk and size",
    observe: "Largest loss, price slippage",
    basis: "coins",
    arms: ["$10", "$30", "$150"],
    metric: "Result, % of the trade",
    unit: "pct±",
    better: "high",
    how: `The same made-up coin and exits, bought 30 seconds after launch from a ${PWE_POOL_SOL} SOL pool. Small trades lose more to flat fees, big ones to slippage.`,
    step(r, _h, coin) {
      return [10, 30, 150].map((usd) => {
        const t = tradeCoin(coin, { usd, at: SEEN_S, rule: beginExit }, r);
        return { v: (t.net / usd) * 100, net: t.net, slip: t.slipPct };
      });
    },
    extra: [
      {
        label: "Largest loss",
        unit: "usd±",
        f: (o) => Math.min(0, ...o.map((x) => x.net)),
      },
      { label: "Price slippage on the buy", unit: "pct", f: avg("slip") },
    ],
  },
  {
    id: "rugs",
    role: "trader",
    name: "Mix good coins with rugs",
    category: "Rug detection",
    observe: "Rugs avoided, good coins missed",
    basis: "coins",
    arms: ["Check first", "Buy everything"],
    metric: "Coins judged right",
    unit: "pct",
    better: "high",
    only: new Set([...BAD, ...GOOD]),
    how: "Right means a rug skipped or a good coin bought. Check first skips bundled launches, coins with no profile and coins where 10 wallets hold too much. In the simulator a rug climbs before it falls, so quick buys of a rug can still pay. Real ones often leave no time to sell.",
    step(r, _h, coin) {
      const t = tradeCoin(coin, { usd: 30, at: SEEN_S, rule: beginExit }, r);
      const rug = BAD.has(coin.type);
      return [launchCheck(coin).pass, true].map((buy) => ({
        v: buy !== rug ? 100 : 0,
        net: buy ? t.net : 0,
        rug: rug ? 1 : 0,
        dodged: rug && !buy ? 1 : 0,
        good: rug ? 0 : 1,
        missed: !rug && !buy ? 1 : 0,
      }));
    },
    extra: [
      {
        label: "Rugs avoided",
        unit: "pct",
        f: (o) => (sum(o, "dodged") / (sum(o, "rug") || 1)) * 100,
      },
      {
        label: "Good coins missed",
        unit: "pct",
        f: (o) => (sum(o, "missed") / (sum(o, "good") || 1)) * 100,
      },
      {
        label: "Result per coin offered, $30 each",
        unit: "usd±",
        f: avg("net"),
      },
    ],
  },
];
export const practice = (id) => PRACTICES.find((p) => p.id === id);

// ---------- one round ----------
export const hiddenOf = (p, seed) => p.draw?.(stream(p.id, seed, "hidden"));

// Results number `from` to `to` - 1, one row of choices per step.
export function results(p, seed, from, to) {
  const hidden = hiddenOf(p, seed);
  const out = [];
  for (let k = from; k < to; k++) {
    const r = stream(p.id, seed, k);
    let coin = null;
    for (let i = 0; p.basis === "coins" && !coin; i++) {
      coin = pathCoin(hash(`${p.id}|${seed}|${k}|coin${i}`));
      if (p.only && !p.only.has(coin.type)) coin = null;
    }
    out.push(p.step(r, hidden, coin));
  }
  return out;
}

// Which choices lead. A choice falls behind when it trails the best one by more
// than about two standard errors, measured result by result; with three
// choices the bar is a little higher because there are more ways to be fooled.
export function read(p, rows) {
  const n = rows.length;
  const arms = p.arms.map((label, a) => {
    const own = rows.map((row) => row[a]);
    return {
      label,
      mean: n ? sum(own, "v") / n : null,
      extra: p.extra.map((e) => (n ? e.f(own) : null)),
    };
  });
  if (n < FEW) return { n, arms, state: "few", lead: [] };
  const sign = p.better === "high" ? 1 : -1;
  const best = arms.reduce(
    (b, x, i) => (sign * (x.mean - arms[b].mean) > 0 ? i : b),
    0,
  );
  const z = arms.length > 2 ? 2.4 : 2;
  const lead = arms
    .map((_, i) => i)
    .filter((i) => {
      if (i === best) return true;
      const d = rows.map((row) => sign * (row[best].v - row[i].v));
      const m = d.reduce((s, x) => s + x, 0) / n;
      const sd = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
      return m <= z * (sd / Math.sqrt(n));
    });
  return {
    n,
    arms,
    best,
    lead,
    state: lead.length === arms.length ? "close" : "clear",
  };
}

const join = (list) =>
  list.length < 2
    ? list.join("")
    : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
export function verdictText(p, r) {
  if (r.state === "few") return `Collecting (${r.n} of ${FEW})`;
  if (r.state === "close") return "Too close to call";
  return `${join(r.lead.map((i) => p.arms[i]))} ahead`;
}

// Made-up buyers only, once the round is over: was the reading right?
export function check(p, seed, r) {
  const h = hiddenOf(p, seed);
  if (!h || r.state === "few") return null;
  const names = join(h.best.map((i) => p.arms[i]));
  const truth =
    h.best.length === p.arms.length ? "no real difference" : `${names} better`;
  const same =
    h.best.length === r.lead.length && h.best.every((i) => r.lead.includes(i));
  const fooled = h.best.some((i) => !r.lead.includes(i));
  return { truth, result: same ? "right" : fooled ? "fooled" : "missed" };
}

// ---------- the record ----------
export function record(p, seed, minutes, rows, at) {
  const r = read(p, rows);
  const c = check(p, seed, r);
  return {
    at,
    id: p.id,
    minutes,
    seed,
    n: r.n,
    means: r.arms.map((a) => +a.mean.toPrecision(5)),
    extra: r.arms.map((a) => a.extra.map((x) => +x.toPrecision(5))),
    lead: r.lead,
    verdict: verdictText(p, r),
    ...(c ? { truth: c.truth, check: c.result } : {}),
  };
}

// All finished rounds of one practice: how often each choice was alone in front.
export function tally(p, log) {
  const mine = log.filter((x) => x.id === p.id);
  return {
    rounds: mine.length,
    results: mine.reduce((s, x) => s + x.n, 0),
    wins: p.arms.map(
      (_, i) =>
        mine.filter((x) => x.lead.length < p.arms.length && x.lead.includes(i))
          .length,
    ),
    close: mine.filter((x) => x.lead.length === p.arms.length).length,
    right: mine.filter((x) => x.check === "right").length,
    checked: mine.filter((x) => x.check).length,
  };
}

const cell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
// One line per choice, so a spreadsheet can filter and chart it.
export function toCsv(log) {
  const head =
    "finished,role,practice,category,source,minutes,results,choice,measure,value,leads,verdict,hidden answer,reading";
  const lines = log.flatMap((x) => {
    const p = practice(x.id);
    if (!p) return [];
    return p.arms.flatMap((arm, a) =>
      [
        [p.metric, x.means[a]],
        ...p.extra.map((e, i) => [e.label, x.extra[a][i]]),
      ].map(([measure, value]) =>
        [
          new Date(x.at).toISOString(),
          ROLES[p.role],
          p.name,
          p.category,
          `simulated: ${BASIS[p.basis].toLowerCase()}`,
          x.minutes,
          x.n,
          arm,
          measure,
          value,
          x.lead.includes(a) && x.lead.length < p.arms.length ? "yes" : "no",
          x.verdict,
          x.truth,
          x.check,
        ]
          .map(cell)
          .join(","),
      ),
    );
  });
  return `${[head, ...lines].join("\n")}\n`;
}
