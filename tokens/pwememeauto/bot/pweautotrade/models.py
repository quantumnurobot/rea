"""Plain data types shared by strategies, connectors and the engine."""

from __future__ import annotations

from dataclasses import dataclass, field
import itertools

_ids = itertools.count(1)


@dataclass(frozen=True)
class Bar:
    """One closed OHLCV candle. ``ts`` is the bar's open time in Unix seconds."""

    ts: int
    open: float
    high: float
    low: float
    close: float
    volume: float = 0.0


@dataclass
class Order:
    symbol: str
    side: str  # "buy" or "sell"
    qty: float  # always positive
    type: str = "market"
    client_id: str = field(default_factory=lambda: f"pweat-{next(_ids)}")

    def __post_init__(self) -> None:
        if self.side not in ("buy", "sell"):
            raise ValueError(f"side must be 'buy' or 'sell', got {self.side!r}")
        if not self.qty > 0:
            raise ValueError(f"qty must be positive, got {self.qty!r}")


@dataclass(frozen=True)
class Fill:
    symbol: str
    side: str
    qty: float
    price: float
    fee: float
    ts: int
    client_id: str = ""

    @property
    def signed_qty(self) -> float:
        return self.qty if self.side == "buy" else -self.qty
