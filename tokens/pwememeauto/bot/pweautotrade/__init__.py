"""PWEAutoTrade: a starter framework for automated trading on your own account.

Paper trading is the default. Real orders are only sent when the config says
``"mode": "live"``, ``"live": {"enabled": true}`` and the environment variable
``PWEAT_LIVE_ACK`` is set to ``I_UNDERSTAND_REAL_MONEY``.

This software is separate from the PWEAutoTrade (PWEAT) token. Holding the token
does not give access to, or any share of, anyone's trading results.
"""

__version__ = "0.1.0"
