"""Local HTTP server: JSON API, server-sent events and the Stalk web page."""

from __future__ import annotations

import json
import queue
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib import resources
from typing import Optional
from urllib.parse import parse_qs, unquote, urlparse

from .engine import StalkEngine, StalkError
from .providers import Provider, ProviderError, StalkChainDataProvider
from .research import KINDS, Research, ResearchError

MAX_BODY = 64 * 1024
CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'"


class StalkServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, addr, engine: StalkEngine, provider: Optional[Provider], status: dict):
        super().__init__(addr, Handler)
        self.engine = engine
        self.provider = provider
        self.status = status
        self.stopping = threading.Event()
        self.research = None


def _num(qs, name, default, cast=float):
    try:
        return cast(qs.get(name, [default])[0])
    except (TypeError, ValueError):
        raise StalkError(f"{name} must be a number.") from None


class Handler(BaseHTTPRequestHandler):
    server: StalkServer
    server_version = "PWEStalk/0.1"

    def log_message(self, fmt, *args):  # keep the console quiet
        pass

    # ------------------------------------------------------------ helpers
    def _send(self, code: int, body: bytes, ctype: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", CSP)
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code: int, data) -> None:
        self._send(code, json.dumps(data).encode(), "application/json; charset=utf-8")

    def _err(self, code: int, msg: str) -> None:
        self._json(code, {"error": msg})

    def _body(self) -> dict:
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            raise StalkError("Request body is too large.")
        raw = self.rfile.read(n) if n else b"{}"
        try:
            data = json.loads(raw or b"{}")
        except json.JSONDecodeError:
            raise StalkError("Body must be JSON.") from None
        if not isinstance(data, dict):
            raise StalkError("Body must be a JSON object.")
        return data

    def _route(self, method: str) -> None:
        url = urlparse(self.path)
        parts = [unquote(p) for p in url.path.strip("/").split("/") if p]
        qs = parse_qs(url.query)
        eng = self.server.engine
        try:
            if method == "GET" and parts in ([], ["index.html"]):
                html = resources.files("pwe_stalk").joinpath("static/index.html").read_bytes()
                return self._send(200, html, "text/html; charset=utf-8")
            if not parts or parts[0] != "api":
                return self._err(404, "Not found.")
            rest = parts[1:]
            if method == "GET" and rest == ["status"]:
                p = self.server.provider
                return self._json(200, {"provider": p.describe() if p else None, **self.server.status, "paper_only": True})
            if method == "GET" and rest == ["feed"]:
                return self._json(200, eng.feed(
                    category=qs.get("category", [""])[0],
                    min_sol=_num(qs, "min_sol", 0),
                    side=qs.get("side", [""])[0],
                    wallet=qs.get("wallet", [""])[0],
                    token=qs.get("token", [""])[0],
                    limit=_num(qs, "limit", 100, int),
                ))
            if method == "GET" and rest == ["hot"]:
                return self._json(200, eng.most_bought(_num(qs, "window_s", 3600, int), _num(qs, "limit", 10, int)))
            if method == "GET" and rest == ["smart-money"]:
                p = self.server.provider
                rows = p.smart_money(qs.get("timeframe", ["24h"])[0]) if p else None
                return self._json(200, {"available": rows is not None, "data": rows or []})
            if rest[:1] == ["wallets"]:
                if method == "GET" and len(rest) == 1:
                    return self._json(200, eng.wallets())
                if method == "POST" and len(rest) == 1:
                    b = self._body()
                    return self._json(201, eng.add_wallet(str(b.get("address", "")), str(b.get("label", "")), str(b.get("category", "smart"))))
                if method == "GET" and len(rest) == 2:
                    prof = eng.wallet_profile(rest[1], _num(qs, "days", 30, int))
                    p = self.server.provider
                    if hasattr(p, "wallet_pnl") and qs.get("provider_pnl", ["0"])[0] == "1":
                        try:
                            prof["provider_pnl"] = p.wallet_pnl(rest[1])
                        except ProviderError as e:
                            prof["provider_pnl_error"] = str(e)
                    return self._json(200, prof)
                if method == "DELETE" and len(rest) == 2:
                    return self._json(200, {"removed": eng.remove_wallet(rest[1])})
            if rest[:1] == ["copy"]:
                if method == "GET" and len(rest) == 1:
                    return self._json(200, {"rules": eng.follow_rules(), "positions": eng.paper_positions(), "paper_only": True})
                if method == "POST" and len(rest) == 1:
                    b = self._body()
                    return self._json(201, eng.follow(str(b.get("wallet", "")), b.get("size_sol", 1.0)))
                if method == "DELETE" and len(rest) == 2:
                    return self._json(200, {"removed": eng.unfollow(rest[1])})
            if rest == ["lt"]:
                if method == "GET":
                    return self._json(200, eng.lt_candidates())
                if method == "POST":
                    b = self._body()
                    return self._json(201, eng.send_to_lt(str(b.get("token_mint", "")), str(b.get("token_symbol", "")), str(b.get("reason", ""))))
            if method == "GET" and len(rest) == 2 and rest[0] == "research":
                p = self.server.provider
                if not isinstance(p, StalkChainDataProvider):
                    return self._err(
                        409,
                        "Research needs StalkChain: start PWE Stalk with your sc_ key (start-windows.cmd).",
                    )
                if rest[1] not in KINDS:
                    return self._err(404, "Unknown research kind.")
                if self.server.research is None:
                    self.server.research = Research(p)
                q = {k: v[0] for k, v in qs.items()}
                return self._json(200, self.server.research.run(rest[1], q))
            if method == "GET" and rest == ["stream"]:
                return self._stream()
            return self._err(404, "Not found.")
        except (StalkError, ResearchError) as e:
            return self._err(400, str(e))
        except ProviderError as e:
            return self._err(502, str(e))
        except (TypeError, ValueError):
            return self._err(400, "Bad request.")

    def _stream(self) -> None:
        eng = self.server.engine
        q = eng.subscribe()
        try:
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(b": connected\n\n")
            self.wfile.flush()
            while not self.server.stopping.is_set():
                try:
                    item = q.get(timeout=15)
                    msg = f"event: trade\ndata: {json.dumps(item)}\n\n"
                except queue.Empty:
                    msg = ": ping\n\n"
                self.wfile.write(msg.encode())
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            eng.unsubscribe(q)

    def do_GET(self):
        self._route("GET")

    def do_POST(self):
        self._route("POST")

    def do_DELETE(self):
        self._route("DELETE")
