// Exit Manager: watches every open position and asks the Trade Executor to sell when a
// rule fires (take profit, stop loss, drawdown from the peak, or time limit).
import { decideExit } from "../lib/exitRules.mjs";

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
        const d = decideExit(pos, value, nowSec, this.cfg);
        pos.peakPct = d.peakPct;
        pos.lastPct = d.pnlPct;
        if (d.exit) {
          this.bus.say("exits", "exit", {
            token: pos.token,
            reason: d.reason,
            pnlPct: d.pnlPct,
          });
          await this.trader
            .sell(pos, d.reason, value)
            .catch((e) =>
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

  start() {
    this.timer = setInterval(() => this.tick(), this.cfg.exitPollMs);
  }

  stop() {
    clearInterval(this.timer);
  }
}
