# PWE Terminal

A self-custody meme coin trading terminal for **Base and Solana**, under the
PWE brand. It is a static web app: no server-side code, no required API keys
and no build step.

## What it does

| Area             | Features                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pair feed        | **New pairs** on Base as they launch, **Trending**, your **PWE coins** pinned, and a **Watchlist** (★). Filter by minimum liquidity and hide pairs with no trades. Auto-refreshes every 20 s.                                                                                                                                                                                                                                                                                                                                                                   |
| Search           | Token name, symbol, token address or pool address.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Token view       | Price, market cap, liquidity, 24 h volume, buys/sells, pair age, 5m/1h/6h/24h change, links to Basescan and GeckoTerminal, copy address.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Risk flags       | Warns when a pair is under 24 h old, liquidity is under $10K, a token shows buys but no sells, or a quote's price impact is over 5 %.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Chart            | Candlesticks and volume at 1s, 2s, 5s, 15s, 30s (built in the browser from the live trades feed, since GeckoTerminal's candles start at 1 minute; they fill in as trades arrive) and 1m, 5m, 15m, 1h, 4h, 1d.                                                                                                                                                                                                                                                                                                                                                   |
| Pullback signals | Finds a momentum burst (default: +50% within 12 candles), waits for ATR to stop rising to fix the top, then marks a BUY when price pulls back into the 32.8% to 62.6% zone of the move. Draws the zone, a 50% resistance line, an entry line with a BUY arrow, a 78.6% stop level and the top as a target. All thresholds are adjustable in Settings. **Practice buy** fills the signal in the practice wallet, and an optional auto practice buy does it on each new signal (paper only, never a real wallet). Signals are for study and practice, not advice. |
| Quantum view     | An animated node map beside or instead of the candles: the coin is the core node (teal when buyers lead, red when sellers do, pulsing with momentum), six satellites show the last six 10-second windows of volume and net flow, every live trade fires a particle in (buy) or out (sell), and a ring shows the signal state. Respects reduced-motion settings.                                                                                                                                                                                                 |
| Trades           | Live recent buys and sells with links to each transaction.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Quick trade      | Buy with ETH presets or sell 25/50/75/100 % of your balance. Best route across Base DEXes, with amount out, minimum after slippage, price impact and network fee shown before you sign. Adjustable slippage (0.1–20 %).                                                                                                                                                                                                                                                                                                                                         |
| Data sources     | Switch the pair list and token stats between **GeckoTerminal** and **DEX Screener**. The token view also shows the other source's price, liquidity, market cap, volume and buy/sell counts for the same pool. Charts and the trades list come from GeckoTerminal (DEX Screener has no public candle or trade API).                                                                                                                                                                                                                                              |
| Practice wallet  | Pick **Practice wallet** in the wallet menu to trade 1 ETH of paper funds at live quotes. Holdings are valued at live prices with profit and loss and a trade history. Nothing is signed or sent to Base and network fees aren't charged. Balances stay in this browser; **Reset practice funds** starts over.                                                                                                                                                                                                                                                  |
| Wallet           | MetaMask, Coinbase Wallet, Rabby or any EIP-1193 / EIP-6963 browser wallet. Switches the wallet to Base, reconnects on reload.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Portfolio        | ETH plus every PWE coin, watchlist token and token you traded here, valued in USD.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Solana           | **Base / Solana** switch in the top bar. Solana pairs (Raydium, Pump.fun, Meteora, Orca and others) come from GeckoTerminal and DEX Screener. Practice with 20 paper SOL, or connect Phantom, Solflare, Backpack or any Wallet Standard wallet; real swaps are built and sent by Jupiter's Swap API v2 after you sign in the wallet. Works without a key at a low rate; an optional free Jupiter key can be pasted in the trade panel (kept in the browser only).                                                                                               |
| Launch simulator | Open `?sim=1` or pick **Simulated launches** as the data source: two hours of generated Solana and Base launches (runners, pullbacks, fakeouts, rugs, duds) with their own practice wallets. Needs no market data. Selling a coin reveals what kind of launch it was.                                                                                                                                                                                                                                                                                           |
| Launch check     | For new launches: first push, roof (resistance) and floor (support), the patience zone, buyer injections, and a 0-100 scorecard for culture, fan base, trending value and credibility. Weak scores show **Wait – review together** and block practice signal buys until ticked as reviewed. A **Launch scan** tab lists the newest launches by first push.                                                                                                                                                                                                      |
| Chart types      | Candles, Heikin Ashi, and Renko (bricks built from every trade, 3% by default). **Quantum flashes** fire on a Renko reversal confirmed by Heikin Ashi: the node bursts, the screen edge glows, a sound plays and a pop-up says what happened.                                                                                                                                                                                                                                                                                                                   |
| Stops            | Practice buys get a stop-loss (default 15%) and a trailing stop (default 10%, starts once the coin is up by that much). The level is drawn on the chart and the position sells itself when hit. Practice wallets only.                                                                                                                                                                                                                                                                                                                                          |
| Sounds           | Different tones for buys, sells, profits, losses and signals, with emoji pop-ups. 🔊 in the top bar mutes them.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

