"""Position sizing and account-level safety limits.

Every order the engine sends passes through here. Limits are deliberately
blunt: a cap on position size per market, a daily loss stop, a daily order
count cap, and a kill-switch file. When a stop triggers the engine closes
positions and sends no new entries until the next UTC day (or until the
kill-switch file is removed).
"""

from __future__ import annotations

import math
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable


@dataclass
class RiskLimits:
    max_notional_per_symbol: float | None = None
    max_daily_loss_pct: float | None = None
    max_orders_per_day: int | None = None
    kill_switch_file: str | None = None

    @classmethod
    def from_dict(cls, d: dict | None) -> "RiskLimits":
        d = dict(d or {})
        unknown = set(d) - set(cls.__dataclass_fields__)
        if unknown:
            raise ValueError(f"unknown risk setting(s): {sorted(unknown)}")
        return cls(**d)


def size_position(
    target: int,
    equity: float,
    price: float,
    fraction: float,
    max_notional: float | None = None,
    qty_step: float = 0.0,
) -> float:
    """Signed quantity for a target side, using a fixed fraction of equity."""
    if target == 0 or equity <= 0 or price <= 0:
        return 0.0
    notional = equity * fraction
    if max_notional is not None:
        notional = min(notional, max_notional)
    qty = notional / price
    if qty_step > 0:
        qty = math.floor(qty / qty_step + 1e-9) * qty_step
    return qty if target > 0 else -qty


class RiskManager:
    def __init__(self, limits: RiskLimits, clock: Callable[[], float] = time.time):
        self.limits = limits
        self.clock = clock
        self.day: int | None = None
        self.day_start_equity: float | None = None
        self.orders_today = 0
        self.loss_stop_day: int | None = None

    def _today(self) -> int:
        return int(self.clock() // 86400)

    def start_cycle(self, equity: float) -> None:
        today = self._today()
        if today != self.day:
            self.day = today
            self.day_start_equity = equity
            self.orders_today = 0
        pct = self.limits.max_daily_loss_pct
        if pct is not None and self.day_start_equity and equity <= self.day_start_equity * (1 - pct / 100):
            self.loss_stop_day = today

    @property
    def halt_reason(self) -> str | None:
        ks = self.limits.kill_switch_file
        if ks and Path(ks).exists():
            return f"kill switch file present: {ks}"
        if self.loss_stop_day is not None and self.loss_stop_day == self._today():
            return f"daily loss limit of {self.limits.max_daily_loss_pct}% reached"
        return None

    def can_open(self) -> bool:
        cap = self.limits.max_orders_per_day
        return self.halt_reason is None and (cap is None or self.orders_today < cap)

    def record_order(self) -> None:
        self.orders_today += 1

    # State survives restarts so a restart cannot reset the daily loss stop.
    def to_dict(self) -> dict:
        return {
            "day": self.day,
            "day_start_equity": self.day_start_equity,
            "orders_today": self.orders_today,
            "loss_stop_day": self.loss_stop_day,
        }

    def restore(self, d: dict) -> None:
        self.day = d.get("day")
        self.day_start_equity = d.get("day_start_equity")
        self.orders_today = int(d.get("orders_today", 0))
        self.loss_stop_day = d.get("loss_stop_day")
