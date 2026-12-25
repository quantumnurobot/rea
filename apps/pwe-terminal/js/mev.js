// 🛡 MEV guard (Eugenius, 2026-12-22: "add MEV programming to the PWE
// Terminal ... MEV protection, priority fee and bribe tuning, and sandwich and
// bundle avoidance"). Defence only: nothing here front-runs anyone.
//   1. Sandwich model: what the best sandwich against this trade would take.
//   2. Tight slippage: the smallest minimum-price gap that still fills.
//   3. Priority fee and tip, capped against the size of the trade.
//   4. Sandwich bots seen in the pool's own trades.
// Pure functions, unit tested. The model is a plain x*y=k pool with the pool's
// dollar liquidity split in half, so its numbers are estimates.

export const MEV = {
  poolFeePct: 0.25, // a low pool fee makes the attack cheaper: the careful guess
  attackCostUsd: 0.1, // the attacker's own fees and tip for two trades
  floorBps: 50, // under 0.5% memecoin buys mostly fail
  moveMult: 2, // room for twice the usual second-to-second move
  windowS: 300, // look for sandwich bots in the last 5 minutes
  gapS: 2, // buy and sell-back this close together
  activeMin: 2, // this many sandwiches = bots are working this pool
  staleS: 15, // an older quote is refreshed before it is signed
  deadlineS: 180, // Base swaps expire after 3 minutes
  maxFeePct: 1, // priority fee + tip never above 1% of the trade
};

// Solana fees in SOL. "auto" lets Jupiter pick, never above these caps; the
// others are exact. Presets, not live market values.
export const SOL_FEES = {
  auto: { prio: 0.001, tip: 0.0005, type: "maxCap", label: "Auto" },
  fast: { prio: 0.0005, tip: 0.0005, type: "exactFee", label: "Fast" },
  turbo: { prio: 0.002, tip: 0.002, type: "exactFee", label: "Turbo" },
};
// Base: which share of recent transactions to outbid, and a cap in gwei.
export const BASE_FEES = {
  auto: { pct: 50, capGwei: 0.05 },
  fast: { pct: 75, capGwei: 0.2 },
  turbo: { pct: 95, capGwei: 1 },
};

// One sandwich with a front-run of `a` dollars against a buy of `x` dollars.
function attack(a, x, R, keep) {
  const ain = a * keep;
  const v = x * keep;
  const T1 = (R * R) / (R + ain);
  const got = R - T1; // the attacker's coins
  const out = (T1 * v) / (R + ain + v); // the victim's coins
  const back = got * keep;
  const X = R + ain + v;
  const gets = (X * back) / (T1 - out + back);
  return { out, profit: gets - a };
}

// Worst sandwich against a trade that accepts `slippageBps` less than quoted.
export function sandwichRisk({ usd, liquidity, slippageBps }, cfg = MEV) {
  const R = Number(liquidity) / 2;
  const x = Number(usd);
  if (!(R > 0) || !(x > 0)) return null;
  const keep = 1 - cfg.poolFeePct / 100;
  const fair = attack(0, x, R, keep).out;
  const min = fair * (1 - slippageBps / 10_000);
  // The largest front-run that still lets the victim's trade go through.
  let lo = 0;
  let hi = R;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (attack(mid, x, R, keep).out >= min) lo = mid;
    else hi = mid;
  }
  let best = { a: 0, profit: 0, out: fair };
  for (let i = 1; i <= 40; i++) {
    const a = (lo * i) / 40;
    const r = attack(a, x, R, keep);
    if (r.profit > best.profit) best = { a, ...r };
  }
  const profitUsd = best.profit - cfg.attackCostUsd;
  const worth = profitUsd > 0;
  const lossPct = worth ? (1 - best.out / fair) * 100 : 0;
  return {
    worth, // a bot would make money on this trade
    profitUsd: worth ? profitUsd : 0,
    lossPct,
    lossUsd: (x * lossPct) / 100,
  };
}

// Largest slippage at which no sandwich pays, up to `maxBps`.
export function safeSlippage({ usd, liquidity, maxBps }, cfg = MEV) {
  const worth = (bps) =>
    sandwichRisk({ usd, liquidity, slippageBps: bps }, cfg)?.worth;
  if (worth(maxBps) === undefined) return null;
  if (!worth(maxBps)) return maxBps;
  let lo = 0;
  let hi = maxBps;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (worth(mid)) hi = mid;
    else lo = mid;
  }
  return lo;
}

// Usual price move between two trades one to three seconds apart, in basis
// points, from the last minute of trades. Null without enough of them.
export function usualMoveBps(trades, now = Date.now()) {
  const list = (trades || [])
    .map((t) => ({ at: Date.parse(t.time), px: Number(t.priceUsd) }))
    .filter((t) => t.px > 0 && t.at <= now && now - t.at <= 60_000)
    .sort((a, b) => a.at - b.at);
  const moves = [];
  for (let i = 1; i < list.length; i++) {
    const dt = list[i].at - list[i - 1].at;
    if (dt >= 1000 && dt <= 3000)
      moves.push(Math.abs(list[i].px / list[i - 1].px - 1) * 10_000);
  }
  if (moves.length < 5) return null;
  moves.sort((a, b) => a - b);
  return moves[Math.floor(moves.length / 2)];
}

