// The desk wires the feed, Meme Scout, the paper broker, Trade ERP, JEV and Eugenius.
import { DEFAULTS, BRAND } from "./config.mjs";
import { PaperBroker } from "./broker/paperBroker.mjs";
import { TradeErp } from "./engine/tradeErp.mjs";
import { Jev, ALL_STRATEGIES } from "./engine/jev.mjs";
import { toBars } from "./engine/bars.mjs";
import { scoreToken } from "./engine/memeScout.mjs";
import { fmtUsd, round, changePct } from "./util.mjs";

function deepMerge(base, over) {
  if (!over) return structuredClone(base);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over)) {
    out[k] =
      v && typeof v === "object" && !Array.isArray(v)
        ? deepMerge(base[k] ?? {}, v)
        : v;
  }
  return out;
}

export class Desk {
  constructor({ feed, config = {} } = {}) {
    this.cfg = deepMerge(DEFAULTS, config);
    this.feed = feed;
    this.broker = new PaperBroker({
      ...this.cfg.paper,
      solUsd: this.cfg.solUsd,
    });
    this.erp = new TradeErp(this.cfg.erp);
    this.log = [];
    this.announced = new Set();
    this.jev = new Jev(this.cfg.auto, {
      announce: (text, kind) => this.say(text, kind),
    });
    this.presetIdx = 1;
    this.sessionStartEquity = this.broker.equity();
    this.tape = new Map(); // tokenId -> recorded 1-second ticks and every fill
    this.say(
      `${BRAND.product} online. Paper mode, ${this.broker.cash} SOL. Feed: ${feed.kind}.`,
      "eugenius",
    );
  }

  now() {
    return this.feed.now();
  }

  /** Eugenius: every announcement goes through here; `onceKey` stops repeats. */
  say(text, kind = "info", onceKey = null) {
    if (onceKey) {
      if (this.announced.has(onceKey)) return;
      this.announced.add(onceKey);
    }
    this.log.push({ t: this.feed.now(), kind, text });
    if (this.log.length > 300) this.log.splice(0, this.log.length - 300);
  }

  scout(tok) {
    return scoreToken(tok, this.now());
  }

  /** Simulation: advance `dt` seconds, one engine pass per second. */
  simTick(dt = 1) {
    for (let i = 0; i < dt; i++) this.process(this.feed.tick(1));
  }

  /** Live: poll the feed once, then run one engine pass. */
  async livePoll() {
    this.process(await this.feed.poll());
  }

  process(events) {
    const now = this.now();
    const tokens = this.feed.tokens;
    for (const e of events) this.announceEvent(e);
    this.broker.mark(tokens, now);
    this.recordTicks(now);

    const before = this.broker.closed.length;
    for (const r of this.broker.processOrders(tokens, events, now))
      this.announceFill(r.result, r.order);

    for (const pos of [...this.broker.positions.values()]) {
      const tok = tokens.get(pos.tokenId);
      if (!tok) continue;
      // Hard Stop always applies; a strategy with its own plan manages the rest.
      const hard = this.erp.exitFor(pos, tok, now, pos.managed && !pos.plan);
      let exit = hard
        ? { reason: hard.startsWith("ERP") ? hard : `ERP ${hard}`, fraction: 1 }
        : pos.plan
          ? this.planExit(pos, tok, now)
          : null;
      if (!exit) continue;
      const voters = pos.voters;
      const res = this.broker.sell({
        token: tok,
        now,
        fraction: exit.fraction,
        reason: exit.reason,
      });
      this.announceFill(res);
      if (
        res.ok &&
        pos.strategyId === "hummingbird" &&
        !this.broker.positions.has(pos.tokenId)
      ) {
        const all = this.broker.closed.filter(
          (c) =>
            c.tokenId === pos.tokenId &&
            c.strategyId === "hummingbird" &&
            c.entryT === pos.entryT,
        );
        this.jev.noteHummingbirdClose(
          voters,
          all.reduce((a, c) => a + c.pnlSol, 0) > 0,
        );
      }
    }

    if (this.broker.closed.length > before) {
      this.erp.learn(this.broker.closed);
      this.jev.maybeOptimize(this.broker.closed.filter((c) => c.managed));
    }

    const picks = this.jev.decide({
      tokens,
      broker: this.broker,
      scout: (t) => this.scout(t),
      erp: this.erp,
      now,
      sessionStartEquity: this.sessionStartEquity,
    });
    for (const p of picks) {
      const res = this.broker.buy({
        token: p.token,
        amountSol: this.cfg.auto.tradeSol,
        slippagePct: this.cfg.auto.slippagePct,
        now,
        strategy: p.strategy.name,
        reason: p.why,
      });
      this.jev.markTraded(p.strategy.id, p.token.id);
      if (res.ok) {
        const pos = res.position;
        pos.managed = true;
        pos.strategyId = p.strategy.id;
        if (p.plan) pos.plan = this.makePlan(p.plan, pos.entryPrice);
        if (p.voters) pos.voters = p.voters;
        if (p.zoneKey) this.jev.hbZones.add(p.zoneKey);
      }
      this.announceFill(
        res,
        null,
        `JEV · ${p.strategy.name}: ${p.why} · risk ${p.risk.grade}`,
      );
    }

    const keep = (id) =>
      this.broker.positions.has(id) ||
      this.isRecording(id, now) ||
      this.broker.orders.some((o) => o.status === "open" && o.tokenId === id);
    this.feed.prune(keep);
  }

