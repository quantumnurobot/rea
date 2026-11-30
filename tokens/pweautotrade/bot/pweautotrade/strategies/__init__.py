"""Strategy registry. Built-ins are registered here; your own strategies can be
loaded by dotted path, for example ``"strategy": "my_strats:Momentum"``."""

from __future__ import annotations

import importlib
from typing import Any

from .base import Strategy
from .builtin import DonchianBreakout, RsiReversion, SmaCross

REGISTRY: dict[str, type[Strategy]] = {}


def register(cls: type[Strategy]) -> type[Strategy]:
    if not (isinstance(cls, type) and issubclass(cls, Strategy)):
        raise TypeError("only Strategy subclasses can be registered")
    REGISTRY[cls.name] = cls
    return cls


for _cls in (SmaCross, DonchianBreakout, RsiReversion):
    register(_cls)


def load(name: str, params: dict[str, Any] | None = None) -> Strategy:
    """Build a strategy from a registered name or a ``module:ClassName`` path."""
    if name in REGISTRY:
        cls = REGISTRY[name]
    elif ":" in name:
        module_name, _, attr = name.partition(":")
        cls = getattr(importlib.import_module(module_name), attr)
        if not (isinstance(cls, type) and issubclass(cls, Strategy)):
            raise TypeError(f"{name} is not a Strategy subclass")
    else:
        raise KeyError(f"unknown strategy {name!r}; built-ins: {sorted(REGISTRY)}")
    return cls(**(params or {}))


__all__ = ["Strategy", "REGISTRY", "register", "load"]
