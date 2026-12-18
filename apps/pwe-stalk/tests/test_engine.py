import tempfile
import unittest

from pwe_stalk.engine import StalkEngine, StalkError
from pwe_stalk.models import Trade

W1 = "7xQ4kZ1fP3aBcDeFgHiJkLmNoPqRsTuVwXyZ12345678"
W2 = "Hk2pQ91cAbCdEfGhJkLmNpQrStUvWxYz123456789ABC"
W3 = "Bq7d0e2ZyXwVuTsRqPoNmLkJhGfEdCbA987654321abc"
M1 = "Mint1111111111111111111111111111111111111111"
M2 = "Mint2222222222222222222222222222222222222222"
NOW = 1_800_000_000_000


def t(ms, wallet, side, mint=M1, sol=10.0, amt=1000.0, sym="$AAA", sig=None, **kw):
    return Trade(time_ms=ms, wallet=wallet, side=side, token_symbol=sym, token_mint=mint,
                 size_sol=sol, token_amount=amt, signature=sig or f"sig-{wallet[:4]}-{ms}-{side}-{mint[:5]}", **kw)


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.e = StalkEngine(clock=lambda: NOW)

    def test_feed_newest_first_and_dedupe(self):  # AC1, AC3
        a, b = t(NOW - 5000, W1, "buy"), t(NOW - 1000, W2, "sell")
        self.assertEqual(len(self.e.ingest([a, b])), 2)
        self.assertEqual(len(self.e.ingest([t(NOW - 5000, W1, "buy")])), 0)
        feed = self.e.feed()
        self.assertEqual([x["wallet"] for x in feed], [W2, W1])
        for k in ("time_ms", "wallet", "side", "token_symbol", "token_mint", "size_sol", "category", "signature", "source"):
            self.assertIn(k, feed[0])

    def test_filters(self):  # AC2
        self.e.ingest([
            t(NOW - 4000, W1, "buy", sol=3, category="kol"),
            t(NOW - 3000, W2, "sell", sol=50, category="whale", mint=M2, sym="$BBB"),
            t(NOW - 2000, W3, "buy", sol=200),
        ])
        self.assertEqual(len(self.e.feed(category="kol")), 1)
        self.assertEqual(len(self.e.feed(min_sol=40)), 2)
        self.assertEqual(len(self.e.feed(side="sell")), 1)
        self.assertEqual(len(self.e.feed(wallet=W3)), 1)
        self.assertEqual(len(self.e.feed(token="$bbb")), 1)
        self.assertEqual(len(self.e.feed(token=M2)), 1)
        self.assertEqual(self.e.feed(category="whale")[0]["wallet"], W3)  # 200 SOL untracked → whale rule
        with self.assertRaises(StalkError):
            self.e.feed(category="nope")

    def test_most_bought_window(self):  # AC4
        self.e.ingest([
            t(NOW - 60_000, W1, "buy", sol=10),
            t(NOW - 50_000, W2, "buy", sol=5),
            t(NOW - 40_000, W2, "buy", sol=5, sig="x2"),
            t(NOW - 30_000, W3, "sell", sol=4),
            t(NOW - 7_200_000, W3, "buy", mint=M2, sym="$OLD"),
        ])
        hot = self.e.most_bought(3600)
        self.assertEqual(len(hot), 1)
        self.assertEqual(hot[0]["buyers"], 2)
        self.assertAlmostEqual(hot[0]["net_flow_sol"], 16.0)

    def test_wallet_profile(self):  # AC5
        self.assertIsNone(self.e.wallet_profile(W1)["win_rate"])
        self.e.ingest([
            t(NOW - 9000, W1, "buy", sol=10),
            t(NOW - 8000, W1, "sell", sol=15),
            t(NOW - 7000, W1, "buy", mint=M2, sol=10),
            t(NOW - 6000, W1, "sell", mint=M2, sol=4),
            t(NOW - 5000, W1, "buy", mint="Mint3333333333333333333333333333333333333333", sol=2),
        ])
        p = self.e.wallet_profile(W1)
        self.assertEqual(p["closed_tokens"], 2)
        self.assertAlmostEqual(p["realised_pnl_sol"], -1.0)
        self.assertAlmostEqual(p["win_rate"], 0.5)

    def test_linked_wallets(self):
        self.e.ingest([
            t(NOW - 100_000, W1, "buy", mint=M1), t(NOW - 90_000, W2, "buy", mint=M1),
            t(NOW - 50_000, W1, "buy", mint=M2), t(NOW - 40_000, W2, "buy", mint=M2),
            t(NOW - 45_000, W3, "buy", mint=M2),
        ])
        self.assertEqual(self.e.wallet_profile(W1)["linked_wallets"], [W2])

    def test_wallets_validate_and_persist(self):  # AC6
        with tempfile.TemporaryDirectory() as d:
            e = StalkEngine(d, clock=lambda: NOW)
            with self.assertRaises(StalkError):
                e.add_wallet("not-an-address")
            with self.assertRaises(StalkError):
                e.add_wallet(W1, category="celebrity")
            e.add_wallet(W1, "Alpha", "kol")
            e2 = StalkEngine(d)
            self.assertEqual([w["address"] for w in e2.wallets()], [W1])
            e2.ingest([t(NOW, W1, "buy")])
            self.assertEqual(e2.feed()[0]["label"], "Alpha")
            self.assertEqual(e2.feed()[0]["category"], "kol")

    def test_paper_copy(self):  # AC7
        with self.assertRaises(StalkError):
            self.e.follow("private")
        with self.assertRaises(StalkError):
            self.e.follow(W1, 500)
        self.e.follow(W1, 2.0)
        self.e.ingest([t(NOW - 3000, W1, "buy", sol=10, amt=1000)])  # price 0.01
        pos = self.e.paper_positions(open_only=True)
        self.assertEqual(len(pos), 1)
        self.assertAlmostEqual(pos[0]["quantity"], 200.0)
        self.e.ingest([t(NOW - 1000, W1, "sell", sol=20, amt=1000)])  # price 0.02
        self.assertEqual(self.e.paper_positions(open_only=True), [])
        closed = self.e.paper_positions()[0]
        self.assertAlmostEqual(closed["realised_pnl_sol"], 2.0)
        self.e.ingest([t(NOW, W2, "buy", sig="other")])
        self.assertEqual(len(self.e.paper_positions()), 1)

    def test_lt_candidates(self):
        self.e.send_to_lt(M1, "$AAA", "test")
        self.assertEqual(self.e.lt_candidates()[0]["token_mint"], M1)
        with self.assertRaises(StalkError):
            self.e.send_to_lt("")

    def test_subscribe_gets_new_trades(self):
        q = self.e.subscribe()
        self.e.ingest([t(NOW, W1, "buy")])
        self.assertEqual(q.get_nowait()["wallet"], W1)


if __name__ == "__main__":
    unittest.main()
