"""PWE Stalk engine: feed, rankings, wallet profiles, paper copy trading.

Every public method is a plain function the desk agents can call. The engine
never signs or sends a transaction.
"""

from __future__ import annotations

import json
import os
import queue
import threading
import time
from collections import defaultdict
from dataclasses import asdict
from pathlib import Path
from typing import Callable, Iterable, Optional

from .models import (
    CATEGORIES,
    SIDES,
    FollowRule,
    PaperPosition,
    TrackedWallet,
    Trade,
    is_solana_address,
)

DAY_MS = 86_400_000
LINK_WINDOW_MS = 120_000
MAX_FEED = 5_000
MAX_FOLLOW_SOL = 50.0


class StalkError(ValueError):
    """A request the engine refuses; the message is safe to show users."""


def _now_ms() -> int:
    return int(time.time() * 1000)


class StalkEngine:
    def __init__(
        self,
        data_dir: Optional[os.PathLike | str] = None,
        whale_min_sol: float = 100.0,
        clock: Callable[[], int] = _now_ms,
    ) -> None:
        self.whale_min_sol = whale_min_sol
        self.clock = clock
        self._lock = threading.RLock()
        self._trades: list[Trade] = []  # newest first
        self._keys: set[str] = set()
        self._wallets: dict[str, TrackedWallet] = {}
        self._rules: dict[str, FollowRule] = {}
        self._positions: list[PaperPosition] = []
        self._lt: list[dict] = []
        self._subscribers: list[queue.Queue] = []
        self._dir = Path(data_dir) if data_dir else None
        if self._dir:
            self._dir.mkdir(parents=True, exist_ok=True)
            self._load()

    # ------------------------------------------------------------ storage
    def _path(self, name: str) -> Optional[Path]:
        return self._dir / name if self._dir else None

    def _load(self) -> None:
        def read(name, default):
            p = self._path(name)
            if p and p.exists():
                try:
                    return json.loads(p.read_text("utf-8"))
                except (OSError, json.JSONDecodeError):
                    return default
            return default

        for w in read("wallets.json", []):
            tw = TrackedWallet(**w)
            self._wallets[tw.address] = tw
        for r in read("follow.json", []):
            fr = FollowRule(**r)
            self._rules[fr.wallet] = fr
        for p in read("paper_positions.json", []):
            self._positions.append(PaperPosition(**p))
        self._lt = read("lt_candidates.json", [])

    def _save(self, name: str, data) -> None:
        p = self._path(name)
        if not p:
            return
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, indent=2), "utf-8")
        os.replace(tmp, p)

    def _save_wallets(self) -> None:
        self._save("wallets.json", [asdict(w) for w in self._wallets.values()])

    def _save_rules(self) -> None:
        self._save("follow.json", [asdict(r) for r in self._rules.values()])

    def _save_positions(self) -> None:
        self._save("paper_positions.json", [asdict(p) for p in self._positions])

    # ------------------------------------------------------------ wallets
    def add_wallet(self, address: str, label: str = "", category: str = "smart") -> dict:
        address = (address or "").strip()
        if not is_solana_address(address):
            raise StalkError("That is not a valid Solana address.")
        if category not in CATEGORIES:
            raise StalkError(f"Category must be one of: {', '.join(CATEGORIES)}.")
        with self._lock:
            tw = TrackedWallet(address, label.strip()[:60], category, self.clock())
            self._wallets[address] = tw
            self._save_wallets()
            return tw.to_dict()

    def remove_wallet(self, address: str) -> bool:
        with self._lock:
            found = self._wallets.pop(address, None) is not None
            if found:
                self._save_wallets()
            return found

    def wallets(self) -> list[dict]:
        with self._lock:
            return [w.to_dict() for w in self._wallets.values()]

    def tracked_addresses(self) -> list[str]:
        with self._lock:
            return list(self._wallets)

    # ------------------------------------------------------------ ingest
    def ingest(self, trades: Iterable[Trade]) -> list[Trade]:
        """Add trades; returns only the ones that were new."""
        new: list[Trade] = []
        with self._lock:
            for t in trades:
                if t.key in self._keys:
                    continue
                tw = self._wallets.get(t.wallet)
                if tw:
                    t.category = t.category or tw.category
                    t.label = t.label or tw.label
                if not t.category and t.size_sol >= self.whale_min_sol:
                    t.category = "whale"
                self._keys.add(t.key)
                new.append(t)
            if new:
                self._trades.extend(new)
                self._trades.sort(key=lambda x: x.time_ms, reverse=True)
                for old in self._trades[MAX_FEED:]:
                    self._keys.discard(old.key)
                del self._trades[MAX_FEED:]
                for t in sorted(new, key=lambda x: x.time_ms):
                    self._apply_follow(t)
                subs = list(self._subscribers)
        for t in new:
            for q in subs:
                try:
                    q.put_nowait(t.to_dict())
                except queue.Full:
                    pass
        return new

    # ------------------------------------------------------------ feed
    def feed(
        self,
        category: str = "",
        min_sol: float = 0.0,
        side: str = "",
        wallet: str = "",
        token: str = "",
        limit: int = 100,
    ) -> list[dict]:
        if category and category not in CATEGORIES:
            raise StalkError(f"Category must be one of: {', '.join(CATEGORIES)}.")
        if side and side not in SIDES:
            raise StalkError("Side must be buy or sell.")
        limit = max(1, min(int(limit), 500))
        tok = token.strip().lower()
        out = []
        with self._lock:
            for t in self._trades:
                if category and t.category != category:
                    continue
                if min_sol and t.size_sol and t.size_sol < min_sol:
                    continue  # USD-only trades (no SOL size) are not size-filtered
                if side and t.side != side:
                    continue
                if wallet and t.wallet != wallet:
                    continue
                if tok and tok != t.token_mint.lower() and tok.lstrip("$") != t.token_symbol.lower().lstrip("$"):
                    continue
                out.append(t.to_dict())
                if len(out) >= limit:
                    break
        return out

    def most_bought(self, window_s: int = 3600, limit: int = 10) -> list[dict]:
        since = self.clock() - window_s * 1000
        buyers: dict[str, set] = defaultdict(set)
        flow: dict[str, float] = defaultdict(float)
        symbol: dict[str, str] = {}
        with self._lock:
            for t in self._trades:
                if t.time_ms < since:
                    continue
                symbol[t.token_mint] = t.token_symbol
                if t.side == "buy":
                    buyers[t.token_mint].add(t.key if t.is_private else t.wallet)
                    flow[t.token_mint] += t.size_sol
                else:
                    flow[t.token_mint] -= t.size_sol
        rows = [
            {
                "token_mint": m,
                "token_symbol": symbol[m],
                "buyers": len(buyers.get(m, ())),
                "net_flow_sol": round(flow[m], 4),
            }
            for m in symbol
        ]
        rows.sort(key=lambda r: (-r["buyers"], -r["net_flow_sol"]))
        for i, r in enumerate(rows, 1):
            r["rank"] = i
        return rows[: max(1, min(int(limit), 100))]

    def wallet_profile(self, address: str, days: int = 30) -> dict:
        since = self.clock() - days * DAY_MS
        with self._lock:
            mine = [t for t in self._trades if t.wallet == address and t.time_ms >= since]
            all_buys = [t for t in self._trades if t.side == "buy" and not t.is_private]
            tw = self._wallets.get(address)
        per_token: dict[str, dict] = defaultdict(lambda: {"spent": 0.0, "received": 0.0, "sold": False})
        for t in mine:
            agg = per_token[t.token_mint]
            if t.side == "buy":
                agg["spent"] += t.size_sol
            else:
                agg["received"] += t.size_sol
                agg["sold"] = True
        closed = {m: a for m, a in per_token.items() if a["sold"]}
        pnl = sum(a["received"] - a["spent"] for a in closed.values())
        wins = sum(1 for a in closed.values() if a["received"] - a["spent"] > 0)
        # Linked wallets: other wallets that bought the same token within
        # LINK_WINDOW_MS of this wallet, on at least two different tokens.
        shared: dict[str, set] = defaultdict(set)
        my_buys = [t for t in mine if t.side == "buy"]
        for mb in my_buys:
            for ob in all_buys:
                if ob.wallet != address and ob.token_mint == mb.token_mint and abs(ob.time_ms - mb.time_ms) <= LINK_WINDOW_MS:
                    shared[ob.wallet].add(mb.token_mint)
        linked = sorted(w for w, toks in shared.items() if len(toks) >= 2)
        return {
            "address": address,
            "label": tw.label if tw else "",
            "category": tw.category if tw else "",
            "tracked": tw is not None,
            "days": days,
            "trades": len(mine),
            "tokens": len(per_token),
            "closed_tokens": len(closed),
            "realised_pnl_sol": round(pnl, 4) if closed else None,
            "win_rate": round(wins / len(closed), 4) if closed else None,
            "linked_wallets": linked,
        }

    # ------------------------------------------------------------ paper copy
    def follow(self, wallet: str, size_sol: float = 1.0) -> dict:
        if not is_solana_address(wallet):
            raise StalkError("Only a public Solana wallet can be followed.")
        size = float(size_sol)
        if not (0 < size <= MAX_FOLLOW_SOL):
            raise StalkError(f"Size must be above 0 and at most {MAX_FOLLOW_SOL:g} SOL.")
        with self._lock:
            rule = FollowRule(wallet, size, True)
            self._rules[wallet] = rule
            self._save_rules()
            return asdict(rule)

    def unfollow(self, wallet: str) -> bool:
        with self._lock:
            found = self._rules.pop(wallet, None) is not None
            if found:
                self._save_rules()
            return found

    def follow_rules(self) -> list[dict]:
        with self._lock:
            return [asdict(r) for r in self._rules.values()]

    def paper_positions(self, open_only: bool = False) -> list[dict]:
        with self._lock:
            return [p.to_dict() for p in self._positions if not open_only or p.closed_ms is None]

    def _open_position(self, wallet: str, mint: str) -> Optional[PaperPosition]:
        for p in self._positions:
            if p.wallet == wallet and p.token_mint == mint and p.closed_ms is None:
                return p
        return None

    def _apply_follow(self, t: Trade) -> None:
        rule = self._rules.get(t.wallet)
        if not rule or not rule.active or t.is_private:
            return
        price = t.price_sol
        if not price:
            return  # cannot size a paper fill without a price
        pos = self._open_position(t.wallet, t.token_mint)
        if t.side == "buy":
            qty = rule.size_sol / price
            if pos is None:
                pos = PaperPosition(t.wallet, t.token_mint, t.token_symbol, opened_ms=t.time_ms)
                self._positions.append(pos)
            pos.quantity += qty
            pos.cost_sol += rule.size_sol
            pos.fills.append({"side": "buy", "time_ms": t.time_ms, "price_sol": price, "quantity": qty, "ref": t.key})
        elif pos is not None:
            pos.proceeds_sol = pos.quantity * price
            pos.closed_ms = t.time_ms
            pos.fills.append({"side": "sell", "time_ms": t.time_ms, "price_sol": price, "quantity": pos.quantity, "ref": t.key})
        else:
            return
        self._save_positions()

    # ------------------------------------------------------------ LT
    def send_to_lt(self, token_mint: str, token_symbol: str = "", reason: str = "") -> dict:
        if not token_mint or len(token_mint) > 64:
            raise StalkError("A token mint is required.")
        entry = {
            "token_mint": token_mint,
            "token_symbol": token_symbol[:20],
            "reason": reason[:200],
            "time_ms": self.clock(),
            "source": "pwe-stalk",
        }
        with self._lock:
            self._lt.append(entry)
            self._lt = self._lt[-500:]
            self._save("lt_candidates.json", self._lt)
        return entry

    def lt_candidates(self) -> list[dict]:
        with self._lock:
            return list(self._lt)

    # ------------------------------------------------------------ live
    def subscribe(self) -> queue.Queue:
        q: queue.Queue = queue.Queue(maxsize=500)
        with self._lock:
            self._subscribers.append(q)
        return q

    def unsubscribe(self, q: queue.Queue) -> None:
        with self._lock:
            if q in self._subscribers:
                self._subscribers.remove(q)
