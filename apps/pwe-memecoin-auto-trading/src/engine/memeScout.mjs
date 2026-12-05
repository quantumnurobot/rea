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
  if (unknown >= 3) {
    score += 10;
    flags.push("holder stats unknown");
  }
  score = Math.min(100, score);
  return { score, grade: gradeFor(score), flags };
}