// The slippage to send with. Buys get the tightest value that still leaves room
// for the coin's usual move. Sells keep the full setting: getting out matters
// more than a better price. Never above the person's own setting.
export function guardSlippage(
  { side, usd, liquidity, maxBps, moveBps = null },
  cfg = MEV,
) {
  if (side !== "buy") return maxBps;
  const room = Math.max(cfg.floorBps, Math.ceil((moveBps || 0) * cfg.moveMult));
  const safe = safeSlippage({ usd, liquidity, maxBps }, cfg) ?? 0;
  return Math.min(maxBps, Math.max(room, safe));
}

// Priority fee and tip for one Solana trade, in lamports. Both shrink together
// so they never pass maxFeePct of the trade.
export function solFees(
  { level = "auto", custom = null, tradeSol = null },
  cfg = MEV,
) {
  const base =
    level === "custom"
      ? {
          prio: Math.max(0, Number(custom?.prio) || 0),
          tip: Math.max(0, Number(custom?.tip) || 0),
          type: "exactFee",
        }
      : SOL_FEES[level] || SOL_FEES.auto;
  const total = base.prio + base.tip;
  const limit =
    tradeSol > 0 ? (tradeSol * cfg.maxFeePct) / 100 : Number.POSITIVE_INFINITY;
  const k = total > limit ? limit / total : 1;
  return {
    priorityFeeLamports: Math.floor(base.prio * k * 1e9),
    jitoTipLamports: Math.floor(base.tip * k * 1e9),
    broadcastFeeType: base.type,
    trimmed: k < 1,
  };
}

// Base fee fields from an eth_feeHistory reply asked with the one percentile of
// the level. Null when the reply can't be read: the wallet then picks.
export function baseFees(history, level = "auto") {
  const cap = (BASE_FEES[level] || BASE_FEES.auto).capGwei * 1e9;
  const tips = (history?.reward || [])
    .map((r) => Number(r?.[0]))
    .filter((v) => Number.isFinite(v))
    .sort((a, b) => a - b);
  const next = Number(history?.baseFeePerGas?.at?.(-1));
  if (!tips.length || !Number.isFinite(next)) return null;
  const tip = Math.min(cap, tips[Math.floor(tips.length / 2)]);
  return {
    maxPriorityFeePerGas: BigInt(Math.round(tip)),
    maxFeePerGas: BigInt(Math.round(next * 2 + tip)),
  };
}

// Sandwiches in a pool's trades: one wallet buys, someone else buys at a worse
// price, and the first wallet sells back higher, all within seconds. Bots that
// use two wallets are not seen.
export function findSandwiches(trades, now = Date.now(), cfg = MEV) {
  const list = (trades || [])
    .map((t) => ({ ...t, at: Date.parse(t.time), px: Number(t.priceUsd) }))
    .filter(
      (t) =>
        t.wallet && t.px > 0 && t.at <= now && now - t.at <= cfg.windowS * 1000,
    )
    .sort((a, b) => a.at - b.at);
  const hits = [];
  const used = new Set();
  for (const sell of list) {
    if (sell.kind !== "sell") continue;
    const near = list.filter(
      (t) =>
        t.kind === "buy" &&
        t.at <= sell.at &&
        sell.at - t.at <= cfg.gapS * 1000,
    );
    const buy = near.find((t) => {
      const ratio = Number(sell.usd) / Number(t.usd);
      return (
        t.wallet === sell.wallet &&
        t.tx !== sell.tx &&
        !used.has(t.tx) &&
        sell.px > t.px &&
        ratio > 0.8 &&
        ratio < 1.5
      );
    });
    if (!buy) continue;
    const victims = near.filter(
      (t) => t.wallet !== sell.wallet && t.at >= buy.at && t.px > buy.px,
    );
    if (!victims.length) continue;
    used.add(buy.tx);
    hits.push({
      wallet: sell.wallet,
      at: sell.at,
      victims: victims.map((t) => t.tx),
      tookUsd: Number(sell.usd) - Number(buy.usd),
    });
  }
  return hits;
}

// The whole reading for one trade.
export function mevRead(
  { side, usd, liquidity, maxBps, trades = [], now = Date.now() },
  cfg = MEV,
) {
  const slippageBps = guardSlippage(
    { side, usd, liquidity, maxBps, moveBps: usualMoveBps(trades, now) },
    cfg,
  );
  const risk = sandwichRisk({ usd, liquidity, slippageBps }, cfg);
  const before = sandwichRisk({ usd, liquidity, slippageBps: maxBps }, cfg);
  const bots = findSandwiches(trades, now, cfg);
  return {
    slippageBps,
    risk,
    before,
    bots,
    active: bots.length >= cfg.activeMin,
    // Auto waits only when bots are at work and this trade would pay them.
    wait: side === "buy" && bots.length >= cfg.activeMin && !!risk?.worth,
  };
}
