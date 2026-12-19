// Exit Manager: watches every open position and asks the Trade Executor to sell when a
// rule fires (take profit, stop loss, drawdown from the peak, or time limit).
import { decideExit } from "../lib/exitRules.mjs";
import { ERC20 } from "../lib/abi.mjs";

export class ExitManager {
  constructor({ bus, cfg, store, trader }) {
    Object.assign(this, { bus, cfg, store, trader });
    this.timer = null;
    this.running = false;
  }

  async tick(nowSec = Math.floor(Date.now() / 1000)) {
    if (this.running) return;
    this.running = true;
    try {
      for (const pos of this.store.open()) {
        const byGmgn = pos.exitsBy === "gmgn";
        if (byGmgn && (await this.soldByGmgn(pos))) continue;
        let value;
        try {
          value = await this.trader.valueEth(pos);
        } catch (e) {
          this.bus.say("exits", "warn", {
            token: pos.token,
            text: `no price: ${e.message}`,
          });
          continue;
        }
        pos.lastValueEth = value;
        // GMGN's own orders own TP / SL / drawdown; we only keep the time limit.
        const rules = byGmgn
          ? {
              ...this.cfg,
              takeProfitPct: Infinity,
              stopLossPct: Infinity,
              drawdownArmPct: 0,
            }
          : this.cfg;
        const d = decideExit(pos, value, nowSec, rules);
        pos.peakPct = d.peakPct;
        pos.lastPct = d.pnlPct;
        if (d.exit) {
          this.bus.say("exits", "exit", {
            token: pos.token,
            reason: d.reason,
            pnlPct: d.pnlPct,
          });
          await this.trader.sell(pos, d.reason, value).catch((e) =>
            this.bus.say("exits", "error", {
              token: pos.token,
              text: e.shortMessage ?? e.message,
            }),
          );
        }
      }
      this.store.save();
    } finally {
      this.running = false;
    }
  }

  /** With GMGN exits: when the wallet no longer holds the token, a GMGN order sold it. */
  async soldByGmgn(pos) {
    try {
      const bal = await this.trader.client.readContract({
        address: pos.token,
        abi: ERC20,
        functionName: "balanceOf",
        args: [this.trader.holder],
      });
      if (bal > 0n) return false;
    } catch {
      return false;
    }
    this.trader.closedElsewhere(
      pos,
      "closed by GMGN take-profit / stop-loss order (PnL estimated)",
      pos.lastValueEth,
    );
    return true;
  }

  start() {
    this.timer = setInterval(() => this.tick(), this.cfg.exitPollMs);
  }

  stop() {
    clearInterval(this.timer);
  }
}
