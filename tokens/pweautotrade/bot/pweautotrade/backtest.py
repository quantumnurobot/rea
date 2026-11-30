"""Bar-by-bar backtester.

Signals are computed on a bar's close and filled at the *next* bar's open, so a
strategy never trades on a price it could not have known. Fees and slippage use
the same :class:`PaperBroker` the paper mode uses.

Backtest results describe the past on the data you supply. They are not a
forecast and say nothing about future results.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Sequence

from .connectors.paper import PaperBroker
from .models import Bar, Fill, Order
from .risk import size_position
from .strategies import Strategy


@dataclass
class BacktestResult:
    strategy: str
    params: dict
    bars: int
    start_equity: float
    end_equity: float
    total_return_pct: float
    buy_hold_return_pct: float
    max_drawdown_pct: float
    trades: int
    round_trips: int
    win_rate_pct: float | None
    fees_paid: float
    exposure_pct: float
    equity_curve: list[tuple[int, float]] = field(repr=False, default_factory=list)
    fills: list[Fill] = field(repr=False, default_factory=list)

    def summary(self) -> str:
        win = "n/a" if self.win_rate_pct is None else f"{self.win_rate_pct:.1f}%"
        return "\n".join(
            [
                f"strategy        {self.strategy} {self.params}",
                f"bars            {self.bars}",
                f"start equity    {self.start_equity:,.2f}",
                f"end equity      {self.end_equity:,.2f}",
                f"total return    {self.total_return_pct:+.2f}%",
                f"buy and hold    {self.buy_hold_return_pct:+.2f}%",
                f"max drawdown    {self.max_drawdown_pct:.2f}%",
                f"orders          {self.trades}",
                f"round trips     {self.round_trips} (win rate {win})",
                f"fees paid       {self.fees_paid:,.2f}",
                f"time in market  {self.exposure_pct:.1f}%",
                "Past results on this data only. Not a forecast.",
            ]
        )


def run_backtest(
    bars: Sequence[Bar],
    strategy: Strategy,
    symbol: str = "ASSET",
    cash: float = 10_000.0,
    fee_bps: float = 10.0,
    slippage_bps: float = 5.0,
    fraction: float = 1.0,
    allow_short: bool = False,
    max_notional: float | None = None,
    qty_step: float = 0.0,
) -> BacktestResult:
    if len(bars) < strategy.warmup() + 2:
        raise ValueError(f"need at least {strategy.warmup() + 2} bars, got {len(bars)}")
    broker = PaperBroker(cash, fee_bps, slippage_bps)
    side = 0
    pending: int | None = None
    curve: list[tuple[int, float]] = []
    fills: list[Fill] = []
    in_market = 0
    peak = cash
    max_dd = 0.0
    entry_cost: float | None = None
    wins = closed = 0

    for i, bar in enumerate(bars):
        # 1) Fill the order decided at the previous close, at this bar's open.
        broker.mark(symbol, bar.open, bar.ts)
        if pending is not None and pending != side:
            equity_before = broker.equity()
            want = size_position(pending, broker.equity(), bar.open, fraction, max_notional, qty_step)
            delta = want - broker.position(symbol)
            if abs(delta) > 1e-12:
                fill = broker.submit(Order(symbol, "buy" if delta > 0 else "sell", abs(delta)))
                fills.append(fill)
                if side != 0 and entry_cost is not None:
                    closed += 1
                    wins += equity_before - fill.fee > entry_cost
                entry_cost = equity_before if pending != 0 else None
            side = pending
        pending = None

        # 2) Mark to the close and record equity.
        broker.mark(symbol, bar.close, bar.ts)
        eq = broker.equity()
        curve.append((bar.ts, eq))
        peak = max(peak, eq)
        max_dd = max(max_dd, (peak - eq) / peak * 100 if peak else 0.0)
        if side != 0:
            in_market += 1

        # 3) Decide the next target on this close.
        if i + 1 >= strategy.warmup() and i + 1 < len(bars):
            target = strategy.signal(bars[: i + 1], side)
            if target < 0 and not allow_short:
                target = 0
            if target != side:
                pending = target

    end = curve[-1][1]
    return BacktestResult(
        strategy=strategy.name,
        params=dict(strategy.params),
        bars=len(bars),
        start_equity=cash,
        end_equity=end,
        total_return_pct=(end / cash - 1) * 100,
        buy_hold_return_pct=(bars[-1].close / bars[0].open - 1) * 100,
        max_drawdown_pct=max_dd,
        trades=len(fills),
        round_trips=closed,
        win_rate_pct=(wins / closed * 100) if closed else None,
        fees_paid=broker.fees_paid,
        exposure_pct=in_market / len(bars) * 100,
        equity_curve=curve,
        fills=fills,
    )
