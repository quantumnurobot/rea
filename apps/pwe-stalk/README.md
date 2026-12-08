# PWE Stalk

The **Stalk** tab of PWE Memecoin Auto Trading: a live feed of trades by the
KOL, whale, insider and smart-money wallets you track, the tokens they are
buying most, wallet profiles, and one-click **paper** copy trading.

Built clean-room with the Pakwone REA feature-teardown process. See
`cases/stalkchain.md` (intake) and `SPEC.md` (spec and acceptance criteria).

**Paper trading only.** Nothing here holds keys, signs or sends a transaction.

## Run

**Windows, easiest:** double-click `start-windows.cmd` in this folder. It asks for
your StalkChain key (or Enter for demo data), opens http://127.0.0.1:8788 and keeps
the window open, showing any error. Closing that window stops PWE Stalk.

Python 3.10+; no dependencies.

```sh
cd apps/pwe-stalk
python -m pwe_stalk                      # demo data, http://127.0.0.1:8788
python -m pwe_stalk --provider solana    # your tracked wallets, from Solana RPC
STALKCHAIN_API_KEY=sc_... python -m pwe_stalk --provider stalkchain --check   # test your key first
STALKCHAIN_API_KEY=sc_... python -m pwe_stalk --provider stalkchain           # StalkChain Data
STALKAPI_KEY=... python -m pwe_stalk --provider stalkapi   # older StalkAPI plan
```

| Option | Default | |
| --- | --- | --- |
| `--provider` | `sample` | `sample`, `solana`, `stalkchain` or `stalkapi` |
| `--port` / `--host` | `8788` / `127.0.0.1` | 8788 so it runs beside the meme platform (8787) |
| `--data-dir` | `~/.pwe-stalk` | tracked wallets, follow rules, paper positions, LT list |
| `--whale-min-sol` | `100` | untracked trades this big are shown as whales |
| `SOLANA_RPC_URL` env | public mainnet | use your own RPC for anything beyond light use |
| `STALKCHAIN_API_KEY` env | — | `sc_` key from data.stalkchain.com; environment only, never saved |
| `STALKAPI_KEY` env | — | older StalkAPI key; environment only, never saved |

With `--provider solana`, add wallets in the page ("Track a wallet"); the
poller reads each one's new transactions and turns SOL ⇄ token swaps into
trades.

## StalkChain Data (data.stalkchain.com)

The `stalkchain` provider uses your `sc_` key with StalkChain Data's REST
tools. Tool names, inputs and prices come from StalkChain's own MIT-licensed
Claude plugin (github.com/StalkC/stalkchain-plugin).

| Use | Tool | Credits |
| --- | --- | --- |
| Live feed (all tracked traders' Solana buys/sells) | `stalkchain_fomo_alerts` | 125 per poll |
| Wallet profile PnL (`/api/wallets/{addr}?provider_pnl=1`) | `stalkchain_wallet_pnl` | 250 |
| Trending tokens (`/api/smart-money?timeframe=trending`) | `stalkchain_fomo_token_board` | 250 |

- The feed polls every 60 s by default (`--interval` to change): about
  180,000 credits a day while it runs. Stop the app when you are not using it.
- Feed trades name the trader (`@handle`), not a wallet, and are sized in USD
  (`tradeUsd`). They can't be paper-copied; copy trading needs a wallet
  address from the Solana provider.
- `STALKCHAIN_POLL_WALLETS=1` also polls `stalkchain_wallet_trades` for each
  tracked wallet if your key lists that tool (extra credits per wallet).
- `--check` is free: it shows your balance, which of these tools your key
  has, and the daily credit estimate.

Any other StalkChain tool is one call away for the desk agents:
`StalkChainDataProvider().call_tool("stalkchain_token_clusters", {...})`.

## Use it inside PWE Memecoin Auto Trading

The meme platform (`apps/pwe-memecoin-auto-trading`, branch
`feat/pwe-memecoin-auto-trading`) has a **Stalk** tab and reads this server's
feed. Keep this server running, then start the platform with
`node src/cli.mjs web --live --stalk on`. The key stays here; the platform only
reads `/api/feed`.

## Research lookups

With `--provider stalkchain`, `GET /api/research/{coin|groups|trader|record|owner|decode|funding}`
runs StalkChain tools for the platform's Research tab and hotkeys (see
`pwe_stalk/research.py`). Results are cached for 5 minutes.

## For the desk agents

```python
from pwe_stalk import StalkEngine
e = StalkEngine("~/.pwe-stalk")
e.feed(category="whale", min_sol=50)
e.most_bought(window_s=3600)
e.wallet_profile("<address>")
e.follow("<address>", size_sol=1.0)   # paper
e.send_to_lt("<mint>", "$TICKER", "reason")
```

The same is available over HTTP: see `SPEC.md` › Interfaces.

## Tests

```sh
cd apps/pwe-stalk && python -m unittest discover -s tests
```

## Not yet

Market cap at trade time for the RPC provider, cabal finding beyond the simple
co-buying signal, alerts (push/Telegram), and chains other than Solana.
