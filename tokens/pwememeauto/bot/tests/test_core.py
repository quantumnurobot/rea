import json
import os
import tempfile
import unittest
from pathlib import Path

from pweautotrade import indicators as ind
from pweautotrade import strategies
from pweautotrade.backtest import run_backtest
from pweautotrade.config import ConfigError, LIVE_ACK_VALUE, check_live_gate, parse
from pweautotrade.connectors.base import Broker, DataSource
from pweautotrade.connectors.csv_feed import read_csv, synthetic_bars, write_csv
from pweautotrade.connectors.paper import PaperBroker
from pweautotrade.engine import Engine
from pweautotrade.models import Bar, Fill, Order
from pweautotrade.risk import RiskLimits, RiskManager, size_position


def bars_from(closes, start=1_700_000_000, step=3600):
    out = []
    prev = closes[0]
    for i, c in enumerate(closes):
        out.append(Bar(start + i * step, prev, max(prev, c) + 0.1, min(prev, c) - 0.1, c, 1.0))
        prev = c
    return out


class IndicatorTests(unittest.TestCase):
    def test_sma_and_ema(self):
        self.assertEqual(ind.sma([1, 2, 3, 4], 2), 3.5)
        self.assertIsNone(ind.sma([1], 2))
        self.assertAlmostEqual(ind.ema([1, 1, 1, 1], 3), 1.0)

    def test_rsi_extremes(self):
        self.assertEqual(ind.rsi(list(range(20)), 14), 100.0)
        self.assertLess(ind.rsi(list(range(20, 0, -1)), 14), 1.0)
        self.assertIsNone(ind.rsi([1, 2], 14))


class StrategyTests(unittest.TestCase):
    def test_registry_and_params(self):
        s = strategies.load("sma_cross", {"fast": "5", "slow": 20})
        self.assertEqual(s.params, {"fast": 5, "slow": 20})
        with self.assertRaises(ValueError):
            strategies.load("sma_cross", {"fast": 30, "slow": 10})
        with self.assertRaises(ValueError):
            strategies.load("sma_cross", {"speed": 1})
        with self.assertRaises(KeyError):
            strategies.load("nope")

    def test_plugin_by_dotted_path(self):
        s = strategies.load("pweautotrade.strategies.builtin:RsiReversion")
        self.assertEqual(s.name, "rsi_reversion")
        with self.assertRaises(TypeError):
            strategies.load("pweautotrade.models:Bar")

    def test_sma_cross_direction(self):
        s = strategies.load("sma_cross", {"fast": 2, "slow": 4})
        self.assertEqual(s.signal(bars_from([1, 2, 3, 4, 5]), 0), 1)
        self.assertEqual(s.signal(bars_from([5, 4, 3, 2, 1]), 0), -1)

    def test_donchian_breakout_and_exit(self):
        s = strategies.load("donchian_breakout", {"entry": 3, "exit": 2})
        self.assertEqual(s.signal(bars_from([10, 10, 10, 10, 12]), 0), 1)
        self.assertEqual(s.signal(bars_from([10, 11, 12, 13, 9]), 1), -1)
        self.assertEqual(s.signal(bars_from([10, 10.5, 10, 10.5, 10.2]), 0), 0)


class PaperBrokerTests(unittest.TestCase):
    def test_round_trip_costs_fees_and_slippage(self):
        b = PaperBroker(1000, fee_bps=10, slippage_bps=10)
        b.mark("X", 100)
        f = b.submit(Order("X", "buy", 5))
        self.assertAlmostEqual(f.price, 100.1)
        self.assertAlmostEqual(b.position("X"), 5)
        b.submit(Order("X", "sell", 5))
        self.assertEqual(b.position("X"), 0)
        self.assertLess(b.equity(), 1000)
        self.assertAlmostEqual(1000 - b.equity(), 5 * 0.2 + b.fees_paid)

    def test_short_and_persistence(self):
        b = PaperBroker(1000, 0, 0)
        b.mark("X", 10)
        b.submit(Order("X", "sell", 10))
        b.mark("X", 8)
        self.assertAlmostEqual(b.equity(), 1020)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "acct.json"
            b.save(p)
            c = PaperBroker(1)
            self.assertTrue(c.load(p))
            self.assertAlmostEqual(c.equity(), 1020)

    def test_rejects_bad_orders(self):
        with self.assertRaises(ValueError):
            Order("X", "hold", 1)
        with self.assertRaises(ValueError):
            Order("X", "buy", 0)


