import os
import unittest

from pwe_stalk.engine import StalkEngine
from pwe_stalk.providers import (
    ProviderError,
    StalkChainDataProvider,
    make_provider,
    map_stalkchain_alert,
    map_stalkchain_fill,
    stalkchain_check,
)

W = "7xQ4kZ1fP3aBcDeFgHiJkLmNoPqRsTuVwXyZ12345678"
MINT = "TokenMint1111111111111111111111111111111111"

# Input schemas as published in StalkChain's plugin (evals/mocks/stalkchain/_tools.json).
TOOLS = {"tools": [
    {"name": "stalkchain_fomo_alerts", "inputSchema": {"type": "object", "properties": {"limit": {}, "type": {}, "chain": {}, "since": {}}}},
    {"name": "stalkchain_wallet_pnl", "inputSchema": {"type": "object", "properties": {"wallet": {}, "includeHoldings": {}}, "required": ["wallet"]}},
    {"name": "stalkchain_fomo_token_board", "inputSchema": {"type": "object", "properties": {"board": {"enum": ["trending", "most-held", "graduated"]}, "limit": {}}, "required": ["board"]}},
]}

ALERTS = {"data": {"alerts": [
    {"alertType": "buy", "eventId": "e1", "userId": "u1", "trader": "alpha", "token": "CAT", "tokenAddress": MINT,
     "chain": "solana", "usdValue": 9999, "tradeUsd": 420.5, "ts": 1_800_000_000_000},
    {"alertType": "sell", "eventId": "e2", "trader": "@bravo", "token": {"symbol": "DOG", "address": "MintDog"},
     "usdValue": -50, "tradeUsd": None, "ts": "2027-01-15T08:00:00Z"},
    {"alertType": "thesis", "eventId": "e3", "trader": "alpha", "tokenAddress": MINT, "ts": 1},
]}}


class FakeHttp:
    def __init__(self):
        self.calls = []

    def __call__(self, url, method="GET", headers=None, body=None, **kw):
        self.calls.append((method, url, headers, body))
        if url.endswith("/tools"):
            return TOOLS
        if url.endswith("/me"):
            return {"data": {"credits": 5000}}
        if url.endswith("/tools/stalkchain_fomo_alerts"):
            return ALERTS
        if url.endswith("/tools/stalkchain_fomo_token_board"):
            return {"data": {"board": "trending", "tokens": [{"rank": 1, "token": {"symbol": "CAT", "address": MINT}, "marketCapUsd": 1e6, "holders": 70}]}}
        if url.endswith("/tools/stalkchain_wallet_pnl"):
            return {"data": {"wallet": W, "realizedPnlUsd": 1200.0, "winRatePct": 61.5}}
        return {"ok": False, "error": {"message": "unknown tool"}}


class AlertMappingTests(unittest.TestCase):
    def test_buy_uses_tradeusd_not_usdvalue(self):
        t = map_stalkchain_alert(ALERTS["data"]["alerts"][0])
        self.assertEqual((t.side, t.token_mint, t.token_symbol, t.amount_usd), ("buy", MINT, "$CAT", 420.5))
        self.assertEqual((t.wallet, t.label, t.category, t.signature), ("@alpha", "alpha", "kol", "e1"))

    def test_sell_without_tradeusd_has_no_size(self):
        t = map_stalkchain_alert(ALERTS["data"]["alerts"][1])
        self.assertEqual((t.side, t.token_mint, t.amount_usd, t.wallet), ("sell", "MintDog", None, "@bravo"))
        self.assertGreater(t.time_ms, 1_700_000_000_000)

    def test_non_trades_dropped(self):
        self.assertIsNone(map_stalkchain_alert(ALERTS["data"]["alerts"][2]))
        self.assertIsNone(map_stalkchain_alert({"alertType": "buy"}))


class ProviderTests(unittest.TestCase):
    def test_feed_call_shape_and_since(self):
        http = FakeHttp()
        p = StalkChainDataProvider("sc_SECRET", http=http)
        trades = p.fetch([W])
        self.assertEqual(len(trades), 2)
        method, url, headers, body = http.calls[-1]
        self.assertEqual((method, url), ("POST", "https://data.stalkchain.com/api/v1/tools/stalkchain_fomo_alerts"))
        self.assertEqual(headers, {"Authorization": "Bearer sc_SECRET"})
        self.assertEqual(body, {"limit": 100, "chain": "solana"})
        p.fetch([W])
        self.assertIn("since", http.calls[-1][3])
        self.assertEqual(p.credits_spent, 250)
        self.assertEqual(p.interval_s, 60.0)

    def test_engine_keeps_usd_trades_under_sol_filter(self):
        e = StalkEngine()
        e.ingest(StalkChainDataProvider("sc_x", http=FakeHttp()).fetch([]))
        self.assertEqual(len(e.feed(min_sol=5)), 2)

    def test_board_pnl_check(self):
        http = FakeHttp()
        p = StalkChainDataProvider("sc_x", http=http)
        sm = p.smart_money("24h")
        self.assertEqual(http.calls[-1][3], {"board": "trending", "limit": 25})
        self.assertEqual((sm[0]["token_mint"], sm[0]["token_symbol"], sm[0]["holders"]), (MINT, "CAT", 70))
        self.assertEqual(p.wallet_pnl(W)["winRatePct"], 61.5)
        self.assertEqual(http.calls[-1][3], {"wallet": W, "includeHoldings": False})
        c = stalkchain_check(p)
        self.assertTrue(c["tools"]["stalkchain_fomo_alerts"]["available"])
        self.assertFalse(c["tools"]["stalkchain_wallet_trades"]["available"])
        self.assertIn("credits/day", c["feed_cost"])

    def test_key_hidden_required_and_errors(self):
        p = StalkChainDataProvider("sc_SECRET", http=FakeHttp())
        self.assertNotIn("SECRET", repr(p) + str(p.describe()))
        with self.assertRaises(ProviderError):
            p.call_tool("stalkchain_nope", {})
        with self.assertRaises(ProviderError):
            p.call_tool("../me", {})
        old = os.environ.pop("STALKCHAIN_API_KEY", None)
        try:
            with self.assertRaises(ProviderError):
                make_provider("stalkchain")
        finally:
            if old is not None:
                os.environ["STALKCHAIN_API_KEY"] = old

    def test_fill_mapper_still_tolerant(self):
        self.assertIsNone(map_stalkchain_fill({"side": "buy"}))
        t = map_stalkchain_fill({"side": "buy", "mint": MINT, "sol_amount": 2, "timestamp": 1_800_000_000}, W)
        self.assertEqual((t.side, t.size_sol, t.time_ms), ("buy", 2.0, 1_800_000_000_000))


if __name__ == "__main__":
    unittest.main()
