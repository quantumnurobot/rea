import unittest

from pwe_stalk.models import is_solana_address
from pwe_stalk.providers import (
    WSOL_MINT,
    ProviderError,
    SampleProvider,
    SolanaRpcProvider,
    StalkApiProvider,
    map_stalkapi_kol_item,
    parse_wallet_swap,
)

W = "7xQ4kZ1fP3aBcDeFgHiJkLmNoPqRsTuVwXyZ12345678"
MINT = "TokenMint1111111111111111111111111111111111"


def leg(symbol, mint, amount, usd):
    return {"symbol": symbol, "name": symbol, "logo": "", "amount": amount, "amount_string": str(amount), "amount_usd": usd, "price": 0, "mint": mint}


def kol_item(side):
    sol, tok = leg("SOL", WSOL_MINT, 2.5, 350.0), leg("CAT", MINT, 1_000_000, 351.0)
    tin, tout = (sol, tok) if side == "buy" else (tok, sol)
    return {"timestamp": 1_800_000_000_000, "type": side, "kol_label": "Some KOL", "wallet": W, "kol_avatar": "",
            "token_in": tin, "token_out": tout, "socials": [], "signature": "5igSig"}


def tx(sol_pre, sol_post, tok_pre, tok_post, fee=5000, err=None):
    bal = lambda amt: [{"owner": W, "mint": MINT, "uiTokenAmount": {"uiAmount": amt, "amount": str(int(amt * 1e6)), "decimals": 6}}] if amt is not None else []
    return {
        "blockTime": 1_800_000_000,
        "meta": {"err": err, "fee": fee, "preBalances": [sol_pre], "postBalances": [sol_post],
                 "preTokenBalances": bal(tok_pre), "postTokenBalances": bal(tok_post)},
        "transaction": {"signatures": ["sigX"], "message": {"accountKeys": [{"pubkey": W}]}},
    }


class StalkApiTests(unittest.TestCase):  # AC8
    def test_map_buy(self):
        t = map_stalkapi_kol_item(kol_item("buy"))
        self.assertEqual((t.side, t.token_mint, t.size_sol, t.token_symbol, t.category), ("buy", MINT, 2.5, "$CAT", "kol"))
        self.assertEqual(t.amount_usd, 351.0)

    def test_map_sell(self):
        t = map_stalkapi_kol_item(kol_item("sell"))
        self.assertEqual((t.side, t.token_mint, t.size_sol), ("sell", MINT, 2.5))

    def test_private_wallet(self):
        item = kol_item("buy"); item["wallet"] = "private"; item["signature"] = "private"
        t = map_stalkapi_kol_item(item)
        self.assertTrue(t.is_private)

    def test_unknown_type_dropped(self):
        item = kol_item("buy"); item["type"] = "transfer"
        self.assertIsNone(map_stalkapi_kol_item(item))

    def test_key_sent_in_header_and_never_shown(self):
        seen = {}
        def http(url, headers=None, **kw):
            seen.update(url=url, headers=headers)
            return {"success": True, "data": [kol_item("buy")]}
        p = StalkApiProvider("SECRET-KEY", http=http)
        trades = p.fetch([])
        self.assertEqual(len(trades), 1)
        self.assertTrue(seen["url"].startswith("https://data.stalkapi.com/api/v1/kol-feed/history"))
        self.assertEqual(seen["headers"], {"X-API-Key": "SECRET-KEY"})
        self.assertNotIn("SECRET", repr(p))
        self.assertNotIn("SECRET", str(p.describe()))

    def test_refusal_raises(self):
        p = StalkApiProvider("k", http=lambda *a, **k: {"success": False, "message": "No credits"})
        with self.assertRaises(ProviderError):
            p.fetch([])

    def test_needs_key(self):
        import os
        old = os.environ.pop("STALKAPI_KEY", None)
        try:
            with self.assertRaises(ProviderError):
                StalkApiProvider()
        finally:
            if old is not None:
                os.environ["STALKAPI_KEY"] = old


class SolanaParseTests(unittest.TestCase):  # AC9
    def test_buy(self):
        t = parse_wallet_swap(tx(5_000_000_000, 2_999_995_000, 0, 1500.0), W)
        self.assertEqual(t.side, "buy")
        self.assertAlmostEqual(t.size_sol, 2.0)
        self.assertAlmostEqual(t.token_amount, 1500.0)
        self.assertEqual(t.signature, "sigX")

    def test_sell(self):
        t = parse_wallet_swap(tx(1_000_000_000, 3_999_995_000, 1500.0, None), W)
        self.assertEqual(t.side, "sell")
        self.assertAlmostEqual(t.size_sol, 3.0)

    def test_no_token_change(self):
        self.assertIsNone(parse_wallet_swap(tx(5_000_000_000, 4_000_000_000, None, None), W))

    def test_failed_tx(self):
        self.assertIsNone(parse_wallet_swap(tx(5_000_000_000, 3_000_000_000, 0, 10.0, err={"x": 1}), W))

    def test_provider_skips_seen(self):
        calls = []
        def http(url, method="GET", body=None, **kw):
            calls.append(body["method"])
            if body["method"] == "getSignaturesForAddress":
                return {"result": [{"signature": "sigX", "err": None}]}
            return {"result": tx(5_000_000_000, 2_999_995_000, 0, 1500.0)}
        p = SolanaRpcProvider("http://rpc.test", http=http)
        self.assertEqual(len(p.fetch([W])), 1)
        self.assertEqual(len(p.fetch([W])), 0)
        self.assertEqual(calls.count("getTransaction"), 1)


class SampleTests(unittest.TestCase):
    def test_sample_is_labelled_and_valid(self):
        p = SampleProvider(seed=1, clock=lambda: 1_800_000_000_000)
        first = p.fetch([])
        self.assertEqual(len(first), 40)
        self.assertTrue(all(t.source == "sample" and t.label.startswith("Demo") for t in first))
        self.assertTrue(all(is_solana_address(t.wallet) for t in first))
        self.assertEqual(len(p.fetch([])), 1)


if __name__ == "__main__":
    unittest.main()
