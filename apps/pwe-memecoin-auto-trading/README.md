# PWE Memecoin Auto Trading

**Pak Won E** memecoin trading terminal, built with Pakwone REA. It is modelled on the
public feature set of Axiom-style terminals (Pulse, quick buy, limit orders, migration
sniper, wallet tracker, rug-risk columns) and runs on the PWE Auto Trading engine:
JEV, the Optimizer, Trade ERP, Meme Scout and Eugenius.

> **Paper trading only.** There are no wallet keys, no signing and no real orders
> anywhere in this app. The default market is a simulator; `--live` reads public
> DexScreener prices but still trades on paper. Simulated results are not evidence
> of live results, and nothing here is financial advice.

## Run it

Needs Node.js 20 or newer. No `npm install` needed: the app has no dependencies.

```bash
cd apps/pwe-memecoin-auto-trading
node src/cli.mjs terminal          # keyboard terminal on the simulator
node src/cli.mjs terminal --live   # same, with live Solana prices from DexScreener
node src/cli.mjs web               # browser terminal at http://127.0.0.1:8787
node src/cli.mjs sim --minutes 60  # headless run with a report
npm test                           # acceptance tests
```

`npm link` inside this folder installs the `pwe-meme` command.

`node scripts/build-standalone.mjs` writes `dist/pwe-memecoin-auto-trading.html`: the
browser terminal with the engine built in (simulator only), which opens without a server.

### Terminal keys

| Key         | Action                                                        |
| ----------- | ------------------------------------------------------------- |
| ← → / Tab   | Move between NEW PAIRS, FINAL STRETCH, MIGRATED and POSITIONS |
| ↑ ↓         | Select a row                                                  |
| `b`         | Quick buy the selected token with the active preset           |
| `s` / `h`   | Sell all / sell half                                          |
| `l`         | Limit buy 10% lower, with TP +50% and SL −20%                 |
| `m`         | Migration sniper (buy on migration, or sell if you hold it)   |
| `1` `2` `3` | Presets P1 0.1 SOL · P2 0.25 SOL · P3 0.5 SOL                 |
| `a`         | Auto-trading on/off (JEV)                                     |
| `o`         | Run the Optimizer now                                         |
| `p`         | Pause · `+` / `-` speed (sim) · `q` quit                      |

## Views (tabs)

| Tab                 | What it holds                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| **Terminal**        | Pulse columns, execution chart, positions, JEV, Eugenius, recent closes                                  |
| **Live Chart**      | One coin, full height, updating every second, with Buy P1–P3, Sell, Sell ½, Snipe and "Chart PAKWONE #1" |
| **PAKWONE Code**    | Market doors, narratives, the best-memecoin ranking and the predictive timeline                          |
| **Trade ERP**       | Win signature, rule switches, live race, strategy signatures, firing timeline                            |
| **Strategy Folder** | Every PWE Auto Trading strategy and what it does here                                                    |
| **Paper Accounts**  | Create and switch paper accounts; the journal of every paper action, as CSV                              |

**Freeze a Pulse column to read it:** each column (New Pairs, Final Stretch, Migrated) has
❄ 10s, 20s and 30s buttons. While frozen, the column holds still with a countdown, then goes
live again by itself. Unfreeze ends it early. Buy, Snipe and Chart keep trading at live
prices while frozen.

Search (top of the page) finds any coin by name, symbol or address and opens it on the
chart, traded or not. In live mode it also asks DexScreener.

## Chart tools and indicators

- **✎ Edit chart** (button in the drawing toolbar) opens the chart editor:
  - Chart type (Candles, OHLC bars, Line, Area); up, down and background colours (the 7
    momentum shades follow your colours); candle width; font size.
  - Switches for grid, volume, log price scale, trade markers and marker labels;
    "Reset chart style".
  - **Edit drawings:** with the Cursor tool, click a drawing to select it, then change
    its colour, line width or text, or drag it to move it. Delete removes it; Escape or
    Done deselects.
  - Settings and drawings are remembered in this browser.
- **⚡ Quick trade** box on the chart: Buy 0.1 / 0.25 / 0.5 SOL, Sell all, Sell ½, with
  the position's PnL. Collapse it with ▾.
- **Scalable axes:**
  - Mouse wheel over the chart zooms time; Shift+wheel, or the wheel over the price axis,
    zooms price.
  - Drag the price axis up or down to scale price, and the time axis left or right to
    scale time.
  - With the Cursor tool, drag the chart to pan.
  - **Double-click the chart (or press Auto-fit) to fit it back automatically.**

