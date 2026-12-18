"""PWE Stalk: live KOL, whale, insider and smart-money wallet tracking.

The "Stalk" tab of PWE Memecoin Auto Trading. Paper trading only.
"""

from .models import CATEGORIES, Trade, is_solana_address
from .engine import StalkEngine

__all__ = ["CATEGORIES", "Trade", "StalkEngine", "is_solana_address"]
__version__ = "0.1.0"
