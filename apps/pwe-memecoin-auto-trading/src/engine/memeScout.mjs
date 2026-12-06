// Meme Scout: rug-risk score (0 = clean, 100 = worst) with plain-language flags.

const RULES = [
  // [test(token, age) -> bool | null(unknown), points, flag]
  [(t) => t.rugged, 100, "RUGGED — liquidity pulled"],
  [(t) => t.devSold, 30, "dev sold"],
  [(t) => t.liquidityUsd < 5000, 30, "tiny liquidity"],
  [
    (t) => t.liquidityUsd >= 5000 && t.liquidityUsd < 10000,
    15,
    "thin liquidity",
  ],
  [
    (t) => (t.top10Pct == null ? null : t.top10Pct > 35),
    20,
    "top-10 hold >35%",
  ],
  [(t) => (t.devPct == null ? null : t.devPct > 10), 20, "dev holds >10%"],
  [(t) => (t.sniperPct == null ? null : t.sniperPct > 20), 10, "snipers >20%"],
  [(t) => (t.bundlePct == null ? null : t.bundlePct > 25), 15, "bundled >25%"],
  [
    (t) => (t.insiderPct == null ? null : t.insiderPct > 15),
    10,
    "insiders >15%",
  ],
  [
    (t) => !t.socials.x && !t.socials.telegram && !t.socials.website,
    15,
    "no socials",
  ],
  [(t, age) => age < 60, 5, "under 1 minute old"],
];

// Trench checks: each returns a flag string when it fires, or null. A coin without the
// data (e.g. a live coin from a feed that lacks it) simply skips the check.
const SOL_USD = 150;
export const CHECK_RULES = [
  [
    "devSerial",
    30,
    (t) => {
      const h = t.dev?.history;
      return h && h.launches >= 20 && h.migrated / h.launches < 0.01
        ? `serial dev: ${h.launches} launches, ${h.migrated} migrated`
        : null;
    },
  ],
  [
    "devRugs",
    25,
    (t) =>
      t.dev?.history?.rugged >= 2
        ? `dev rugged ${t.dev.history.rugged} coins before`
        : null,
  ],
  [
    "sameFunder",
    15,
    (t) =>
      t.sameFunderPct > 25
        ? `${t.sameFunderPct}% of holders funded by one wallet`
        : null,
  ],
  [
    "lowFees",
    20,
    (t, age) =>
      t.feesPaidSol != null &&
      t.mcapUsd > 15000 &&
      age > 60 &&
      (t.feesPaidSol * SOL_USD) / t.mcapUsd < FEE_RATIO_MIN
        ? `low fees for its market cap (${t.feesPaidSol.toFixed(2)} SOL)`
        : null,
  ],
  [
    "topHolder",
    10,
    (t) => (t.topHolderPct > 5 ? `one wallet holds ${t.topHolderPct}%` : null),
  ],
  [
    "earlySelling",
    10,
    (t) =>
      t.earlySoldPct > 50
        ? `early buyers sold ${Math.round(t.earlySoldPct)}%`
        : null,
  ],
  [
    "copycat",
    5,
    (t) =>
      t.priorDeploys >= 3
        ? `copycat: ${t.priorDeploys} earlier ${t.symbol} coins`
        : null,
  ],
  [
    "deadFromHigh",
    20,
    (t) =>
      t.athUsd > 0 && t.priceUsd < t.athUsd * 0.1 && t.volume5mUsd < 2000
        ? "down 90%+ from its high, no volume"
        : null,
  ],
];
export const FEE_RATIO_MIN = 0.0025;

/** Every trench check for one coin, fired or not (for the Trench Checks tab). */
export function trenchChecks(token, now) {
  const age = now - token.createdAt;
  return CHECK_RULES.map(([id, pts, test]) => ({
    id,
    pts,
    flag: test(token, age),
  }));
}

export function gradeFor(score) {
  if (score < 25) return "LOW";
  if (score < 50) return "MED";
  if (score < 75) return "HIGH";
  return "EXTREME";
}

export function scoreToken(token, now) {
  const age = now - token.createdAt;
  let score = 0;
  let unknown = 0;
  const flags = [];
  for (const [test, pts, flag] of RULES) {
    const hit = test(token, age);
    if (hit === null) unknown++;
    else if (hit) {
      score += pts;
      flags.push(flag);
    }
  }
  for (const [, pts, test] of CHECK_RULES) {
    const flag = test(token, age);
    if (flag) {
      score += pts;
      flags.push(flag);
    }
  }
  if (unknown >= 3) {
    score += 10;
    flags.push("holder stats unknown");
  }
  score = Math.min(100, score);
  return { score, grade: gradeFor(score), flags };
}