class BacktestTests(unittest.TestCase):
    def test_fills_at_next_open_not_signal_close(self):
        closes = [10, 10, 10, 10, 20, 30, 40]
        bars = bars_from(closes)
        s = strategies.load("sma_cross", {"fast": 1, "slow": 3})
        res = run_backtest(bars, s, fee_bps=0, slippage_bps=0)
        first = res.fills[0]
        signal_bar = next(i for i, b in enumerate(bars) if b.close == 20)
        self.assertEqual(first.price, bars[signal_bar + 1].open)
        self.assertEqual(first.side, "buy")

    def test_no_shorts_unless_allowed(self):
        bars = synthetic_bars(600, seed=3)
        s = strategies.load("sma_cross")
        long_only = run_backtest(bars, s)
        both = run_backtest(bars, s, allow_short=True)
        self.assertTrue(all(f.price > 0 for f in long_only.fills))
        running = 0.0
        for f in long_only.fills:
            running += f.signed_qty
            self.assertGreaterEqual(running, -1e-9)
        self.assertGreater(both.trades, 0)
        self.assertIn("Not a forecast", long_only.summary())

    def test_too_few_bars(self):
        with self.assertRaises(ValueError):
            run_backtest(bars_from([1, 2, 3]), strategies.load("sma_cross"))

    def test_csv_round_trip(self):
        bars = synthetic_bars(10, seed=1)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "b.csv"
            write_csv(p, bars)
            self.assertEqual(read_csv(p), [Bar(b.ts, *(float(x) for x in (b.open, b.high, b.low, b.close, b.volume))) for b in bars])
            p.write_text("Date,Open,High,Low,Close\n2024-01-01T00:00:00Z,1,2,0.5,1.5\n")
            self.assertEqual(read_csv(p)[0].ts, 1704067200)


class RiskTests(unittest.TestCase):
    def test_size_position(self):
        self.assertEqual(size_position(1, 1000, 10, 0.5), 50)
        self.assertEqual(size_position(-1, 1000, 10, 0.5, max_notional=100), -10)
        self.assertEqual(size_position(1, 1000, 3, 0.1, qty_step=1), 33)
        self.assertEqual(size_position(0, 1000, 10, 1), 0)

    def test_daily_loss_stop_lasts_until_next_day(self):
        now = [86400 * 100 + 10]
        r = RiskManager(RiskLimits(max_daily_loss_pct=5), clock=lambda: now[0])
        r.start_cycle(1000)
        self.assertIsNone(r.halt_reason)
        r.start_cycle(940)
        self.assertIn("daily loss", r.halt_reason)
        r.start_cycle(1000)
        self.assertIsNotNone(r.halt_reason)
        now[0] += 86400
        r.start_cycle(1000)
        self.assertIsNone(r.halt_reason)

    def test_kill_switch_and_order_cap(self):
        with tempfile.TemporaryDirectory() as d:
            ks = Path(d) / "STOP"
            r = RiskManager(RiskLimits(max_orders_per_day=1, kill_switch_file=str(ks)))
            r.start_cycle(1000)
            self.assertTrue(r.can_open())
            r.record_order()
            self.assertFalse(r.can_open())
            ks.touch()
            self.assertIn("kill switch", r.halt_reason)


BASE_CFG = {
    "connectors": {"feed": {"type": "csv", "files": {}}},
    "markets": [{"symbol": "X", "connector": "feed", "strategy": "sma_cross", "params": {"fast": 1, "slow": 3}, "position_fraction": 0.5}],
    "risk": {"max_notional_per_symbol": 1000, "max_daily_loss_pct": 5},
}


