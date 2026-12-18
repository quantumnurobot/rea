"""Local paper-trading account. Used for backtests and for the default paper mode."""

from __future__ import annotations

import json
import math
from pathlib import Path

from ..models import Fill, Order
from .base import Broker, ConnectorError


class PaperBroker(Broker):
    """Fills market orders at the last marked price, plus slippage and fees.

    Short positions are allowed (the engine decides whether to use them).
    """

    name = "paper"

    def __init__(self, cash: float = 10_000.0, fee_bps: float = 10.0, slippage_bps: float = 5.0):
        if cash <= 0:
            raise ValueError("starting cash must be positive")
        self.cash = float(cash)
        self.fee_bps = float(fee_bps)
        self.slippage_bps = float(slippage_bps)
        self.positions: dict[str, float] = {}
        self.prices: dict[str, float] = {}
        self.fees_paid = 0.0
        self.now = 0

    def mark(self, symbol: str, price: float, ts: int | None = None) -> None:
        if not (price > 0 and math.isfinite(price)):
            raise ValueError(f"bad price for {symbol}: {price!r}")
        self.prices[symbol] = float(price)
        if ts is not None:
            self.now = int(ts)

    def equity(self) -> float:
        return self.cash + sum(q * self.prices.get(s, 0.0) for s, q in self.positions.items())

    def position(self, symbol: str) -> float:
        return self.positions.get(symbol, 0.0)

    def submit(self, order: Order) -> Fill:
        price = self.prices.get(order.symbol)
        if price is None:
            raise ConnectorError(f"no price marked for {order.symbol}")
        slip = price * self.slippage_bps / 10_000
        fill_price = price + slip if order.side == "buy" else price - slip
        notional = fill_price * order.qty
        fee = notional * self.fee_bps / 10_000
        signed = order.qty if order.side == "buy" else -order.qty
        self.cash -= signed * fill_price + fee
        self.fees_paid += fee
        new_qty = self.positions.get(order.symbol, 0.0) + signed
        if abs(new_qty) < 1e-12:
            self.positions.pop(order.symbol, None)
        else:
            self.positions[order.symbol] = new_qty
        return Fill(order.symbol, order.side, order.qty, fill_price, fee, self.now, order.client_id)

    # Persistence so a paper account survives restarts.
    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        data = {
            "cash": self.cash,
            "positions": self.positions,
            "prices": self.prices,
            "fees_paid": self.fees_paid,
        }
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, indent=2))
        tmp.replace(path)

    def load(self, path: Path) -> bool:
        if not path.exists():
            return False
        data = json.loads(path.read_text())
        self.cash = float(data["cash"])
        self.positions = {k: float(v) for k, v in data["positions"].items()}
        self.prices = {k: float(v) for k, v in data.get("prices", {}).items()}
        self.fees_paid = float(data.get("fees_paid", 0.0))
        return True
