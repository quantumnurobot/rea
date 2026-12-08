"""Data providers. Each turns its source's raw shape into normalised Trades.

- SampleProvider: fixed, labelled demo data; no network.
- SolanaRpcProvider: Pakwone's own path; reads tracked wallets from an RPC node.
- StalkApiProvider: optional interop with the user's own paid StalkAPI key,
  written from the published StalkAPI docs.
"""

from __future__ import annotations

import json
import os
import random
import time
import urllib.error
import urllib.request
from typing import Any, Callable, Optional

from .models import PRIVATE, Trade

WSOL_MINT = "So11111111111111111111111111111111111111112"
LAMPORTS = 1_000_000_000
USER_AGENT = "pwe-stalk/0.1"


class ProviderError(RuntimeError):
    """A provider could not fetch; the message never contains secrets."""


def _http_json(
    url: str,
    *,
    method: str = "GET",
    headers: Optional[dict] = None,
    body: Optional[dict] = None,
    timeout: float = 15.0,
) -> Any:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("User-Agent", USER_AGENT)
    req.add_header("Accept", "application/json")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raise ProviderError(f"{url.split('?')[0]} answered HTTP {e.code}") from None
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise ProviderError(f"could not reach {url.split('?')[0]}: {getattr(e, 'reason', e)}") from None
    except json.JSONDecodeError:
        raise ProviderError(f"{url.split('?')[0]} did not return JSON") from None


class Provider:
    name = "base"
    interval_s = 5.0

    def fetch(self, wallets: list[str]) -> list[Trade]:  # pragma: no cover - interface
        raise NotImplementedError

    def smart_money(self, timeframe: str = "24h") -> Optional[list[dict]]:
        return None

    def describe(self) -> dict:
        return {"name": self.name, "interval_s": self.interval_s}


# --------------------------------------------------------------------- sample
_B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"


def _fake_address(rng: random.Random) -> str:
    return "".join(rng.choice(_B58) for _ in range(44))


class SampleProvider(Provider):
    """Clearly labelled demo data. Every trade has source "sample"."""

    name = "sample"
    interval_s = 3.0

    WALLETS = [
        ("Demo Alpha", "kol"),
        ("Demo Whale A", "whale"),
        ("Demo Dev-linked", "insider"),
        ("Demo Sniper 22", "smart"),
        ("Demo Bravo", "kol"),
        ("Demo Whale B", "whale"),
        ("Demo Fresh wallet", "insider"),
        ("Demo Sniper 07", "smart"),
    ]
    TOKENS = ["$DEMOCAT", "$DEMODOG", "$DEMOPEPE", "$DEMOBONK", "$DEMONEW"]

    def __init__(self, seed: int = 7, live: bool = True, clock: Callable[[], int] = lambda: int(time.time() * 1000)) -> None:
        self.rng = random.Random(seed)
        self.live = live
        self.clock = clock
        self.wallets = [(_fake_address(self.rng), label, cat) for label, cat in self.WALLETS]
        self.mints = {sym: _fake_address(self.rng) for sym in self.TOKENS}
        self.prices = {sym: self.rng.uniform(1e-6, 5e-5) for sym in self.TOKENS}
        self._seeded = False
        self._n = 0

    def _make(self, time_ms: int) -> Trade:
        addr, label, cat = self.rng.choice(self.wallets)
        sym = self.rng.choice(self.TOKENS)
        self.prices[sym] *= self.rng.uniform(0.9, 1.12)
        size = round(self.rng.choice([2, 5, 8, 12, 25, 40, 60, 120, 180, 310]) * self.rng.uniform(0.8, 1.2), 2)
        side = "buy" if self.rng.random() < 0.62 else "sell"
        self._n += 1
        return Trade(
            time_ms=time_ms,
            wallet=addr,
            side=side,
            token_symbol=sym,
            token_mint=self.mints[sym],
            size_sol=size,
            token_amount=size / self.prices[sym],
            label=label,
            category=cat,
            mc_usd=round(self.prices[sym] * 1e9 * 140, -3),
            signature=f"demo{self._n:06d}{_fake_address(self.rng)[:40]}",
            source="sample",
        )

    def fetch(self, wallets: list[str]) -> list[Trade]:
        now = self.clock()
        if not self._seeded:
            self._seeded = True
            return [self._make(now - i * 23_000) for i in range(40, 0, -1)]
        if not self.live:
            return []
        return [self._make(now)]

    def smart_money(self, timeframe: str = "24h") -> Optional[list[dict]]:
        return None