  announceEvent(e) {
    const tok = this.feed.tokens.get(e.tokenId);
    switch (e.type) {
      case "launch": {
        if (!tok) return;
        const r = this.scout(tok);
        this.say(
          `New pair ${tok.symbol} · ${fmtUsd(tok.mcapUsd)} mcap · risk ${r.grade}${r.flags.length ? ` (${r.flags.slice(0, 2).join(", ")})` : ""}`,
          "scout",
          `launch:${e.tokenId}`,
        );
        break;
      }
      case "migrate":
        this.say(
          `${e.symbol} migrated to full DEX liquidity.`,
          "migrate",
          `migrate:${e.tokenId}`,
        );
        break;
      case "rug":
        this.say(
          `${e.symbol} RUGGED — liquidity pulled.`,
          "risk",
          `rug:${e.tokenId}`,
        );
        break;
      case "smartBuy":
        this.say(
          `Tracker: ${e.wallet} bought ${e.symbol} for ${fmtUsd(e.usd)}.`,
          "tracker",
        );
        break;
      case "feedError":
        this.say(`Feed error: ${e.message}`, "risk", `feedErr:${e.message}`);
        break;
      default:
    }
  }

  // ---- strategy trade plans (Ribbon R-multiples, Hummingbird swing stops) -----

  makePlan(plan, entry) {
    const at = (pct) => entry * (1 + pct / 100);
    if (plan.kind === "R")
      return {
        ...plan,
        stop: at(plan.stopPct),
        tp1: at(plan.tp1Pct),
        tp2: at(plan.tp2Pct),
        tp1Done: false,
      };
    return {
      ...plan,
      stop: at(plan.stopPct),
      target: at(plan.targetPct),
      beAt: at(plan.beAtPct),
      be: false,
    };
  }

  planExit(pos, tok, now) {
    const pl = pos.plan;
    const px = tok.priceUsd;
    const hold = now - pos.entryT;
    if (pl.kind === "R") {
      if (px >= pl.tp2) return { reason: "Ribbon TP2 (2.4R)", fraction: 1 };
      if (!pl.tp1Done && px >= pl.tp1) {
        pl.tp1Done = true;
        pl.stop = Math.max(pl.stop, pos.entryPrice);
        return {
          reason: "Ribbon TP1 (1R) · half off, stop to break-even",
          fraction: 0.5,
        };
      }
      if (px <= pl.stop)
        return {
          reason: pl.tp1Done ? "Ribbon break-even stop" : "Ribbon stop",
          fraction: 1,
        };
    } else {
      if (px >= pl.target)
        return { reason: "Hummingbird target zone", fraction: 1 };
      if (!pl.be && px >= pl.beAt) {
        pl.be = true;
        pl.stop = Math.max(pl.stop, pos.entryPrice);
      }
      if (pl.be) {
        // step the stop up behind each new swing low
        const bars = toBars(
          tok.history.filter((h) => h.t >= pos.entryT),
          pl.trailTf,
        ).slice(0, -1);
        if (bars.length >= 3) {
          const swing = Math.min(...bars.slice(-3).map((b) => b.l));
          if (swing > pl.stop) pl.stop = swing;
        }
      }
      if (px <= pl.stop)
        return {
          reason: pl.be ? "Hummingbird trailing stop" : "Hummingbird stop",
          fraction: 1,
        };
    }
    if (hold >= pl.maxHoldSec)
      return {
        reason: `${pl.kind === "R" ? "Ribbon" : "Hummingbird"} max hold`,
        fraction: 1,
      };
    return null;
  }

