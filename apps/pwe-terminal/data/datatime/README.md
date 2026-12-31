# datatime test data

Real market data for replaying strategies in PWE Terminal's 🕒 datatime panel.
Nothing here is made up. Prices are in US dollars per token. Times are UTC.

| File | What it is |
| --- | --- |
| `MAX_SOL_2026-12-30_4h_trades.csv` | Every recorded trade of Max / SOL (pool `ArFbfr7Yg9…`), 2026-12-30 03:02 to 07:01 UTC, 27,531 trades. The coin was rug pulled in the last hours: pool liquidity read $89,919 at 05:03, $17,996 at 06:03 and $1,697 at 07:03, and the price fell from about $0.0018 to $0.0000015. |
| `MM_SOL_2026-12-30_4h_trades.csv` | Every recorded trade of MM / SOL (pool `BFbCEFmwkb…`), 2026-12-30 14:05 to 18:03 UTC, 45,449 trades. A pump and drop; the pool's liquidity was still about $33K at the end. |
| `*_4h.json` | For each coin: pool and token address, launch time, the liquidity readings (about once an hour) and the gaps (from, to) where the recorder missed trades while it read other coins. |
| `PEPE_USD_1m_2026-12-31.csv` | 49 one-minute PEPE/USD candles from Crypto.com, 2026-12-31 12:42 to 13:30 UTC. |

The two Solana coins come from PWE Terminal's own recorder (`tools/record-trades.py`,
GeckoTerminal's public trade lists), from the hourly files on the repo's
`pwe-recordings` branch. Trades columns: `unix, price_usd, size_usd, side`.
The panel builds 1s, 2s, 3s, 5s or 1m candles from them in the browser.