# ----------------------------------------------------------------- solana rpc
def parse_wallet_swap(tx: dict, wallet: str, signature: str = "") -> Optional[Trade]:
    """Turn one jsonParsed getTransaction result into a buy/sell for `wallet`.

    Buy: the wallet's SOL (incl. wrapped SOL) goes down and a token goes up.
    Sell: the reverse. Anything else (transfers, failed txs) returns None.
    """
    if not tx or not isinstance(tx, dict):
        return None
    meta = tx.get("meta") or {}
    if meta.get("err") is not None:
        return None
    msg = (tx.get("transaction") or {}).get("message") or {}
    keys = [k.get("pubkey") if isinstance(k, dict) else k for k in msg.get("accountKeys", [])]
    if wallet not in keys:
        return None
    idx = keys.index(wallet)
    pre, post = meta.get("preBalances") or [], meta.get("postBalances") or []
    if idx >= len(pre) or idx >= len(post):
        return None
    sol_delta = (post[idx] - pre[idx]) / LAMPORTS
    if idx == 0:  # fee payer: add the network fee back so size reflects the swap
        sol_delta += (meta.get("fee") or 0) / LAMPORTS

    def amounts(rows):
        out: dict[str, float] = {}
        for r in rows or []:
            if r.get("owner") != wallet:
                continue
            ui = r.get("uiTokenAmount") or {}
            amt = ui.get("uiAmount")
            if amt is None:
                try:
                    amt = int(ui.get("amount", "0")) / (10 ** int(ui.get("decimals", 0)))
                except (TypeError, ValueError):
                    amt = 0.0
            out[r.get("mint")] = out.get(r.get("mint"), 0.0) + float(amt)
        return out

    before, after = amounts(meta.get("preTokenBalances")), amounts(meta.get("postTokenBalances"))
    deltas = {m: after.get(m, 0.0) - before.get(m, 0.0) for m in set(before) | set(after)}
    sol_delta += deltas.pop(WSOL_MINT, 0.0)
    deltas = {m: d for m, d in deltas.items() if abs(d) > 0}
    if not deltas or abs(sol_delta) < 1e-6:
        return None
    mint, tok_delta = max(deltas.items(), key=lambda kv: abs(kv[1]))
    if tok_delta > 0 and sol_delta < 0:
        side = "buy"
    elif tok_delta < 0 and sol_delta > 0:
        side = "sell"
    else:
        return None
    sig = signature or ((tx.get("transaction") or {}).get("signatures") or [""])[0]
    return Trade(
        time_ms=int((tx.get("blockTime") or time.time()) * 1000),
        wallet=wallet,
        side=side,
        token_symbol=f"{mint[:4]}…{mint[-3:]}",
        token_mint=mint,
        size_sol=round(abs(sol_delta), 6),
        token_amount=abs(tok_delta),
        signature=sig,
        source="solana-rpc",
    )


class SolanaRpcProvider(Provider):
    name = "solana-rpc"
    interval_s = 5.0

    def __init__(self, rpc_url: Optional[str] = None, per_wallet: int = 15, http=_http_json) -> None:
        self.rpc_url = rpc_url or os.environ.get("SOLANA_RPC_URL") or "https://api.mainnet-beta.solana.com"
        self.per_wallet = per_wallet
        self.http = http
        self._seen: dict[str, set] = {}
        self._id = 0

    def _rpc(self, method: str, params: list) -> Any:
        self._id += 1
        res = self.http(self.rpc_url, method="POST", body={"jsonrpc": "2.0", "id": self._id, "method": method, "params": params})
        if isinstance(res, dict) and res.get("error"):
            raise ProviderError(f"RPC {method} error: {res['error'].get('message', 'unknown')}")
        return (res or {}).get("result")

    def fetch(self, wallets: list[str]) -> list[Trade]:
        out: list[Trade] = []
        for w in wallets:
            sigs = self._rpc("getSignaturesForAddress", [w, {"limit": self.per_wallet}]) or []
            seen = self._seen.setdefault(w, set())
            for s in reversed(sigs):
                sig = s.get("signature")
                if not sig or sig in seen:
                    continue
                seen.add(sig)
                if s.get("err") is not None:
                    continue
                tx = self._rpc("getTransaction", [sig, {"encoding": "jsonParsed", "maxSupportedTransactionVersion": 0}])
                t = parse_wallet_swap(tx, w, sig)
                if t:
                    out.append(t)
        return out

    def describe(self) -> dict:
        d = super().describe()
        d["rpc_host"] = self.rpc_url.split("/")[2] if "//" in self.rpc_url else self.rpc_url
        return d