- **Drawing tools:** trend line, ray, horizontal, vertical, rectangle, Fibonacci
  retracement, measure, long position (2R target), text and eraser. Drawings are kept per
  coin in time and price, so they stay put across timeframes, and are remembered in the
  browser.
- **Indicators, each with an on/off switch, plus "Hide all indicators":**
  - Momentum shades: 7 greens and 7 reds from a Heikin Ashi streak and body size.
  - Heikin Ashi candles.
  - PAKWONE door strip: G/R per candle, with the current door.
  - Buy/Sell signals: EMA 9/21 cross, graded b/B/Strong by candle body and volume.
  - MTTRPS ribbon (EMA 9/21/34) and the Supertrend frontier.
  - Liquidity walls and Bubble Flow (volume heatmap, bubbles and price ladder).
  - Session boxes: launch and migration opening ranges.
  - Predictive timeline (below).

## Sound, alerts and the Quantum Node

- **🔊 Sound** (header button, off by default): short synthesized chimes, with no audio
  files.
  - A rising two-note chime on a buy, an arpeggio on a winning sell, a falling tone on a
    loss, a low buzz on a stop.
  - A sweep up when auto-trading switches on, and down when it switches off.
  - Browsers only allow sound after a click, so the button turns it on.
- **Toasts:** each fill pops a short card with an emoji: 🚀 buy, 💰 profit, 🛑 stop,
  📉 loss, ⚡ auto on, 💤 auto off. The strategy has its own mark: 🐦 Hummingbird,
  🎯 Sniper, 🚪 PAKWONE, 🎗️ Ribbon, 🧬 ERP, 🤝 Consensus, 🧠 the rest.
- **⚛️ Quantum Node** (Terminal tab): JEV at the core with a node for every strategy,
  coloured armed, locked in or blocked. Each fill sends a pulse from its strategy into the
  core, which flashes blue for a buy, green for profit and red for a loss. Motion stops if
  your device asks for reduced motion.

## Notifications, Developer mode and the Visuals switchboard

- **Notification cards:** medium-size cards with the PWE hummingbird. It **flies up** on a
  buy and **dives down** on a sell. Sells are labelled CLOSED IN PROFIT, CLOSED AT A LOSS
  or **STOPPED OUT** (red card).
  - Cards pause while you hover over them; × dismisses one.
  - **📌 Pin notifications** keeps them on screen until you close them.
- **👩‍💻 Developer mode:** every close shows strategy, reason, entry → exit price, hold
  time and SOL result, plus the account. Milestones for coins you launched appear as gold
  cards.
- **Eugenius freeze:** ❄ 10s / 20s / 30s, or **Hold** until Unfreeze, so you can read
  JEV's announcements while new ones keep arriving underneath.
- **🎛 Visuals** (header) has switches for:
  - notifications visible, and notifications draggable (drag the ⠿ handle anywhere)
  - moving visuals (turn off to stop every animation: birds, pulses, flutter, the
    Quantum Node)
  - quick-trade box visible, and draggable on the chart
  - Quantum Node panel visible
  - data tables update live (switch off to pause every table at once)
  - "Reset positions"; everything is remembered in your browser

## LT · JEV Select (all-signals selection)

The **LT · JEV Select** tab is JEV's own way to choose a memecoin.

- **Readings:** every live coin gets five scores from 0 to 100, and the weighted total is
  its **LT score**:
  - **Sentiment (15%):** the meme market's fear/greed, blended with the coin's buy/sell
    pressure.
  - **Narrative (25%):** the narrative's PAKWONE rank and door.
  - **News (20%):** newsbreaks in the last 5 minutes about the coin or its narrative.
  - **Flow (20%):** 1-minute momentum, volume, smart-wallet buys and holders.
  - **Safety (20%):** the Meme Scout grade.
- **Newsbreaks:** in simulation a **sim newswire** posts bullish or bearish headlines that
  really move the narrative or coin. They are invented by the simulator, not real news.
  Live mode has no news source connected yet.
- **JEV's LT pick:** shown as score bars with the reasons, plus a top-15 ranking with
  Buy / Chart / Watch.
