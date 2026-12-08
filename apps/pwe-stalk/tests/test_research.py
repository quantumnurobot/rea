import unittest

from pwe_stalk.providers import ProviderError, StalkChainDataProvider
from pwe_stalk.research import Research, ResearchError

MINT = "GM8EysYT8NRSsoULdeYShbRsUdhoUoiB9EN4eW3YETCH"
W = "7xQ4kZ1fP3aBcDeFgHiJkLmNoPqRsTuVwXyZ12345678"


class Http:
    def __init__(self):
        self.calls = []

    def __call__(self, url, method="GET", headers=None, body=None, timeout=15.0, **kw):
        tool = url.rsplit("/", 1)[-1]
        self.calls.append((tool, body, timeout))
        if tool == "stalkchain_fomo_kol_sell_pressure":
            return {"ok": False, "error": {"message": "rate limited"}}
        return {"data": {"tool": tool, "args": body}}


class ResearchTests(unittest.TestCase):
    def setUp(self):
        self.http = Http()
        self.r = Research(StalkChainDataProvider("sc_x", http=self.http), clock=lambda: 1000.0)

    def test_coin_runs_three_tools_and_keeps_going_on_error(self):
        out = self.r.run("coin", {"mint": MINT})
        self.assertEqual(out["title"], "Coin check")
        self.assertEqual(out["parts"]["safety"]["tool"], "stalkchain_token_onchain")
        self.assertEqual(out["parts"]["smart_money_holders"]["args"]["address"], MINT)
        self.assertIn("error", out["parts"]["kol_selling"])

    def test_cache_avoids_second_call(self):
        self.r.run("trader", {"handle": "@tibbiracer"})
        n = len(self.http.calls)
        self.r.run("trader", {"handle": "tibbiracer"})
        self.assertEqual(len(self.http.calls), n)
        self.assertEqual(self.http.calls[0][1], {"q": "tibbiracer", "type": "traders", "limit": 1})

    def test_slow_tools_get_long_timeouts(self):
        self.r.run("groups", {"mint": MINT})
        self.assertEqual(self.http.calls[-1][0], "stalkchain_token_clusters")
        self.assertGreaterEqual(self.http.calls[-1][2], 90)

    def test_owner_adds_pnl_for_solana_only(self):
        self.assertEqual(set(self.r.run("owner", {"address": W})["parts"]), {"owner", "pnl_30d"})
        self.assertEqual(set(self.r.run("owner", {"address": "0x" + "a" * 40})["parts"]), {"owner"})

    def test_bad_input_rejected(self):
        for kind, q in [("coin", {"mint": "nope"}), ("trader", {"handle": "a b<"}), ("decode", {"address": "0x" + "a" * 40}), ("funding", {}), ("hack", {})]:
            with self.assertRaises(ResearchError):
                self.r.run(kind, q)


class ServerResearchTests(unittest.TestCase):
    def test_server_route(self):
        import http.client, json, threading
        from pwe_stalk.engine import StalkEngine
        from pwe_stalk.server import StalkServer
        from pwe_stalk.providers import SampleProvider

        for prov, code in [(SampleProvider(), 409), (StalkChainDataProvider("sc_x", http=Http()), 200)]:
            srv = StalkServer(("127.0.0.1", 0), StalkEngine(), prov, {})
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            c = http.client.HTTPConnection("127.0.0.1", srv.server_address[1], timeout=5)
            c.request("GET", f"/api/research/coin?mint={MINT}")
            r = c.getresponse(); body = json.loads(r.read())
            self.assertEqual(r.status, code, body)
            if code == 200:
                c.request("GET", "/api/research/coin?mint=bad"); r = c.getresponse(); r.read()
                self.assertEqual(r.status, 400)
            srv.shutdown(); srv.server_close()


if __name__ == "__main__":
    unittest.main()