# ------------------------------------------------------------------- stalkapi
def _is_sol(leg: dict) -> bool:
    return (leg or {}).get("mint") == WSOL_MINT or str((leg or {}).get("symbol", "")).upper() in ("SOL", "WSOL")


def map_stalkapi_kol_item(item: dict) -> Optional[Trade]:
    """Map one documented kol-feed / kol-feed history item to a Trade."""
    side = str(item.get("type", "")).lower()
    if side not in ("buy", "sell"):
        return None
    tin, tout = item.get("token_in") or {}, item.get("token_out") or {}
    token, quote = (tout, tin) if side == "buy" else (tin, tout)
    size_sol = float(quote.get("amount") or 0) if _is_sol(quote) else 0.0
    usd = token.get("amount_usd")
    wallet = item.get("wallet") or PRIVATE
    sym = str(token.get("symbol") or "?")
    return Trade(
        time_ms=int(item.get("timestamp") or 0),
        wallet=wallet,
        side=side,
        token_symbol=sym if sym.startswith("$") else f"${sym}",
        token_mint=str(token.get("mint") or ""),
        size_sol=size_sol,
        token_amount=float(token.get("amount") or 0),
        label=str(item.get("kol_label") or ""),
        category="kol",
        amount_usd=float(usd) if usd is not None else None,
        signature=str(item.get("signature") or PRIVATE),
        source="stalkapi",
    )


class StalkApiProvider(Provider):
    name = "stalkapi"
    interval_s = 5.0
    BASE = "https://data.stalkapi.com"

    def __init__(self, api_key: Optional[str] = None, http=_http_json) -> None:
        key = api_key or os.environ.get("STALKAPI_KEY", "")
        if not key:
            raise ProviderError("Set STALKAPI_KEY to use the StalkAPI provider.")
        self._key = key
        self.http = http

    def __repr__(self) -> str:  # never show the key
        return "StalkApiProvider(key=***)"

    def _get(self, path: str) -> Any:
        res = self.http(self.BASE + path, headers={"X-API-Key": self._key})
        if isinstance(res, dict) and res.get("success") is False:
            raise ProviderError(f"StalkAPI: {res.get('message', 'request refused')}")
        return res

    def fetch(self, wallets: list[str]) -> list[Trade]:
        res = self._get("/api/v1/kol-feed/history?limit=100&offset=0") or {}
        trades = [map_stalkapi_kol_item(i) for i in res.get("data") or []]
        return [t for t in trades if t]

    def smart_money(self, timeframe: str = "24h") -> Optional[list[dict]]:
        if timeframe not in ("24h", "3d", "7d"):
            raise ProviderError("timeframe must be 24h, 3d or 7d")
        res = self._get(f"/api/v1/smart-money/top-tokens/{timeframe}") or {}
        return [
            {
                "rank": r.get("rank"),
                "token_mint": r.get("token_address"),
                "token_symbol": r.get("symbol"),
                "buy_volume": r.get("buy_volume"),
                "sell_volume": r.get("sell_volume"),
                "net_volume": r.get("net_volume"),
            }
            for r in res.get("data") or []
        ]


# ------------------------------------------------------------ stalkchain data
# StalkChain Data (https://data.stalkchain.com): one key, many named tools.
# Published contract (llms.txt): base /api/v1, `Authorization: Bearer sc_...`,
# GET /tools lists tools with JSON-schema inputs, GET|POST /tools/{name} runs
# one, GET /me shows balance. Tool *output* fields are not published, so the
# mapping below is tolerant and reads several common spellings.

def _pick(d: dict, *names, default=None):
    for n in names:
        if isinstance(d, dict) and d.get(n) not in (None, ""):
            return d[n]
    return default


