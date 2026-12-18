# PWEMemeAuto bot

A small, readable framework for automated trading on **your own account**:
pluggable strategies, pluggable exchange and broker connectors, a backtester,
a paper-trading loop and risk limits. Python 3.10+; the core uses only the
standard library.

> **Risk warning.** Automated trading can lose money quickly, including more
> than you deposit on leveraged products (forex, futures, CFDs, perpetuals).
> Strategies here are teaching examples, not recommendations. Backtest and
> paper results describe the past on the data you used and do not predict
> anything. You run this software at your own risk. It is not investment advice.

## How it fits together

```
connectors (ccxt, OANDA, CSV)  ──bars──▶  strategy  ──target -1/0/+1──▶  risk + sizing  ──order──▶  broker
                                                                                                  │
                                         paper mode: local PaperBroker ◀──────────────────────────┤
                                         live mode:  the market's own connector ◀─────────────────┘
```

- **Strategy** (`pweautotrade/strategies/`): looks at closed bars and returns a
  target side. It never sizes or sends orders.
- **Connector** (`pweautotrade/connectors/`): fetches closed bars, and in live
  mode reports equity and positions and sends market orders.
- **Risk** (`pweautotrade/risk.py`): fixed-fraction sizing, a cap on position
  size per market, a daily loss stop, a daily order cap and a kill-switch file.
- **Engine** (`pweautotrade/engine.py`): runs the loop and writes every order,
  skip, block, halt and error to `state/journal.csv`.

## Markets and connectors

| Market                      | Connector | Notes                                                                                                        |
| --------------------------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| Crypto spot and meme coins  | `ccxt`    | `pip install ccxt`. Any exchange ccxt supports. Spot is long-only, so keep `allow_short: false`.             |
| Crypto perpetuals / futures | `ccxt`    | Set `"market_type": "swap"` or `"future"` on exchanges that offer them to you.                               |
| Forex                       | `oanda`   | OANDA v20 REST, standard library only. `practice` (demo) is the default.                                     |
| Indices and commodities     | `oanda`   | As CFDs, where your account allows them (not available to US retail clients).                                |
| Exchange-traded futures     | not yet   | Add a connector for your broker (for example Interactive Brokers) by implementing `DataSource` and `Broker`. |
| DEX-only meme coins         | not yet   | Needs an on-chain swap connector; consider slippage, MEV and token-contract risks first.                     |
| Any CSV history             | `csv`     | Data only; used for backtests and dry runs.                                                                  |

## Commands

```sh
python -m pweautotrade strategies                      # list built-in strategies
python -m pweautotrade synth --out sample.csv          # random-walk data for testing the plumbing
python -m pweautotrade backtest --csv sample.csv --strategy donchian_breakout --param entry=20 --param exit=10
python -m pweautotrade backtest --csv sample.csv --strategy rsi_reversion --short --json
python -m pweautotrade run --config config.json --once # one paper cycle
python -m pweautotrade run --config config.json        # keep running, every poll_seconds
python -m unittest discover -s tests -t .              # tests
```

Backtests fill each signal at the **next** bar's open, with fees and slippage,
so a strategy cannot trade on a price it could not have known.

## Paper trading (the default)

1. `cp config.example.json config.json` and edit markets and strategies.
2. For a ccxt exchange, public market data usually needs no keys. For OANDA,
   set `PWEAT_OANDA_TOKEN` and `PWEAT_OANDA_ACCOUNT` from a **practice** account.
3. `python -m pweautotrade run --config config.json`

In paper mode connectors only supply prices. Orders fill in a local simulated
account saved to `state/paper_account.json`, so nothing is sent to an exchange
even if trading keys are set. Run paper mode for a long time before
considering live trading.

## Live trading (off unless you turn on every switch)

Real orders are sent only when **all** of these are true:

1. `"mode": "live"` in the config;
2. `"live": {"enabled": true}` in the config;
3. the environment variable `PWEAT_LIVE_ACK=I_UNDERSTAND_REAL_MONEY` is set;
4. `risk.max_daily_loss_pct` and `risk.max_notional_per_symbol` are set.

Otherwise `run` refuses to start and says what is missing. API keys come only
from environment variables, never the config file:

- ccxt: `PWEAT_<EXCHANGE>_API_KEY`, `PWEAT_<EXCHANGE>_SECRET`, and
  `PWEAT_<EXCHANGE>_PASSWORD` where the exchange needs one (for example
  `PWEAT_KRAKEN_API_KEY`).
- OANDA: `PWEAT_OANDA_TOKEN`, `PWEAT_OANDA_ACCOUNT`, and
  `"environment": "live"` on the connector.

Create keys with trade permission only, **never withdrawal**, and IP-restrict
them where the venue allows.

To stop everything at once, create the kill-switch file (by default
`state/STOP`). On the next cycle the engine closes open positions and opens no
new ones until the file is removed. The daily loss stop works the same way
and resets at 00:00 UTC; its state survives restarts.

## Writing your own strategy

```python
# my_strats.py
from pweautotrade.strategies import Strategy

class Momentum(Strategy):
    name = "momentum"
    description = "Long after N rising closes."
    defaults = {"n": 3}

    def warmup(self):
        return self.params["n"] + 1

    def signal(self, bars, position):
        closes = [b.close for b in bars[-self.warmup():]]
        return 1 if all(a < b for a, b in zip(closes, closes[1:])) else 0
```

Use it with `"strategy": "my_strats:Momentum"` in the config, or
`--strategy my_strats:Momentum` on the command line (with `my_strats.py` on
`PYTHONPATH`).

## Known limits of this starter version

- Market orders only; no stop-loss or take-profit orders at the venue. The
  daily loss stop is checked once per cycle, so a fast move can go past it.
- Positions are sized from account equity each time the target side changes;
  there is no rebalancing in between.
- The backtester models one market at a time and does not model funding
  rates, overnight financing, margin calls or partial fills.
- Live connectors are tested against recorded responses, not live venues. Try
  each one on a demo or testnet account first.

## Relationship to the PWEMEMEAUTO token

None, by design. The bot does not need the token, does not read it, and
nothing it earns or loses goes to token holders. See
[../docs/COMPLIANCE-BRIEF.md](../docs/COMPLIANCE-BRIEF.md).