  // ---- execution recorder -------------------------------------------------

  /** Start (or extend) the recording for a filled token and log the fill. */
  recordFill(res) {
    const now = this.now();
    const id = res.side === "buy" ? res.position.tokenId : res.trade.tokenId;
    const tok = this.feed.tokens.get(id);
    let rec = this.tape.get(id);
    if (!rec) {
      rec = {
        tokenId: id,
        symbol: tok?.symbol ?? res.position?.symbol ?? res.trade?.symbol,
        startT: now,
        until: null,
        ticks: [],
        fills: [],
      };
      // seed with the price history the token already had before entry
      for (const h of tok?.history ?? []) {
        if (h.t < now) rec.ticks.push({ t: h.t, p: h.price, v: 0 });
      }
      for (const f of tok?.flow ?? []) {
        const tk = rec.ticks.find((x) => x.t === f.t);
        if (tk) tk.v = f.vol;
      }
      if (rec.ticks.length) rec.startT = rec.ticks[0].t;
      this.tape.set(id, rec);
    }
    this.pushTick(rec, tok, now);
    if (res.side === "buy") {
      const p = res.position;
      rec.until = null;
      rec.fills.push({
        t: now,
        side: "buy",
        price: res.fillPrice,
        strategy: p.managed === false ? "Manual" : p.strategy,
        reason: res.reason ?? "",
        impact: round(res.impact, 2),
      });
    } else {
      const t = res.trade;
      rec.fills.push({
        t: now,
        side: "sell",
        price: res.fillPrice,
        strategy: t.strategy,
        reason: t.reason,
        pnlSol: t.pnlSol,
        pnlPct: t.pnlPct,
      });
      // keep recording 2 minutes after the position is flat
      if (!this.broker.positions.has(id)) rec.until = now + 120;
    }
    // cap the tape: drop the oldest finished recordings
    if (this.tape.size > 80) {
      for (const [k, r] of this.tape) {
        if (r.until != null && r.until < now) {
          this.tape.delete(k);
          if (this.tape.size <= 80) break;
        }
      }
    }
  }

  pushTick(rec, tok, now) {
    if (!tok) return;
    const last = rec.ticks[rec.ticks.length - 1];
    const f = tok.flow?.[tok.flow.length - 1];
    const v = f && f.t === now ? f.vol : 0;
    if (last && last.t === now) {
      last.p = tok.priceUsd;
      last.v = v;
    } else rec.ticks.push({ t: now, p: tok.priceUsd, v });
  }

  isRecording(id, now) {
    const r = this.tape.get(id);
    return Boolean(r) && (r.until == null || now <= r.until);
  }

  recordTicks(now) {
    for (const rec of this.tape.values()) {
      if (rec.until != null && now > rec.until) continue;
      this.pushTick(rec, this.feed.tokens.get(rec.tokenId), now);
    }
  }

  /** Recordings, newest activity first (no ticks; small enough for every snapshot). */
  tapeList() {
    return [...this.tape.values()]
      .map((r) => {
        const last = r.fills[r.fills.length - 1];
        const sells = r.fills.filter((f) => f.side === "sell");
        return {
          tokenId: r.tokenId,
          symbol: r.symbol,
          lastT: last?.t ?? r.startT,
          fills: r.fills.length,
          open: this.broker.positions.has(r.tokenId),
          recording: r.until == null || this.now() <= r.until,
          strategy: r.fills[0]?.strategy ?? "",
          pnlSol: round(
            sells.reduce((a, f) => a + (f.pnlSol ?? 0), 0),
            4,
          ),
        };
      })
      .sort((a, b) => b.lastT - a.lastT);
  }

  /** One recording with all its ticks and fills. */
  tapeGet(tokenId) {
    const r = this.tape.get(tokenId);
    return r ? { ...r, ticks: r.ticks.slice(), fills: r.fills.slice() } : null;
  }

