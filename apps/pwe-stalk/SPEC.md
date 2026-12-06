# PWE Stalk — clean-room specification

The "Stalk" tab of PWE Memecoin Auto Trading. Written from public behaviour
descriptions and the published StalkAPI docs only (see
`cases/stalkchain.md`). It contains no third-party code.

## Purpose

Show, as they happen, the trades made by wallets the user cares about (KOLs,
whales, insiders, smart money), rank the tokens those wallets are piling into
or out of, profile any wallet, and let the user copy a wallet's trades into
the **paper** bot or send a token to LT mode.

## Concepts

- **Tracked wallet:** a Solana address the user follows, with a label and a
  category: `kol`, `whale`, `insider` or `smart`. Stored locally as JSON.
- **Trade:** one swap by one wallet: time (ms), wallet, label, category, side
  (`buy` = SOL/stable → token, `sell` = token → SOL/stable), token symbol and
  mint, size in SOL, USD value when known, market cap at trade when known,
  signature, source (`sample`, `solana-rpc`, `stalkapi`).
- **Whale rule:** a trade of at least `whale_min_sol` (default 100 SOL) by a
  wallet with no category is shown as `whale`.

## Data sources (providers)

All providers return normalised trades; the rest of the app never sees a
source's raw shape.

1. **Sample** — a fixed, clearly labelled demo set. Default, no network.
2. **Solana RPC** (Pakwone's own path) — for each tracked wallet, list recent
   signatures (`getSignaturesForAddress`), read each new transaction
   (`getTransaction`, `jsonParsed`), and turn the wallet's SOL change and token
   balance changes into a trade. Ignores transactions with no token change.
   RPC URL from `SOLANA_RPC_URL` (default the public mainnet endpoint).
3. **StalkAPI** (interop, optional) — `GET /api/v1/kol-feed/history` with the
   user's `STALKAPI_KEY` in `X-API-Key`. The side is the item's `type`; the
   token is `token_out` for a buy and `token_in` for a sell; size in SOL is
   the SOL leg's amount. `wallet`/`signature` of `"private"` stay private and
   are never copy-traded. Smart-money rankings from
   `GET /api/v1/smart-money/top-tokens/{24h|3d|7d}`.
4. **StalkChain Data** (interop, optional) — base
   `https://data.stalkchain.com/api/v1`, header
   `Authorization: Bearer <STALKCHAIN_API_KEY>`; `POST /tools/{name}` runs a
   tool. Feed: `stalkchain_fomo_alerts` `{limit: 100, chain: "solana",
   since}` every 60 s; keep `alertType` buy/sell, dedupe on `eventId`, the
   trader handle stands in for the wallet, size = `tradeUsd` (never
   `usdValue`, which is a position mark or realised PnL). Trending:
   `stalkchain_fomo_token_board` `{board}`. Wallet PnL:
   `stalkchain_wallet_pnl` `{wallet, includeHoldings: false}`. Names, inputs
   and credit costs from StalkChain's MIT-licensed plugin.

All providers return normalised trades; the rest of the app never sees a
source's raw shape.

1. **Sample** — a fixed, clearly labelled demo set. Default, no network.
2. **Solana RPC** (Pakwone's own path) — for each tracked wallet, list recent
   signatures (`getSignaturesForAddress`), read each new transaction
   (`getTransaction`, `jsonParsed`), and turn the wallet's SOL change and token
   balance changes into a trade. Ignores transactions with no token change.
   RPC URL from `SOLANA_RPC_URL` (default the public mainnet endpoint).
3. **StalkAPI** (interop, optional) — `GET /api/v1/kol-feed/history` with the
   user's `STALKAPI_KEY` in `X-API-Key`. The side is the item's `type`; the
   token is `token_out` for a buy and `token_in` for a sell; size in SOL is
   the SOL leg's amount. `wallet`/`signature` of `"private"` stay private and
   are never copy-traded. Smart-money rankings from
   `GET /api/v1/smart-money/top-tokens/{24h|3d|7d}`.
4. **StalkChain Data** (interop, optional) — base
   `https://data.stalkchain.com/api/v1`, header
   `Authorization: Bearer <STALKCHAIN_API_KEY>`. `GET /tools` gives each
   tool's JSON-schema input; `POST /tools/{name}` runs it. The feed calls
   `stalkchain_wallet_trades` per tracked wallet, passing the wallet in the
   input property the schema names. Output fields are unpublished: rows are
   found in any wrapper and mapped from common field spellings; rows without
   a buy/sell side or a token mint are dropped. Profiles may add
   `stalkchain_wallet_pnl`; smart money uses `stalkchain_fomo_token_board`.

Keys come only from environment variables and are never written to disk or
returned by the API.

## Behaviour

- **Feed:** newest first; trades with only a USD size skip the SOL size filter;, de-duplicated by signature (or by wallet + time +
  token when private). Filters: category, minimum size in SOL, side, wallet,
  token. Default limit 100, max 500.
- **Most bought (window, default 1 h):** per token, the number of distinct
  wallets that bought, and net SOL flow (buys − sells). Ranked by distinct
  buyers, then net flow.
- **Wallet profile:** trade count, tokens traded, realised PnL in SOL over the
  last 30 days (per token: SOL received from sells − SOL spent on buys, for
  tokens with at least one sell), win rate = tokens with positive realised PnL
  ÷ tokens with a sell. Shows "—" when there is no closed token. Linked
  wallets = other tracked wallets that bought the same token within 120 s of
  this wallet at least twice (a simple co-buying signal, not proof).
- **Paper copy trading:** a rule follows one wallet with a fixed SOL size per
  trade (default 1 SOL, max 50). On the wallet's buy, open or add to a paper
  position at the trade's implied price; on its sell, close the paper
  position. Rules can be paused or removed. Positions list entry price,
  quantity and cost; nothing is ever signed or sent on-chain.
- **Send to LT:** append a token (mint, symbol, reason, time) to the LT
  candidate list for the LT selection mode to read.
- **Live updates:** a background poller pulls the provider on an interval
  (default 5 s for RPC/StalkAPI) and pushes new trades to connected browsers
  as server-sent events.

## Interfaces

Python (for the desk agents): `StalkEngine.feed()`, `.most_bought()`,
`.wallet_profile()`, `.add_wallet()`, `.remove_wallet()`, `.follow()`,
`.unfollow()`, `.paper_positions()`, `.send_to_lt()`, `.ingest()`.

HTTP (JSON): `GET /api/feed`, `GET /api/hot`, `GET /api/wallets`,
`POST /api/wallets`, `DELETE /api/wallets/{address}`,
`GET /api/wallets/{address}`, `GET /api/copy`, `POST /api/copy`,
`DELETE /api/copy/{wallet}`, `GET /api/lt`, `POST /api/lt`,
`GET /api/status`, `GET /api/stream` (SSE). Errors are
`{"error": "<message>"}` with a 4xx status.

## Acceptance criteria

1. With the sample provider, `/api/feed` returns trades newest first, each
   with the normalised fields, and `source: "sample"`.
2. Category, minimum-size, side, wallet and token filters each narrow the
   feed correctly; an unknown category is a 400.
3. Ingesting the same trade twice keeps one copy.
4. `most_bought` counts distinct buyers and net SOL flow inside the window and
   ignores older trades.
5. Wallet profile computes realised PnL and win rate as defined, and "—"
   (null) when no token is closed.
6. Adding a wallet with an invalid Solana address is rejected; valid wallets
   persist across restarts.
7. A follow rule opens a paper position on the followed wallet's buy and
   closes it on its sell; private wallets cannot be followed.
8a. The StalkChain Data provider sends the key as a Bearer header, calls
    `stalkchain_fomo_alerts` with `since` after the first poll, maps buy and
    sell alerts using `tradeUsd`, drops other alert types, and raises on an
    error envelope.
8. The StalkAPI provider maps a documented `kol-feed/history` item to a trade
   (buy and sell cases), and never exposes the key.
9. The Solana RPC provider turns a parsed transaction with a SOL decrease and
   a token increase into a buy, and the reverse into a sell; a transaction
   with no token change yields nothing.
10. `/api/stream` delivers newly ingested trades to a connected client.
11. The web page shows the feed, filters, wallet panel, most-bought list and
    add-wallet form, and states "Paper trades only" next to copy actions.

## Open questions

- Which StalkAPI plan the user holds, and whether its terms allow showing the
  data to Pakwone customers.
- Market cap at trade time needs a price + supply source (not in v1 for RPC).
- Cabal finding beyond the simple co-buying signal.
- Other chains (Base, BSC, Ethereum) after Solana.
