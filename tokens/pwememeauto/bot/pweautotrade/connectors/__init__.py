"""Connector factory. Add a new exchange or broker by implementing
:class:`DataSource` and :class:`Broker` and registering a builder here."""

from __future__ import annotations

from typing import Any, Callable

from .base import Broker, ConnectorError, DataSource
from .paper import PaperBroker


def _ccxt(cfg: dict[str, Any], live: bool):
    from .ccxt_broker import CcxtConnector

    return CcxtConnector(
        exchange=cfg["exchange"],
        market_type=cfg.get("market_type", "spot"),
        quote_currency=cfg.get("quote_currency", "USDT"),
        sandbox=bool(cfg.get("sandbox", False)),
    )


def _oanda(cfg: dict[str, Any], live: bool):
    from .oanda import OandaConnector

    environment = cfg.get("environment", "practice")
    if environment == "live" and not live:
        environment = "practice"  # never touch a live account outside live mode
    return OandaConnector(environment=environment)


def _csv(cfg: dict[str, Any], live: bool):
    from .csv_feed import CsvFeed

    if live:
        raise ConnectorError("the csv connector is data-only and cannot trade live")
    return CsvFeed(cfg["files"])


BUILDERS: dict[str, Callable[[dict[str, Any], bool], DataSource]] = {
    "ccxt": _ccxt,
    "oanda": _oanda,
    "csv": _csv,
}


def build(cfg: dict[str, Any], live: bool) -> DataSource:
    kind = cfg.get("type")
    if kind not in BUILDERS:
        raise ConnectorError(f"unknown connector type {kind!r}; known: {sorted(BUILDERS)}")
    return BUILDERS[kind](cfg, live)


__all__ = ["Broker", "DataSource", "ConnectorError", "PaperBroker", "BUILDERS", "build"]