  announceFill(res, order = null, prefix = null) {
    if (!res) return;
    if (res.ok) this.recordFill(res);
    if (!res.ok) {
      this.say(
        `${prefix ? `${prefix} — ` : ""}order rejected: ${res.error}`,
        "reject",
      );
      return;
    }
    if (res.side === "buy") {
      const p = res.position;
      this.say(
        `${prefix ?? `BUY ${p.symbol}`} · filled ${res.fillPrice.toExponential(3)} · impact ${res.impact.toFixed(1)}% · fee ${res.fee.toFixed(4)} SOL${order ? ` (${order.kind} #${order.id})` : ""}`,
        "buy",
      );
    } else {
      const t = res.trade;
      this.say(
        `SELL ${t.symbol} · ${t.reason} · ${t.pnlSol >= 0 ? "+" : ""}${t.pnlSol.toFixed(4)} SOL (${t.pnlPct >= 0 ? "+" : ""}${t.pnlPct.toFixed(1)}%) after ${t.holdSec}s`,
        t.pnlSol >= 0 ? "win" : "loss",
      );
    }
  }

  // ---- user actions ---------------------------------------------------------

  quickBuy(tokenId, presetIdx = this.presetIdx) {
    const tok = this.feed.tokens.get(tokenId);
    const pr = this.cfg.presets[presetIdx];
    const r = tok ? this.scout(tok) : null;
    const res = this.broker.buy({
      token: tok,
      amountSol: pr.amountSol,
      slippagePct: pr.slippagePct,
      now: this.now(),
      strategy: "Manual",
      reason: `quick buy ${pr.name}`,
    });
    if (res.ok) res.position.managed = false;
    this.announceFill(
      res,
      null,
      tok
        ? `Quick buy ${tok.symbol} ${pr.name} (${pr.amountSol} SOL) · risk ${r.grade}`
        : "Quick buy",
    );
    return res;
  }

  sell(tokenId, fraction = 1) {
    const res = this.broker.sell({
      token: this.feed.tokens.get(tokenId),
      fraction,
      now: this.now(),
      reason:
        fraction < 1
          ? `manual sell ${Math.round(fraction * 100)}%`
          : "manual sell",
    });
    this.announceFill(res);
    if (res.ok) {
      this.erp.learn(this.broker.closed);
    }
    return res;
  }

  limitBuy(tokenId, { dropPct = 10, tpPct = 50, slPct = 20, amountSol } = {}) {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) return null;
    const trigger = tok.priceUsd * (1 - dropPct / 100);
    const o = this.broker.addLimit({
      tokenId,
      side: "buy",
      triggerPrice: trigger,
      amountSol: amountSol ?? this.cfg.presets[this.presetIdx].amountSol,
      slippagePct: this.cfg.presets[this.presetIdx].slippagePct,
      tp: trigger * (1 + tpPct / 100),
      sl: trigger * (1 - slPct / 100),
    });
    this.say(
      `Limit #${o.id}: buy ${tok.symbol} at −${dropPct}% · TP +${tpPct}% · SL −${slPct}%.`,
      "order",
    );
    return o;
  }

  sniper(tokenId, side = "buy") {
    const tok = this.feed.tokens.get(tokenId);
    if (!tok) return null;
    if (tok.stage === "migrated") {
      this.say(`${tok.symbol} has already migrated; sniper not set.`, "reject");
      return null;
    }
    const pr = this.cfg.presets[this.presetIdx];
    const o = this.broker.addSniper({
      tokenId,
      side,
      amountSol: pr.amountSol,
      slippagePct: pr.slippagePct,
    });
    this.say(
      `Migration sniper #${o.id}: ${side} ${tok.symbol} the moment it migrates.`,
      "order",
    );
    return o;
  }

  toggleAuto() {
    this.cfg.auto.enabled = !this.cfg.auto.enabled;
    this.jev.cfg.enabled = this.cfg.auto.enabled;
    if (this.cfg.auto.enabled && this.jev.halted) {
      this.jev.halted = false;
      this.sessionStartEquity = this.broker.equity();
    }
    this.say(`Auto-trading ${this.cfg.auto.enabled ? "ON" : "OFF"}.`, "jev");
    return this.cfg.auto.enabled;
  }

  setPreset(i) {
    if (this.cfg.presets[i]) this.presetIdx = i;
    return this.presetIdx;
  }

  // ---- views ----------------------------------------------------------------

