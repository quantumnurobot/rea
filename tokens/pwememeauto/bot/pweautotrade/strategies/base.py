"""Strategy interface.

A strategy looks at closed bars and returns a *target* position:
``1`` long, ``-1`` short, ``0`` flat. It never sizes or places orders; the
engine and risk manager do that. That keeps strategies easy to test and swap.
"""

from __future__ import annotations

from typing import Any, ClassVar, Sequence

from ..models import Bar


class Strategy:
    name: ClassVar[str] = "base"
    description: ClassVar[str] = ""
    defaults: ClassVar[dict[str, Any]] = {}

    def __init__(self, **params: Any) -> None:
        unknown = set(params) - set(self.defaults)
        if unknown:
            raise ValueError(
                f"{self.name}: unknown parameter(s) {sorted(unknown)}; "
                f"allowed: {sorted(self.defaults)}"
            )
        self.params = {**self.defaults, **params}
        for key, default in self.defaults.items():
            value = self.params[key]
            if isinstance(default, (int, float)) and not isinstance(value, bool):
                self.params[key] = type(default)(value)
        self.validate()

    def validate(self) -> None:
        """Raise ValueError for bad parameter combinations."""

    def warmup(self) -> int:
        """How many closed bars the strategy needs before it can signal."""
        return 1

    def signal(self, bars: Sequence[Bar], position: int) -> int:
        """Return the target position given closed ``bars`` and the current side."""
        raise NotImplementedError
