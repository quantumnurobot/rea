// 🔴 Live mode limits (Eugenius, 2026-12-23): real trades for Auto on Solana,
// from a separate small wallet, with a hard size per trade, a daily loss limit,
// a kill switch and sizes that fit the pool. Pure functions, unit tested;
// liveengine.js runs them and livedesk.js shows them.
//
// All money is in SOL. The daily limit is a worst case: what was lost today
// plus everything at risk in open live trades never passes it, so even if every
// open coin goes to zero the day can't lose more (network fees aside).

export const LIVE = {
  minSol: 0.01, // smaller than this, fees eat the trade
  feeRoom: 0.005, // set aside per order for fees and token-account rent
  keepSol: 0.02, // always left in the wallet, to pay for the exits
  maxImpactPct: 1, // the buy may move the pool this much
  quoteImpactPct: 2, // Jupiter's own quote may not show more than this
  feePct: 10, // fees and account rent may not be more of the trade than this
  roundTripPct: 8, // selling straight back may not cost more than this
  buySignMs: 20_000, // an older buy is thrown away, never sent
  sellSignMs: 45_000,
  settleMs: 90_000, // a sent trade has landed or expired by then
  retryMs: 15_000,
  maxAsks: 3, // sells ask by themselves this often, then wait for the button
  maxAsksAuto: 8, // 🤖 the bot wallet signs by itself, so exits keep trying
  dustSol: 0.005, // part-sells smaller than this wait for the next one
};

// What he can set, with the ceiling the page never goes over.
export const LIMITS = {
  perTrade: { def: 0.05, min: 0.01, max: 0.25 },
  dailyLoss: { def: 0.15, min: 0.03, max: 1 },
  walletMax: { def: 1, min: 0.1, max: 2 },
  maxOpen: { def: 2, min: 1, max: 3 },
  stopPct: { def: 25, min: 5, max: 50 },
  // 🤖 All the SOL live buys may put in on one day, won or lost. The bot
  // wallet checks it again itself before it signs.
  dailySpend: { def: 0.25, min: 0.02, max: 2 },
};

export function readLimits(saved) {
  const out = {};
  for (const [k, l] of Object.entries(LIMITS)) {
    const v = Number(saved?.[k]);
    out[k] =
      saved?.[k] != null && Number.isFinite(v)
        ? Math.min(l.max, Math.max(l.min, v))
        : l.def;
  }
  out.maxOpen = Math.round(out.maxOpen);
  return out;
}

