"""Forex, index and commodity CFDs through the OANDA v20 REST API, using only the
standard library.

Environment variables: ``PWEAT_OANDA_TOKEN`` and ``PWEAT_OANDA_ACCOUNT``.
``environment`` is ``"practice"`` (demo account, the default) or ``"live"``.
CFDs are not available to retail clients in some countries, including the US,
where OANDA offers spot forex only. Check what your account allows.
"""

from __future__ import annotations

import json
import os
import urllib.request
from datetime import datetime
from typing import Callable, Mapping
from urllib.parse import quote, urlencode

from ..models import Bar, Fill, Order
from .base import Broker, ConnectorError, DataSource

HOSTS = {
    "practice": "https://api-fxpractice.oanda.com",
    "live": "https://api-fxtrade.oanda.com",
}
GRANULARITY = {"1m": "M1", "5m": "M5", "15m": "M15", "30m": "M30", "1h": "H1", "4h": "H4", "1d": "D", "1w": "W"}

Http = Callable[[str, str, dict[str, str], bytes | None], dict]


def _default_http(method: str, url: str, headers: dict[str, str], body: bytes | None) -> dict:
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:  # noqa: S310 - fixed https hosts
        return json.loads(resp.read().decode())


def _ts(raw: str) -> int:
    # OANDA returns RFC 3339 with nanoseconds, e.g. 2024-01-02T03:00:00.000000000Z
    head = raw.split(".")[0].rstrip("Z")
    return int(datetime.fromisoformat(head + "+00:00").timestamp())


class OandaConnector(DataSource, Broker):
    name = "oanda"

    def __init__(
        self,
        environment: str = "practice",
        env: Mapping[str, str] | None = None,
        http: Http | None = None,
    ):
        if environment not in HOSTS:
            raise ValueError("environment must be 'practice' or 'live'")
        env = os.environ if env is None else env
        self.token = env.get("PWEAT_OANDA_TOKEN")
        self.account = env.get("PWEAT_OANDA_ACCOUNT")
        if not self.token or not self.account:
            raise ConnectorError("set PWEAT_OANDA_TOKEN and PWEAT_OANDA_ACCOUNT")
        self.host = HOSTS[environment]
        self.environment = environment
        self.http = http or _default_http

    def _call(self, method: str, path: str, payload: dict | None = None) -> dict:
        headers = {"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"}
        body = json.dumps(payload).encode() if payload is not None else None
        return self.http(method, self.host + path, headers, body)

    def fetch_bars(self, symbol: str, timeframe: str, limit: int) -> list[Bar]:
        if timeframe not in GRANULARITY:
            raise ValueError(f"unsupported timeframe {timeframe}")
        q = urlencode({"granularity": GRANULARITY[timeframe], "count": limit + 1, "price": "M"})
        data = self._call("GET", f"/v3/instruments/{quote(symbol)}/candles?{q}")
        bars = []
        for c in data.get("candles", []):
            if not c.get("complete"):
                continue
            m = c["mid"]
            bars.append(Bar(_ts(c["time"]), float(m["o"]), float(m["h"]), float(m["l"]), float(m["c"]), float(c.get("volume", 0))))
        return bars[-limit:]

    def equity(self) -> float:
        return float(self._call("GET", f"/v3/accounts/{self.account}/summary")["account"]["NAV"])

    def position(self, symbol: str) -> float:
        data = self._call("GET", f"/v3/accounts/{self.account}/openPositions")
        for p in data.get("positions", []):
            if p["instrument"] == symbol:
                return float(p["long"]["units"]) + float(p["short"]["units"])
        return 0.0

    def submit(self, order: Order) -> Fill | None:
        units = int(order.qty)
        if units <= 0:
            return None
        signed = units if order.side == "buy" else -units
        payload = {
            "order": {
                "type": "MARKET",
                "instrument": order.symbol,
                "units": str(signed),
                "timeInForce": "FOK",
                "positionFill": "DEFAULT",
                "clientExtensions": {"id": order.client_id},
            }
        }
        res = self._call("POST", f"/v3/accounts/{self.account}/orders", payload)
        tx = res.get("orderFillTransaction")
        if not tx:
            reason = (res.get("orderCancelTransaction") or {}).get("reason", "unknown")
            raise ConnectorError(f"OANDA did not fill {order.client_id}: {reason}")
        return Fill(order.symbol, order.side, float(units), float(tx["price"]),
                    abs(float(tx.get("commission", 0.0))), _ts(tx["time"]), order.client_id)
