# Case: J7 Tracker

Intake brief for the Pakwone REA feature-teardown team. Run `/feature-teardown`
and point it at this file; it answers the intake questions in step 0.

- **Slug:** `j7tracker` (working files go in `work/j7tracker/`, git-ignored)
- **Status:** intake ready, no analysis run yet
- **Checked:** 2026-12-13. Terms change; re-check the links before a build.
- **Plan:** "PWE3D Tracker: J7-style buildout and integration plan" (Claude Doc in the project)

## Target

J7 Tracker (j7tracker.io) is a desktop web app for memecoin traders. It shows
posts from X, Telegram, Truth Social, YouTube and other sites in one feed, sends
fast alerts (web app and a browser extension), and offers deploy, snipe, buy,
sell and multi-wallet "bundle" actions through its web UI and an HTTP API.

| Part                                    | Where                                          | In scope                    |
| --------------------------------------- | ---------------------------------------------- | --------------------------- |
| Public docs                             | <https://docs.j7tracker.io>                    | Yes, read only              |
| Web app feed, alerts, coin view         | <https://j7tracker.io>, the user's own account | Yes, observe behaviour only |
| Browser extension                       | Firefox add-ons listing                        | Later, observe only         |
| Deploy, snipe, bundle actions           | Web app and API                                | **No.** Do not run them     |
| Server-side code, private API internals | j7tracker.io servers                           | **No**                      |

Third-party summary used at intake: <https://xanguard.tech/blog/j7tracker-alternative/>
(a competitor's review; treat its claims as unverified).

## Basis for analysis

- Interoperability and feature study of a website through the user's own
  logged-in session and the public docs.
- Read J7's terms of service before the runtime step. If they forbid this kind
  of study, stop and build from the public docs and the review only.
- Nothing here bypasses a login, paywall, rate limit or protection.

## What to look at

1. Feed: which sources, how posts look, how coin addresses and tickers in a post
   are detected and linked.
2. Alerts: rules a user can set (accounts, keywords), sounds, pop-ups, timing.
3. Coin view: what data sits next to an alert (price, liquidity, safety flags).
4. Account and watch-list management.

## Honest-feature rules for the build

- Keep: feed, watch lists, alerts, coin spotting, one-click manual trade.
- Change: sniping becomes alert plus manual buy; deploy is only the user's own
  coin through PWE3D Launch Tools.
- Drop: multi-wallet bundles, server-held wallet keys, fake volume, automated
  posting or engagement on X or anywhere else.
- X access only through the official X API (pay per use), never by scraping.

## Clean-room rule for this case

The spec-writer writes `work/j7tracker/04-spec.md` from observed behaviour and
the public docs, in Pakwone's own words. No J7 code, name, logo or look. The
feature-builder sees the spec only.

## Build target: PWE3D Exchange

Everything built from this case goes into the **PWE3D Exchange** site (Vite
static site plus a Cloudflare Worker), as a new `tracker.html` page and a new
Worker job, starting at v0.4. It does **not** go into this rea repository.

- **Build folder:** the user's PWE3D Exchange folder (latest zip in the project
  files, `pwe3d-exchange/`).
- **Paper-trading link:** a small reader `pakwone/alerts_feed.py` in PWE Auto
  Trading (`C:\pakwone`, GitHub quantumnurobot/PWE) turns the alert log into a
  filter for the GR/RG paper trader.
