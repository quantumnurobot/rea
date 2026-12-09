// Exit Manager rules (pure). Mirrors the exits in the strategy: take profit, stop loss,
// drawdown (a trailing stop that arms once the trade is up enough) and a time limit.

/**
 * @param {{costEth:number, peakPct?:number, openedAt:number}} pos
 * @param {number} valueEth  what selling everything would return now
 * @param {number} nowSec
 * @returns {{exit:boolean, reason?:string, pnlPct:number, peakPct:number}}
 */
export function decideExit(pos, valueEth, nowSec, cfg) {
  const pnlPct =
    pos.costEth > 0 ? ((valueEth - pos.costEth) / pos.costEth) * 100 : 0;
  const peakPct = Math.max(pos.peakPct ?? pnlPct, pnlPct);
  const out = (reason) => ({ exit: true, reason, pnlPct, peakPct });
  if (pnlPct >= cfg.takeProfitPct)
    return out(`take profit +${pnlPct.toFixed(0)}%`);
  if (pnlPct <= -cfg.stopLossPct) return out(`stop loss ${pnlPct.toFixed(0)}%`);
  if (cfg.drawdownArmPct > 0 && peakPct >= cfg.drawdownArmPct) {
    // Give back at most drawdownPct of the value at the peak.
    const peakValue = pos.costEth * (1 + peakPct / 100);
    const fromPeak = ((valueEth - peakValue) / peakValue) * 100;
    if (fromPeak <= -cfg.drawdownPct)
      return out(
        `drawdown ${fromPeak.toFixed(0)}% from the +${peakPct.toFixed(0)}% peak`,
      );
  }
  if (cfg.maxHoldSec > 0 && nowSec - pos.openedAt >= cfg.maxHoldSec)
    return out(`time limit ${cfg.maxHoldSec}s`);
  return { exit: false, pnlPct, peakPct };
}
