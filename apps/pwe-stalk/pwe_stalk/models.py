"""Normalised data shapes shared by every provider and the engine."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any, Optional

CATEGORIES = ("kol", "whale", "insider", "smart")
SIDES = ("buy", "sell")
PRIVATE = "private"

_B58 = set("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz")


def is_solana_address(value: str) -> bool:
    """True for a base58 string of plausible Solana public-key length."""
    return (
        isinstance(value, str)
        and 32 <= len(value) <= 44
        and all(c in _B58 for c in value)
    )


def short_address(value: str) -> str:
    if not value or value == PRIVATE or len(value) < 10:
        return value
    return f"{value[:4]}…{value[-3:]}"


@dataclass
class Trade:
    time_ms: int
    wallet: str
    side: str
    token_symbol: str
    token_mint: str
    size_sol: float
    token_amount: float = 0.0
    label: str = ""
    category: str = ""
    amount_usd: Optional[float] = None
    mc_usd: Optional[float] = None
    signature: str = ""
    source: str = "sample"

    def __post_init__(self) -> None:
        if self.side not in SIDES:
            raise ValueError(f"side must be one of {SIDES}")
        if self.category and self.category not in CATEGORIES:
            raise ValueError(f"category must be one of {CATEGORIES}")
        self.size_sol = float(self.size_sol)

    @property
    def is_private(self) -> bool:
        return self.wallet == PRIVATE or not self.wallet

    @property
    def key(self) -> str:
        """De-duplication key: the signature, or a composite when private."""
        if self.signature and self.signature != PRIVATE:
            return self.signature
        return f"{self.wallet}|{self.time_ms}|{self.token_mint}|{self.side}"

    @property
    def price_sol(self) -> Optional[float]:
        if self.token_amount and self.token_amount > 0:
            return self.size_sol / self.token_amount
        return None

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["wallet_short"] = short_address(self.wallet)
        d["private"] = self.is_private
        return d


@dataclass
class TrackedWallet:
    address: str
    label: str = ""
    category: str = "smart"
    added_ms: int = 0

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["short"] = short_address(self.address)
        return d


@dataclass
class FollowRule:
    wallet: str
    size_sol: float = 1.0
    active: bool = True


@dataclass
class PaperPosition:
    wallet: str
    token_mint: str
    token_symbol: str
    quantity: float = 0.0
    cost_sol: float = 0.0
    opened_ms: int = 0
    closed_ms: Optional[int] = None
    proceeds_sol: Optional[float] = None
    fills: list = field(default_factory=list)

    @property
    def entry_price_sol(self) -> Optional[float]:
        return self.cost_sol / self.quantity if self.quantity else None

    @property
    def realised_pnl_sol(self) -> Optional[float]:
        if self.proceeds_sol is None:
            return None
        return self.proceeds_sol - self.cost_sol

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["entry_price_sol"] = self.entry_price_sol
        d["realised_pnl_sol"] = self.realised_pnl_sol
        d["open"] = self.closed_ms is None
        return d
