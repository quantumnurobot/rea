// 🎭 Copy practice, the trader half of Developer + Trader (Eugenius,
// 2026-12-23, from a copy-trading video). It follows a few leader wallets and
// scores what copying them would have made, after costs. A leader has to
// prove itself on paper before Auto acts on its buys with the practice wallet.
// Pure functions, unit tested. For study and practice, not advice.

const SOL = "So11111111111111111111111111111111111111112";
const DOLLARS = new Set([
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
  "USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB", // USD1
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", // PYUSD
]);

export const COPY = {
  usd: 50, // the same small size for every copy
  stopPct: 30,
  targetPct: 100,
  proof: 20, // closed copies a leader is judged on
  maxOpen: 3, // open copies per leader
  maxRunPct: 15, // no copy once price ran this far over the leader's price
  paidShare: 0.4, // less than this paid for a coin = it was sent, not bought
  minBuyUsd: 50, // smaller leader buys are ignored
  staleMs: 5 * 60_000, // an older reading can't date a buy
  deadMs: 30 * 60_000, // no price for this long = a total loss
  feePct: 1, // each way: swap fee, priority fee and tip
  live: { minMc: 250_000, minLiq: 25_000, minVol: 50_000, minAgeH: 24 },
  // Simulated coins are minutes old and small, so the simulator only checks
  // that the filters work.
  sim: { minMc: 10_000, minLiq: 3_000, minVol: 0, minAgeH: 0 },
  maxTop10: 30,
};
export const MAX_LEADERS = 5;

const isSolAddr = (a) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a || "");

// First leaders from the FOMO snapshot. The biggest names are skipped (they
// have the most copiers to sell to), and so are wallets that trade too often
// to follow with a reading every 25 seconds or so.
export function pickLeaders(
  traders = [],
  { skipTop = 3, maxTrades = 700 } = {},
) {
  return [...traders]
    .sort((a, b) => b.pnl30dUsd - a.pnl30dUsd)
    .slice(skipTop)
    .filter((t) => isSolAddr(t.wallet) && t.trades30d <= maxTrades)
    .slice(0, MAX_LEADERS)
    .map((t) => ({ name: `@${t.handle}`, wallet: t.wallet }));
}

// "" when the wallet can be added, else the reason.
export function leaderProblem(wallet, list = []) {
  if (!isSolAddr(wallet)) return "that is not a Solana wallet address";
  if (list.some((l) => l.wallet === wallet)) return "you already follow it";
  if (list.length >= MAX_LEADERS)
    return `${MAX_LEADERS} is the most that can be read in time, remove one first`;
  return "";
}

// The followed top five of the 🏅 wallet tracker changes. One that drops out
// while copies of it are open stays, marked `leaving`: its sale still closes
// them, and no new copy opens. `busy(wallet)` = copies of it are open.
export function nextAuto(now, want, busy) {
  const wanted = new Set(want.map((w) => w.wallet));
  return [
    ...want.map(({ name, wallet }) => ({ name, wallet, auto: true })),
    ...now
      .filter((l) => !wanted.has(l.wallet) && busy(l.wallet))
      .map((l) => ({ ...l, leaving: true })),
  ];
}

// { native, coins: [{ address, amount }] } (holders.fromJupiterHoldings) ->
// { at, sol, dollars, coins: Map }.
export function snapshot(w, at = Date.now()) {
  const coins = new Map();
  let sol = w.native || 0;
  let dollars = 0;
  for (const c of w.coins || []) {
    if (c.address === SOL) sol += c.amount;
    else if (DOLLARS.has(c.address)) dollars += c.amount;
    else coins.set(c.address, c.amount);
  }
  return { at, sol, dollars, coins };
}

// An empty answer for a wallet that held several coins is a bad reading.
export const badRead = (prev, next) =>
  !!prev && prev.coins.size > 3 && next.coins.size === 0;

// What changed between two readings: coins that are new, and coins that went.
export function diff(prev, next, cfg = COPY) {
  if (!prev || next.at - prev.at > cfg.staleMs) return { bought: [], sold: [] };
  const bought = [];
  const sold = [];
  for (const [address, amount] of next.coins)
    if (!prev.coins.has(address)) bought.push({ address, amount });
  for (const [address, amount] of prev.coins) {
    const now = next.coins.get(address) || 0;
    if (now < amount) sold.push({ address, amount: amount - now });
  }
  return { bought, sold };
}

