# PWE Memecoin Auto Trading — spec (04-spec)

Pak Won E (PWE) memecoin trading terminal, modelled on the public feature set of
Axiom-style terminals (see `cases/axiom.md`) and driven by the PWE Auto Trading engine.
Clean-room: written from the behaviour list only.

**Paper trading only.** No wallet keys, no signing, no real orders. There is no code
path that sends a transaction.

## Modules

| Module         | Role                                                                                                                           | PWE Auto Trading origin |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| Pulse          | Three live columns: NEW PAIRS, FINAL STRETCH, MIGRATED                                                                         | Meme Terminal           |
| Meme Scout     | Rug-risk score 0–100 and flags per token; grade LOW / MED / HIGH / EXTREME                                                     | Meme Scout agent        |
| Paper broker   | SOL wallet, market buys/sells with fee, priority fee and slippage limit; limit orders (entry, TP, SL); migration sniper orders | Paper desk              |
| Trade ERP      | Each open trade's path vs the learned average winner and loser curves; Early Cut, ERP Stop, Peak Exit, Trail, Hard Stop        | Trade ERP               |
| JEV            | Picks and arms strategies; Optimizer re-scores every N closes, arms proven ones, blocks losers; risk caps and daily loss halt  | JEV / Optimizer         |
| Wallet Tracker | Followed "smart" wallets and their recent buys                                                                                 | —                       |
| Eugenius       | Feed that announces each event once                                                                                            | Eugenius                |

## Strategies (JEV library)

- **Migration Sniper** — buy within 15 s of migration if grade ≤ MED.
- **Final Stretch Momentum** — curve 70–97 %, buy/sell ratio ≥ 1.4, price up over 30 s.
- **Smart Wallet Follow** — ≥ 2 tracked wallets bought in the last 60 s.
- **Volume Surge** — price +12 % over 30 s with 5-min volume ≥ $15k and liquidity ≥ $12k.

## Default risk limits

Paper balance 10 SOL · auto trade size 0.25 SOL · max 5 open positions · one position
per token · daily loss halt −2 SOL · auto-trading only on grade ≤ MED.

## Feeds

- `sim` (default): seeded simulator of launches, curve fills, migrations, rugs.
- `live`: DexScreener public read-only API (latest Solana token profiles + pairs).
  Holder stats unavailable there, so they show as unknown and add risk.

## Surfaces

- `pwe-meme terminal` — keyboard terminal UI.
- `pwe-meme web` — browser terminal (same state, click to trade).
- `pwe-meme sim` — headless run with a report (for investors and QA).

## Acceptance criteria

1. Pulse shows the three columns, each sorted newest first, with age, mcap, liquidity,
   5-min volume, buys/sells and risk grade.
2. Quick buy debits SOL incl. fee; sell credits SOL minus fee; PnL matches the fills.
3. A buy whose price impact exceeds the slippage preset is rejected.
4. Limit order with TP and SL fires on the right side; a migration-sniper order fires
   on migration.
5. ERP exits fire by their rules; a rug triggers the hard stop.
6. JEV only auto-buys grade ≤ MED tokens, respects caps, halts at the daily loss limit,
   and the Optimizer blocks a strategy with negative expectancy after ≥ 10 closes.
7. Eugenius announces each new token / migration once.
8. Same seed ⇒ same headless report.
9. Live feed maps DexScreener pairs into tokens (tested with a fixture).
10. No code path signs or sends a transaction.