export function dayOf(ms) {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export const blankBook = (now) => ({
  day: dayOf(now),
  lost: 0, // SOL lost today; winning trades never lower it
  spent: 0, // SOL put into live buys today
  net: 0, // today's result, for show
  stopped: "", // why live buying is over for today
  open: {}, // token -> live trade
  log: [], // newest first
});

// The saved book, moved on to today. Open trades carry over. A clock set back
// never starts a new day.
export function readBook(saved, now) {
  if (!saved?.day) return blankBook(now);
  const b = { ...blankBook(now), ...saved };
  if (dayOf(now) > saved.day)
    Object.assign(b, {
      day: dayOf(now),
      lost: 0,
      net: 0,
      spent: 0,
      stopped: "",
    });
  else b.day = saved.day;
  return b;
}

// Everything that could still be lost in open trades.
export const atRisk = (book) =>
  Object.values(book.open).reduce((s, t) => s + t.costSol + LIVE.feeRoom, 0);
export const roomToday = (book, lim) =>
  Math.max(0, lim.dailyLoss - book.lost - atRisk(book));

// Loss on open trades at the prices last seen.
export const openLoss = (book) =>
  Object.values(book.open).reduce((s, t) => {
    const move = t.px > 0 && t.entryPx > 0 ? t.px / t.entryPx - 1 : 0;
    return s + Math.max(0, -move * t.costSol);
  }, 0);

// Why live buying has to end for today, or "".
export function dayStop(book, lim) {
  if (book.stopped) return book.stopped;
  if (book.lost + openLoss(book) >= lim.dailyLoss)
    return `the daily loss limit of ${lim.dailyLoss} SOL is reached`;
  if (
    !Object.keys(book.open).length &&
    lim.dailyLoss - book.lost < LIVE.minSol + 2 * LIVE.feeRoom
  )
    return `${sol(book.lost)} of the ${lim.dailyLoss} SOL daily loss limit is used, too little is left for a trade`;
  return "";
}
export const sol = (v) => `${+Number(v).toFixed(4)} SOL`;

// Largest buy that moves a plain x*y=k pool by at most maxImpactPct. Half of
// the pool's dollar liquidity is SOL. Null when the pool can't be read.
export function depthSol({ liquidity, solUsd }, cfg = LIVE) {
  const side = Number(liquidity) / 2 / Number(solUsd);
  if (!(side > 0) || !Number.isFinite(side)) return null;
  const i = cfg.maxImpactPct / 100;
  return (side * i) / (1 - i);
}

// The size of one live buy, or why there is none. `ratio` is the share of the
// full practice size Auto used (its smaller sizes carry over).
export function liveSize({ book, lim, ratio = 1, liquidity, solUsd, balance }) {
  if (!(solUsd > 0)) return { no: "SOL's price can't be read" };
  const depth = depthSol({ liquidity, solUsd });
  if (depth === null) return { no: "the pool size can't be read" };
  if (!Number.isFinite(balance)) return { no: "the balance can't be read" };
  const r = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0;
  const parts = [
    [lim.perTrade * r, r < 1 ? "Auto's smaller size" : "your max per trade"],
    [depth, "the pool's depth"],
    [roomToday(book, lim) - 2 * LIVE.feeRoom, "today's loss limit"],
    [
      (lim.dailySpend ?? LIMITS.dailySpend.def) -
        (book.spent || 0) -
        2 * LIVE.feeRoom,
      "today's spending limit",
    ],
    [balance - LIVE.keepSol - LIVE.feeRoom, "the wallet's balance"],
  ];
  const [size, by] = parts.reduce((a, b) => (b[0] < a[0] ? b : a));
  if (!(size >= LIVE.minSol))
    return { no: `${by} leaves less than ${LIVE.minSol} SOL` };
  return { sol: Math.floor(size * 1e6) / 1e6, by };
}

// Why live may not be switched on, each in his words. Empty = ready.
export function notReady(c, lim) {
  const no = [];
  if (!c.onChain) no.push("Switch to Solana with live prices");
  if (c.split) no.push("Use the main window, not the split screen");
  if (!c.connected) no.push("Connect the small wallet");
  if (!c.mevGuard) no.push("Turn 🛡 MEV guard on");
  if (!c.rugGate) no.push("Turn the 🛡 rug gate on");
  if (c.begin) no.push("Turn 🏁 Begin off: it skips the MEV guard");
  if (c.stopped) no.push(`Stopped for today: ${c.stopped}`);
  // 🤖 Firing by itself: only from the bot wallet, with his main wallet set
  // for the money to go back to, and never while the kill switch holds it.
  if (c.bot) {
    if (!c.botMain) no.push("Set your main wallet address for the bot wallet");
    if (c.botPaused)
      no.push("The bot wallet is paused by the kill switch: unpause it first");
  }
  if (c.connected && c.balance != null) {
    if (c.balance > lim.walletMax)
      no.push(
        `This wallet holds ${sol(c.balance)}, over your ${lim.walletMax} SOL wallet limit. Use a small separate wallet`,
      );
    else if (c.balance < LIVE.minSol + LIVE.feeRoom + LIVE.keepSol)
      no.push(`This wallet holds only ${sol(c.balance)}`);
  }
  return no;
}

// Same tests right before a buy: things may have changed since switching on.
export function noBuy({ book, lim, token, ctx }) {
  const no = notReady(ctx, lim)[0];
  if (no) return no;
  if (book.open[token]) return "already holding it live";
  if (Object.keys(book.open).length >= lim.maxOpen)
    return `${lim.maxOpen} live trades are open`;
  return "";
}

// How much of a live trade should still be held: the same share as its
// practice twin. twin = { amount, openedAt } or null when it is gone.
export function followShare(t, twin) {
  if (!twin || !(twin.amount > 0n) || twin.openedAt !== t.twinAt)
    return { share: 0, base: BigInt(t.twinBase) };
  const base =
    twin.amount > BigInt(t.twinBase) ? twin.amount : BigInt(t.twinBase);
  return { share: Number((twin.amount * 1_000_000n) / base) / 1e6, base };
}

// Live's own exits, on top of following the practice trade.
export function ownExit(t, lim, alarm) {
  if (alarm) return `🚨 Rug alarm: ${alarm}`;
  if (t.entryPx > 0 && t.px > 0) {
    const pct = (t.px / t.entryPx - 1) * 100;
    if (pct <= -lim.stopPct) return `🛑 Live stop: ${pct.toFixed(0)}%`;
  }
  return "";
}

// Slippage for a sell: his setting first, then wider so an exit gets through.
export function sellSlippage(base, asks, rugged) {
  const start = rugged ? Math.max(base, 1000) : base;
  return Math.min(2000, start * 2 ** Math.min(asks, 4));
}

// Books a sell of `raw` coins for `got` SOL (fees taken off already).
export function bookSell(book, token, raw, got, now, note = {}) {
  const t = book.open[token];
  const all = BigInt(t.amount);
  const share = raw >= all ? 1 : Number((BigInt(raw) * 1_000_000n) / all) / 1e6;
  const cost = t.costSol * share;
  const pnl = got - cost;
  book.net += pnl;
  book.lost += Math.max(0, -pnl);
  if (share === 1) delete book.open[token];
  else {
    t.amount = String(all - BigInt(raw));
    t.costSol -= cost;
  }
  addLog(book, {
    at: now,
    side: "sell",
    symbol: t.symbol,
    sol: got,
    pnl,
    ...note,
  });
  return pnl;
}
// Fees of a buy that never became a trade.
export function bookFee(book, fee) {
  book.net -= fee;
  book.lost += fee;
}
export function addLog(book, row) {
  book.log = [row, ...book.log].slice(0, 100);
}
