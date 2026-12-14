---
name: pwe-play-finder
description: Unravel a Base memecoin "play" (who funds the dev wallets, what else they launched, how fast it ran) and turn it into PWE AI Agents watch settings. Use when given a Base token or dev wallet to research for sniping.
---

# PWE Play Finder

Goal: decide whether a Base token's operator is worth arming in PWE AI Agents, and if
so produce the exact `.env` lines. Read-only research: never ask for or handle keys.

## Steps

1. Run `node src/cli.mjs research <address>` from `apps/pwe-ai-agents`. It prints the dev
   wallet, the first funder (the likely operator) and writes `data/play-<addr>-<date>.csv`
   with one row per token the operator's wallets created.
2. If StalkChain tools are available, enrich the top tokens:
   `stalkchain_evm_token_check` (safety), `stalkchain_evm_early_buyers` (who bought in
   the first block; repeated tax-free wallets are the team).
3. Read the CSV and judge the play on:
   - **Repeatable trigger**: same funder, similar ETH amounts, fresh dev wallets.
   - **Hit rate**: share of tokens with `peak5m` above +100%.
   - **Speed**: `peak1m` and `peak5m` versus `peak60m`; snipers need fast moves.
   - **Team wallets**: insiders buying in the launch block at no tax; your real entry is
     the first ordinary buyer, not the launch price.
   - **Decoys**: many same-name coins from one wallet before the real one.
   - **Exit liquidity risk**: coins that dump below the start within minutes.
4. Report: a short verdict (arm / watch / skip), the evidence table, suggested exits
   tuned to the peaks (take profit below the typical 5-minute peak, stop loss), and the
   `WATCH_OPERATORS=` line the command printed (widen the range only with a reason).

## Rules

- Never suggest sniping a PWE coin; those addresses belong in `EXCLUDE_TOKENS`.
- Say plainly when data is missing (explorer rate limits, GeckoTerminal has no pool yet).
- Not financial advice; most plays fail.
