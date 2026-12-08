// The strategy folder: every strategy from the PWE Auto Trading desk's library, with what
// it does here. "live" ones run in JEV; "built-in" ones are part of the engine; the rest
// stay on the forex desk, each with the reason.
export const FOLDER = [
  {
    id: "lab",
    name: "JEV Strategy Lab · auto strategies",
    status: "built-in",
    source: "JEV",
    rules:
      "JEV writes strategies from the top narratives and the market's sentiment, shadow-tests each on paper, promotes winners into the live line-up and retires losers. See the JEV Lab tab.",
  },
  {
    id: "eyesopen",
    name: "Eyes Open · new pairs scanned via StalkChain, tells you when to buy",
    status: "live",
    source: "Hermes · StalkChain",
    rules:
      "Watches the New Pairs category (on the curve, under 5 minutes old) and gives those coins first call on Hermes's StalkChain deep checks. When a new pair's ERP plan is BUY ZONE (Hermes BUY + 3 buy votes, no AVOID) and the price is inside the entry zone, it sends a 👁 EYES OPEN · BUY alert with sound. Alerts only by default; turn on Auto-buy on the Launches tab to let it paper-buy its alerts. Plan stop and targets; 15-minute max hold.",
  },
  {
    id: "hermes",
    name: "Hermes Launch Plays · researched new launches",
    status: "live",
    source: "Hermes · StalkChain",
    rules:
      "Hermes reads each new launch's play (vamp, tweet, tech, TikTok / meme), runs free checks, and deep-checks the best LT-ranked coins (StalkChain via PWE Stalk live; simulated in the simulator; 10 an hour by default). Hermes, JEV, Eugenius and PAKWONE vote; it buys only a BUY ZONE plan (Hermes BUY + 3 buys, no AVOID) while the price is inside the entry zone, and only plays you tick in Strategy selection. Stop from ATR (max −25%), TP1 = 2R sells half and moves the stop to break-even, TP2 = 4R sells the rest, 30-minute max hold. See the Launches tab.",
  },
  {
    id: "npfast",
    name: "New Pairs Fast Consensus · strong buy on new pairs",
    status: "live",
    source: "JEV · PWE rules",
    rules:
      "New pairs only (on the curve, 15 s to 3 min old). Every trench check must be clean and risk LOW/MED. Then 4+ fast signals must agree at once: burst 2x+ normal pace, 65%+ buyers, a smart-wallet buy in 30 s, +4% to +40% in 30 s, a top-3 narrative, LT top 10. Fires a STRONG BUY notification and buys. Stop −18%; trailing stop arms at +20%, locks at least +8%, follows 12% under the high (18% after +50%); 4-minute max hold. Wide on purpose: new pairs move 10–20% a second and a round trip costs ~7%. Focus mode makes it JEV's only strategy.",
  },
  {
    id: "atrmax",
    name: "ATR Max Long · buy-signal acceptance, ride to 3 ATR",
    status: "live",
    source: "JEV · PWE rules",
    rules:
      "Signal: a strong green 5 s bar in an uptrend (EMA9 > EMA21), body ≥ ½ ATR, closing in the top 30% of its range. Acceptance: within 3 bars a bar closes above the signal high while holding the signal midpoint — only then buy. Stop under the signal bar (max 1.5 ATR). Target: entry + 3 ATR. At +1 ATR the stop goes to break-even; from +2 ATR it trails 1 ATR under the high. Long only, 5-minute max hold. Entry, stop, target and trail are drawn on the chart.",
  },
  {
    id: "active",
    name: "Active Coin Detector · just-active memecoins",
    status: "live",
    source: "JEV · Sim Lab",
    rules:
      "Compares the last 20 s of trades with the coin's normal pace over the 2 minutes before. Buys when trading bursts to 2.5x+ normal (12+ trades), 62%+ of it is buyers, price is up 3%+ but not more than 45% in a minute, liquidity is $5K+, risk is LOW/MED, and the coin is under 15 minutes old or migrated in the last 5. Sim Lab tests 8 variants over 2, 5 or 8 simulated hours and can apply the best one. Trade ERP exits.",
  },
  {
    id: "lt",
    name: "JEV LT Selector · all-signals pick",
    status: "live",
    source: "JEV · LT selection",
    rules:
      "Ranks every live coin on sentiment (market mood + the coin's buy/sell pressure), narrative strength, newsbreaks in the last 5 minutes, flow (momentum, volume, smart wallets, holders) and Meme Scout safety. Buys a top-3 LT pick scoring 66+ with risk LOW/MED and no bad news. LT mode makes it the only strategy JEV trades. Trade ERP exits.",
  },
  {
    id: "selector",
    name: "PAKWONE Selector · best memecoin",
    status: "live",
    source: "Pak_won_E code in Patterns",
    rules:
      "Stacks the coin door (coin vs USD), the narrative door (narrative vs all memes), the market doors (USD, EUR/USD, S&P, Nasdaq, BTC, SOL) and risk; buys a top-3 pick scoring 70+ with a GR coin door. Trade ERP exits.",
  },
  {
    id: "ribbon",
    name: "Ribbon Pullback · MTF (MTTRPS)",
    status: "live",
    source: "PWE Auto Trading · MTTRPS [PhenLabs, MPL-2.0]",
    rules:
      "4x-timeframe Supertrend side, stacked EMA ribbon, pullback to fast EMA then strong close; TP1 1R half + break-even, TP2 2.4R.",
  },
  {
    id: "hummingbird",
    name: "PWE Hummingbird (with MOTB)",
    status: "live",
    source: "HUMMINGBIRD strategy",
    rules:
      "PAKWONE door GR, MOTB mid-range entry zone to zone, weighted votes from the other strategies, break-even halfway then swing trail.",
  },
  {
    id: "pakwone",
    name: "PAKWONE Code · door (PAKWONE Only)",
    status: "live",
    source: "Pak_won_E code in Patterns",
    rules:
      "Coin (front door) against the US dollar (back door): GR = long. Enters on the turn to GR; Trade ERP exits.",
  },
  {
    id: "five",
    name: "5-Minute Strategy",
    status: "live",
    source: "so create a 5 minute strategy",
    rules:
      "EMA 34 flip, EMA 34/89/200 trend, door GR; 1:2 and 1:3 targets. Scaled to 5-second bars and a 4.5-minute hold. The AIQV flip is approximated by the EMA 34 cross.",
  },
  {
    id: "orb",
    name: "Session Boxes · Opening Range Breakout",
    status: "live",
    source: "New Engine: lib/opening-range-engine",
    rules:
      "Box = first 60 s after launch or migration; buy the break above it within 3 minutes; strongest near the edge; stop mid-box, target 2 box heights.",
  },
  {
    id: "erpstrat",
    name: "PWE ERP Strategy (ERP Fast Entry)",
    status: "live",
    source: "PWE Auto Trading — Team Brief",
    rules:
      "Enters once the coin shows 60% of the winner curve's gain at 15 s and 30 s on a GR door; Trade ERP exits.",
  },
  {
    id: "consensus",
    name: "Consensus",
    status: "live",
    source: "Strategy Library",
    rules:
      "Buys when 3 or more strategies signal the same coin within 30 s. Trade ERP exits.",
  },
  {
    id: "sniper",
    name: "Migration Sniper",
    status: "live",
    source: "Memecoin terminal",
    rules: "Buys within 15 s of migration on a MED-or-better coin.",
  },
  {
    id: "stretch",
    name: "Final Stretch Momentum",
    status: "live",
    source: "Memecoin terminal",
    rules: "Curve 70–97%, buy/sell ratio ≥ 1.4, Fast Entry gain over 30 s.",
  },
  {
    id: "follow",
    name: "Smart Wallet Follow",
    status: "live",
    source: "Memecoin terminal",
    rules: "2 or more tracked wallets bought within 60 s.",
  },
  {
    id: "surge",
    name: "Volume Surge",
    status: "live",
    source: "Memecoin terminal",
    rules: "+12% in 30 s with $15K 5-min volume and $12K liquidity.",
  },
  {
    id: "erp",
    name: "Trade ERP exits",
    status: "built-in",
    source: "PWE Auto Trading — Team Brief",
    rules:
      "Early Cut, ERP Stop, Peak Exit, Trail, Time Exit and Hard Stop on every JEV trade; switches on the ERP panel.",
  },
  {
    id: "memeskill",
    name: "JEV Memecoin Skill",
    status: "built-in",
    source: "Memecoin trading practice",
    rules:
      "No chasing, pool depth, order flow, not too new, rug-wave caution, risk sizing, take initials at 2x. Switches and counts on the Trade ERP tab.",
  },
  {
    id: "jev",
    name: "JEV · Optimizer (JEV's Idea)",
    status: "built-in",
    source: "PWE Auto Trading — Team Brief",
    rules:
      "Arms proven strategies, blocks losers every 20 closes, halts at the session loss limit.",
  },
  {
    id: "provenedge",
    name: "PWE Proven Edge",
    status: "built-in",
    source: "PWE Auto Trading",
    rules:
      "Covered by the Optimizer and the ERP Gate: strategies that keep losing are benched and lose their Hummingbird vote.",
  },
  {
    id: "bubble",
    name: "Bubble Flow",
    status: "chart",
    source: "Bubble PWE Flow",
    rules:
      "Chart overlay: volume heatmap with 3.5% fade per candle, volume bubbles coloured by close location, price ladder. Toggle it on the chart.",
  },
  {
    id: "superflip",
    name: "Super Flip",
    status: "desk-only",
    source: "Super Flip doc",
    rules: "Flips a −5 pip trade into the opposite direction.",
    reason: "Needs shorting; memecoins can only be bought on a DEX.",
  },
  {
    id: "reversemirror",
    name: "Reverse Mirror",
    status: "desk-only",
    source: "Super Flip doc",
    rules: "Flips whole losing strategies.",
    reason: "Needs shorting.",
  },
  {
    id: "aio",
    name: "AIO Toolkit (TradeIQ)",
    status: "desk-only",
    source: "AIO",
    reason:
      "Third-party script; its full rules are not in the notes. Send the script to port it.",
  },
  {
    id: "amdpo3",
    name: "AMD Po3",
    status: "desk-only",
    source: "Strategy Library",
    reason:
      "Built on forex session timing (Asia/London/New York); memecoins trade 24/7 and live minutes.",
  },
  {
    id: "londonbo",
    name: "London Breakout",
    status: "desk-only",
    source: "Strategy Library",
    reason:
      "Forex session strategy; the Session Boxes port covers the breakout idea.",
  },
  {
    id: "strengthdiv",
    name: "Strength Divergence",
    status: "desk-only",
    source: "Strategy Library",
    reason:
      "Compares currency strengths across pairs; a memecoin has one pair.",
  },
  {
    id: "mtfcolor",
    name: "MTF Color Confluence",
    status: "desk-only",
    source: "Strategy Library",
    reason: "Rules not in the notes I can read.",
  },
  {
    id: "whipsaw",
    name: "Whipsaw",
    status: "desk-only",
    source: "Strategy Library",
    reason: "Rules not in the notes I can read.",
  },
  {
    id: "quant",
    name: "Quant",
    status: "desk-only",
    source: "Strategy Library",
    reason: "Rules not in the notes I can read.",
  },
  {
    id: "bayes",
    name: "Bayes",
    status: "desk-only",
    source: "Strategy Library",
    reason: "Rules not in the notes I can read.",
  },
  {
    id: "forecast",
    name: "Forecast",
    status: "desk-only",
    source: "Strategy Library",
    reason: "Rules not in the notes I can read.",
  },
  {
    id: "superflipscalp",
    name: "Scalping modes",
    status: "desk-only",
    source: "Strategy Library",
    reason: "Rules not in the notes I can read.",
  },
];
