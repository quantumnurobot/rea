# Case: StalkChain

Intake brief for the Pakwone REA feature-teardown team. Run `/feature-teardown`
and point it at this file; it answers the intake questions in step 0.

- **Slug:** `stalkchain` (working files go in `work/stalkchain/`, git-ignored)
- **Status:** spec written, first build in `apps/pwe-stalk/`
- **Checked:** 2026-12-06. Plans, prices and API terms change; re-check the
  links before a commercial release.

## Target

StalkChain is a hosted on-chain intelligence service for memecoin traders. It
follows KOL (influencer), whale, insider and smart-money wallets and shows
their trades as a live feed, ranks the tokens those wallets buy and sell, and
offers wallet finding, "cabal" (linked-wallet) finding and copy trading. It
also sells its data through a paid API (StalkAPI) and an MCP server.

| Part | Where | Terms | In scope |
| --- | --- | --- | --- |
| Public product pages and listings | <https://stalkchain.com>, tool directories | Public marketing | Yes: behaviour only |
| StalkAPI documentation | <https://stalkapi.gitbook.io/stalkapi/> | Public docs | Yes: interoperability |
| StalkAPI data (REST + WebSocket) | `https://data.stalkapi.com` | Paid subscription and its terms of service | Only with the user's own paid key, for interoperability |
| StalkChain Data (MCP + REST tools) | `https://data.stalkchain.com` (`/mcp`, `/api/v1`, `/llms.txt`) | Paid credits and its terms | Only with the user's own `sc_` key, for interoperability |
| StalkChain Claude plugin (tool names, inputs, credit costs) | <https://github.com/StalkC/stalkchain-plugin> | MIT | Yes |
| StalkChain web app code, private endpoints | stalkchain.com | Proprietary | **No** |

## Basis for analysis

- No StalkChain code is read, decompiled or recorded. The web app is closed
  source and the user holds no licence to study it, so this case is
  **behaviour + public API docs only**.
- The StalkAPI connector is written from the published docs, for
  interoperability with a service the user subscribes to. It needs the user's
  own key; nothing here gets around the paywall.
- If any step would need signed-in scraping, a private endpoint or bypassing a
  protection, stop that line and tell the user.

## Licence and brand boundaries for anything Pakwone ships

1. **Names:** "StalkChain" and "StalkAPI" are another company's marks. The
   Pakwone feature is called **PWE Stalk**. The StalkAPI connector may name
   the service it connects to, nothing more.
2. **Data terms:** data pulled with a StalkAPI key is governed by their terms
   of service. Check whether it may be shown to Pakwone's own customers or
   resold before it is used in a paid product.
3. **No copying of their UI, artwork, KOL labels or avatars** into Pakwone's
   own database. Labels in PWE Stalk come from the user's own watchlist.
4. **Paper trading only.** Copy trading in PWE Stalk opens paper positions.
   Nothing signs or sends a transaction.

This is a working summary, not legal advice.

## Build target: PWE Memecoin Auto Trading

PWE Stalk is the "Stalk" tab of PWE Memecoin Auto Trading, which runs on the
PWE Auto Trading engine.

- **Build folder:** `apps/pwe-stalk/` in this repository (the user chose to
  build PWE Memecoin code in REA).
- **Stack:** Python 3.10+, standard library only.
- **Design:** the "PWE Stalk" canvas (PWE Browser design system, dark theme).

Rules every spec for this case follows:

1. **Feeds the Pakwone logic, never replaces it.** A followed trade becomes an
   input (a paper copy, or a candidate for LT mode). PWE Stalk issues no
   buy/sell signal of its own.
2. **Paper trading first.**
3. **Usable by the desk agents:** each capability is a plain Python function
   and a JSON endpoint.
4. **Own data path:** PWE Stalk must work without StalkAPI, by reading the
   user's tracked wallets straight from a Solana RPC node.

## Sources

- <https://data.stalkchain.com/llms.txt> (StalkChain Data)
- <https://github.com/StalkC/stalkchain-plugin> (MIT; tool schemas in `evals/mocks/stalkchain/_tools.json`)
- <https://stalkapi.gitbook.io/stalkapi/getting-started/quickstart>
- <https://stalkapi.gitbook.io/stalkapi/websocket-streams/editor.md> (KOL feed)
- <https://stalkapi.gitbook.io/stalkapi/api-endpoints/websocket/kol-feed-history.md>
- <https://stalkapi.gitbook.io/stalkapi/api-endpoints/smart-money/top-tokens-most-bought.md>
