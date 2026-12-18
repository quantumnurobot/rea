import json
import unittest

from pweautotrade.connectors import ConnectorError, build
from pweautotrade.connectors.ccxt_broker import CcxtConnector
from pweautotrade.connectors.oanda import OandaConnector
from pweautotrade.models import Order

ENV = {"PWEAT_OANDA_TOKEN": "t", "PWEAT_OANDA_ACCOUNT": "001-001-1-001"}


class FakeHttp:
    def __init__(self, responses):
        self.responses = responses
        self.calls = []

    def __call__(self, method, url, headers, body):
        self.calls.append((method, url, headers, json.loads(body) if body else None))
        return self.responses.pop(0)


class OandaTests(unittest.TestCase):
    def test_practice_is_default_and_candles_skip_incomplete(self):
        http = FakeHttp([{"candles": [
            {"time": "2024-01-02T03:00:00.000000000Z", "complete": True, "volume": 5, "mid": {"o": "1.1", "h": "1.2", "l": "1.0", "c": "1.15"}},
            {"time": "2024-01-02T04:00:00.000000000Z", "complete": False, "volume": 1, "mid": {"o": "1.15", "h": "1.2", "l": "1.1", "c": "1.16"}},
        ]}])
        c = OandaConnector(env=ENV, http=http)
        bars = c.fetch_bars("EUR_USD", "1h", 10)
        self.assertEqual(len(bars), 1)
        self.assertEqual(bars[0].close, 1.15)
        self.assertTrue(http.calls[0][1].startswith("https://api-fxpractice.oanda.com/v3/instruments/EUR_USD/candles"))
        self.assertEqual(http.calls[0][2]["Authorization"], "Bearer t")

    def test_market_order_payload_and_fill(self):
        http = FakeHttp([{"orderFillTransaction": {"price": "1.1", "time": "2024-01-02T03:00:00.1Z", "commission": "0"}}])
        c = OandaConnector(env=ENV, http=http)
        fill = c.submit(Order("EUR_USD", "sell", 1000))
        method, url, _, payload = http.calls[0]
        self.assertEqual(method, "POST")
        self.assertEqual(payload["order"]["units"], "-1000")
        self.assertEqual(payload["order"]["type"], "MARKET")
        self.assertEqual(fill.price, 1.1)

    def test_rejected_order_raises(self):
        http = FakeHttp([{"orderCancelTransaction": {"reason": "INSUFFICIENT_MARGIN"}}])
        with self.assertRaises(ConnectorError):
            OandaConnector(env=ENV, http=http).submit(Order("EUR_USD", "buy", 10))

    def test_missing_credentials(self):
        with self.assertRaises(ConnectorError):
            OandaConnector(env={})

    def test_csv_connector_cannot_go_live(self):
        with self.assertRaises(ConnectorError):
            build({"type": "csv", "files": {}}, live=True)
        with self.assertRaises(ConnectorError):
            build({"type": "nope"}, live=False)


class FakeExchange:
    def __init__(self):
        self.created = []

    def fetch_ohlcv(self, symbol, timeframe, limit):
        # Two old closed candles; timestamps in ms.
        return [[1_700_000_000_000, 1, 2, 0.5, 1.5, 10], [1_700_003_600_000, 1.5, 2, 1, 1.8, 12]]

    def fetch_balance(self):
        return {"total": {"USDT": 100.0, "DOGE": 1000.0}}

    def fetch_ticker(self, pair):
        return {"last": 0.1}

    def amount_to_precision(self, symbol, qty):
        return str(int(qty))

    def create_order(self, symbol, type_, side, qty, price, params):
        self.created.append((symbol, type_, side, qty, params))
        return {"average": 0.1, "filled": qty, "fee": {"cost": 0.01}, "timestamp": 1_700_000_000_000}


class CcxtTests(unittest.TestCase):
    def test_spot_meme_coin_flow(self):
        ex = FakeExchange()
        c = CcxtConnector("fake", client=ex)
        self.assertEqual(len(c.fetch_bars("DOGE/USDT", "1h", 5)), 2)
        self.assertAlmostEqual(c.equity(), 200.0)
        self.assertEqual(c.position("DOGE/USDT"), 1000.0)
        fill = c.submit(Order("DOGE/USDT", "buy", 50.7))
        self.assertEqual(ex.created[0][:4], ("DOGE/USDT", "market", "buy", 50.0))
        self.assertEqual(fill.qty, 50.0)
        self.assertIsNone(c.submit(Order("DOGE/USDT", "buy", 0.5)))


if __name__ == "__main__":
    unittest.main()
