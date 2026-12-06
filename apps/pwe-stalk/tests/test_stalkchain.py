import os
import unittest

from pwe_stalk.providers import (
    ProviderError,
    StalkChainDataProvider,
    make_provider,
    map_stalkchain_fill,
    stalkchain_check,
)

W = "7xQ4kZ1fP3aBcDeFgHiJkLmNoPqRsTuVwXyZ12345678"
MINT = "TokenMint1111111111111111111111111111111111"
TOOLS = {"tools": [
    {"name": "stalkchain_wallet_trades", "inputSchema": {"type": "object", "properties": {"address": {"type": "string"}, "limit": {"type": "integer"}}, "required": ["address"]}},
    {"name": "stalkchain_wallet_pnl", "inputSchema": {"type": "object", "properties": {"wallet": {"type": "string"}}}},
    {"name": "stalkchain_fomo_token_board", "inputSchema": {"type": "object", "properties": {}}},
]}


class FakeHttp:
    def __init__(self, trades=None):
        self.calls = []
        self.trades = trades if trades is not None else {"data": {"trades": [
            {"side": "buy", "mint": MINT, "symbol": "CAT", "sol_amount": 2.5, "token_amount": 1000, "timestamp": 1_800_000_000, "signature": "s1"},
            {"type": "SELL", "token": {"mint": MINT, "symbol": "CAT"}, "solAmount": "3", "amount": 1000, "blockTime": 1_800_000_100_000, "txHash": "s2"},
            {"side": "transfer", "mint": MINT},
        ]}}

    def __call__(self, url, method="GET", headers=None, body=None, **kw):
        self.calls.append((method, url, headers, body))
        if url.endswith("/tools"):
            return TOOLS
        if url.endswith("/me"):
            return {"balance": 4.2}
        if url.endswith("/tools/stalkchain_wallet_trades"):
            return self.trades
        if url.endswith("/tools/stalkchain_fomo_token_board"):
            return {"result": [{"mint": MINT, "symbol": "CAT", "net_flow": 12.5, "buyers": 7}]}
        return {"ok": False, "error": {"message": "unknown tool"}}


class StalkChainDataTests(unittest.TestCase):
    def test_fetch_maps_fills_and_uses_schema_param(self):
        http = FakeHttp()
        p = StalkChainDataProvider("sc_SECRET", http=http)
        trades = p.fetch([W])
        self.assertEqual([t.side for t in trades], ["buy", "sell"])
        self.assertEqual(trades[0].time_ms, 1_800_000_000_000)  # seconds -> ms
        self.assertEqual(trades[1].time_ms, 1_800_000_100_000)  # already ms
        self.assertEqual((trades[0].size_sol, trades[1].size_sol), (2.5, 3.0))
        self.assertEqual(trades[0].token_symbol, "$CAT")
        self.assertTrue(all(t.wallet == W and t.source == "stalkchain" for t in trades))
        method, url, headers, body = http.calls[-1]
        self.assertEqual((method, url), ("POST", "https://data.stalkchain.com/api/v1/tools/stalkchain_wallet_trades"))
        self.assertEqual(headers, {"Authorization": "Bearer sc_SECRET"})
        self.assertEqual(body, {"address": W, "limit": 25})  # param name read from /tools

    def test_key_hidden_and_required(self):
        p = StalkChainDataProvider("sc_SECRET", http=FakeHttp())
        self.assertNotIn("SECRET", repr(p) + str(p.describe()))
        old = os.environ.pop("STALKCHAIN_API_KEY", None)
        try:
            with self.assertRaises(ProviderError):
                make_provider("stalkchain")
        finally:
            if old is not None:
                os.environ["STALKCHAIN_API_KEY"] = old

    def test_error_envelope_raises(self):
        p = StalkChainDataProvider("sc_x", http=FakeHttp())
        with self.assertRaises(ProviderError):
            p.call_tool("stalkchain_nope", {})
        with self.assertRaises(ProviderError):
            p.call_tool("../me", {})

    def test_smart_money_and_check(self):
        p = StalkChainDataProvider("sc_x", http=FakeHttp())
        sm = p.smart_money()
        self.assertEqual((sm[0]["token_mint"], sm[0]["buyers"], sm[0]["rank"]), (MINT, 7, 1))
        c = stalkchain_check(p)
        self.assertTrue(c["has_wallet_trades"] and c["has_wallet_pnl"])
        self.assertEqual(c["me"], {"balance": 4.2})

    def test_mapper_rejects_junk(self):
        self.assertIsNone(map_stalkchain_fill({"side": "buy"}))
        self.assertIsNone(map_stalkchain_fill({"side": "buy", "mint": MINT, "sol_amount": "lots"}))


if __name__ == "__main__":
    unittest.main()