- **LT Selector strategy:** buys a top-3 coin with LT ≥ 66, risk LOW/MED and no bad news.
  **LT mode** makes it the only strategy JEV trades. LT trades and P&L appear on the tab
  and in the Auto Signals P&L table.
- **LT launch plan:** picks the narrative to launch into (strength, news, room to stand
  out) and a timing call from the mood. It also gives free symbol ideas and a starting
  design. **Use this plan in Developer →** fills in the Developer tab's form.

## Start on Windows (live prices)

Double-click `start-windows.cmd` in this folder. It starts the web terminal with the
live DexScreener feed and the Stalk connection (`web --live --stalk on`) and opens
http://127.0.0.1:8787. For real StalkChain trades in the Stalk tab, also start PWE Stalk
(`apps\pwe-stalk\start-windows.cmd`, on the `feat/pwe-stalk` branch) with your key.
Keep both windows open. Paper trading only.

## Strategy selection (Launches and Strategy Folder tabs)

Choose what JEV implements: tick strategies and press **Run only ticked**, or use a preset
(**Hermes only**, **Hermes + LT + New Pairs**, **LT only**, **Momentum**). **Run all armed** goes back
to every strategy that is turned on; each strategy's own **Turn on / off** still applies. The table
shows each strategy's state, trades, win rate and paper PnL. **Hermes plays to trade** ticks which
plays (Vamp, Tweet, Tech, TikTok / meme, Other) Hermes Launch Plays may buy; by default all but Other.

## Launches (tab) · HERMES launch research and ERP plans

**Hermes** is the platform's research agent. For every coin under 30 minutes old it:

1. **Reads the play** (hover a play for the reason):

   | Play          | Means                                                                                                                         |
   | ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
   | Vamp          | spins off a coin that is already running: same root ticker with a twist (BABY-, -INU, -2, CTO…), launched after a bigger coin |
   | Tweet         | launched off a viral post: links to an X/Twitter post or is named after a tweet                                               |
   | Tech          | claims a product: AI, agent, bot, protocol, app, tool                                                                         |
   | TikTok / meme | viral video, sound, trend or internet-culture meme                                                                            |

   The chips at the top show how each play is doing (coins, how many are up, average 5-minute move).

2. **Free checks** (no credits): age 20 s–30 min, not rugged, risk grade LOW/MED, liquidity ≥ $3K and
   ≥ 8% of market cap, buyers ≥ sellers, top 10 ≤ 45%, dev ≤ 10%, bundles ≤ 25%.
3. **Deep check** for coins that pass and score ≥ 55 on JEV's LT ranking, best first, within a budget
   (default **10 an hour**, − / + on the tab). Live: StalkChain through PWE Stalk (mint and freeze
   authority, LP burn, concentration, bundles, snipers, organic volume, smart-money holders, KOL
   selling). Simulator: a simulated check, labelled "(simulated)". **Deep check now** on a plan card
   runs one outside the budget.
4. **ERP plan per coin.** Hermes (research score), JEV (LT score, no chasing), Eugenius (meme mood,
   narrative rank) and PAKWONE (coin door, market regime from forex, indices and crypto) each vote
   BUY / WAIT / AVOID. **BUY ZONE** = Hermes BUY, 3+ BUY votes and no AVOID. Levels come from the
   coin's ATR on 5-second bars: entry zone, stop (capped at −25%), TP1 = 2R (sell half, stop to
   break-even), TP2 = 4R (sell the rest), 30 min max hold.

**Hermes Launch Plays** (JEV strategy) buys only a BUY ZONE plan while the price is inside its entry
zone; the ERP manages it with the plan's stop and targets. Plan cards also show on the **Trade ERP**
tab, and the chart's **🧭 Plan** switch draws the buy zone, stop and targets. Hotkeys: **L** opens
Launches, **P** shows the plan card for the coin on the chart. Paper trading only; not financial advice.

## Live market data for PAKWONE Code

In live mode the PAKWONE market doors use real data (informational, not a forex or index trade signal):

- **BTC, SOL:** Coinbase public prices, every 30 s.
- **US dollar (UUP ETF), EUR/USD, S&P 500 (SPY), Nasdaq 100 (QQQ):** Alpha Vantage with your own free
  key in `ALPHAVANTAGE_KEY` (the Windows starter asks once and saves it in `%USERPROFILE%\.pwe`). The
  free tier allows 25 calls a day, so these refresh every 4 hours (24 calls a day), 13 s apart, and show
  the day change against the previous close. Limit or key errors show on the PAKWONE tab.