// Paid for, or sent to the wallet? A 2026 Bitquery study traced about half of
// the big pump.fun wins to coins that were transferred in, which nobody can
// copy. px: Map(address -> USD price). Returns { paid, px } where px is the
// leader's own price when it can be worked out (one coin in this reading).
export function paidFor(prev, next, d, px, solUsd, cfg = COPY) {
  const val = (l) =>
    l.reduce((s, c) => s + c.amount * (px.get(c.address) || 0), 0);
  const cash = (s) => s.sol * (solUsd || 0) + s.dollars;
  const worth = val(d.bought);
  const spent = cash(prev) - cash(next) + val(d.sold);
  return {
    paid: worth > 0 && spent >= worth * cfg.paidShare,
    px: d.bought.length === 1 && spent > 0 ? spent / d.bought[0].amount : null,
  };
}

const usdK = (v) =>
  v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${Math.round(v / 1000)}K`;

// Every filter a copy has to pass -> [] or the reasons it fails.
export function copyFails(
  { pair, safety = null, codeOk = false, code = "", leaderPx = null },
  { sim = false, now = Date.now(), cfg = COPY } = {},
) {
  const r = sim ? cfg.sim : cfg.live;
  const out = [];
  const mc = pair.marketCap || pair.fdv || 0;
  if (mc < r.minMc) out.push(`market cap ${usdK(mc)}, under ${usdK(r.minMc)}`);
  if ((pair.liquidity || 0) < r.minLiq)
    out.push(`liquidity ${usdK(pair.liquidity || 0)}, under ${usdK(r.minLiq)}`);
  if ((pair.volume?.h24 || 0) < r.minVol)
    out.push(`24h volume under ${usdK(r.minVol)}`);
  const ageH = pair.createdAt ? (now - Date.parse(pair.createdAt)) / 3.6e6 : 0;
  if (!(ageH >= r.minAgeH))
    out.push(sim ? "too new" : `younger than ${r.minAgeH} hours`);
  if (leaderPx > 0 && pair.priceUsd > leaderPx * (1 + cfg.maxRunPct / 100))
    out.push(
      `already +${Math.round((pair.priceUsd / leaderPx - 1) * 100)}% over the leader's price`,
    );
  if (!codeOk) out.push(`code ${code || "not readable"}, needs GR or GG`);
  if (!safety) out.push("safety check could not be read");
  else if (!safety.pass)
    out.push(
      `safety check: ${(safety.fails || ["failed"]).slice(0, 2).join(", ")}`,
    );
  else if (!sim && safety.top10 == null) out.push("top-10 share not readable");
  else if (safety.top10 > cfg.maxTop10)
    out.push(`top 10 hold ${Math.round(safety.top10)}%`);
  return out;
}

// ---------- the paper record ----------
// Cost of one side as a share of the trade: fees plus the pool's price impact.
export const sideCost = (usd, liq, cfg = COPY) =>
  Math.min(0.9, cfg.feePct / 100 + usd / Math.max(liq || 0, 1));

export function openCopy(
  { leader, pair, leaderAmount },
  now = Date.now(),
  cfg = COPY,
) {
  return {
    id: `${leader.wallet}:${pair.token.address}:${now}`,
    wallet: leader.wallet,
    token: pair.token.address,
    symbol: pair.token.symbol,
    pool: pair.pool,
    usd: cfg.usd,
    px: pair.priceUsd, // market price at the copy
    entry: pair.priceUsd * (1 + sideCost(cfg.usd, pair.liquidity, cfg)),
    liq: pair.liquidity || 0,
    leaderAmount,
    last: pair.priceUsd,
    lastLiq: pair.liquidity || 0,
    seenAt: now,
    openedAt: now,
  };
}
export const netPct = (c, px = c.last, liq = c.lastLiq, cfg = COPY) =>
  ((px * (1 - sideCost(c.usd, liq, cfg))) / c.entry - 1) * 100;

