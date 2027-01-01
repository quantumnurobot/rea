// 🔴 Runs live mode: takes Auto's practice buys, sizes them inside the limits
// of livecap.js, and keeps every live trade in step with its practice twin. It
// has no page and no wallet of its own: `x` brings the clock, the saved book,
// the prices and the desk that asks the wallet, so it can be tested whole.
//
// x = { now, load, save, limits, ctx, twin, marks, desk, say, onStop, onChange,
//       auto }   auto() = 🤖 the wallet signs by itself (the PWE Bot wallet)
// desk = { balance(), held(), quoteBuy(), quoteBack(), buy(), sell() }

import * as cap from "./livecap.js?v=c4da8d2b";

export function createLive(x) {
  let on = false;
  let wallet = "";
  let busy = false;
  let ticking = false;
  let asking = ""; // what the wallet is being asked right now
  let marksAt = 0;
  const px = new Map(); // token -> [{ t, px }] of the last minute

  const book = () => cap.readBook(x.load(), x.now());
  // Reads the book fresh, changes it and saves it in one go.
  const change = (fn) => {
    const b = book();
    const out = fn(b);
    x.save(b);
    x.onChange();
    return out;
  };
  const say = (text, kind = "review") => x.say(text, kind);
  const auto = () => !!x.auto?.();

  function off(why = "") {
    if (!on) return;
    on = false;
    if (why) say(`🔴 Live is OFF: ${why}`);
    x.onChange();
  }

  // Ends live buying for the day once a limit says so.
  function dayCheck() {
    const b = book();
    const why = cap.dayStop(b, x.limits());
    if (!why) return "";
    if (!b.stopped) {
      change((k) => (k.stopped = why));
      say(`🛑 Live trading stopped for today: ${why}`, "loss");
      x.onStop();
    }
    off();
    return why;
  }

  async function context() {
    const c = x.ctx();
    return {
      ...c,
      stopped: book().stopped,
      balance: c.connected ? await x.desk.balance() : null,
    };
  }

  async function arm() {
    if (on) return [];
    dayCheck();
    let c;
    try {
      c = await context();
    } catch (err) {
      return [`The wallet balance can't be read: ${err.message}`];
    }
    const no = cap.notReady(c, x.limits());
    if (no.length) return no;
    wallet = c.address;
    on = true;
    x.onChange();
    return [];
  }

  // The kill switch: a buy still waiting in the wallet is never sent. Open
  // trades keep asking to be sold.
  function kill() {
    const was = on;
    on = false;
    if (was) say("⛔ Live trading killed: no more real buys", "loss");
    x.onStop();
    x.onChange();
  }

  const still = () => {
    const c = x.ctx();
    if (!on) return "live was switched off";
    if (c.address !== wallet) return "the wallet changed";
    return cap.notReady({ ...c, stopped: book().stopped }, x.limits())[0] || "";
  };

  // Auto made a practice buy of `p`; `ratio` = its size against a full one.
  async function buy(p, ratio) {
    if (!on) return "off";
    const token = p.token.address;
    const sym = p.token.symbol;
    const skip = (why) => {
      say(`🔴 No live buy of ${sym}: ${why}`);
      return why;
    };
    // Never queued: by the time the first is done, this price is gone.
    if (busy) return skip("another live order is waiting for you");
    busy = true;
    try {
      if (dayCheck()) return "stopped";
      const lim = x.limits();
      const c = await context();
      if (c.address !== wallet) {
        off("the wallet changed");
        return "wallet";
      }
      const no = cap.noBuy({ book: book(), lim, token, ctx: c });
      if (no) return skip(no);
      const twin = x.twin({ token, book: x.bookKey() });
      if (!twin) return skip("the practice trade is already closed");
      if (!(p.priceUsd > 0)) return skip("its price can't be read");
      const solUsd = await x.solUsd();
      const size = cap.liveSize({
        book: book(),
        lim,
        ratio,
        liquidity: p.liquidity,
        solUsd,
        balance: c.balance,
      });
      if (size.no) return skip(size.no);
      const had = await x.desk.held(token);
      if (had > 0n) return skip("the wallet already holds this coin");
      const q = await x.desk.quoteBuy(p, size.sol);
      if (size.sol + q.feeSol + cap.LIVE.feeRoom > cap.roomToday(book(), lim))
        return skip("the network fee doesn't fit today's loss limit");
      if (q.impactPct === null || !(q.impactPct <= cap.LIVE.quoteImpactPct))
        return skip(
          q.impactPct === null
            ? "the price impact can't be read"
            : `price impact ${q.impactPct.toFixed(1)}%`,
        );
      const feePct = (q.feeSol / size.sol) * 100;
      if (!(feePct <= cap.LIVE.feePct))
        return skip(
          `fees would be ${feePct.toFixed(0)}% of a ${cap.sol(size.sol)} trade (${size.by})`,
        );
      const back = await x.desk.quoteBack(p, q.amountOut);
      const cost = (1 - back / size.sol) * 100;
      if (!(cost <= cap.LIVE.roundTripPct))
        return skip(
          Number.isFinite(cost)
            ? `selling it straight back would cost ${cost.toFixed(0)}%`
            : "it can't be sold back",
        );
      const gone = still();
      if (gone) return skip(gone);

      const at = x.now();
      asking = `BUY ${sym} for ${cap.sol(size.sol)}`;
      // On the book before the wallet is asked: a crash or reload in between
      // still counts the money as at risk.
      change((b) => {
        b.open[token] = {
          token,
          symbol: sym,
          pool: p.pool,
          wallet,
          amount: "0",
          costSol: size.sol + q.feeSol,
          feeSol: q.feeSol,
          entryPx: p.priceUsd,
          px: p.priceUsd,
          liq: p.liquidity,
          at,
          state: "asking",
          asks: 0,
          book: x.bookKey(),
          twinBase: String(twin.amount),
          twinAt: twin.openedAt,
        };
      });
      say(
        auto()
          ? `🤖 LIVE AUTO-FIRE: ${asking} from the bot wallet (size set by ${size.by})`
          : `🔴 LIVE: approve ${asking} in your wallet (size set by ${size.by})`,
        "signal",
      );
      try {
        const f = await x.desk.buy(q, () => {
          const why =
            still() ||
            (x.now() - at > cap.LIVE.buySignMs && "it was approved too late") ||
            (!x.twin({ token, book: x.bookKey() }) &&
              "the practice trade closed meanwhile");
          if (why) throw new Error(`not sent, ${why}`);
          change((b) => (b.open[token].state = "checking"));
        });
        change((b) => {
          const t = b.open[token];
          t.costSol = f.spentSol + q.feeSol;
          b.spent = (b.spent || 0) + t.costSol;
          t.counted = true;
          if (f.amountOut > 0n) {
            t.amount = String(f.amountOut);
            t.state = "open";
          }
          cap.addLog(b, {
            at: x.now(),
            side: "buy",
            symbol: sym,
            sol: t.costSol,
            hash: f.hash,
          });
        });
        say(`🔴 LIVE bought ${sym} for ${cap.sol(size.sol)}`, "buy");
        return "";
      } catch (err) {
        if (err.sent) {
          say(`🔴 ${sym}: the buy was sent but not confirmed yet, checking`);
          return "checking";
        }
        change((b) => delete b.open[token]);
        return skip(err.message);
      }
    } catch (err) {
      return skip(err.message);
    } finally {
      asking = "";
      busy = false;
      x.onChange();
    }
  }

  // A trade that was sent without a clear answer: the wallet's own balance
  // tells. Never sent a second time.
  async function settle(t) {
    const held = await x.desk.held(t.token);
    if (held > 0n) {
      change((b) => {
        const k = b.open[t.token];
        k.amount = String(held);
        k.state = "open";
        if (!k.counted) {
          b.spent = (b.spent || 0) + k.costSol;
          k.counted = true;
        }
      });
      return say(`🔴 LIVE: the ${t.symbol} buy went through`, "buy");
    }
    if (x.now() - t.at < cap.LIVE.settleMs) return;
    change((b) => {
      cap.bookFee(b, t.feeSol);
      delete b.open[t.token];
    });
    say(`🔴 ${t.symbol}: the buy did not go through, nothing was bought`);
  }

  // A sell without a clear answer: what is left in the wallet tells how much
  // went. Priced at the least the order allowed.
  async function settleSell(t) {
    const held = await x.desk.held(t.token);
    const s = t.selling;
    const went = BigInt(t.amount) - held;
    if (went <= 0n && x.now() - s.at < cap.LIVE.settleMs) return;
    change((b) => {
      const k = b.open[t.token];
      delete k.selling;
      if (went <= 0n) return cap.bookFee(b, s.feeSol);
      cap.bookSell(b, t.token, went, s.minSol, x.now(), { why: s.why });
    });
    say(
      went > 0n
        ? `🔴 LIVE: the ${t.symbol} sell went through`
        : `🔴 ${t.symbol}: the sell did not go through, asking again`,
      went > 0n ? "sell" : "loss",
    );
  }

  async function sell(token, share, why, { byHand = false } = {}) {
    const t = book().open[token];
    if (!t || t.state !== "open" || t.selling || busy) return false;
    if (x.ctx().address !== t.wallet) return false;
    busy = true;
    const pct = share >= 1 ? "all" : `${Math.round(share * 100)}%`;
    asking = `SELL ${pct} of ${t.symbol}`;
    try {
      const held = await x.desk.held(token);
      if (held === 0n) {
        // Sold in the wallet itself, or taken: the price it went for is
        // unknown, so it counts as a full loss. Balances can lag after a buy.
        if (x.now() - t.at < cap.LIVE.settleMs) return false;
        change((b) =>
          cap.bookSell(b, token, BigInt(t.amount), 0, x.now(), {
            why: "gone from the wallet",
          }),
        );
        say(`🔴 ${t.symbol} is gone from the wallet, counted as a full loss`);
        return true;
      }
      const have = held < BigInt(t.amount) ? held : BigInt(t.amount);
      const raw =
        share >= 1
          ? have
          : (have * BigInt(Math.round(share * 1e6))) / 1_000_000n;
      if (raw <= 0n) return false;
      say(
        auto()
          ? `🤖 LIVE AUTO-FIRE: ${asking} from the bot wallet. ${why}`
          : `🔴 LIVE: approve ${asking} in your wallet. ${why}`,
        "loss",
      );
      const f = await x.desk.sell(t, raw, {
        asks: t.asks,
        rugged: why.startsWith("🚨"),
        onSend: (s) =>
          change((b) => {
            b.open[token].selling = { ...s, at: x.now(), why };
          }),
      });
      const pnl = change((b) => {
        const k = b.open[token];
        delete k.selling;
        k.asks = 0;
        return cap.bookSell(b, token, raw, f.gotSol, x.now(), {
          why,
          hash: f.hash,
        });
      });
      say(
        `🔴 LIVE sold ${pct} of ${t.symbol}: ${pnl >= 0 ? "+" : "−"}${cap.sol(Math.abs(pnl))}`,
        pnl >= 0 ? "profit" : "loss",
      );
      return true;
    } catch (err) {
      change((b) => {
        const k = b.open[token];
        if (!k) return;
        if (!byHand) k.asks = (k.asks || 0) + 1;
        k.nextAsk = x.now() + cap.LIVE.retryMs;
        k.note = err.message;
      });
      say(`🔴 ${t.symbol} is NOT sold: ${err.message}`, "loss");
      return false;
    } finally {
      asking = "";
      busy = false;
      x.onChange();
    }
  }

  async function readMarks(open) {
    if (x.now() - marksAt < 4_000) return;
    marksAt = x.now();
    const got = await x.marks(open).catch(() => ({}));
    const seen = open.filter((t) => got[t.token]?.px > 0);
    if (!seen.length) return;
    change((b) => {
      for (const { token } of seen) {
        const t = b.open[token];
        if (!t) continue;
        const m = got[token];
        t.px = m.px;
        t.liqNow = m.liq;
        const h = [...(px.get(token) || []), { t: x.now(), px: m.px }];
        px.set(
          token,
          h.filter((e) => x.now() - e.t <= 60_000),
        );
        const why = cap.ownExit(
          t,
          x.limits(),
          x.alarm({
            liqEntry: t.liq,
            liqNow: t.liqNow,
            pxHistory: px.get(token),
          }),
        );
        // Kept until it is sold, whatever the price does next. A rug replaces
        // a calmer reason, and asks again right away.
        if (why && (!t.exit || (why[0] !== t.exit[0] && /^🚨/u.test(why))))
          Object.assign(t, { exit: why, asks: 0, nextAsk: 0 });
      }
    });
  }

  function followTwins() {
    const b = book();
    let changed = false;
    for (const t of Object.values(b.open)) {
      if (t.state !== "open" || t.exit) continue;
      const f = cap.followShare(t, x.twin(t));
      if (f.share === 0) t.exit = "The practice trade closed";
      if (String(f.base) !== t.twinBase) t.twinBase = String(f.base);
      else if (!t.exit && f.share === (t.share ?? 1)) continue;
      t.want = f.share;
      changed = true;
    }
    if (changed) x.save(b);
  }

  // Every 2 s, live on or off, while live trades are open.
  async function tick() {
    if (ticking || busy) return;
    ticking = true;
    try {
      const all = Object.values(book().open);
      if (on) dayCheck();
      if (on && x.ctx().address !== wallet) off("the wallet changed");
      if (!all.length) return;
      // Left over from a page that closed while the wallet was being asked:
      // it may or may not have been sent.
      for (const t of all)
        if (t.state === "asking")
          change((b) => (b.open[t.token].state = "checking"));
      await readMarks(all);
      followTwins();
      if (!x.ctx().address) return;
      const mine = Object.values(book().open).filter(
        (t) => t.wallet === x.ctx().address,
      );
      for (const t of mine) {
        if (t.state === "checking") await settle(t);
        else if (t.selling) await settleSell(t);
      }
      const due = Object.values(book().open)
        .filter((t) => t.wallet === x.ctx().address)
        .filter((t) => t.state === "open" && !t.selling)
        .filter(
          (t) =>
            (t.asks || 0) <
            (auto() ? cap.LIVE.maxAsksAuto : cap.LIVE.maxAsks),
        )
        .filter((t) => x.now() >= (t.nextAsk || 0))
        .sort((a, b) => rank(b) - rank(a));
      for (const t of due) {
        if (t.exit) {
          await sell(t.token, 1, t.exit);
          break; // one question at a time
        }
        const part = 1 - (t.want ?? 1) / (t.share ?? 1);
        if (part > 0.01 && part * t.costSol >= cap.LIVE.dustSol) {
          const want = t.want;
          if (await sell(t.token, part, "The practice trade took profit"))
            change((b) => {
              if (b.open[t.token]) b.open[t.token].share = want;
            });
          break;
        }
      }
      dayCheck();
    } catch (err) {
      x.fail?.(err);
    } finally {
      ticking = false;
    }
  }
  const rank = (t) => (t.exit ? (t.exit.startsWith("🚨") ? 2 : 1) : 0);

  return {
    arm,
    kill,
    off,
    buy,
    tick,
    sellNow: (token) => sell(token, 1, "Your command", { byHand: true }),
    view: () => ({
      on,
      wallet,
      busy,
      asking,
      book: book(),
      limits: x.limits(),
      room: cap.roomToday(book(), x.limits()),
      auto: auto(),
    }),
  };
}
