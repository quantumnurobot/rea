# PWE AI Agents: how to anticipate a Base launch

This is the playbook behind the agents. It adapts the method from the video Eugenius
shared ("I Trained Claude AI to Find Any Memecoin Play (Then It Sniped for Me)", CryptMe)
from Robinhood Chain to Base, and replaces the third-party custodial bots in that video
with code you run yourself.

> Not financial advice. Most new tokens go to zero, many are built to trap snipers, and
> the fastest bots on Base spend thousands of dollars in priority fees to be first. Only
> trade money you can lose completely.

## 1. What the video actually does

The video is about **Robinhood Chain**, not Base, and it uses paid or referral tools:
TradeWiz (a custodial sniping bot), Paca Tracker (a Telegram bot), GMGN and Axiom. The
method underneath is sound and chain-independent:

1. **Find a "play"**: one operator who launches many coins in a repeatable way.
2. **Unravel it**: trace who funds each dev wallet, find the dev's other coins, and
   measure how fast each coin ran from the first real (taxed) buyer's entry.
3. **Find the trigger you can see early**: in the video's best example, one "sprayer"
   wallet sends a known amount of ETH (0.057 to 0.174) to a fresh wallet, and that
   fresh wallet launches the next coin. The dev wallet itself is a dead end (it never
   buys), but the funding transfer is visible before the launch.
4. **Arm and snipe**: watch the sprayer; when it funds a fresh wallet inside the range,
   arm a snipe on that wallet's next token, buy once, and exit by rules.
5. **Exit fast**: take profit around +150%, a trailing "drawdown" that arms at +100% and
   sells on a 25% pullback, a 40% stop loss, and one buy per play.

**Warnings from the video itself:** TradeWiz was hacked and every user's private key was
stolen; users were drained (they were later refunded). That is the risk of handing your
keys to a bot. PWE AI Agents keeps the key on your own computer, in a file only you can read.

## 2. What is different on Base

| Topic          | Robinhood Chain (video)                                                       | Base                                                                                                                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Launchpad      | Pons V2 with a built-in snipe tax (about 6 to 7% at 1 s, 3% at 2 s, 0 by 5 s) | Many: plain Uniswap V2/V3 pools, Uniswap V4 pools (Clanker, Zora and similar launchpads use V4 with their own fee hooks), Aerodrome                                                                                              |
| Block time     | —                                                                             | **200 ms blocks** (we measured 100 blocks in 20 s on 2026-12-09)                                                                                                                                                                 |
| Mempool        | —                                                                             | **No public mempool**. You cannot see a launch transaction before it is in a block. Base streams sub-blocks ("Flashblocks"), so the fastest bots react inside the same 2-second window. Transactions are ordered by priority fee |
| Watching tools | Paca Tracker, GMGN                                                            | Your own RPC (WebSocket), this repo's agents, StalkChain (already connected to this project: `stalkchain_evm_token_check`, `stalkchain_evm_early_buyers`)                                                                        |
| Explorer API   | RH scan                                                                       | Etherscan's Base API is paid-only now; Blockscout is the free option                                                                                                                                                             |

What that means in practice:

- **You will not win a pure speed race** against professional bots on Base (in Nov 2025
  one sniper paid about $44,000 in priority fees to be first on a single launch). The
  edge has to come from **knowing which launch to be in before it happens**, which is
  exactly what the video's funding-trail method gives you.
- **Launchpad fees replace the snipe tax.** Clanker/Zora-style V4 pools often start with
  a high dynamic fee that decays over seconds or minutes. Treat that like Pons' snipe tax:
  the Safety Guard's buy-tax check sees it, and you decide whether paying it is worth it.

## 3. The PWE AI Agents team

| Agent               | Job                                                                                                                                                                                                 | Video equivalent                          |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| **Launch Scout**    | Listens to the Uniswap V2, V3, V4 and Aerodrome factories and reports every new ETH pool within the block it appears                                                                                | GMGN "new pairs"                          |
| **Funding Tracker** | Watches operator wallets; when one funds a fresh wallet inside your ETH range, arms that wallet; then arms any token the wallet creates. Also predicts the next contract address of known deployers | Paca Tracker "contract mode"              |
| **Safety Guard**    | Honeypot simulation (honeypot.is), contract flags (GoPlus), buy/sell tax limits, pool liquidity on-chain                                                                                            | TradeWiz anti-rug check                   |
| **Trade Executor**  | Buys directly through the Uniswap V2/V3 routers for brand-new pools, otherwise via KyberSwap; holds every cap; dry-run by default                                                                   | TradeWiz task                             |
| **Exit Manager**    | Take profit, stop loss, drawdown (trailing), time limit                                                                                                                                             | TradeWiz TP / SL / drawdown / timeout     |
| **Herald**          | Console and your own Telegram bot                                                                                                                                                                   | Telegram alerts                           |
| **Play Finder**     | Research: token → dev → funder → sibling wallets → their tokens and how far each ran, saved as CSV, ending with a ready `WATCH_OPERATORS` line                                                      | The "Play Unravelling Blueprint" + Claude |