  pulse() {
    const now = this.now();
    const p = this.cfg.pulse;
    const rows = (list) =>
      list.slice(0, p.rowsPerColumn).map((t) => {
        const risk = this.scout(t);
        return {
          id: t.id,
          symbol: t.symbol,
          ageSec: now - t.createdAt,
          mcapUsd: t.mcapUsd,
          liquidityUsd: t.liquidityUsd,
          volume5mUsd: t.volume5mUsd,
          buys5m: t.buys5m,
          sells5m: t.sells5m,
          curvePct: t.curvePct,
          change1m: round(changePct(t, now, 60), 1),
          smart: new Set(
            t.smartBuys.filter((b) => b.t >= now - 300).map((b) => b.wallet),
          ).size,
          grade: risk.grade,
          score: risk.score,
          flags: risk.flags,
          held: this.broker.positions.has(t.id),
          url: t.url,
        };
      });
    const all = [...this.feed.tokens.values()];
    return {
      newPairs: rows(
        all
          .filter(
            (t) => t.stage === "new" && now - t.createdAt <= p.newMaxAgeSec,
          )
          .sort((a, b) => b.createdAt - a.createdAt),
      ),
      finalStretch: rows(
        all
          .filter((t) => t.stage === "final")
          .sort((a, b) => b.createdAt - a.createdAt),
      ),
      migrated: rows(
        all
          .filter(
            (t) =>
              t.stage === "migrated" &&
              now - (t.migratedAt ?? now) <= p.migratedMaxAgeSec,
          )
          .sort((a, b) => (b.migratedAt ?? 0) - (a.migratedAt ?? 0)),
      ),
    };
  }

  snapshot() {
    const b = this.broker;
    const now = this.now();
    const closed = b.closed;
    const wins = closed.filter((c) => c.pnlSol > 0).length;
    const tracker = [];
    for (const t of this.feed.tokens.values())
      for (const s of t.smartBuys)
        tracker.push({ ...s, symbol: t.symbol, tokenId: t.id });
    tracker.sort((x, y) => y.t - x.t);
    return {
      brand: BRAND,
      mode: b.mode,
      feed: this.feed.kind,
      now,
      auto: this.cfg.auto.enabled,
      halted: this.jev.halted,
      preset: this.cfg.presets[this.presetIdx],
      presets: this.cfg.presets,
      cashSol: round(b.cash, 4),
      equitySol: round(b.equity(), 4),
      pnlSol: round(b.equity() - b.startSol, 4),
      realizedSol: round(
        closed.reduce((a, c) => a + c.pnlSol, 0),
        4,
      ),
      trades: closed.length,
      winRate: closed.length ? round((wins / closed.length) * 100, 1) : 0,
      pulse: this.pulse(),
      positions: [...b.positions.values()].map((p) => ({
        tokenId: p.tokenId,
        symbol: p.symbol,
        strategy: p.strategy,
        managed: Boolean(p.managed),
        holdSec: now - p.entryT,
        pnlPct: round(p.pnlPct, 2),
        peakPct: round(p.peakPct, 2),
        valueSol: round(p.valueSol, 4),
        erp: p.erp,
        tp: p.tp,
        sl: p.sl,
      })),
      orders: b.orders
        .filter((o) => o.status === "open")
        .map((o) => ({
          ...o,
          symbol: this.feed.tokens.get(o.tokenId)?.symbol ?? "?",
        })),
      closed: closed.slice(-12).reverse(),
      strategies: this.jev.stats(closed.filter((c) => c.managed)),
      strategyIds: ALL_STRATEGIES.map((s) => s.id),
      erp: {
        fired: this.erp.fired,
        win: this.erp.win.map((x) => round(x, 1)),
        loss: this.erp.loss.map((x) => round(x, 1)),
        checkpoints: this.cfg.erp.checkpoints,
      },
      tracker: tracker.slice(0, 10),
      log: this.log.slice(-40).reverse(),
      tape: this.tapeList(),
    };
  }

  report() {
    const s = this.snapshot();
    const byReason = {};
    for (const c of this.broker.closed)
      byReason[c.reason] = (byReason[c.reason] ?? 0) + 1;
    return {
      product: BRAND.product,
      mode: s.mode,
      feed: s.feed,
      simSeconds: s.now,
      startSol: this.broker.startSol,
      equitySol: s.equitySol,
      pnlSol: s.pnlSol,
      trades: s.trades,
      winRate: s.winRate,
      openPositions: s.positions.length,
      halted: s.halted,
      exitsByReason: byReason,
      strategies: s.strategies.map((x) => ({
        name: x.name,
        state: x.state,
        trades: x.n,
        winRate: round(x.winRate, 1),
        pnlSol: round(x.pnlSol, 4),
      })),
      optimizerRuns: this.jev.runs,
    };
  }
}
