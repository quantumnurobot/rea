"""The trading loop: fetch closed bars, ask the strategy for a target, check risk,
send the difference as a market order, write everything to a journal.

In paper mode, connectors supply market data only and orders fill in a local
:class:`PaperBroker`. In live mode, orders go to each market's own connector.
"""

from __future__ import annotations

import csv
import json
import logging
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

from . import connectors as conn
from . import strategies
from .config import Config
from .models import Fill, Order
from .risk import RiskManager, size_position

log = logging.getLogger("pweautotrade")

JOURNAL_FIELDS = ["time", "mode", "symbol", "event", "side", "qty", "price", "fee", "detail"]


class Engine:
    def __init__(
        self,
        cfg: Config,
        sources: dict[str, conn.DataSource] | None = None,
        clock: Callable[[], float] = time.time,
    ):
        self.cfg = cfg
        self.clock = clock
        self.state_dir = Path(cfg.state_dir)
        self.state_dir.mkdir(parents=True, exist_ok=True)
        self.sources = sources or {name: conn.build(c, cfg.is_live) for name, c in cfg.connectors.items()}
        self.strategies = {m.symbol: strategies.load(m.strategy, m.params) for m in cfg.markets}
        self.risk = RiskManager(cfg.risk, clock)
        self.paper: conn.PaperBroker | None = None
        if not cfg.is_live:
            self.paper = conn.PaperBroker(cfg.starting_cash, cfg.fee_bps, cfg.slippage_bps)
            self.paper.load(self.state_dir / "paper_account.json")
        self.last_bar: dict[str, int] = {}
        self._load_state()

    # ------------------------------------------------------------------ state
    def _state_path(self) -> Path:
        return self.state_dir / "engine_state.json"

    def _load_state(self) -> None:
        p = self._state_path()
        if p.exists():
            data = json.loads(p.read_text())
            self.last_bar = {k: int(v) for k, v in data.get("last_bar", {}).items()}
            self.risk.restore(data.get("risk", {}))

    def _save_state(self) -> None:
        p = self._state_path()
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps({"last_bar": self.last_bar, "risk": self.risk.to_dict()}, indent=2))
        tmp.replace(p)
        if self.paper:
            self.paper.save(self.state_dir / "paper_account.json")

    def journal(self, symbol: str, event: str, fill: Fill | None = None, detail: str = "") -> None:
        p = self.state_dir / "journal.csv"
        new = not p.exists()
        with open(p, "a", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=JOURNAL_FIELDS)
            if new:
                w.writeheader()
            w.writerow(
                {
                    "time": datetime.fromtimestamp(self.clock(), timezone.utc).isoformat(timespec="seconds"),
                    "mode": self.cfg.mode,
                    "symbol": symbol,
                    "event": event,
                    "side": fill.side if fill else "",
                    "qty": f"{fill.qty:.10g}" if fill else "",
                    "price": f"{fill.price:.10g}" if fill else "",
                    "fee": f"{fill.fee:.6g}" if fill else "",
                    "detail": detail,
                }
            )

    # ----------------------------------------------------------------- broker
    def broker_for(self, connector: str) -> conn.Broker:
        if self.paper is not None:
            return self.paper
        src = self.sources[connector]
        if not isinstance(src, conn.Broker):
            raise conn.ConnectorError(f"connector {connector!r} cannot place orders")
        return src

    def _send(self, broker: conn.Broker, symbol: str, delta: float, why: str) -> None:
        order = Order(symbol, "buy" if delta > 0 else "sell", abs(delta))
        fill = broker.submit(order)
        self.risk.record_order()
        self.journal(symbol, "order", fill, why if fill else f"{why}; sent {order.client_id}, fill pending")
        log.info("%s %s %s %.10g (%s)", self.cfg.mode, symbol, order.side, order.qty, why)

    # ------------------------------------------------------------------- loop
    def step(self) -> None:
        """Run one cycle over every market."""
        brokers = {m.connector: self.broker_for(m.connector) for m in self.cfg.markets}
        prices: dict[str, tuple[float, int]] = {}
        bars_by_symbol = {}
        for m in self.cfg.markets:
            strat = self.strategies[m.symbol]
            bars = self.sources[m.connector].fetch_bars(m.symbol, m.timeframe, strat.warmup() + 5)
            bars_by_symbol[m.symbol] = bars
            if bars:
                prices[m.symbol] = (bars[-1].close, bars[-1].ts)
                if self.paper:
                    self.paper.mark(m.symbol, bars[-1].close, bars[-1].ts)

        equity = sum({id(b): b.equity() for b in brokers.values()}.values())
        self.risk.start_cycle(equity)
        halt = self.risk.halt_reason

        for m in self.cfg.markets:
            broker = brokers[m.connector]
            bars = bars_by_symbol[m.symbol]
            pos = broker.position(m.symbol)
            if halt:
                if abs(pos) > 1e-12:
                    self._send(broker, m.symbol, -pos, f"halt: {halt}")
                continue
            if not bars or m.symbol not in prices:
                self.journal(m.symbol, "skip", detail="no closed bars")
                continue
            if self.last_bar.get(m.symbol) == bars[-1].ts:
                continue  # already acted on this bar
            self.last_bar[m.symbol] = bars[-1].ts
            strat = self.strategies[m.symbol]
            if len(bars) < strat.warmup():
                self.journal(m.symbol, "skip", detail=f"warming up ({len(bars)}/{strat.warmup()} bars)")
                continue
            side = (pos > 0) - (pos < 0)
            target = strat.signal(bars, side)
            if target < 0 and not m.allow_short:
                target = 0
            if target == side:
                continue
            price = prices[m.symbol][0]
            want = size_position(
                target, broker.equity(), price, m.position_fraction,
                self.cfg.risk.max_notional_per_symbol, m.qty_step,
            )
            delta = want - pos
            if abs(delta) < 1e-12:
                continue
            reducing = abs(want) < abs(pos) and (want == 0 or (want > 0) == (pos > 0))
            if not reducing and not self.risk.can_open():
                self.journal(m.symbol, "blocked", detail="risk limits: daily order cap reached")
                continue
            self._send(broker, m.symbol, delta, f"{strat.name} target {target:+d}")
        if halt:
            self.journal("*", "halt", detail=halt)
        self._save_state()

    def run(self, once: bool = False) -> None:
        log.info("PWEAutoTrade engine starting in %s mode", self.cfg.mode.upper())
        while True:
            try:
                self.step()
            except Exception as exc:  # noqa: BLE001 - keep the loop alive, but record it
                log.exception("cycle failed")
                self.journal("*", "error", detail=repr(exc))
                if once:
                    raise
            if once:
                return
            time.sleep(self.cfg.poll_seconds)