def _rows(res: Any) -> list[dict]:
    """Find the first list of objects in a response, however it is wrapped."""
    if isinstance(res, list):
        return [r for r in res if isinstance(r, dict)]
    if isinstance(res, dict):
        for k in ("data", "result", "results", "trades", "fills", "swaps", "items", "rows", "content"):
            if k in res:
                found = _rows(res[k])
                if found:
                    return found
        for v in res.values():
            if isinstance(v, (list, dict)):
                found = _rows(v)
                if found:
                    return found
    return []


def _to_ms(v) -> int:
    try:
        n = float(v)
    except (TypeError, ValueError):
        try:
            from datetime import datetime
            return int(datetime.fromisoformat(str(v).replace("Z", "+00:00")).timestamp() * 1000)
        except ValueError:
            return int(time.time() * 1000)
    return int(n if n > 1e12 else n * 1000)


def map_stalkchain_fill(item: dict, wallet: str = "") -> Optional[Trade]:
    """Map one wallet-trade row from StalkChain Data to a Trade, or None."""
    side = str(_pick(item, "side", "type", "direction", "action", default="")).lower()
    side = {"b": "buy", "bought": "buy", "s": "sell", "sold": "sell"}.get(side, side)
    if side not in ("buy", "sell"):
        return None
    tok = _pick(item, "token", "base", "token_info", default={})
    tok = tok if isinstance(tok, dict) else {}
    mint = _pick(item, "mint", "token_mint", "tokenMint", "token_address", "tokenAddress", "base_mint") or _pick(tok, "mint", "address")
    if not mint or mint == WSOL_MINT:
        return None
    sym = str(_pick(item, "symbol", "token_symbol", "tokenSymbol") or _pick(tok, "symbol", default="") or f"{mint[:4]}…{mint[-3:]}")
    sol = _pick(item, "sol_amount", "amount_sol", "solAmount", "sol", "quote_amount", "quoteAmount")
    usd = _pick(item, "usd", "amount_usd", "value_usd", "usd_value", "usdValue", "volume_usd")
    amt = _pick(item, "token_amount", "tokenAmount", "base_amount", "baseAmount", "amount")
    mc = _pick(item, "market_cap", "marketCap", "mc", "mcap", "market_cap_usd")
    try:
        return Trade(
            time_ms=_to_ms(_pick(item, "timestamp", "time", "block_time", "blockTime", "ts", "date")),
            wallet=str(_pick(item, "wallet", "owner", "trader", "address", default=wallet) or PRIVATE),
            side=side,
            token_symbol=sym if sym.startswith("$") or "…" in sym else f"${sym}",
            token_mint=str(mint),
            size_sol=float(sol or 0),
            token_amount=float(amt or 0),
            amount_usd=float(usd) if usd is not None else None,
            mc_usd=float(mc) if mc is not None else None,
            signature=str(_pick(item, "signature", "tx", "txHash", "tx_hash", "transaction", default="")),
            source="stalkchain",
        )
    except (TypeError, ValueError):
        return None


def map_stalkchain_alert(item: dict) -> Optional[Trade]:
    """Map one stalkchain_fomo_alerts item (a tracked trader's buy/sell).

    Alerts name the trader (handle / userId), not a wallet, and size trades in
    USD. Per StalkChain's docs, `usdValue` on a buy is the position mark and on
    a sell is realised PnL, so only `tradeUsd` is used as the trade size.
    """
    side = str(_pick(item, "alertType", "type", default="")).lower()
    if side not in ("buy", "sell"):
        return None
    tok = item.get("token")
    sym = tok.get("symbol") if isinstance(tok, dict) else tok
    mint = _pick(item, "tokenAddress") or (tok.get("address") if isinstance(tok, dict) else None)
    if not mint:
        return None
    trader = str(_pick(item, "trader", "handle", default="") or "")
    user = str(_pick(item, "userId", default="") or "")
    who = f"@{trader.lstrip('@')}" if trader else (f"user:{user}" if user else PRIVATE)
    usd = _pick(item, "tradeUsd")
    sym = str(sym or f"{str(mint)[:4]}…{str(mint)[-3:]}")
    try:
        return Trade(
            time_ms=_to_ms(_pick(item, "ts", "timestamp", "time")),
            wallet=who,
            side=side,
            token_symbol=sym if sym.startswith("$") or "…" in sym else f"${sym}",
            token_mint=str(mint),
            size_sol=0.0,
            label=trader.lstrip("@"),
            category="kol",
            amount_usd=float(usd) if usd is not None else None,
            signature=str(_pick(item, "eventId", "tradeId", default="")),
            source="stalkchain",
        )
    except (TypeError, ValueError):
        return None


