# PWE AI Agents

A team of small agents that spot new token launches on **Base**, check them for traps,
and buy and sell inside hard limits. It starts in **dry-run** (paper trades): nothing is
signed until you switch two settings yourself.

Read [STRATEGY.md](STRATEGY.md) first: it explains how to anticipate a launch (the
funding-trail method from the video, adapted to Base) and the rules the agents follow.

| Agent           | What it does                                                          |
| --------------- | --------------------------------------------------------------------- |
| Launch Scout    | Sees every new ETH pool on Uniswap V2/V3/V4 and Aerodrome             |
| Funding Tracker | Arms the next dev wallet an operator funds, and the token it creates  |
| Safety Guard    | Honeypot simulation, contract flags, tax and liquidity limits         |
| Trade Executor  | Buys and sells; holds every cap; dry-run by default                   |
| Exit Manager    | Take profit, stop loss, trailing drawdown, time limit                 |
| Herald          | Console and optional Telegram alerts (your own bot)                   |
| Play Finder     | Research: unravels a token or dev wallet into a CSV of the whole play |

## Get started (Windows)

1. Install Node.js LTS (22 or newer) from <https://nodejs.org/>.
2. Open this folder (`apps\pwe-ai-agents`) and double-click `start-windows.cmd`. It
   installs the one dependency, creates `.env` from `.env.example` and starts the team
   in dry-run.
3. To see the team work without any network or wallet: `node src/cli.mjs demo`.

macOS / Linux: `npm install`, `cp .env.example .env`, then `node src/cli.mjs run`.

## Set it up properly

1. **Get a private Base RPC** (free tier is fine): Alchemy, QuickNode or Chainstack.
   Put the HTTPS URL in `RPC_URL` and the WebSocket URL in `RPC_WSS`. The public RPC
   rate-limits event filters and cannot trace transactions, which the Funding Tracker
   needs for operators that pay through a contract.
2. **Find a play**: `node src/cli.mjs research <token>` and read the CSV in `data/`.
3. **Arm it** in `.env` with `WATCH_OPERATORS`, `WATCH_DEPLOYERS` or `WATCH_TOKENS`.
4. **Run in dry-run** for a while: `node src/cli.mjs run`, then `node src/cli.mjs status`.
5. **Only then, go live small**:
   - `node src/cli.mjs new-wallet` creates a fresh hot wallet and saves its key in `.env`.
   - Send it a small amount of ETH on Base. Check with `node src/cli.mjs wallet`.
   - Set `DRY_RUN=false` and `I_UNDERSTAND_THE_RISK=yes` in `.env`.
6. **Or trade through GMGN instead** (`EXECUTOR=gmgn`), see below.
7. **Telegram alerts** (optional): make a bot with @BotFather, put its token in
   `TELEGRAM_BOT_TOKEN` and your chat id in `TELEGRAM_CHAT_ID`.

## Trading through GMGN (optional)

With `EXECUTOR=gmgn` the Trade Executor sends trades to GMGN's trading API instead of
signing them itself, and attaches GMGN's own take-profit, stop-loss and trailing orders
to every live buy (built from `TAKE_PROFIT_PCT`, `STOP_LOSS_PCT`, `DRAWDOWN_ARM_PCT` and
`DRAWDOWN_PCT`). GMGN then sells for you even if this app is closed. The app still
applies `MAX_HOLD_SEC` and notices when a GMGN order has sold the position.

1. Make a free GMGN account at gmgn.ai and fund its Base wallet with a small amount.
2. In this folder, in your own terminal: `npx gmgn-cli config`. It creates a local
   signing key and prints a gmgn.ai link; open it and create your API key there.
3. Still in your own terminal: `npx gmgn-cli config --apply` and paste the API key
   (input is hidden). It is saved in `~/.config/gmgn/.env`, outside this project.
   Never paste it in a chat, a bot or a website form other than gmgn.ai.
4. In `.env`: `EXECUTOR=gmgn` and `GMGN_WALLET=<your GMGN Base wallet address>`.
5. `node src/cli.mjs gmgn-check` confirms the keys are found and the wallet matches.
6. Run in practice mode first (`DRY_RUN=true`): buys are quoted by GMGN and the GMGN
   exit orders it would set are shown, but nothing is sent. Live needs `DRY_RUN=false`
   and `I_UNDERSTAND_THE_RISK=yes`, like the direct executor.

Keep the Safety Guard on: GMGN's own pre-trade check only looks at honeypot and rug
flags. GMGN only works over IPv4 (if it answers 401/403 with a correct key, turn off
IPv6). The GMGN wallet's key is managed by GMGN, not this app; keep only what you can
lose there, as with any trading bot.

## Commands

```
node src/cli.mjs run                  start the whole team
node src/cli.mjs check <token>        safety check one token, no trading
node src/cli.mjs research <address>   Play Finder: token or dev wallet -> CSV + WATCH_OPERATORS line
node src/cli.mjs new-wallet           make a fresh hot wallet (key saved only in .env)
node src/cli.mjs wallet               hot wallet address and ETH balance
node src/cli.mjs status               positions and today's result
node src/cli.mjs sell <token|all>     sell now (respects DRY_RUN)
node src/cli.mjs demo                 offline demo with made-up launches
node src/cli.mjs gmgn-check           check the GMGN set-up
npm test                              run the tests
```

## Safety built in

- Dry-run unless `DRY_RUN=false` **and** `I_UNDERSTAND_THE_RISK=yes` **and** a key is set.
- One buy per token, ever. `BUY_ETH` per trade, `MAX_TOTAL_ETH` at risk, `MAX_OPEN_POSITIONS`.
- `DAILY_LOSS_LIMIT_ETH` stops new buys for the day. `KEEP_FOR_GAS_ETH` is never spent.
- Slippage above 50% is refused. Unknown safety results block a buy unless you allow them.
- `EXCLUDE_TOKENS`: put the PWE coins here. The agents are not for sniping our own launches.
- The key never leaves `.env` on your computer (GMGN keys stay in `~/.config/gmgn/.env`). `.env` and `data/` are git-ignored.

## Files

- `src/agents/` one file per agent; `src/lib/` shared pieces (rules are pure functions)
- `data/` state, daily journals and research CSVs (created on first run, git-ignored)
- `skills/pwe-play-finder/SKILL.md` a Claude skill for reading a play from the CSV
- `test/` `node --test` suite with recorded honeypot.is / GoPlus replies
