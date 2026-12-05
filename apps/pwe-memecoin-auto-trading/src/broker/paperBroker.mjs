// Paper broker: a simulated SOL wallet. It never holds keys, signs, or sends anything.
import { impactPct } from "../market/token.mjs";
import { round } from "../util.mjs";

export class PaperBroker {
  constructor({
    startSol = 10,
    feePct = 1,
    priorityFeeSol = 0.001,
    solUsd = 150,
    name = "Main",
    createdAt = 0,
  } = {}) {
    this.mode = "PAPER";
    this.name = name;
    this.createdAt = createdAt;
    this.journal = []; // every paper action, in order
    this.startSol = startSol;
    this.cash = startSol;
    this.feePct = feePct;
    this.priorityFeeSol = priorityFeeSol;
    this.solUsd = solUsd;
    this.positions = new Map(); // tokenId -> position
    this.closed = []; // closed trades
    this.orders = []; // limit + sniper orders
    this.orderSeq = 0;
  }

  /** Record one paper action in the account's journal. */
  log(t, type, f) {
    this.journal.push({
      n: this.journal.length + 1,
      t,
      type,
      ...f,
      cashSol: round(this.cash, 6),
    });
  }

  fee(amountSol) {
    return round((amountSol * this.feePct) / 100 + this.priorityFeeSol, 6);
  }

  buy({
    token,
    amountSol,
    slippagePct,
    now,
    strategy = "manual",
    reason = "quick buy",
    tp = null,
    sl = null,
  }) {
    const reject = (error) => {
      this.log(now, "REJECTED", {
        tokenId: token?.id,
        symbol: token?.symbol,
        strategy,
        reason: error,
        amountSol,
      });
      return { ok: false, error };
    };
    if (!token || token.priceUsd <= 0) return reject("no price");
    if (token.rugged) return reject("token is rugged");
    if (amountSol <= 0) return reject("amount must be > 0");
    const fee = this.fee(amountSol);
    if (amountSol + fee > this.cash + 1e-9)
      return reject("insufficient paper SOL");
    const usd = amountSol * this.solUsd;
    const impact = impactPct(usd, token.liquidityUsd);
    if (impact > slippagePct)
      return reject(
        `price impact ${impact.toFixed(1)}% exceeds slippage ${slippagePct}%`,
      );
    const fillPrice = token.priceUsd * (1 + impact / 200);
    const qty = usd / fillPrice;
    this.cash = round(this.cash - amountSol - fee, 9);
    let pos = this.positions.get(token.id);
    if (pos) {
      const cost = pos.costSol + amountSol + fee;
      pos.entryPrice =
        (pos.entryPrice * pos.qty + fillPrice * qty) / (pos.qty + qty);
      pos.qty += qty;
      pos.costSol = cost;
    } else {
      pos = {
        tokenId: token.id,
        symbol: token.symbol,
        strategy,
        entryT: now,
        entryPrice: fillPrice,
        qty,
        costSol: amountSol + fee,
        peakPct: 0,
        pnlPct: 0,
        valueSol: amountSol,
        path: [],
        tp,
        sl,
        erp: "NEUTRAL",
      };
      this.positions.set(token.id, pos);
    }
    if (tp != null) pos.tp = tp;
    if (sl != null) pos.sl = sl;
    this.log(now, "BUY", {
      tokenId: token.id,
      symbol: token.symbol,
      strategy,
      reason,
      amountSol,
      qty,
      price: fillPrice,
      feeSol: fee,
      impactPct: round(impact, 3),
    });
    return {
      ok: true,
      side: "buy",
      position: pos,
      fillPrice,
      fee,
      impact,
      reason,
    };
  }

  sell({ token, fraction = 1, now, reason = "manual sell" }) {
    const pos = token && this.positions.get(token.id);
    if (!pos) return { ok: false, error: "no open position" };
    const f = Math.min(1, Math.max(0, fraction));
    const qty = pos.qty * f;
    const grossUsd = qty * token.priceUsd;
    const impact = impactPct(grossUsd, Math.max(token.liquidityUsd, 1));
    const fillPrice = token.priceUsd * (1 - Math.min(impact / 200, 0.95));
    const proceedsSol = (qty * fillPrice) / this.solUsd;
    const fee = this.fee(proceedsSol);
    const net = proceedsSol - fee;
    const basis = pos.costSol * f;
    this.cash = round(this.cash + net, 9);
    const pnlSol = net - basis;
    const trade = {
      tokenId: pos.tokenId,
      symbol: pos.symbol,
      strategy: pos.strategy,
      strategyId: pos.strategyId ?? null,
      entryScore: pos.entryScore ?? null,
      managed: Boolean(pos.managed),
      entryT: pos.entryT,
      exitT: now,
      holdSec: now - pos.entryT,
      entryPrice: pos.entryPrice,
      exitPrice: fillPrice,
      pnlSol: round(pnlSol, 6),
      pnlPct: round((pnlSol / basis) * 100, 2),
      reason,
      path: pos.path.slice(),
    };
    if (f >= 0.9999) this.positions.delete(token.id);
    else {
      pos.qty -= qty;
      pos.costSol -= basis;
    }
    this.closed.push(trade);
    this.log(now, f >= 0.9999 ? "SELL" : "SELL PART", {
      tokenId: pos.tokenId,
      symbol: pos.symbol,
      strategy: pos.strategy,
      reason,
      amountSol: round(proceedsSol, 6),
      qty,
      price: fillPrice,
      feeSol: fee,
      pnlSol: trade.pnlSol,
      pnlPct: trade.pnlPct,
    });
    return { ok: true, side: "sell", trade, fillPrice, fee, impact };
  }

