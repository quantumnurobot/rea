// 👨‍💻 Developer wallets that copy Auto (Eugenius, 2026-12-29: "create a clone
// ai buy efforts with my own wallet as my own dev account wallets", then "keep
// it legal as possible but i am a developer"). Each one is a practice book of
// its own: when Auto buys a coin, the wallet buys it too, in its own size, and
// it sells the same share whenever Auto's account sells. Practice money only.
// The module has no way to sign or send anything, and it keeps nothing but a
// name, a size and, if wanted, a public address as a label.
//
// His own PWE coins are copied in the simulator only: a developer buying his
// own real coin to make it look wanted can be market manipulation.

export const START_USD = 1000;
// A copy lands after Auto's own order, so it pays a little more and gets a
// little less. Our estimate, not measured.
export const LATE_PCT = 1;
export const USD_MIN = 5;
export const USD_MAX = 500;
export const BOOK_PREFIX = "pwe.devcopy.book.";
const LATE = 1 - LATE_PCT / 100;
const SCALE = 1_000_000_000;

export const DEFAULTS = [1, 2, 3].map((id) => ({
  id,
  on: id === 1,
  name: `My dev wallet ${id}`,
  address: "",
  usd: 50,
}));

// The practice book Auto trades in -> this wallet's book for the same money
// (simulated or live prices, SOL or ETH). null = not a book it can copy.
export function bookFor(id, leader) {
  const m = /^pwe\.paper((?:\.sim)?(?:\.solana|\.base)?)(?:\.\w+)?$/.exec(
    leader,
  );
  return m ? `${BOOK_PREFIX}${id}${m[1] || ".base"}` : null;
}
export const booksOf = (id, isSim) =>
  (isSim ? [".sim.solana", ".sim.base"] : [".solana", ".base"]).map(
    (s) => `${BOOK_PREFIX}${id}${s}`,
  );

// "" when the text can be a public wallet address (or is empty), else why not.
// Anything else is never saved: it could be a seed phrase or a private key.
export function addressProblem(text) {
  const t = String(text).trim();
  if (
    !t ||
    /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(t) ||
    /^0x[0-9a-fA-F]{40}$/.test(t)
  )
    return "";
  return "That is not a public wallet address, so it was not saved. Never paste a seed phrase or private key anywhere";
}

// Saved settings -> three clean ones.
export function readWallets(saved) {
  return DEFAULTS.map((d) => {
    const s = (Array.isArray(saved) ? saved : []).find((x) => x?.id === d.id);
    if (!s) return { ...d };
    const usd = Number(s.usd);
    const address = String(s.address || "").trim();
    return {
      id: d.id,
      on: !!s.on,
      name:
        String(s.name || "")
          .trim()
          .slice(0, 30) || d.name,
      address: addressProblem(address) ? "" : address,
      usd: usd > 0 ? Math.min(USD_MAX, Math.max(USD_MIN, usd)) : d.usd,
    };
  });
}

const part = (wei, x) =>
  (BigInt(wei) * BigInt(Math.round(x * SCALE))) / BigInt(SCALE);