## Research (tab) and hotkeys

Look up any coin, trader or wallet with StalkChain. Press **?** anywhere for the hotkey card.

| Key           | Looks up                                                                                     | StalkChain tools                                        |
| ------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **C**         | Coin check: safety, smart-money holders, KOLs selling (coin on the chart or in the Coin box) | token_onchain, fomo_kol_holders, fomo_kol_sell_pressure |
| **G**         | Hidden groups: wallets that are probably one person (up to 90 s)                             | token_clusters                                          |
| **T**         | Trader: who they are and every wallet they own, with PnL                                     | fomo_search, fomo_trader_wallets                        |
| **E**         | Trader track record                                                                          | fomo_trader_report                                      |
| **O**         | Wallet: who owns it, 30-day PnL                                                              | fomo_wallet_owner, wallet_pnl                           |
| **D**         | Wallet: skilled or lucky, its rule, linked and copy wallets                                  | wallet_decode                                           |
| **F**         | Who funded these wallets (comma-separated)                                                   | wallet_funding                                          |
| **R** / **S** | Open Research / Stalk                                                                        |                                                         |

In the Stalk tab, **🔎** on a trade fills Research with that trader and coin. Lookups run in
PWE Stalk (which holds the StalkChain key) and are cached for 5 minutes there, so they need
both apps running on your computer (`start-windows.cmd`); the standalone page explains this.

## Stalk (tab) · KOL, whale, insider and smart-money trades

PWE Stalk is connected to the platform. The **Stalk** tab shows tracked traders' buys
and sells as they happen, with filters (KOLs, Whales, Insiders, Smart money), the coins
they bought most in the last hour, and per trade:

- **Chart:** opens the coin on the execution chart.
- **→ LT:** sends the coin to **LT · JEV Select** ("Sent from Stalk", with its LT rank).
- **Copy:** Stalk Copy. The paper account buys with your active preset when that trader
  buys a coin on the desk, and sells when they sell. Paper only; copying a trader does
  not guarantee their results.

Every Stalk buy of a coin on the desk also counts as a **smart-wallet buy**, so JEV's
Smart Wallet Follow, New Pairs Fast Consensus, LT flow, Meme Skill sizing, sentiment and
Narrative Watch all use it. Eugenius announces KOL and whale buys.

On the chart, **🕵 Stalk** shows each Stalk trade on the coin as a diamond (purple buy,
orange sell) with the trader's name and size, and the follow menu has
**🕵 Latest KOL / whale buy (Stalk)**.

**Where the trades come from**

- **Simulator (default):** simulated traders (`@sim_alpha`, `sim-whale-1`, …) trade the
  simulator's coins. They are invented, not real wallets, and the tab says so.
- **Real StalkChain data:** run the PWE Stalk server (`apps/pwe-stalk`) with your key,
  then start this app with `--stalk on`:

  ```bash
  # window 1: PWE Stalk holds the StalkChain key (environment only)
  cd apps/pwe-stalk
  STALKCHAIN_API_KEY=sc_... python -m pwe_stalk --provider stalkchain --interval 300
  # window 2: the meme platform reads PWE Stalk every 10 s
  cd apps/pwe-memecoin-auto-trading
  node src/cli.mjs web --live --stalk on
  ```

  PWE Stalk listens on http://127.0.0.1:8788 and this app on http://127.0.0.1:8787.
  The key never reaches this app or the browser. Real trades are matched to desk coins
  by mint address, so they land on the chart and in JEV with `--live`; on the
  simulator they show in the tab only. The published standalone page has no server, so
  it always uses the simulated traders.

## Chart switches (Execution chart · Terminal and Live Chart tabs)

- **⏸ Live / ▶ Play:** freezes the chart so you can study it; Play goes live again.
- **🎯 Follow** plus what to follow: latest trade, open positions (rotates every 10 s),
  🚀 strong buys on new pairs, ATR Max Long trades, JEV trades only, or my manual trades.
- **⤢ Auto-fit:** keeps the newest candles fitted. Zooming or panning yourself turns it
  off; double-click fits once.
- **📏 Levels:** draws the open trade's plan on the chart: entry, stop (yellow once it is
  trailing), break-even trigger, trail start and target, plus SIGNAL / ACCEPTED markers
  for ATR Max Long.