### Safety by design

- Keys never leave the user's wallet. Every approval and swap is signed in the wallet.
- Sells approve **exactly** the amount being sold, never an unlimited allowance.
- Every swap has a minimum-received limit from the slippage setting and a 20-minute deadline.
- Token names and images from public APIs are escaped before display, and a Content Security Policy limits the page to the three services it uses.

## Live site

Published on GitHub Pages at https://quantumnurobot.github.io/rea/ from the `gh-pages` branch, which holds a copy of `index.html`, `css/`, `js/`, `assets/` and `vendor/` from this folder. To update it, copy those into the `gh-pages` branch and push.

## Run it

```bash
cd apps/pwe-terminal
node serve.mjs          # http://localhost:5173
```

Any static host works too (GitHub Pages, Netlify, Cloudflare Pages, S3): upload this folder as is. Wallet extensions only inject into `https://` pages or `localhost`.

## Configure

Everything lives in [`js/config.js`](js/config.js):

- **`PWE_COINS`**: fill in each coin's Base contract address after it is deployed. Until then the PWE coins tab lists it as "not live on Base yet".
- **`TRADING.buyPresetsEth` / `sellPresetsPct` / `defaultSlippageBps`**: quick-trade buttons and default slippage.
- **`TRADING.feeBps` + `feeReceiver`**: an optional platform fee on each swap, collected by the aggregator and paid to your address. Off by default. If you turn it on, show it to users (the trade panel already lists it) and get advice on whether charging it needs a licence where you operate.
- **`RISK`**: thresholds for the warnings.

## Data and services

| Service                                                                                         | Used for                                 | Key                                            |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------- |
| [GeckoTerminal API](https://www.geckoterminal.com/dex-api)                                      | Pairs, prices, candles, trades           | None (≈30 calls/min; the app spaces its calls) |
| [KyberSwap Aggregator API](https://docs.kyberswap.com/kyberswap-solutions/kyberswap-aggregator) | Swap routes and transactions             | None                                           |
| [DEX Screener API](https://docs.dexscreener.com/api/reference)                                  | Pairs, prices, token profiles and boosts | None (60 to 300 calls/min)                     |
| `https://mainnet.base.org`                                                                      | Balances before a wallet connects        | None                                           |
| [Jupiter Swap API v2](https://developers.jup.ag/docs/swap)                                      | Solana swaps and wallet balances         | Optional (keyless ≈30 calls/min)               |

For heavy traffic, move to paid plans or your own RPC and change the URLs in `config.js` and the CSP in `index.html`.

## Tests

```bash
npm test                 # unit tests: ABI encoding, unit maths, formatting, HTML escaping
npm run test:browser     # headless Chromium walk-through with faked APIs and wallet (needs Playwright)
```

The browser test loads the real page, checks the feed, the WETH-pair flip, HTML escaping of a hostile token name, the chart, trades, risk banner and watchlist, connects a fake wallet on the wrong chain (and switches it), gets a quote and buys, and checks the exact transaction sent to the wallet.

## Not included yet

- Limit orders, stops on real wallets and copy-trading (they need a server that watches prices and holds signed orders; stops here run only on practice positions while the page is open).
- FOMO's own trades: FOMO has no public API. Its coins still show up if they trade on Solana DEXes.
- X follower counts, Telegram/Discord member counts and influencer sentiment for the scorecard (no free public source).
- Holder distribution and contract-safety scans (needs a paid data source).

## Third-party code

`vendor/lightweight-charts.standalone.production.js` is TradingView Lightweight Charts™ 4.2.3, Apache License 2.0 (`vendor/lightweight-charts.LICENSE`). Its attribution logo is left on, as the library asks.
