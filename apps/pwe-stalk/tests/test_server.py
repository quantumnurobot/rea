import http.client
import json
import threading
import unittest

from pwe_stalk.engine import StalkEngine
from pwe_stalk.providers import SampleProvider
from pwe_stalk.server import StalkServer

NOW = 1_800_000_000_000


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = StalkEngine(clock=lambda: NOW)
        cls.provider = SampleProvider(seed=3, live=False, clock=lambda: NOW)
        cls.engine.ingest(cls.provider.fetch([]))
        cls.srv = StalkServer(("127.0.0.1", 0), cls.engine, cls.provider, {"last_error": ""})
        cls.port = cls.srv.server_address[1]
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.stopping.set()
        cls.srv.shutdown()
        cls.srv.server_close()

    def req(self, method, path, body=None):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        c.request(method, path, body=json.dumps(body) if body is not None else None, headers={"Content-Type": "application/json"})
        r = c.getresponse()
        data = r.read()
        c.close()
        return r.status, (json.loads(data) if r.getheader("Content-Type", "").startswith("application/json") else data)

    def test_feed(self):  # AC1
        s, feed = self.req("GET", "/api/feed?limit=5")
        self.assertEqual(s, 200)
        self.assertEqual(len(feed), 5)
        self.assertEqual(feed[0]["source"], "sample")
        self.assertGreaterEqual(feed[0]["time_ms"], feed[-1]["time_ms"])

    def test_bad_category_is_400(self):  # AC2
        s, body = self.req("GET", "/api/feed?category=celebrity")
        self.assertEqual(s, 400)
        self.assertIn("error", body)

    def test_wallets_and_copy(self):  # AC6, AC7
        s, _ = self.req("POST", "/api/wallets", {"address": "bad"})
        self.assertEqual(s, 400)
        w = self.provider.wallets[0][0]
        s, _ = self.req("POST", "/api/wallets", {"address": w, "label": "Mine", "category": "kol"})
        self.assertEqual(s, 201)
        s, prof = self.req("GET", f"/api/wallets/{w}")
        self.assertEqual((s, prof["tracked"]), (200, True))
        s, _ = self.req("POST", "/api/copy", {"wallet": "private"})
        self.assertEqual(s, 400)
        s, _ = self.req("POST", "/api/copy", {"wallet": w, "size_sol": 1})
        self.assertEqual(s, 201)
        s, d = self.req("GET", "/api/copy")
        self.assertTrue(d["paper_only"])
        self.assertEqual(d["rules"][0]["wallet"], w)
        s, _ = self.req("DELETE", f"/api/copy/{w}")
        self.assertEqual(s, 200)

    def test_hot_lt_status(self):
        s, hot = self.req("GET", "/api/hot")
        self.assertEqual(s, 200)
        self.assertTrue(all("buyers" in h for h in hot))
        s, _ = self.req("POST", "/api/lt", {"token_mint": "M1", "token_symbol": "$X"})
        self.assertEqual(s, 201)
        s, st = self.req("GET", "/api/status")
        self.assertEqual(st["provider"]["name"], "sample")
        s, sm = self.req("GET", "/api/smart-money")
        self.assertFalse(sm["available"])

    def test_page(self):  # AC11
        s, html = self.req("GET", "/")
        self.assertEqual(s, 200)
        text = html.decode()
        for needle in ("Live wallet feed", "Most bought", "Track a wallet", "Paper trades only", "Copy to paper bot"):
            self.assertIn(needle, text)

    def test_stream(self):  # AC10
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        c.request("GET", "/api/stream")
        r = c.getresponse()
        self.assertEqual(r.getheader("Content-Type"), "text/event-stream")
        r.fp.readline(); r.fp.readline()  # ": connected" + blank
        from pwe_stalk.models import Trade
        self.engine.ingest([Trade(NOW + 1, "private", "buy", "$LIVE", "MintLive", 3.0, signature="live-1")])
        lines = [r.fp.readline().decode().strip() for _ in range(2)]
        c.close()
        self.assertEqual(lines[0], "event: trade")
        self.assertEqual(json.loads(lines[1][len("data: "):])["token_symbol"], "$LIVE")

    def test_unknown_route(self):
        s, _ = self.req("GET", "/api/nope")
        self.assertEqual(s, 404)


if __name__ == "__main__":
    unittest.main()
