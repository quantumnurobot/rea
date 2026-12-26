// 🎭 Launch desk, the developer half of Developer + Trader (Eugenius,
// 2026-12-23): one PWE coin a day on Solana with PWE3D first, what pump.fun
// pays a creator, and rules for the dev wallet that buyers can check.
// Pure functions, unit tested. Nothing here deploys, signs or sends.

// His launch order (2026-12-19): PWE3D is the main attraction, then one a day.
export const LAUNCH_ORDER = [
  "PWE3D",
  "PWEVETTERLAND",
  "PWEDATING",
  "PWEMEMEAUTO",
  "PWEBFP",
  "PWEFXAUTO",
  "PWELOCK",
  "PWESNMR",
  "PWEVVUE",
];

// start: "2027-01-10" -> [{ symbol, date }], dates in local time.
export function schedule(start, order = LAUNCH_ORDER) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start || "");
  return order.map((symbol, i) => ({
    symbol,
    date: m ? new Date(+m[1], +m[2] - 1, +m[3] + i) : null,
  }));
}

export const CHECKS = [
  ["story", "Name, artwork and story are my own"],
  ["practice", "Launch rehearsed in the simulator and on Solana devnet"],
  ["wallet", "Dev wallet is new and never used for trading"],
  ["rules", "Dev-wallet rules published before launch"],
  ["supply", "Team share and first dev buy published"],
  ["authority", "Mint and freeze authority are off"],
  [
    "liquidity",
    "Liquidity can't be pulled (pump.fun curve, or burned / locked)",
  ],
  ["lawyer", "A lawyer looked at it"],
];
export const checksDone = (done = {}) => CHECKS.filter(([k]) => done[k]).length;

// pump.fun's creator fee for SOL-paired coins, as a share of every trade.
// Source: pump.fun/docs/fees, page dated 2026-12-07. [market cap under, %]
export const FEES_AS_OF = "7 Dec 2026";
const TIERS = [
  [420, 0.3],
  [1470, 0.95],
  [2460, 0.9],
  [3440, 0.85],
  [4420, 0.8],
  [9820, 0.75],
  [14740, 0.7],
  [19650, 0.65],
  [24560, 0.6],
  [29470, 0.55],
  [34380, 0.5],
  [39300, 0.45],
  [44210, 0.4],
  [49120, 0.35],
  [54030, 0.3],
  [58940, 0.275],
  [63860, 0.25],
  [68770, 0.225],
  [73681, 0.2],
  [78590, 0.175],
  [83500, 0.15],
  [88400, 0.125],
  [93330, 0.1],
  [98240, 0.075],
  [Infinity, 0.05],
];
export const creatorFeePct = (mcSol) =>
  mcSol >= 0 ? TIERS.find(([under]) => mcSol < under)[1] : null;

// Only coins that trade on pump.fun or PumpSwap pay it.
export const paysCreator = (dex) => /^pump/i.test(dex || "");

// { pct, usd } for a day's volume at one market cap, or null.
export function creatorFees({ volumeUsd, mcUsd, solUsd }) {
  if (!(volumeUsd >= 0) || !(mcUsd >= 0) || !(solUsd > 0)) return null;
  const pct = creatorFeePct(mcUsd / solUsd);
  return { pct, usd: (volumeUsd * pct) / 100 };
}

export const RULE_DEFAULTS = {
  teamPct: 5,
  waitDays: 30,
  maxSellPct: 1,
  noticeH: 24,
};
const LIMITS = {
  teamPct: [0, 100],
  waitDays: [0, 3650],
  maxSellPct: [0, 100],
  noticeH: [0, 720],
};
export function cleanRules(r = {}) {
  const out = {};
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) {
    const v = Number(r[k]);
    out[k] =
      r[k] !== "" && r[k] != null && v >= lo && v <= hi ? v : RULE_DEFAULTS[k];
  }
  return out;
}
// The text to post. It is a promise, so it says only what the rules say.
export function rulesText(symbol, rules, devWallet = "") {
  const r = cleanRules(rules);
  return [
    `$${symbol} dev-wallet rules`,
    `Dev wallet: ${devWallet || "(add your public address)"}`,
    `1. The team holds ${r.teamPct}% of the supply, all in this wallet.`,
    `2. No team sales for the first ${r.waitDays} days.`,
    `3. After that, at most ${r.maxSellPct}% of the supply is sold per day.`,
    `4. Every sale is announced ${r.noticeH} hours before it happens.`,
    `5. I don't trade $${symbol} from any other wallet.`,
    `$${symbol} is a meme coin made for fun. It can go to zero.`,
  ].join("\n");
}

// The line between the two halves -> the problems found.
export function walletProblems({ coins = [], trading = [], leaders = [] }) {
  const out = [];
  const trade = new Set(trading.filter(Boolean));
  const lead = new Set(leaders.filter(Boolean));
  for (const c of coins) {
    if (!c.dev) continue;
    if (trade.has(c.dev))
      out.push(`$${c.symbol}: the dev wallet is your trading wallet`);
    if (lead.has(c.dev))
      out.push(`$${c.symbol}: the dev wallet is on your leader list`);
  }
  return out;
}
