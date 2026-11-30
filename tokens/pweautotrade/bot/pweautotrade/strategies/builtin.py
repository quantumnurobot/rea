"""Example strategies. They are teaching examples, not recommendations."""

from __future__ import annotations

from typing import Sequence

from .. import indicators as ind
from ..models import Bar
from .base import Strategy


class SmaCross(Strategy):
    name = "sma_cross"
    description = "Long when the fast moving average is above the slow one, short (or flat) below."
    defaults = {"fast": 10, "slow": 30}

    def validate(self) -> None:
        if not 0 < self.params["fast"] < self.params["slow"]:
            raise ValueError("sma_cross: need 0 < fast < slow")

    def warmup(self) -> int:
        return self.params["slow"]

    def signal(self, bars: Sequence[Bar], position: int) -> int:
        closes = [b.close for b in bars]
        fast = ind.sma(closes, self.params["fast"])
        slow = ind.sma(closes, self.params["slow"])
        if fast is None or slow is None:
            return position
        if fast > slow:
            return 1
        if fast < slow:
            return -1
        return position


class DonchianBreakout(Strategy):
    name = "donchian_breakout"
    description = "Enter on a close beyond the prior N-bar high/low, exit on the prior M-bar opposite extreme."
    defaults = {"entry": 20, "exit": 10}

    def validate(self) -> None:
        if self.params["entry"] < 2 or self.params["exit"] < 1:
            raise ValueError("donchian_breakout: need entry >= 2 and exit >= 1")

    def warmup(self) -> int:
        return max(self.params["entry"], self.params["exit"]) + 1

    def signal(self, bars: Sequence[Bar], position: int) -> int:
        if len(bars) < self.warmup():
            return position
        prior = bars[:-1]
        close = bars[-1].close
        hi_in = ind.highest([b.high for b in prior], self.params["entry"])
        lo_in = ind.lowest([b.low for b in prior], self.params["entry"])
        hi_out = ind.highest([b.high for b in prior], self.params["exit"])
        lo_out = ind.lowest([b.low for b in prior], self.params["exit"])
        if close > hi_in:
            return 1
        if close < lo_in:
            return -1
        if position > 0 and close < lo_out:
            return 0
        if position < 0 and close > hi_out:
            return 0
        return position


class RsiReversion(Strategy):
    name = "rsi_reversion"
    description = "Long when RSI is oversold, short when overbought, flat again when RSI crosses back through 50."
    defaults = {"period": 14, "low": 30.0, "high": 70.0}

    def validate(self) -> None:
        p = self.params
        if p["period"] < 2 or not 0 < p["low"] < 50 < p["high"] < 100:
            raise ValueError("rsi_reversion: need period >= 2 and 0 < low < 50 < high < 100")

    def warmup(self) -> int:
        return self.params["period"] + 1

    def signal(self, bars: Sequence[Bar], position: int) -> int:
        value = ind.rsi([b.close for b in bars], self.params["period"])
        if value is None:
            return position
        if value < self.params["low"]:
            return 1
        if value > self.params["high"]:
            return -1
        if position > 0 and value >= 50:
            return 0
        if position < 0 and value <= 50:
            return 0
        return position
