"""Connector interfaces.

A *data source* supplies closed bars. A *broker* also holds an account and
accepts orders. Live connectors implement both; :class:`PaperBroker` simulates
the broker side locally.
"""

from __future__ import annotations

from abc import ABC, abstractmethod

from ..models import Bar, Fill, Order


class DataSource(ABC):
    name = "data"

    @abstractmethod
    def fetch_bars(self, symbol: str, timeframe: str, limit: int) -> list[Bar]:
        """Return up to ``limit`` most recent *closed* bars, oldest first."""


class Broker(ABC):
    name = "broker"

    @abstractmethod
    def equity(self) -> float:
        """Account value in the account currency."""

    @abstractmethod
    def position(self, symbol: str) -> float:
        """Signed position size in units of the instrument (negative = short)."""

    @abstractmethod
    def submit(self, order: Order) -> Fill | None:
        """Send a market order. Return the fill if it is known straight away."""


class ConnectorError(RuntimeError):
    pass