- **🎯 Focus: new pairs:** JEV trades only New Pairs Fast Consensus, and the chart follows
  its strong buys.
- Your switch settings are remembered in your browser.

## ATR Max Long (strategy)

1. **Buy signal:** a strong green 5 s bar in an uptrend (EMA9 > EMA21), with a body of at
   least ½ ATR, closing in the top 30% of its range.
2. **Acceptance:** within 3 bars, a bar closes above the signal bar's high while holding its
   midpoint. Only then does it buy.
3. **Max out the ATR:**
   - The stop sits under the signal bar (at most 1.5 ATR away).
   - At +1 ATR the stop moves to break-even.
   - From +2 ATR it trails 1 ATR under the high.
   - The target is +3 ATR; 5-minute max hold. Long only.

## New Pairs Fast Consensus (strategy) and Focus mode

- **Which coins:** new pairs only (still on the curve, 15 s to 3 minutes old), and every
  trench check must be clean with risk LOW/MED.
- **The fast consensus:** 4 or more of these signals must agree at the same moment:
  - a burst of 2x+ the coin's normal pace
  - 65%+ buyers
  - a smart-wallet buy in the last 30 s
  - +4% to +40% in 30 s
  - a top-3 narrative
  - LT top 10
- **🚨 STRONG BUY:** when they agree, JEV shows a glowing green notification listing the
  votes, plays a double chime, and buys on paper.
- **Exits:** a −18% stop. A trailing stop arms at +20%, then never lets the trade fall
  below +8%, following 12% under the high (18% after +50%). 4-minute max hold.
- **Why the exits are wide:** new pairs move 10–20% a second and a round trip costs about
  7% (fees + price impact). On the paper account, the first tight version (−12% stop,
  trail at +8%) lost money. On 7 simulated hours the wide version made +3.3 SOL over 288
  trades (52% wins), but on 3 of those markets it was slightly negative. Stops can also
  slip past their level on fast candles. Simulated results only.

## Trench Checks (tab)

New checks added to Meme Scout, from common memecoin trader advice. Each one that fires
adds to the coin's risk grade, so JEV and every strategy avoid those coins:

| Check                | Fires when                                                | Risk |
| -------------------- | --------------------------------------------------------- | ---- |
| Serial dev           | the dev launched 20+ coins and under 1% migrated          | +30  |
| Dev rugged before    | the dev's coins rugged 2+ times                           | +25  |
| Same funder          | 25%+ of holders were funded by one wallet                 | +15  |
| Low fees             | fees paid under 0.25% of market cap (a fake-volume chart) | +20  |
| Single holder        | one wallet holds more than 5%                             | +10  |
| Early buyers dumping | the first buyers sold 50%+                                | +10  |
| Copycat              | 3+ earlier coins with the same name                       | +5   |
| Dead from high       | 90%+ below its high with almost no volume                 | +20  |

- **The tab:** every live coin with its launchpad, dev wallet, dev record (launches,
  migrated %, rugs), funder, and each check (red = fired).
- **Dev boards:** the worst and best devs seen, and how many devs share one funder.
- **Hide and blacklist:** **Hide** a coin, or **Blacklist dev** so every coin that dev
  launches is hidden and never auto-traded. Both have undo lists.
- **Revenge-trade guard** (on by default): after 3 auto losses in a row within 10 minutes,
  JEV makes no new trades for 3 minutes, then trades half size for 5 trades. Exits keep
  running. Manual buys during a pause carry a "consider a short break" note.
- **Simulation only:** dev wallets, funders, launchpads, fees and early selling are
  simulated, and scam devs launch most of the rugs, so the checks have real meaning
  there. X account history, fake replies, domain age and bubble maps need live data and
  are shown as "not connected".

## Sim Lab · Active Coin Detector · 2 / 5 / 8 hour simulations

- **Active Coin Detector** (new JEV strategy): it finds coins that just became active.
  - **Entry:** trading in the last 20 s bursts to 2.5x+ the coin's normal pace (12+
    trades), with 62%+ buyers. The price must be up 3%+ but no more than 45% in a minute.
  - **Coin filters:** liquidity $1.5K+, risk LOW/MED, and the coin is under 15 minutes old
    or migrated within 5 minutes.
  - **Exit:** Trade ERP.