class ConfigTests(unittest.TestCase):
    def test_paper_is_default(self):
        cfg = parse(BASE_CFG)
        self.assertFalse(cfg.is_live)
        check_live_gate(cfg, {})

    def test_live_needs_every_switch(self):
        live = {**BASE_CFG, "mode": "live"}
        with self.assertRaises(ConfigError):
            check_live_gate(parse(live), {"PWEAT_LIVE_ACK": LIVE_ACK_VALUE})
        on = {**live, "live": {"enabled": True}}
        with self.assertRaises(ConfigError):
            check_live_gate(parse(on), {})
        with self.assertRaises(ConfigError):
            check_live_gate(parse({**on, "risk": {}}), {"PWEAT_LIVE_ACK": LIVE_ACK_VALUE})
        check_live_gate(parse(on), {"PWEAT_LIVE_ACK": LIVE_ACK_VALUE})

    def test_rejects_bad_markets(self):
        with self.assertRaises(ConfigError):
            parse({**BASE_CFG, "markets": [{"symbol": "X", "connector": "other"}]})
        with self.assertRaises(ConfigError):
            parse({**BASE_CFG, "markets": [{"symbol": "X", "connector": "feed", "leverage": 100}]})
        with self.assertRaises(ConfigError):
            parse({**BASE_CFG, "mode": "yolo"})

    def test_example_config_parses(self):
        p = Path(__file__).resolve().parents[1] / "config.example.json"
        cfg = parse(json.loads(p.read_text()))
        self.assertFalse(cfg.is_live)
        self.assertFalse(cfg.live_enabled)


class FakeFeed(DataSource):
    def __init__(self, bars):
        self.bars = bars

    def fetch_bars(self, symbol, timeframe, limit):
        return self.bars[-limit:]


class FakeLiveBroker(FakeFeed, Broker):
    def __init__(self, bars):
        super().__init__(bars)
        self.orders = []
        self.pos = 0.0

    def equity(self):
        return 2000.0

    def position(self, symbol):
        return self.pos

    def submit(self, order):
        self.orders.append(order)
        self.pos += order.qty if order.side == "buy" else -order.qty
        return Fill(order.symbol, order.side, order.qty, self.bars[-1].close, 0.0, 0, order.client_id)


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def cfg(self, **extra):
        raw = {**BASE_CFG, "state_dir": self.tmp.name, **extra}
        return parse(raw)

    def test_paper_step_buys_once_per_bar_and_journals(self):
        feed = FakeFeed(bars_from([10, 10, 10, 10, 20]))
        eng = Engine(self.cfg(), sources={"feed": feed})
        eng.step()
        self.assertGreater(eng.paper.position("X"), 0)
        notional = eng.paper.position("X") * 20
        self.assertLessEqual(notional, 1000 + 1e-6)
        eng.step()  # same bar again: no new order
        journal = (Path(self.tmp.name) / "journal.csv").read_text().splitlines()
        self.assertEqual(sum(1 for line in journal if ",order," in line), 1)
        # restart keeps the paper account
        eng2 = Engine(self.cfg(), sources={"feed": feed})
        self.assertAlmostEqual(eng2.paper.position("X"), eng.paper.position("X"))

    def test_kill_switch_flattens(self):
        feed = FakeFeed(bars_from([10, 10, 10, 10, 20]))
        ks = Path(self.tmp.name) / "STOP"
        cfg = self.cfg(risk={"max_notional_per_symbol": 1000, "max_daily_loss_pct": 5, "kill_switch_file": str(ks)})
        eng = Engine(cfg, sources={"feed": feed})
        eng.step()
        self.assertGreater(eng.paper.position("X"), 0)
        ks.touch()
        feed.bars = bars_from([10, 10, 10, 10, 20, 21])
        eng.step()
        self.assertEqual(eng.paper.position("X"), 0)

    def test_live_mode_routes_orders_to_the_connector(self):
        live = FakeLiveBroker(bars_from([10, 10, 10, 10, 20]))
        eng = Engine(self.cfg(mode="live", live={"enabled": True}), sources={"feed": live})
        self.assertIsNone(eng.paper)
        eng.step()
        self.assertEqual(len(live.orders), 1)
        self.assertEqual(live.orders[0].side, "buy")

    def test_paper_mode_never_calls_connector_submit(self):
        live = FakeLiveBroker(bars_from([10, 10, 10, 10, 20]))
        eng = Engine(self.cfg(), sources={"feed": live})
        eng.step()
        self.assertEqual(live.orders, [])
        self.assertGreater(eng.paper.position("X"), 0)


if __name__ == "__main__":
    unittest.main()
