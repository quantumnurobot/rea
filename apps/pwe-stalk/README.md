# PWE Stalk

The **Stalk** tab of PWE Memecoin Auto Trading: a live feed of trades by the
KOL, whale, insider and smart-money wallets you track, the tokens they are
buying most, wallet profiles, and one-click **paper** copy trading.

Built clean-room with the Pakwone REA feature-teardown process. See
`cases/stalkchain.md` (intake) and `SPEC.md` (spec and acceptance criteria).

**Paper trading only.** Nothing here holds keys, signs or sends a transaction.

## Run

Python 3.10+; no dependencies.

```sh
cd apps/pwe-stalk
python -m pwe_stalk                      # demo data, http://127.0.0.1:8787
python -m pwe_stalk --provider solana    # your tracked wallets, from Solana RPC
STALKCHAIN_API_KEY=sc_... python -m pwe_stalk --provider stalkchain --check   # test your key first
STALKCHAIN_API_KEY=sc_... python -m pwe_stalk --provider stalkchain           # StalkChain Data
STALKAPI_KEY=... python -m pwe_stalk --provider stalkapi   # older StalkAPI plan
```

| Option | Default | |
| --- | --- | --- |
| `--provider` | `sample` | `sample`, `solana`, `stalkchain` or `stalkapi` |
| `--port` / `--host` | `8787` / `127.0.0.1` | |
| `--data-dir` | `~/.pwe-stalk` | tracked wallets, follow rules, paper positions, LT list |
| `--whale-min-sol` | `100` | untracked trades this big are shown as whales |
| `SOLANA_RPC_URL` env | public mainnet | use your own RPC for anything beyond light use |
| `STALKCHAIN_API_KEY` env | — | `sc_` key from data.stalkchain.com; environment only, never saved |
| `STALKAPI_KEY` env | — | older StalkAPI key; environment only, never saved |

With `--provider solana`, add wallets in the page ("Track a wallet"); the
poller reads each one's new transactions and turns SOL ⇄ token swaps into
trades.

## StalkChain Data (data.stalkchain.com)

The `stalkchain` provider calls StalkChain Data's REST tools with your `sc_`
key: `stalkchain_wallet_trades` for each tracked wallet (the feed),
`stalkchain_wallet_pnl` for wallet profiles (`/api/wallets/{address}?provider_pnl=1`)
and `stalkchain_fomo_token_board` for `/api/smart-money`. It reads each
tool's input names from `GET /tools`. StalkChain does not publish the tools'
output fields, so the mapping accepts several common spellings; run
`--check` once with your key and confirm a real trade maps correctly.
Each call spends credits; the poller runs every 15 s per tracked wallet.

Any other StalkChain tool is one call away for the desk agents:
`StalkChainDataProvider().call_tool("stalkchain_token_clusters", {...})`.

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