- **Sim Lab tab:** **Run 2 h / 5 h / 8 h** builds a fresh simulated market (optional
  seed), turns JEV on and records a database. A 2-hour run takes about 20 s and 8 hours
  about 1.5 minutes. Your paper accounts are not touched.
  - Every paper trade by every strategy, plus an equity curve every 5 minutes and the max
    drawdown.
  - Shadow trades for 8 Active Coin Detector variants, all with the same exits (TP +35%, SL
    −15%, trail, 240 s max, 2.5% costs), so the variants are compared fairly.
  - The best variant is chosen on the first 60% of the run and checked on the last 40% it
    never saw. The result is marked **held up** or **did not hold up**.
- **Database:** runs are saved in your browser (View / Delete). Download any run as JSON
  or CSV. **Apply variant X to my paper account** sets the detector, and **Trade only the
  Active Coin Detector** makes it JEV's only strategy.
- **From the terminal:** `npm run sim:2h`, `sim:5h` or `sim:8h`. Add `--seed N` to repeat
  a run. Each run writes `data/sim-runs/<time>-<h>h-seed<N>.json` and `.csv`.
- **Caveat:** different seeds pick different winners, so run several before trusting one.
  Results describe this simulator only and are not a forecast of real trading.

## Auto trading signals · paper P&L

On the Terminal and Paper Accounts tabs, this table shows what every auto-trading signal
has earned on the active paper account:

- **Totals:** total, realised and unrealised P&L in SOL; the number of auto trades and
  win rate; average win and loss; profit factor; manual trades shown separately.
- **By signal:** trades, win rate, P&L in SOL, and best and worst trade per strategy.
- **Open auto positions:** each with its unrealised P&L.
- **Every auto trade, newest first:** P&L in % and SOL, a running total, size, hold time
  and exit reason.

The lower-right **🔔 Notifications ON/OFF** switch turns the bird cards off and counts how
many you missed.

## Pausing data tables

Every live data table (positions, orders, strategies, recent closes, fills, Auto Signals
P&L, LT ranking, PAKWONE, Narrative Watch, JEV Lab, Trade ERP, journal and more) has its
own **⏸ Pause table** button.

- While a table is paused its rows stop changing and flashing. A dashed yellow outline
  and "N updates waiting" show that new data is being held.
- **▶ Resume table** draws the latest data straight away.
- To pause every table at once, switch off **Data tables update live** in 🎛 Visuals.

## Developer tab: launch your own memecoin (simulated)

- **Design it:** name, symbol, narrative (or Auto), description, X / Telegram / website,
  and a dev buy in paper SOL.
- **Pre-flight checklist:**
  - Scores launch quality: socials, description, a top-3 narrative, dev buy at or under
    3% of the curve, a unique symbol, and an openly shown dev buy.
  - Previews the Meme Scout grade.
  - Launch is disabled until the required items pass.
- **Launch:** puts the coin on the simulated bonding curve, makes the dev buy from your
  active paper account and stars the coin in Narrative Watch. Quality tilts the odds of it
  running, but nothing is guaranteed, and the platform never rugs your coin.
- **Your coins:** a dashboard per coin with curve progress, % since launch, market cap,
  liquidity, holders, buys/sells, smart wallets, dev holdings and your bag. Milestones
  (curve 25/50/75%, migration, 2x, 10x, 100 holders) announce themselves.
  - Selling the dev bag flags the coin "dev sold" for every trader.
- **Honest-launch rules:** no bundled or hidden dev wallets, and a public dev buy. A real
  launch needs a wallet you control and a launchpad such as pump.fun; check the rules
  where you live. This app never signs or sends anything.

## JEV odds and the hummingbird

Every coin carries a **JEV %** badge, in Pulse, Narrative Watch, the PAKWONE picks and the
Live Chart bar.

- **Coins you don't hold:** the chance a buy now ends in profit.
  - It starts from the PAKWONE score: doors, narrative, market, risk, liquidity and
    momentum.
  - It is then corrected by how JEV's own closed auto trades did at a similar score, and
    nudged by the market's mood.
- **Coins you hold** (orange badge): the chance it's time to sell. This comes from how far
  the trade has run against the learned win peak, and whether its path looks like a loser.
- **High odds:** at 65% or more the badge turns solid, reads BUY or SELL, and the PWE
  hummingbird flaps beside the coin.

These are estimates from paper trades, not guarantees.

## JEV Strategy Lab (JEV Lab tab)