  /** Update unrealised PnL and the path each position has taken since entry. */
  mark(tokens, now) {
    for (const pos of this.positions.values()) {
      const tok = tokens.get(pos.tokenId);
      if (!tok) continue;
      pos.pnlPct = (tok.priceUsd / pos.entryPrice - 1) * 100;
      pos.peakPct = Math.max(pos.peakPct, pos.pnlPct);
      pos.valueSol = (pos.qty * tok.priceUsd) / this.solUsd;
      const sec = now - pos.entryT;
      const last = pos.path[pos.path.length - 1];
      if (!last || last.sec !== sec)
        pos.path.push({ sec, pnlPct: round(pos.pnlPct, 2) });
      if (pos.path.length > 400) pos.path.splice(0, pos.path.length - 400);
    }
  }

  equity() {
    let v = this.cash;
    for (const p of this.positions.values()) v += p.valueSol;
    return v;
  }

  realizedSince(t0) {
    return this.closed
      .filter((c) => c.exitT >= t0)
      .reduce((a, c) => a + c.pnlSol, 0);
  }

  // ---- orders ---------------------------------------------------------------

  addLimit({
    tokenId,
    side,
    triggerPrice,
    amountSol = 0,
    slippagePct = 20,
    tp = null,
    sl = null,
  }) {
    const o = {
      id: ++this.orderSeq,
      kind: "limit",
      tokenId,
      side,
      triggerPrice,
      amountSol,
      slippagePct,
      tp,
      sl,
      status: "open",
    };
    this.orders.push(o);
    this.log(this.clock?.() ?? 0, "ORDER", {
      orderId: o.id,
      tokenId,
      reason: `limit ${side} @ ${triggerPrice}`,
      amountSol,
    });
    return o;
  }

  addSniper({ tokenId, side, amountSol = 0, slippagePct = 25 }) {
    const o = {
      id: ++this.orderSeq,
      kind: "sniper",
      tokenId,
      side,
      amountSol,
      slippagePct,
      status: "open",
    };
    this.orders.push(o);
    this.log(this.clock?.() ?? 0, "ORDER", {
      orderId: o.id,
      tokenId,
      reason: `migration sniper ${side}`,
      amountSol,
    });
    return o;
  }

  cancel(id) {
    const o = this.orders.find((x) => x.id === id && x.status === "open");
    if (o) {
      o.status = "cancelled";
      this.log(this.clock?.() ?? 0, "CANCEL", {
        orderId: o.id,
        tokenId: o.tokenId,
        reason: `${o.kind} order cancelled`,
      });
    }
    return Boolean(o);
  }

  /** Fire limit, TP/SL and sniper orders. `events` are this tick's market events. */
  processOrders(tokens, events, now) {
    const results = [];
    const migrated = new Set(
      events.filter((e) => e.type === "migrate").map((e) => e.tokenId),
    );
    for (const o of this.orders) {
      if (o.status !== "open") continue;
      const tok = tokens.get(o.tokenId);
      if (!tok || tok.stage === "dead") {
        o.status = "expired";
        continue;
      }
      let fire = false;
      if (o.kind === "limit") {
        fire =
          o.side === "buy"
            ? tok.priceUsd <= o.triggerPrice
            : tok.priceUsd >= o.triggerPrice;
      } else if (o.kind === "sniper") {
        fire = migrated.has(o.tokenId);
      }
      if (!fire) continue;
      const res =
        o.side === "buy"
          ? this.buy({
              token: tok,
              amountSol: o.amountSol,
              slippagePct: o.slippagePct,
              now,
              strategy:
                o.kind === "sniper" ? "Migration Sniper (manual)" : "Limit",
              reason: `${o.kind} order #${o.id}`,
              tp: o.tp,
              sl: o.sl,
            })
          : this.sell({ token: tok, now, reason: `${o.kind} order #${o.id}` });
      o.status = res.ok ? "filled" : "failed";
      o.note = res.ok ? undefined : res.error;
      results.push({ order: o, result: res });
    }
    for (const pos of [...this.positions.values()]) {
      const tok = tokens.get(pos.tokenId);
      if (!tok) continue;
      if (pos.tp != null && tok.priceUsd >= pos.tp)
        results.push({
          result: this.sell({ token: tok, now, reason: "take profit" }),
        });
      else if (pos.sl != null && tok.priceUsd <= pos.sl)
        results.push({
          result: this.sell({ token: tok, now, reason: "stop loss" }),
        });
    }
    return results;
  }
}