class StalkChainDataProvider(Provider):
    """Interop with StalkChain Data using the user's own `sc_` key.

    Tool names, inputs and prices come from StalkChain's MIT-licensed Claude
    plugin (github.com/StalkC/stalkchain-plugin) and data.stalkchain.com/llms.txt.
    """

    name = "stalkchain"
    BASE = "https://data.stalkchain.com/api/v1"
    FEED_TOOL = "stalkchain_fomo_alerts"         # 125 credits / call
    PNL_TOOL = "stalkchain_wallet_pnl"            # 250 credits without holdings
    BOARD_TOOL = "stalkchain_fomo_token_board"    # 250 credits
    TRADES_TOOL = "stalkchain_wallet_trades"      # optional, per tracked wallet
    CREDITS = {FEED_TOOL: 125, PNL_TOOL: 250, BOARD_TOOL: 250}

    def __init__(self, api_key: Optional[str] = None, http=_http_json, base: Optional[str] = None,
                 interval_s: Optional[float] = None, chain: str = "solana", poll_wallets: Optional[bool] = None) -> None:
        key = api_key or os.environ.get("STALKCHAIN_API_KEY", "")
        if not key:
            raise ProviderError("Set STALKCHAIN_API_KEY (an sc_ key from your StalkChain Data dashboard).")
        self._key = key
        self.http = http
        self.base = (base or os.environ.get("STALKCHAIN_API_BASE") or self.BASE).rstrip("/")
        self.interval_s = float(interval_s or os.environ.get("STALKCHAIN_INTERVAL_S") or 60.0)
        self.chain = chain
        self.poll_wallets = poll_wallets if poll_wallets is not None else os.environ.get("STALKCHAIN_POLL_WALLETS") == "1"
        self._schemas: Optional[dict[str, dict]] = None
        self._since: Optional[int] = None
        self.credits_spent = 0

    def __repr__(self) -> str:  # never show the key
        return "StalkChainDataProvider(key=***)"

    def describe(self) -> dict:
        d = super().describe()
        d.update(credits_per_poll=self.CREDITS[self.FEED_TOOL], credits_spent_est=self.credits_spent,
                 polls_per_day=int(86400 / self.interval_s), chain=self.chain)
        return d

    def _auth(self) -> dict:
        return {"Authorization": f"Bearer {self._key}"}

    def _check(self, res: Any) -> Any:
        if isinstance(res, dict) and (res.get("ok") is False or res.get("success") is False or (res.get("error") and not res.get("data"))):
            err = res.get("error")
            msg = err.get("message") if isinstance(err, dict) else err or res.get("message") or "request refused"
            raise ProviderError(f"StalkChain: {msg}")
        return res

    def me(self) -> Any:
        return self._check(self.http(self.base + "/me", headers=self._auth()))

    def tools(self) -> dict[str, dict]:
        """Tool name -> JSON-schema input, read once from GET /tools."""
        if self._schemas is None:
            res = self._check(self.http(self.base + "/tools", headers=self._auth()))
            out: dict[str, dict] = {}
            for t in _rows(res):
                name = t.get("name")
                if name:
                    out[name] = t.get("inputSchema") or t.get("input_schema") or t.get("parameters") or t.get("schema") or {}
            self._schemas = out
        return self._schemas

    def call_tool(self, name: str, args: Optional[dict] = None, timeout: float = 15.0) -> Any:
        if not name.replace("_", "").isalnum():
            raise ProviderError("bad tool name")
        res = self._check(
            self.http(f"{self.base}/tools/{name}", method="POST", headers=self._auth(), body=args or {}, timeout=timeout)
        )
        self.credits_spent += self.CREDITS.get(name, 0)
        return res

    def fetch(self, wallets: list[str]) -> list[Trade]:
        args: dict = {"limit": 100, "chain": self.chain}
        if self._since:
            args["since"] = self._since
        rows = _rows(self.call_tool(self.FEED_TOOL, args))
        out = [t for t in (map_stalkchain_alert(r) for r in rows) if t]
        if out:
            self._since = max(t.time_ms for t in out)
        if self.poll_wallets and wallets and self.TRADES_TOOL in self.tools():
            props = (self.tools().get(self.TRADES_TOOL) or {}).get("properties") or {}
            key = "wallet" if "wallet" in props or not props else next((p for p in props if "wallet" in p.lower() or "address" in p.lower()), "wallet")
            for w in wallets:
                res = self.call_tool(self.TRADES_TOOL, {key: w})
                out.extend(t for t in (map_stalkchain_fill(r, w) for r in _rows(res)) if t)
        return out

    def wallet_pnl(self, wallet: str) -> dict:
        r = self.call_tool(self.PNL_TOOL, {"wallet": wallet, "includeHoldings": False})
        d = r.get("data", r) if isinstance(r, dict) else {}
        return {k: d.get(k) for k in ("realizedPnlUsd", "unrealizedPnlUsd", "winRatePct", "totalInvestedUsd", "tokensTraded") if isinstance(d, dict)}

    def smart_money(self, timeframe: str = "trending") -> Optional[list[dict]]:
        board = timeframe if timeframe in ("trending", "most-held", "graduated") else "trending"
        rows = _rows(self.call_tool(self.BOARD_TOOL, {"board": board, "limit": 25}))
        out = []
        for i, r in enumerate(rows):
            tok = r.get("token") if isinstance(r.get("token"), dict) else {}
            out.append({
                "rank": _pick(r, "rank", default=i + 1),
                "token_mint": _pick(r, "address", "tokenAddress") or tok.get("address"),
                "token_symbol": _pick(r, "symbol") or tok.get("symbol"),
                "market_cap_usd": _pick(r, "marketCapUsd"),
                "change_24h": _pick(r, "change24h"),
                "volume_24h_usd": _pick(r, "volume24hUsd"),
                "holders": _pick(r, "holders"),
                "network": _pick(r, "network", "chain"),
            })
        return out