// paper: the practice books. wallets(): the settings. blocked(token): his own
// real coins. note(text): one line about a copy or a skipped one.
export function createDevCopy({
  paper,
  wallets,
  blocked = () => false,
  note = () => {},
}) {
  let last = null; // the newest buy seen, until it is copied

  const held = (token) => paper.holdings().find((h) => h.address === token);

  function buyFor(w, ev, label) {
    const key = bookFor(w.id, ev.key);
    const native = ev.usdIn / (Number(ev.amountIn) / 1e18);
    if (!key || !(native > 0) || !Number.isFinite(native)) return;
    paper.inBook(key, (START_USD / native).toFixed(6), () => {
      const h = held(ev.token);
      const open = h && h.amount > 0n;
      if (open && h.tag?.leader !== ev.key) return; // from another account
      if (!open && !w.on) return;
      // Never bigger than Auto's own trade: its price was for that size.
      const ratio = open ? h.tag.ratio : Math.min(1, w.usd / ev.usdIn);
      const amountIn = part(ev.amountIn, ratio);
      if (amountIn <= 0n) return;
      if (amountIn > paper.ethBalance())
        return note(`${w.name} skipped ${ev.symbol}: not enough money left`);
      paper.applyTrade({
        side: "buy",
        token: ev.token,
        symbol: ev.symbol,
        decimals: ev.decimals,
        amountIn,
        amountOut: part(ev.amountOut, ratio * LATE),
        usdIn: ev.usdIn * ratio,
        usdOut: ev.usdOut * ratio * LATE,
      });
      paper.tagPosition(ev.token, {
        via: "devcopy",
        leader: ev.key,
        ratio,
        native,
        why: label.slice(0, 120),
      });
      note(`${w.name} copied Auto: bought ${ev.symbol}`);
    });
  }

  function giveBack(token, h, why) {
    const n = (h.costUsd || 0) / h.tag.native;
    paper.refund(token, BigInt(Math.round(n * 1e9)) * 10n ** 9n, why);
  }

  // Auto's account sold (or was given back) some of a coin: so does the copy.
  function outFor(w, ev) {
    const key = bookFor(w.id, ev.key);
    if (!key) return;
    paper.inBook(key, "0", () => {
      const h = held(ev.token);
      if (!h || h.amount === 0n || h.tag?.leader !== ev.key) return;
      if (ev.side === "refund") return giveBack(ev.token, h, ev.why);
      const all = ev.amountIn >= ev.held;
      const amountIn = all
        ? h.amount
        : (h.amount * BigInt(ev.amountIn)) / ev.held;
      if (amountIn <= 0n) return;
      const ratio = Number(amountIn) / Number(ev.amountIn);
      const res = paper.applyTrade({
        side: "sell",
        token: ev.token,
        symbol: ev.symbol,
        decimals: h.decimals,
        amountIn,
        amountOut: part(ev.amountOut, ratio * LATE),
        usdIn: ev.usdIn * ratio,
        usdOut: ev.usdOut * ratio * LATE,
        why: ev.why,
      });
      note(
        `${w.name} copied Auto: sold ${all ? "" : "part of "}${ev.symbol}`,
        res.pnlUsd,
      );
    });
  }

  return {
    // Every practice trade passes here (paper.onTrade). Sells are followed at
    // once; a buy only waits, since Auto's are told apart by followBuy().
    onTrade(ev) {
      if (ev.side === "buy") last = ev;
      else for (const w of wallets()) outFor(w, ev);
    },
    // Forgets an older buy, so a buy of Auto's that fails copies nothing.
    expect() {
      last = null;
    },
    // Auto made the buy that was just seen.
    followBuy(token, why = "") {
      const ev = last;
      last = null;
      if (!ev || ev.token !== token) return;
      if (!/^pwe\.paper\.sim\./.test(ev.key) && blocked(token)) return;
      for (const w of wallets()) buyFor(w, ev, why);
    },
    // Auto's account was reset under an open copy: nothing would ever close
    // it, so the cost goes back and no win or loss is recorded.
    sweep(isSim) {
      for (const w of wallets())
        for (const key of booksOf(w.id, isSim))
          for (const h of paper.holdingsFrom([key])) {
            if (
              paper
                .holdingsFrom([h.tag.leader])
                .some((x) => x.address === h.address)
            )
              continue;
            paper.inBook(key, "0", () =>
              giveBack(h.address, h, "Auto's account was reset"),
            );
          }
    },
    // One row per wallet. openPnl(leader, token) = the last known P&L in $ of
    // Auto's own trade, or undefined when it isn't known now.
    rows(isSim, openPnl) {
      return wallets().map((w) => {
        const keys = booksOf(w.id, isSim);
        const open = paper.holdingsFrom(keys).map((h) => {
          const l = paper
            .holdingsFrom([h.tag.leader])
            .find((x) => x.address === h.address);
          const p = l && openPnl(h.tag.leader, h.address);
          const worth = Number.isFinite(p)
            ? ((l.costUsd + p) * Number(h.amount) * LATE) / Number(l.amount)
            : null;
          return {
            token: h.address,
            symbol: h.symbol,
            costUsd: h.costUsd,
            pnl: worth === null ? null : worth - h.costUsd,
          };
        });
        const closed = paper.closedFrom(keys);
        const s = paper.journalStats(closed);
        return {
          ...w,
          open,
          closed,
          trades: s.count,
          wins: s.wins,
          realized: s.realized,
          pnl: s.realized + open.reduce((a, o) => a + (o.pnl ?? 0), 0),
        };
      });
    },
  };
}