function close(c, why, now, pct = netPct(c)) {
  return { ...c, closedAt: now, why, pct, pnlUsd: (c.usd * pct) / 100 };
}
// One new price for an open copy; closed copies get closedAt. Exits fill at
// the price that was read, so a fast drop costs more than the stop.
export function stepCopy(c, pair, now = Date.now(), cfg = COPY) {
  if (c.closedAt) return c;
  if (!(pair?.priceUsd > 0))
    return now - c.seenAt > cfg.deadMs
      ? close(c, "no market left", now, -100)
      : c;
  const n = {
    ...c,
    last: pair.priceUsd,
    lastLiq: pair.liquidity ?? c.lastLiq,
    seenAt: now,
  };
  if (c.liq > 0 && n.lastLiq < c.liq * 0.5)
    return close(n, "liquidity pulled", now);
  const up = (n.last / c.px - 1) * 100;
  if (up <= -cfg.stopPct) return close(n, `stop −${cfg.stopPct}%`, now);
  if (up >= cfg.targetPct) return close(n, `target +${cfg.targetPct}%`, now);
  return n;
}
// The leader sold half or more of what it held at the copy.
export const leaderOut = (c, snap) =>
  (snap.coins.get(c.token) || 0) < c.leaderAmount * 0.5;
export const closeForLeader = (c, now = Date.now()) =>
  close(c, "leader sold", now);

// A leader's record on its last `proof` closed copies. netExBest leaves out
// the single best copy, to show when one lucky coin carries the total.
export function score(copies, wallet, cfg = COPY) {
  const all = copies.filter((c) => c.wallet === wallet);
  const done = all
    .filter((c) => c.closedAt)
    .sort((a, b) => a.closedAt - b.closedAt)
    .slice(-cfg.proof);
  const pnl = done.map((c) => c.pnlUsd);
  const net = pnl.reduce((s, v) => s + v, 0);
  return {
    n: done.length,
    open: all.length - all.filter((c) => c.closedAt).length,
    wins: pnl.filter((v) => v > 0).length,
    net,
    netExBest: pnl.length ? net - Math.max(...pnl) : 0,
    proven: done.length >= cfg.proof && net > 0,
    failed: done.length >= cfg.proof && net <= 0,
  };
}

// The share of winning copies needed to break even with this stop and target.
export function breakEven(costEachWay = 0, cfg = COPY) {
  const k = (1 - costEachWay) / (1 + costEachWay);
  const win = (1 + cfg.targetPct / 100) * k - 1;
  const loss = 1 - (1 - cfg.stopPct / 100) * k;
  return loss / (win + loss);
}

// ---------- simulated leaders ----------
// Made-up wallets for the simulator, one per habit worth recognising. Each
// call moves the wallet one step and returns it in fromJupiterHoldings form.
export const SIM_LEADERS = [
  { name: "Sim Patient", wallet: "sim-patient", habit: "patient" },
  { name: "Sim Fast Seller", wallet: "sim-fast", habit: "fast" },
  { name: "Sim Insider", wallet: "sim-insider", habit: "insider" },
];
const simWallets = new Map();
export const resetSimLeaders = () => simWallets.clear();
export function simHoldings(leader, pools, solUsd, rand = Math.random) {
  const w = simWallets.get(leader.wallet) || { sol: 500, held: new Map() };
  simWallets.set(leader.wallet, w);
  const px = new Map(pools.map((p) => [p.token.address, p.priceUsd]));
  for (const [t, h] of w.held) {
    h.steps++;
    const up = px.has(t) ? px.get(t) / h.px - 1 : -1;
    const out =
      leader.habit === "patient"
        ? up > 0.4 || up < -0.25 || h.steps > 40
        : h.steps > 4;
    if (!out) continue;
    w.sol += (h.amount * (px.get(t) || 0)) / solUsd;
    w.held.delete(t);
  }
  if (w.held.size < 3 && rand() < 0.5) {
    const c = pools.filter(
      (p) => p.priceUsd > 0 && !w.held.has(p.token.address) && p.change?.m5 > 0,
    );
    const p = c[Math.floor(rand() * c.length)];
    if (p) {
      const usd = 500;
      w.held.set(p.token.address, {
        amount: usd / p.priceUsd,
        px: p.priceUsd,
        steps: 0,
      });
      // The insider is handed its coins by the launch team.
      if (leader.habit !== "insider") w.sol -= usd / solUsd;
    }
  }
  return {
    native: w.sol,
    coins: [...w.held].map(([address, h]) => ({ address, amount: h.amount })),
  };
}
