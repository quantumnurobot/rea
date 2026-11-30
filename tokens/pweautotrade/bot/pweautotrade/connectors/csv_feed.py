"""Read bars from CSV files, and generate clearly labelled synthetic data for testing."""

from __future__ import annotations

import csv
import math
import random
from datetime import datetime, timezone
from pathlib import Path

from ..models import Bar
from .base import DataSource

HEADER = ["timestamp", "open", "high", "low", "close", "volume"]


def _parse_ts(raw: str) -> int:
    raw = raw.strip()
    try:
        value = float(raw)
    except ValueError:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return int(dt.timestamp())
    return int(value / 1000) if value > 1e11 else int(value)  # accept milliseconds


def read_csv(path: str | Path) -> list[Bar]:
    """Read ``timestamp,open,high,low,close[,volume]``; timestamp may be ISO-8601, seconds or ms."""
    bars: list[Bar] = []
    with open(path, newline="") as fh:
        for row in csv.DictReader(fh):
            row = {k.strip().lower(): v for k, v in row.items() if k}
            bars.append(
                Bar(
                    _parse_ts(row.get("timestamp") or row.get("time") or row["date"]),
                    float(row["open"]),
                    float(row["high"]),
                    float(row["low"]),
                    float(row["close"]),
                    float(row.get("volume") or 0.0),
                )
            )
    bars.sort(key=lambda b: b.ts)
    return bars


def write_csv(path: str | Path, bars: list[Bar]) -> None:
    with open(path, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(HEADER)
        for b in bars:
            w.writerow([b.ts, b.open, b.high, b.low, b.close, b.volume])


def synthetic_bars(
    n: int = 1000,
    start_price: float = 100.0,
    drift: float = 0.0,
    vol: float = 0.01,
    seed: int | None = 0,
    start_ts: int = 1_700_000_000,
    step: int = 3600,
) -> list[Bar]:
    """Random-walk prices for testing plumbing. Says nothing about any real market."""
    rng = random.Random(seed)
    bars: list[Bar] = []
    price = start_price
    for i in range(n):
        o = price
        c = o * math.exp(drift + vol * rng.gauss(0, 1))
        h = max(o, c) * (1 + abs(rng.gauss(0, vol / 2)))
        l = min(o, c) * (1 - abs(rng.gauss(0, vol / 2)))
        bars.append(Bar(start_ts + i * step, o, h, l, c, rng.uniform(1, 100)))
        price = c
    return bars


class CsvFeed(DataSource):
    """Serves bars from one CSV file per symbol (``files: {symbol: path}``)."""

    name = "csv"

    def __init__(self, files: dict[str, str]):
        self._bars = {sym: read_csv(p) for sym, p in files.items()}

    def fetch_bars(self, symbol: str, timeframe: str, limit: int) -> list[Bar]:
        return self._bars[symbol][-limit:]