def stalkchain_check(provider: "StalkChainDataProvider") -> dict:
    """Free sanity check for a key: balance, and whether the tools PWE Stalk uses exist."""
    tools = provider.tools()
    used = [provider.FEED_TOOL, provider.PNL_TOOL, provider.BOARD_TOOL, provider.TRADES_TOOL]
    return {
        "me": provider.me(),
        "tool_count": len(tools),
        "tools": {n: {"available": n in tools, "input": tools.get(n)} for n in used},
        "feed_cost": f"{provider.CREDITS[provider.FEED_TOOL]} credits per poll, every {provider.interval_s:g}s = about {int(86400 / provider.interval_s) * provider.CREDITS[provider.FEED_TOOL]:,} credits/day while running",
    }


def make_provider(name: str, **kw) -> Provider:
    name = (name or "sample").lower()
    if name == "sample":
        return SampleProvider(**kw)
    if name in ("solana", "solana-rpc", "rpc"):
        return SolanaRpcProvider(**kw)
    if name == "stalkchain":
        return StalkChainDataProvider(**kw)
    if name == "stalkapi":
        return StalkApiProvider(**kw)
    raise ValueError("provider must be sample, solana, stalkchain or stalkapi")


def run_poller(engine, provider: Provider, stop, on_error: Callable[[str], None] = lambda m: None, status: Optional[dict] = None) -> None:
    """Pull the provider until `stop` (a threading.Event) is set."""
    while not stop.is_set():
        try:
            new = engine.ingest(provider.fetch(engine.tracked_addresses()))
            if status is not None:
                status.update(last_ok_ms=int(time.time() * 1000), last_error="", last_new=len(new))
        except ProviderError as e:
            on_error(str(e))
            if status is not None:
                status.update(last_error=str(e))
        except Exception as e:  # keep polling; never let one bad reply stop the feed
            msg = f"unexpected {type(e).__name__} reading {provider.name}: {e}"
            on_error(msg)
            if status is not None:
                status.update(last_error=msg)
        stop.wait(provider.interval_s)