- **Meme market sentiment, 0–100 from Extreme Fear to Extreme Greed,** built from six
  readings: the median coin's 5-minute move, breadth, buy/sell pressure, the rug rate,
  migrations and smart-wallet buys.
- **JEV writes strategies:** every 2 minutes, or on "Write new strategies now", it writes
  candidates for the top 3 narratives. Each combines the current mood (fear, neutral or
  greed), a stage (new, final stretch or migrated) and a trigger (momentum, buy pressure,
  smart money or dip buy).
- **Shadow testing:** each candidate paper-trades in the shadows without spending SOL
  (+30% target, −15% stop, 180 s max, 2% fees).
- **Promotion and retirement:** after 8 or more shadow trades with an average above +2% and
  a win rate of 45% or more, it is promoted into JEV's live line-up and paper-trades like
  any strategy, under the Optimizer and the Memecoin Skill. Losers, and live ones that
  turn bad, are retired. You can promote or retire by hand.

## JEV Memecoin Skill

JEV reviews every auto entry with memecoin trading habits before it buys. Each habit has a
switch and a count on the Trade ERP tab.

| Rule             | What it does                                                                  |
| ---------------- | ----------------------------------------------------------------------------- |
| No chasing       | Skips coins already up more than 150% in a minute                             |
| Pool depth       | Liquidity must be at least 8% of market cap                                   |
| Order flow       | Skips coins where sellers outnumber buyers over 5 minutes                     |
| Not too new      | No buys in the first 30 s (the Migration Sniper is exempt)                    |
| Rug-wave caution | Stands aside while rugs run at twice their normal rate                        |
| Risk sizing      | Half size for MED risk; +50% for a top-3 narrative leader or 2+ smart wallets |
| Take initials    | At +100%, sells half to take the cost out; the rest rides                     |

## PAKWONE Code selector

Every market is read as a front door against a back door, G (strong) or R (weak).
GR is long.

- **Coin door:** the coin against the US dollar.
- **Narrative door:** the coin's narrative against all memes. There are 10 narratives
  (Dogs, Cats, Frogs, AI & Quant, Space, Kings & Chads, Hummingbird & Birds, Solana-native,
  Apes, Luck & Speed), ranked by share of meme volume and 5-minute move.
- **Market doors:**
  - US Dollar Index, EUR/USD, S&P 500, Nasdaq 100, Bitcoin and Solana.
  - Together they give RISK-ON, MIXED or RISK-OFF, and show how memes moved against each.
- **Ranking:** the doors plus Meme Scout risk and liquidity score each coin.
- **PAKWONE Selector strategy:** buys a top-3 pick that scores 70 or more with a GR coin
  door.

In the simulator the dollar, forex, indices and crypto majors are simulated. They share a
hidden risk-on/off factor with the memes, and each narrative has its own "heat". In live
mode those markets show "not connected": there is no free feed for them wired in yet.

## Predictive timeline

The timeline is projected from the learned ERP curves.

- **Open position:** the projected cash-out is the winner curve's peak (the best exit on
  past trades). The ERP Stop and Time Exit are the deadlines. If the trade is already past
  the peak, it says "cash out now".
- **Coin not held:** the buy trigger is the Fast Entry price within 15 s, followed by the
  same projection from that entry.

The chart draws the winner, loser and expected paths to the right of NOW. This is a
projection, not a forecast guarantee.

## Paper accounts and the journal

- **Accounts:** create as many paper accounts as you like (name plus starting SOL) and
  switch between them. Every account keeps its own orders and exits running, even while
  another is active. JEV auto-trades the active one.
- **The journal records every paper action:**
  - account opened, BUY, SELL, SELL PART, REJECTED (with the reason), ORDER and CANCEL
  - for each: time, coin, strategy, reason, SOL, quantity, price, fee, impact, PnL and the
    cash after
- **Export:** Copy CSV, or `GET /api/journal.csv` when running `pwe-meme web`.
- **Not saved between sessions:** accounts live for the session, and the simulated market
  restarts on reload.

## How it works

