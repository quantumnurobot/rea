"""Config loading and the live-trading gate."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Mapping

from .risk import RiskLimits

LIVE_ACK_VAR = "PWEAT_LIVE_ACK"
LIVE_ACK_VALUE = "I_UNDERSTAND_REAL_MONEY"


class ConfigError(ValueError):
    pass


@dataclass
class MarketConfig:
    symbol: str
    connector: str
    timeframe: str = "1h"
    strategy: str = "sma_cross"
    params: dict[str, Any] = field(default_factory=dict)
    allow_short: bool = False
    position_fraction: float = 0.1
    qty_step: float = 0.0
    asset_class: str = "crypto"  # crypto, meme, forex, futures, index (labels for your own records)


@dataclass
class Config:
    mode: str
    connectors: dict[str, dict[str, Any]]
    markets: list[MarketConfig]
    risk: RiskLimits
    starting_cash: float = 10_000.0
    fee_bps: float = 10.0
    slippage_bps: float = 5.0
    poll_seconds: int = 60
    state_dir: str = "state"
    live_enabled: bool = False

    @property
    def is_live(self) -> bool:
        return self.mode == "live"


def parse(raw: Mapping[str, Any], base_dir: Path | None = None) -> Config:
    mode = raw.get("mode", "paper")
    if mode not in ("paper", "live"):
        raise ConfigError("mode must be 'paper' or 'live'")
    connectors = dict(raw.get("connectors") or {})
    if not connectors:
        raise ConfigError("config needs at least one connector")
    markets = []
    for i, m in enumerate(raw.get("markets") or []):
        try:
            mc = MarketConfig(**m)
        except TypeError as exc:
            raise ConfigError(f"markets[{i}]: {exc}") from exc
        if mc.connector not in connectors:
            raise ConfigError(f"markets[{i}] uses unknown connector {mc.connector!r}")
        if not 0 < mc.position_fraction <= 1:
            raise ConfigError(f"markets[{i}]: position_fraction must be in (0, 1]")
        markets.append(mc)
    if not markets:
        raise ConfigError("config needs at least one market")
    state_dir = raw.get("state_dir", "state")
    risk = dict(raw.get("risk") or {})
    if base_dir is not None:
        state_dir = str((base_dir / state_dir).resolve())
        if risk.get("kill_switch_file"):
            risk["kill_switch_file"] = str((base_dir / risk["kill_switch_file"]).resolve())
    return Config(
        mode=mode,
        connectors=connectors,
        markets=markets,
        risk=RiskLimits.from_dict(risk),
        starting_cash=float(raw.get("starting_cash", 10_000.0)),
        fee_bps=float(raw.get("fee_bps", 10.0)),
        slippage_bps=float(raw.get("slippage_bps", 5.0)),
        poll_seconds=int(raw.get("poll_seconds", 60)),
        state_dir=state_dir,
        live_enabled=bool((raw.get("live") or {}).get("enabled", False)),
    )


def load(path: str | Path) -> Config:
    p = Path(path)
    return parse(json.loads(p.read_text()), base_dir=p.parent)


def check_live_gate(cfg: Config, env: Mapping[str, str]) -> None:
    """Raise unless every live-trading switch is on. Does nothing in paper mode."""
    if not cfg.is_live:
        return
    problems = []
    if not cfg.live_enabled:
        problems.append('set "live": {"enabled": true} in the config')
    if env.get(LIVE_ACK_VAR) != LIVE_ACK_VALUE:
        problems.append(f"set the environment variable {LIVE_ACK_VAR}={LIVE_ACK_VALUE}")
    if cfg.risk.max_daily_loss_pct is None or cfg.risk.max_notional_per_symbol is None:
        problems.append("set risk.max_daily_loss_pct and risk.max_notional_per_symbol")
    if problems:
        raise ConfigError("live trading is locked: " + "; ".join(problems))
