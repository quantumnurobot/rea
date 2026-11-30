"""Command line: ``python -m pweautotrade <command>``."""

from __future__ import annotations

import argparse
import json
import logging
import os
import sys

from . import __version__, strategies
from .backtest import run_backtest
from .config import ConfigError, check_live_gate, load
from .connectors.csv_feed import read_csv, synthetic_bars, write_csv

DISCLAIMER = (
    "PWEAutoTrade is software you run on your own account at your own risk. "
    "Trading can lose more than you put in. Nothing here is investment advice."
)


def _params(pairs: list[str]) -> dict:
    out = {}
    for p in pairs:
        key, sep, value = p.partition("=")
        if not sep:
            raise SystemExit(f"--param expects key=value, got {p!r}")
        try:
            out[key] = json.loads(value)
        except json.JSONDecodeError:
            out[key] = value
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="pweautotrade", description=DISCLAIMER)
    ap.add_argument("--version", action="version", version=__version__)
    sub = ap.add_subparsers(dest="cmd", required=True)

    sub.add_parser("strategies", help="list built-in strategies")

    sp = sub.add_parser("synth", help="write random-walk test data (not real prices)")
    sp.add_argument("--out", required=True)
    sp.add_argument("--bars", type=int, default=2000)
    sp.add_argument("--seed", type=int, default=0)
    sp.add_argument("--start-price", type=float, default=100.0)
    sp.add_argument("--vol", type=float, default=0.01)

    bp = sub.add_parser("backtest", help="replay a strategy over a CSV of bars")
    bp.add_argument("--csv", required=True)
    bp.add_argument("--strategy", default="sma_cross")
    bp.add_argument("--param", action="append", default=[], help="strategy parameter, key=value")
    bp.add_argument("--cash", type=float, default=10_000.0)
    bp.add_argument("--fee-bps", type=float, default=10.0)
    bp.add_argument("--slippage-bps", type=float, default=5.0)
    bp.add_argument("--fraction", type=float, default=1.0)
    bp.add_argument("--short", action="store_true", help="allow short positions")
    bp.add_argument("--json", action="store_true")

    rp = sub.add_parser("run", help="run the trading loop from a config file (paper by default)")
    rp.add_argument("--config", required=True)
    rp.add_argument("--once", action="store_true", help="run one cycle and exit (for cron or testing)")
    rp.add_argument("-v", "--verbose", action="store_true")

    args = ap.parse_args(argv)

    if args.cmd == "strategies":
        for name, cls in sorted(strategies.REGISTRY.items()):
            print(f"{name:20} {cls.description}  defaults={cls.defaults}")
        return 0

    if args.cmd == "synth":
        write_csv(args.out, synthetic_bars(args.bars, args.start_price, vol=args.vol, seed=args.seed))
        print(f"wrote {args.bars} synthetic bars to {args.out}")
        return 0

    if args.cmd == "backtest":
        strat = strategies.load(args.strategy, _params(args.param))
        res = run_backtest(
            read_csv(args.csv), strat, cash=args.cash, fee_bps=args.fee_bps,
            slippage_bps=args.slippage_bps, fraction=args.fraction, allow_short=args.short,
        )
        if args.json:
            d = {k: v for k, v in res.__dict__.items() if k not in ("equity_curve", "fills")}
            print(json.dumps(d, indent=2))
        else:
            print(res.summary())
        return 0

    if args.cmd == "run":
        logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                            format="%(asctime)s %(levelname)s %(message)s")
        try:
            cfg = load(args.config)
            check_live_gate(cfg, os.environ)
        except ConfigError as exc:
            print(f"config error: {exc}", file=sys.stderr)
            return 2
        from .engine import Engine

        print(DISCLAIMER, file=sys.stderr)
        if cfg.is_live:
            print("LIVE MODE: real orders will be sent with your API keys.", file=sys.stderr)
        Engine(cfg).run(once=args.once)
        return 0
    return 1