## 4. Step-by-step: anticipating a launch

### Step A. Find a play (research, no money)

1. Spot a coin on Base that ran hard in its first minutes (GeckoTerminal "new pools",
   DexScreener, StalkChain, X/Farcaster).
2. Run `node src/cli.mjs research <token address>`. The Play Finder finds the dev wallet,
   who funded it, every other wallet that funder paid, and what those wallets launched.
   It writes `data/play-....csv` with 1/5/15/60-minute peaks per coin.
3. Ask Claude to read the CSV with the `pwe-play-finder` skill in `skills/`. Look for:
   - **Repeatable funding**: the same operator, similar ETH amounts, fresh wallets.
   - **Hit rate**: most of the operator's coins run, not one lucky coin among dozens.
   - **Speed**: big moves inside the first few minutes are what a sniper can catch.
   - **Red flags**: the operator's own wallets buying in the first block at no tax
     (you can never beat those), coins that dump below launch within minutes, or a dev
     who makes many "fake" same-name coins before the real one (the video's second play).

### Step B. Arm the agents (still dry-run)

Put what you learned in `.env`:

```
WATCH_OPERATORS=0xOperator:0.03-0.26:fresh:sprayer
WATCH_DEPLOYERS=0xDeployerThatDeploysDirectly
WATCH_TOKENS=0xTokenAddressAnnouncedEarly
```

Then `node src/cli.mjs run`. When the operator funds a fresh wallet, you will see
`armed dev wallet`; when that wallet creates a token, `armed token`; when the pool
appears, the Guard checks it and the Trader buys (on paper).

### Step C. Measure before you risk anything

Leave it in dry-run for days. `node src/cli.mjs status` shows each paper trade. Paper
prices come from real quotes, but real fills will be worse (other bots are in the same
block), so treat paper profit as an upper bound. Only consider live mode if paper results
are clearly positive across many trades, not one or two.

### Step D. Go live small

1. `node src/cli.mjs new-wallet` creates a fresh hot wallet and keeps its key in `.env`.
2. Send it a small amount of ETH on Base (for example 0.02 ETH).
3. In `.env`: `DRY_RUN=false` and `I_UNDERSTAND_THE_RISK=yes`.
4. Keep `BUY_ETH`, `MAX_TOTAL_ETH` and `DAILY_LOSS_LIMIT_ETH` small. The Trader refuses
   any buy that would break them.

## 5. Default exit settings and why

Adapted from the video's settings for a play whose coins hit +100% inside 30 seconds:

| Setting                             | Default  | Reason                                                                  |
| ----------------------------------- | -------- | ----------------------------------------------------------------------- |
| `TAKE_PROFIT_PCT`                   | 150      | Most of a good play's coins reach +100 to +125% fast; one exit at +150% |
| `DRAWDOWN_ARM_PCT` / `DRAWDOWN_PCT` | 100 / 25 | Once +100%, never give back more than 25% from the peak                 |
| `STOP_LOSS_PCT`                     | 40       | Entries are above the launch price; -40% means the play failed          |
| `MAX_HOLD_SEC`                      | 600      | A snipe that has not moved in 10 minutes is not a snipe                 |
| One buy per token                   | always   | "First buy only" + "token cap" from the video                           |

Tune them per play from the CSV peaks: if a play's coins peak at +60% in the first
minute, a +150% take profit will never fire.

## 6. Hard rules this project keeps

- **Keys stay local.** Only in `.env` on your computer, never in a bot, website, chat or
  repository. Use a separate hot wallet with small funds.
- **No sniping or front-running our own PWE coins.** Put PWE coin addresses in
  `EXCLUDE_TOKENS`. Buying your own launch ahead of your community to sell into them is
  market manipulation and would destroy trust in every PWE coin.
- **Dry-run first, always.** Live mode needs two separate switches plus a key.
- **Respect the caps.** If the daily loss limit trips, the agents stop buying for the
  day; do not raise the limit to chase losses.
- **Know who you are following.** An operator whose coins "always run" may be running a
  scheme where early snipers are the exit liquidity for the team. If the pattern looks
  like insiders dumping on buyers, walk away.

## Sources

- Video: https://youtu.be/puO5ctvP4l8 (description, chapters and transcript reviewed 2026-12-09)
- Base transaction ordering (no public mempool, priority-fee ordering): https://docs.base.org/base-chain/network-information/transaction-ordering
- Flashblocks sniping example (JESSE launch, Nov 2025): https://finance.yahoo.com/news/flashblocks-let-bots-front-run-111149882.html
- Uniswap V3 / V4 Base deployments: https://developers.uniswap.org/docs/protocols/v3/deployments/v3-base-deployments, https://developers.uniswap.org/docs/protocols/v4/deployments
- Etherscan free API no longer covers Base: https://kb.etherscan.com/whats-changing-in-the-free-api-tier-coverage-and-why