| Part               | What it does                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pulse**          | Three live columns by lifecycle: NEW PAIRS on the bonding curve, FINAL STRETCH (curve ≥ 70%), MIGRATED to full DEX liquidity. Each row shows age, market cap, liquidity, 5-min volume, buy/sell ratio, smart-wallet buys (★) and risk grade.                                                                                                            |
| **Meme Scout**     | Scores rug risk 0–100 from liquidity, top-10 share, dev holdings, snipers, bundles, insiders, socials, age and dev sells. Grades LOW / MED / HIGH / EXTREME.                                                                                                                                                                                            |
| **JEV**            | Runs four strategies (Migration Sniper, Final Stretch Momentum, Smart Wallet Follow, Volume Surge). Only buys grade MED or better, max 5 open positions, one per token, and halts if the session loses 2 SOL.                                                                                                                                           |
| **Optimizer**      | Every 20 auto closes, locks in strategies with positive expectancy (≥ 5 trades) and blocks ones with negative expectancy (≥ 10 trades).                                                                                                                                                                                                                 |
| **Trade ERP**      | Learns the average winning and losing paths at 15/30/60/120/180/300 s and labels each open trade WINNER-LIKE or LOSER-LIKE. Exits: Early Cut (−8% at 30–60 s when loser-like), ERP Stop (−12% after 60 s), Peak Exit (+40%), Trail (gives back half of a +20% peak), Time Exit (5½ min), Hard Stop (−25% or rug). Manual trades get the Hard Stop only. |
| **Paper broker**   | 10 SOL to start, 1% fee plus 0.001 SOL priority fee, price impact from pool liquidity, and a buy is rejected if impact exceeds the preset's slippage. Limit orders carry TP and SL.                                                                                                                                                                     |
| **Wallet Tracker** | Shows recent buys by followed smart wallets (simulated wallets in sim mode).                                                                                                                                                                                                                                                                            |
| **Eugenius**       | Announces new pairs, migrations, rugs, fills and JEV decisions, each once.                                                                                                                                                                                                                                                                              |

### Strategies from the PWE Auto Trading desk

Both are adapted for memecoins: long-only (a DEX has no shorting) and on short bars
built from 1-second prices, because memecoins live for minutes, not hours. Each brings
its own exits; the ERP Hard Stop still applies to them.

- **Ribbon Pullback · MTF Trend** (concept credit: PhenLabs' Ribbon Pullback indicator,
  MPL-2.0; independent re-implementation). A Supertrend "frontier" on a 4× higher
  timeframe sets the side; the EMA ribbon must be stacked and sloping (else CHOP LOCKED);
  a pullback into the fast EMA arms the setup for 10 bars and a strong close back above
  it fires. Stop beyond the pullback (1.3–2.8× ATR), TP1 at 1R takes half and moves the
  stop to break-even, TP2 at 2.4R. Modes FAST / BALANCED (default) / SWING on 3s / 5s /
  10s bars.
- **PWE Hummingbird**. Direction from the PAKWONE door (GR = long, anything else = no
  trade). MOTB entry: a bounce off the lower zone of the recent range that crosses the
  midpoint with room to the upper zone; each zone is traded once. Confirmation: at least
  2 other strategies (3 in STRICT) must have signalled the coin in the last 30 s, each
  vote weighted by how often that strategy was right on Hummingbird's past trades;
  blocked strategies get no vote and persistently wrong ones are dropped. Exits:
  break-even halfway to target, then the stop steps up behind each new swing low; max
  hold per style (SCALP / MEDIUM / SWING). It is selective and fires rarely.

### Execution chart

Every token that JEV or you trade is recorded tick by tick (1 second in the simulator,
each poll in live mode), from its price history before entry until 2 minutes after the
position is closed. The chart draws candles at 1s, 5s, 15s, 30s, 1m, 5m or 15m with
volume, marks each buy and sell at its fill price with the strategy and exit reason,
shades each trade green or red, and shows OHLC on hover. "Follow latest trade" keeps
it on the newest execution; pick any recording from the list to replay it.

Settings live in `src/config.mjs`. The spec and acceptance criteria are in
[SPEC.md](SPEC.md); the intake brief is [cases/axiom.md](../../cases/axiom.md).

## Live mode limits

- DexScreener's public API gives price, liquidity, volume, buys/sells and socials, but
  not holder distribution, so Meme Scout marks those as unknown and adds risk.
- It polls every 10 seconds; fast launches move faster than that.
- The Wallet Tracker has no live wallet source yet.

## Moving to live trading later

Not built, on purpose. It would need a broker module that signs with a wallet you
control (for example through Jupiter's swap API), a security review, and your sign-off.
The paper broker's interface (`buy`, `sell`, `processOrders`) is the seam to replace.
