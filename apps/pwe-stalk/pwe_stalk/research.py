"""Research lookups on StalkChain Data, for the PWE Research panel.

Each lookup runs one or more StalkChain tools with the user's key (held by this
server) and returns their results as-is, one entry per part. A part that fails
carries {"error": ...} instead of stopping the rest. Results are cached for five
minutes so pressing a hotkey twice does not spend credits twice.
"""

from __future__ import annotations

import re
import threading
import time
from typing import Any, Callable

from .providers import ProviderError, StalkChainDataProvider

SOL_ADDR = re.compile(r"^[1-9A-HJ-NP-Za-km-z]{32,44}$")
EVM_ADDR = re.compile(r"^0x[0-9a-fA-F]{40}$")
HANDLE = re.compile(r"^@?[A-Za-z0-9_.\-]{1,40}$")
CACHE_S = 300


class ResearchError(ValueError):
    """Bad input; the message is safe to show."""


def _sol(v: str, what: str) -> str:
    v = (v or "").strip()
    if not SOL_ADDR.match(v):
        raise ResearchError(f"{what} must be a Solana address.")
    return v


def _addr(v: str) -> str:
    v = (v or "").strip()
    if not (SOL_ADDR.match(v) or EVM_ADDR.match(v)):
        raise ResearchError("Wallet must be a Solana or 0x address.")
    return v


def _handle(v: str) -> str:
    v = (v or "").strip()
    if not HANDLE.match(v):
        raise ResearchError("Trader must be a handle like @name.")
    return v.lstrip("@")


# kind -> (title, [(part, tool, args_builder)], what it answers)
def _plan(kind: str, q: dict) -> tuple[str, list[tuple[str, str, dict]]]:
    if kind == "coin":
        m = _sol(q.get("mint", ""), "Coin")
        return "Coin check", [
            ("safety", "stalkchain_token_onchain", {"token": m}),
            ("smart_money_holders", "stalkchain_fomo_kol_holders", {"address": m, "limit": 15}),
            ("kol_selling", "stalkchain_fomo_kol_sell_pressure", {"address": m, "windowMinutes": 240}),
        ]
    if kind == "groups":
        m = _sol(q.get("mint", ""), "Coin")
        return "Hidden groups (cabals)", [
            ("clusters", "stalkchain_token_clusters", {"token": m, "scope": "both"}),
        ]
    if kind == "trader":
        h = _handle(q.get("handle", ""))
        return "Trader: who and which wallets", [
            ("profile", "stalkchain_fomo_search", {"q": h, "type": "traders", "limit": 1}),
            ("wallets", "stalkchain_fomo_trader_wallets", {"trader": h}),
        ]
    if kind == "record":
        h = _handle(q.get("handle", ""))
        return "Trader record", [
            ("report", "stalkchain_fomo_trader_report", {"trader": h}),
        ]
    if kind == "owner":
        a = _addr(q.get("address", ""))
        parts = [("owner", "stalkchain_fomo_wallet_owner", {"address": a})]
        if SOL_ADDR.match(a):
            parts.append(("pnl_30d", "stalkchain_wallet_pnl", {"wallet": a, "period": "30d", "includeHoldings": False}))
        return "Wallet: who owns it", parts
    if kind == "decode":
        a = _sol(q.get("address", ""), "Wallet")
        return "Wallet decode: skilled or lucky, linked wallets", [
            ("decode", "stalkchain_wallet_decode", {"wallet": a}),
        ]
    if kind == "funding":
        ws = [w.strip() for w in str(q.get("wallets", "")).split(",") if w.strip()][:30]
        if not ws:
            raise ResearchError("Give one or more wallets, separated by commas.")
        return "Who funded these wallets", [
            ("funding", "stalkchain_wallet_funding", {"wallets": [_sol(w, "Wallet") for w in ws]}),
        ]
    raise ResearchError("Unknown research kind.")


KINDS = ("coin", "groups", "trader", "record", "owner", "decode", "funding")
SLOW = {"stalkchain_token_clusters": 120.0, "stalkchain_wallet_decode": 60.0, "stalkchain_wallet_funding": 90.0}


class Research:
    def __init__(self, provider: StalkChainDataProvider, clock: Callable[[], float] = time.time) -> None:
        self.provider = provider
        self.clock = clock
        self._cache: dict[str, tuple[float, Any]] = {}
        self._lock = threading.Lock()

    def _call(self, tool: str, args: dict) -> Any:
        key = f"{tool}|{sorted(args.items())}"
        now = self.clock()
        with self._lock:
            hit = self._cache.get(key)
            if hit and now - hit[0] < CACHE_S:
                return hit[1]
        res = self.provider.call_tool(tool, args, timeout=SLOW.get(tool, 30.0))
        with self._lock:
            self._cache[key] = (now, res)
        return res

    def run(self, kind: str, q: dict) -> dict:
        title, parts = _plan(kind, q)
        out: dict[str, Any] = {"kind": kind, "title": title, "parts": {}}
        for name, tool, args in parts:
            try:
                res = self._call(tool, args)
                out["parts"][name] = res.get("data", res) if isinstance(res, dict) else res
            except ProviderError as e:
                out["parts"][name] = {"error": str(e)}
        return out
