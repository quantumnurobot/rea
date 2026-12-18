"""Crypto spot, perpetual-futures and meme-coin markets through the optional
``ccxt`` library (https://github.com/ccxt/ccxt, MIT), which supports 100+ exchanges.

Install with ``pip install ccxt``. API keys come only from environment variables:
``PWEAT_<EXCHANGE>_API_KEY``, ``PWEAT_<EXCHANGE>_SECRET`` and, for exchanges
that need it, ``PWEAT_<EXCHANGE>_PASSWORD``. Keys are optional for market data.
Give trading keys trade permission only, never withdrawal permission.
"""

from __future__ import annotations

import os
import time
from typing import Any, Mapping

from ..models import Bar, Fill, Order
from .base import Broker, ConnectorError, DataSource

_TF_SECONDS = {"1m": 60, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "4h": 14400, "1d": 86400, "1w": 604800}


class CcxtConnector(DataSource, Broker):
    name = "ccxt"

    def __init__(
        self,
        exchange: str,
        market_type: str = "spot",  # "spot", "swap" (perpetual) or "future"
        quote_currency: str = "USDT",
        sandbox: bool = False,
        env: Mapping[str, str] | None = None,
        client: Any = None,
    ):
        self.exchange_id = exchange
        self.market_type = market_type
        self.quote_currency = quote_currency
        if client is None:
            try:
                import ccxt  # type: ignore
            except ImportError as exc:  # pragma: no cover - depends on environment
                raise ConnectorError("the ccxt connector needs `pip install ccxt`") from exc
            env = os.environ if env is None else env
            prefix = f"PWEAT_{exchange.upper()}_"
            opts: dict[str, Any] = {"enableRateLimit": True, "options": {"defaultType": market_type}}
            for key, var in (("apiKey", "API_KEY"), ("secret", "SECRET"), ("password", "PASSWORD")):
                if env.get(prefix + var):
                    opts[key] = env[prefix + var]
            client = getattr(ccxt, exchange)(opts)
            if sandbox:
                client.set_sandbox_mode(True)
        self.client = client

    def fetch_bars(self, symbol: str, timeframe: str, limit: int) -> list[Bar]:
        rows = self.client.fetch_ohlcv(symbol, timeframe=timeframe, limit=limit + 1)
        bars = [Bar(int(r[0] // 1000), *(float(x) for x in r[1:6])) for r in rows]
        # Drop the still-forming candle so strategies only see closed bars.
        step = _TF_SECONDS.get(timeframe)
        if bars and step and bars[-1].ts + step > time.time():
            bars = bars[:-1]
        return bars[-limit:]

    def equity(self) -> float:
        bal = self.client.fetch_balance()
        total = bal.get("total", {})
        if self.market_type == "spot":
            value = float(total.get(self.quote_currency) or 0.0)
            for cur, amt in total.items():
                if cur == self.quote_currency or not amt:
                    continue
                pair = f"{cur}/{self.quote_currency}"
                try:
                    value += float(amt) * float(self.client.fetch_ticker(pair)["last"])
                except Exception:  # noqa: BLE001 - unpriced dust is ignored
                    continue
            return value
        return float(total.get(self.quote_currency) or 0.0)

    def position(self, symbol: str) -> float:
        if self.market_type == "spot":
            base = symbol.split("/")[0]
            return float(self.client.fetch_balance().get("total", {}).get(base) or 0.0)
        for p in self.client.fetch_positions([symbol]):
            if p.get("symbol") == symbol:
                size = float(p.get("contracts") or 0.0)
                return -size if p.get("side") == "short" else size
        return 0.0

    def submit(self, order: Order) -> Fill | None:
        qty = float(self.client.amount_to_precision(order.symbol, order.qty))
        if qty <= 0:
            return None
        res = self.client.create_order(
            order.symbol, "market", order.side, qty, None, {"clientOrderId": order.client_id}
        )
        price = res.get("average") or res.get("price")
        if not price:
            return None
        fee = float((res.get("fee") or {}).get("cost") or 0.0)
        return Fill(order.symbol, order.side, float(res.get("filled") or qty), float(price), fee,
                    int((res.get("timestamp") or time.time() * 1000) // 1000), order.client_id)
