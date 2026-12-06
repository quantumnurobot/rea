"""Run PWE Stalk:  python -m pwe_stalk [--provider sample|solana|stalkapi]."""

from __future__ import annotations

import argparse
import json
import sys
import threading
from pathlib import Path

from .engine import StalkEngine
from .providers import ProviderError, StalkChainDataProvider, make_provider, run_poller, stalkchain_check
from .server import StalkServer


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="pwe_stalk", description="PWE Stalk: live wallet feed (paper trading only).")
    ap.add_argument("--provider", default="sample", help="sample (default), solana, or stalkapi")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8788)
    ap.add_argument("--data-dir", default=str(Path.home() / ".pwe-stalk"))
    ap.add_argument("--whale-min-sol", type=float, default=100.0)
    ap.add_argument("--interval", type=float, default=None, help="seconds between polls (stalkchain default 60; each poll costs credits)")
    ap.add_argument("--check", action="store_true", help="stalkchain only: show key balance and the wallet-trades tool schema, then exit")
    args = ap.parse_args(argv)

    try:
        provider = make_provider(args.provider)
        if args.interval:
            provider.interval_s = max(5.0, args.interval)
        if args.check:
            if not isinstance(provider, StalkChainDataProvider):
                print("pwe_stalk: --check works with --provider stalkchain", file=sys.stderr)
                return 2
            print(json.dumps(stalkchain_check(provider), indent=2))
            return 0
    except (ProviderError, ValueError) as e:
        print(f"pwe_stalk: {e}", file=sys.stderr)
        return 2

    engine = StalkEngine(args.data_dir, whale_min_sol=args.whale_min_sol)
    status: dict = {"last_ok_ms": None, "last_error": "", "last_new": 0}
    try:
        server = StalkServer((args.host, args.port), engine, provider, status)
    except OSError as e:
        print(
            f"pwe_stalk: can't open port {args.port} ({e.strerror or e}). PWE Stalk may already be "
            f"running in another window: use that one, or close it, or start with --port {args.port + 2}.",
            file=sys.stderr,
        )
        return 3
    stop = threading.Event()
    poller = threading.Thread(
        target=run_poller,
        args=(engine, provider, stop, lambda m: print(f"pwe_stalk: {m}", file=sys.stderr), status),
        daemon=True,
    )
    poller.start()
    print(f"PWE Stalk on http://{args.host}:{args.port}  (provider: {provider.name}; paper trading only)")
    if isinstance(provider, StalkChainDataProvider):
        d = provider.describe()
        print(f"StalkChain: {d['credits_per_poll']} credits per poll every {provider.interval_s:g}s (about {d['credits_per_poll'] * d['polls_per_day']:,} credits/day while running).")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop.set()
        server.stopping.set()
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
