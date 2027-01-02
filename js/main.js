// 🖥 First: in the chart window nothing may be saved (chartwin.js).
import { CHART_WIN, CHANNEL, coinMessage, windowFeatures } from "./chartwin.js?v=c6790072";
import {
  CHAIN,
  CHAINS,
  NATIVE,
  API,
  SOLANA,
  isChainAddress,
  normAddr,
  setChain,
  PWE_COINS,
  QUOTE_TOKENS,
  REFRESH_MS,
  RISK,
  TRADING,
} from "./config.js?v=c6790072";
import * as api from "./api.js?v=c6790072";
import * as dexscreener from "./dexscreener.js?v=c6790072";
import {
  CENTER_MARGINS,
  centerOnPrice,
  fitSpan,
  newestTrade,
  viewWithRoom,
} from "./pricecenter.js?v=c6790072";
import { SHARES, costOf, finishPlan, guidePlan, noiseOf } from "./planorder.js?v=c6790072";
import * as smart from "./smartplan.js?v=c6790072";
import { movePlan, stillOn } from "./moveplan.js?v=c6790072";
import {
  MAX_COINS,
  PriceWatch,
  WATCH_MS,
  jupiterPrices,
} from "./pricewatch.js?v=c6790072";
import { fomoFeed, fomoLine, stopFomo } from "./fomofeed.js?v=c6790072";
import * as paper from "./paper.js?v=c6790072";
import * as signals from "./signals.js?v=c6790072";
import { QuantumView } from "./quantum.js?v=c6790072";
import * as launch from "./launch.js?v=c6790072";
import * as sim from "./sim.js?v=c6790072";
import { knownSince, pressureBars } from "./pressure.js?v=c6790072";
import * as simWallets from "./simwallets.js?v=c6790072";
import * as devCopy from "./devcopydesk.js?v=c6790072";
import * as ct from "./charttypes.js?v=c6790072";
import * as strategy from "./strategy.js?v=c6790072";
import * as sophonics from "./sophonics.js?v=c6790072";
import { flipTest } from "./sophoflip.js?v=c6790072";
import { Bird, birdMomentum } from "./bird.js?v=c6790072";
import {
  shadeColors,
  momentumSeries,
  shadeLevel,
  shadeRead,
  candleUp,
  whiteThenRed,
  greenDeepening,
  SHADE_BUY_MIN,
  SHADE_SELL_MIN,
  GREEN,
  RED,
} from "./shades.js?v=c6790072";
import * as upnext from "./upnext.js?v=c6790072";
import { isSlowTf, savedLock, tfTag } from "./chartlock.js?v=c6790072";
import * as draw from "./draw.js?v=c6790072";
import * as pat from "./patterns.js?v=c6790072";
import { QuantumGauge, progress as qProgress } from "./qgauge.js?v=c6790072";
import * as hotkeys from "./hotkeys.js?v=c6790072";
import {
  isFreezeKey,
  frozenFor,
  frozenText,
  holdState,
  readHidden,
} from "./freeze.js?v=c6790072";
import { isNotesKey, notesLabel, RESTORE, showsWhileHidden } from "./notes.js?v=c6790072";
import { initSplits } from "./splits.js?v=c6790072";
import { SCAN_SOURCES, registerScanSource } from "./scansources.js?v=c6790072";
import "./proscan.js?v=c6790072";
import "./tradecard.js?v=c6790072";
import * as agents from "./agents.js?v=c6790072";
import * as rug from "./rugguard.js?v=c6790072";
import { liquidityDrop } from "./solbackup.js?v=c6790072";
import * as erp from "./erp.js?v=c6790072";
import { Chart3D } from "./chart3d.js?v=c6790072";
import {
  buildReport,
  reportHtml,
  analyzeHours,
  analysisText,
  entryType,
} from "./report.js?v=c6790072";
import * as pak from "./pakwone.js?v=c6790072";
import { choose, ownerOf, readMarket } from "./autostrat.js?v=c6790072";
import * as smallport from "./smallport.js?v=c6790072";
import * as highcap from "./highcap.js?v=c6790072";
import * as prime from "./primeswing.js?v=c6790072";
import { firstRed, greenOnlyStrategy } from "./greenonly.js?v=c6790072";
import * as mev from "./mev.js?v=c6790072";
import * as top from "./toppicks.js?v=c6790072";
import * as sky from "./skydive.js?v=c6790072";
import * as vcmd from "./voicecmd.js?v=c6790072";
import * as mood from "./mood.js?v=c6790072";
import * as research from "./research.js?v=c6790072";
import * as hold from "./holders.js?v=c6790072";
import { chartTrades, coinPic, TagLayer } from "./tradetags.js?v=c6790072";
import { LOOK_MIN_MS, crashed, focusText, stayOn } from "./focus.js?v=c6790072";
import * as devTrader from "./devtrader.js?v=c6790072";
import * as walletTab from "./wallettab.js?v=c6790072";
import * as radarTab from "./radartab.js?v=c6790072";
import * as emaw from "./emawave.js?v=c6790072";
import * as liveDesk from "./livedesk.js?v=c6790072";
import {
  LISTS,
  Migrated,
  OFFER,
  OFFER_FLAGS,
  OFFER_WHY,
  isOfferBuy,
  offerCoins,
  offerSignal,
  simLink,
  coinLink,
  worthReading,
} from "./offer.js?v=c6790072";
import * as forexDesk from "./forexdesk.js?v=c6790072";
import * as buyLoop from "./buyloopdesk.js?v=c6790072";
import * as splitView from "./splitview.js?v=c6790072";
import { pickCoins } from "./wallets.js?v=c6790072";
import { COPY } from "./copylead.js?v=c6790072";
import { allPros } from "./propicks.js?v=c6790072";
import { fomoPros, loadFomo } from "./fomo.js?v=c6790072";
import * as strategies from "./strategies.js?v=c6790072";
import { sounds, isMuted, setMuted, onMuteChange } from "./sound.js?v=c6790072";
import {
  say,
  callOut,
  warnOnce,
  announceAll,
  setAnnounceAll,
  isImportant,
  setVoice,
  voiceOn,
  voiceAvailable,
  voiceList,
  pickVoice,
  voiceScore,
  setVoiceName,
  sample as sampleVoice,
} from "./voice.js?v=c6790072";
import * as fx from "./sessions.js?v=c6790072";
import * as sbox from "./sessionbox.js?v=c6790072";
import * as devw from "./devwatch.js?v=c6790072";
import * as fibm from "./fib.js?v=c6790072";
import * as scalpm from "./scalpi.js?v=c6790072";
import * as pp from "./pumpportal.js?v=c6790072";
import * as hype from "./hype.js?v=c6790072";
import * as xp from "./xpulse.js?v=c6790072";
import { crowdCheck } from "./crowdcheck.js?v=c6790072";
import * as fake from "./fakecheck.js?v=c6790072";
import { addDrop, scorePlan } from "./planscore.js?v=c6790072";
import * as legit from "./legit.js?v=c6790072";
import * as j7 from "./j7.js?v=c6790072";
import { initAiCam } from "./aicampanel.js?v=c6790072";
import { initSignals } from "./signalspanel.js?v=c6790072";
import { lockFloor, lockLevel, LOOSE_LOCK_STEPS } from "./trail.js?v=c6790072";
import * as rail from "./guardrail.js?v=c6790072";
import * as gain from "./holdgain.js?v=c6790072";
import * as trailc from "./trailclose.js?v=c6790072";
import * as lossg from "./lossguard.js?v=c6790072";
import * as skipt from "./skiptally.js?v=c6790072";
import { beginWait, offerWait, whyLine } from "./whynot.js?v=c6790072";
import {
  formatUnits,
  isAddress,
  minOut,
  parseUnits,
  percentOf,
} from "./abi.js?v=c6790072";
import {
  esc,
  fmtAge,
  fmtAmount,
  fmtPct,
  fmtPrice,
  fmtSignedUsd,
  fmtUsd,
  fmtUsdFull,
  pctClass,
  safeImageUrl,
  shortAddr,
} from "./format.js?v=c6790072";
import {
  connect,
  disconnect,
  discoverWallets,
  listWallets,
  nativeBalance,
  switchToChain,
  tokenBalance,
  tokenDecimals,
  wallet,
  rpc,
} from "./wallet.js?v=c6790072";
import { executeSwap, quote } from "./swap.js?v=c6790072";
import * as lv from "./levels.js?v=c6790072";
import { axiomUrl } from "./axiom.js?v=c6790072";
import {
  AREAS,
  CURVE_DEX,
  PAPER_AREAS,
  areaStats,
  coinFromText,
  fillDepth,
  inArea,
} from "./areas.js?v=c6790072";
import * as safety from "./safety.js?v=c6790072";
import * as proof from "./proof.js?v=c6790072";
import * as win from "./winner.js?v=c6790072";
import * as early from "./early.js?v=c6790072";
import * as fc from "./forecast.js?v=c6790072";
import * as fcModel from "./forecast-model.js?v=c6790072";
import { SPEEDS, demoWallet, poolFor, waveStrategy } from "./sellplan.js?v=c6790072";
import { initSellDemo } from "./selldemo.js?v=c6790072";
import { initPracticeLab } from "./practicelab.js?v=c6790072";
import { initLaunchDesk } from "./launchdesk.js?v=c6790072";
import * as podcast from "./podcast.js?v=c6790072";
import * as starter from "./starter.js?v=c6790072";
import { Music, moodFor, VOLUMES as MUSIC_VOLS } from "./music.js?v=c6790072";
import { spoken } from "./voice.js?v=c6790072";
import {
  connectSol,
  disconnectSol,
  discover as discoverSol,
  listSolWallets,
  onSolChange,
  solWallet,
} from "./solwallet.js?v=c6790072";
import {
  executeSol,
  getJupKey,
  holdingsSol,
  quoteSol,
  setJupKey,
} from "./solswap.js?v=c6790072";
import * as phantom from "./phantompractice.js?v=c6790072";
import { PHANTOM } from "./phantompractice.js?v=c6790072";
import { initDwell } from "./dwell.js?v=c6790072";
import { initDwellPicks, refreshPicks } from "./dwellpick.js?v=c6790072";

const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

// 🖥 His PC copy (the start file serves it on localhost) trades real coins
// with practice money; prospects get the simulator on the public site
// (Eugenius, 2027-01-02: "create the simulation just for the prospects and
// create another one for me to use on my computer"). A demo or free trial
// opened on the PC still runs on simulated data.
const PC_COPY =
  /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) &&
  !document.documentElement.classList.contains("pwe-demo");
if (PC_COPY && /[?&#]sim(=1)?\b/.test(location.search + location.hash)) {
  const q = new URLSearchParams(location.search);
  q.delete("sim");
  history.replaceState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}${location.hash.replace(/[#&]sim(=1)?\b/, "")}`);
}

// Chain shown: Base or Solana (from the link, else the last choice).
// 📋 ?offer=1 switches the Terminal offer setting on; it trades on Solana.
const OFFER_LINK = /[?&]offer=1\b/.test(location.search);
const CHAIN_BEFORE = store.get("pwe.chain", "solana");
{
  if (OFFER_LINK) {
    store.set("pwe.chain", "solana");
    store.set("pwe.chainSol.v1", true);
  }
  const m = (location.search + location.hash).match(/chain=(base|solana)\b/);
  if (m) store.set("pwe.chain", m[1]);
  // One-time: Solana is his chain ("i want to work off solana ... not base").
  else if (!store.get("pwe.chainSol.v1", false)) {
    store.set("pwe.chainSol.v1", true);
    store.set("pwe.chain", "solana");
  }
  setChain(store.get("pwe.chain", "solana"));
}

const AUTO_TFS = ["30s", "2m"];
// 🛑 Stop-loss 40% under the entry (Eugenius, 2026-12-31: "the stops are too
// tight ... adjust it to 40%"). A book still on the old 15% default moves to
// 40% once; a Stop % he typed himself stays.
const STOP_PCT = 40;
(() => {
  if (store.get("pwe.stop40", false)) return;
  const c = store.get("pwe.stopcfg", null);
  if (c && c.stopPct === 15) store.set("pwe.stopcfg", { ...c, stopPct: STOP_PCT });
  store.set("pwe.stop40", true);
})();
const state = {
  // Chart background: dark, white or grey (🌙 → ☀️ → 🌫). chartLight = not dark.
  chartBg: store.get(
    "pwe.chartBg",
    store.get("pwe.chartLight", false) ? "white" : "dark",
  ),
  chartLight: false,
  pakQuote: store.get("pwe.pak.quote", "usd"), // 🧭 G/R against usd | index
  // Front/back pair code (coin vs USD, like EURUSD) is the default from
  // 2026-12-18 (Eugenius); one-time switch for saved "tf" settings.
  pakMode: (() => {
    if (!store.get("pwe.pak.mode.v2", false)) {
      store.set("pwe.pak.mode.v2", true);
      store.set("pwe.pak.mode", "pair");
    }
    return store.get("pwe.pak.mode", "pair");
  })(),
  // 🧠 Auto reads the market and picks one strategy for the coin. On again for
  // everyone once (Eugenius, 2026-12-26: "so the trader never has to choose").
  stratAuto:
    !store.get("pwe.stratAuto.v2", false) || store.get("pwe.stratAuto", true),
  // 🧭 Only the coin's strategy may buy, no other trigger beside it.
  oneStrat: store.get("pwe.oneStrat", true),
  // 🧭 Which Pakwone codes Auto follows (Eugenius, 2026-12-19): "grrg" =
  // GR long / RG short (his standing rule, default), "ggrr" = GG long / RR short.
  pakFollow: store.get("pwe.pakAlways.v1", true)
    ? "grrg"
    : store.get("pwe.pak.follow", "grrg"),
  // 🧭 Pakwone always (Eugenius, 2026-12-20: "make sure you are using pakwone
  // code - always GR and RG mode GR (Long) and RG (going short)"): every
  // Auto buy needs GR, RG closes an Auto long and opens a practice short.
  pakAlways: store.get("pwe.pakAlways.v1", true),
  myExits: store.get("pwe.myExits", true), // 🎮 exits on his command
  pakAuto: store.get("pwe.pak.strict", false), // non-GR (GG, RR, RG) never buys; strict: only a proven GR; off: unproven GR at half size // GR = 1h then 5m | usd then index
  autoFit: store.get("pwe.autoFit.on", true), // 📌 keep buy + live price in view (on by default since 2026-12-16)
  renkoTrend: store.get("pwe.renkoTrend", true), // 〰 Renko micro-trend line
  stratOverlay: store.get("pwe.stratOverlay", true), // 🗺 plan lines on the chart
  feedSort: store.get("pwe.feedSort", null), // { key, dir } for the coin list
  research: {
    ...research.RESEARCH_DEFAULTS,
    ...store.get("pwe.research", {}),
  },
  researched: store.get("pwe.researched", []), // tokens the trader researched by hand
  hermesR: store.get("pwe.hermes.research", {
    w: { ...research.START_WEIGHTS },
    n: 0,
    learned: [],
  }),
  researchAtEntry: store.get("pwe.research.entries", {}),
  feed: store.get("pwe.early", true) ? "early" : "new",
  tradeBuf: new Map(), // trade id -> trade, for 5-second candles
  tradesSince: null, // from when on (ms) tradeBuf holds every trade
  // ⚖️ Bars under the candles: "pressure" or "volume" (Eugenius, 2026-12-28)
  lowBars: store.get("pwe.lowBars", "pressure"),
  sig: {
    ...signals.DEFAULTS,
    on: false,
    auto: false,
    size: "0.01",
    sizeSol: "0.2",
    maxOpen: 3,
    flash: true,
    flashExit: true, // ⚡ SELL flash closes the whole practice position
    targetExit: true, // 🎯 pattern target reached closes it too
    waveExit: true, // 🌊 first wave topped + a sell sign: close 100% at once
    shadeRule: true, // 🎨 shade color confirms: buy on green, SELL on red
    buyOnlyAtBuy: true, // Auto never buys while the last ⚡ flash is SELL
    brickPct: 0,
    ...store.get("pwe.signals", {}),
    // Eugenius (2026-12-16): pullback signals unchecked normally. The box
    // only shows or hides the raw pullback marks and alerts; the strategies
    // (Hummingbird dart etc.) still read pullbacks, so Auto keeps trading.
    ...(store.get("pwe.sig.offv1", false) ? {} : { on: false }),
  },
  sigSeen: new Set(), // signals already acted on
  announced: new Set(), // signals already announced with a sound and toast
  launch: { ...launch.LAUNCH_DEFAULTS, ...store.get("pwe.launch", {}) },
  launchLines: store.get("pwe.launchLines", true),
  reviewed: store.get("pwe.reviewed", []), // token addresses reviewed together
  gate: null, // { token, total, needsReview } for the selected coin
  ctype: store.get("pwe.ctype", "candles"), // candles | ha | renko
  strategy: store.get("pwe.strategy", "hummingbird"), // hummingbird | custom
  // 🌊 Elliott: "w1" buy close to point 0, SELL at the end of wave 1
  // (Eugenius, 2026-12-19, default) | "w3" buy wave 3 at the 50% pullback.
  elliottMode: store.get("pwe.elliott.mode", "w1"),
  birdOn: store.get("pwe.bird", true),
  sophoOn: store.get("pwe.sopho", true), // JEV Sophonics overlay and panel
  // Coin-name watermark, percent. Eugenius asked for 80% (2026-12-14), so
  // older saved values are lifted to 80 once.
  // One-time 50% (Eugenius, 2026-12-20: "lower the opacity of the watermark
  // to 50%"); the 🎨 setting still changes it after.
  wmOpacity: store.get("pwe.wm50", false)
    ? store.get("pwe.wmOpacity", 50)
    : (store.set("pwe.wm50", true), store.set("pwe.wmOpacity", 50), 50),
  candleShades: store.get("pwe.candleShades", true), // 7-shade momentum candles
  fib: store.get("pwe.fib", false), // 📐 Fibonacci levels + Auto uses them
  scalpi: store.get("pwe.scalpi", true), // ⚡ Scalpi Pro indicator on the chart
  // 🔁 Classic firing (Eugenius, 2026-12-19: "go back to original firing
  // where it worked great"): Pakwone no longer blocks (non-long codes buy at
  // half size, agent snipes skip it) and the bearish-pattern skip is off.
  // Stops, color rule, PWE-coin, mood and slots stay.
  // On by default once (he approved going back if nothing else fired; his
  // skip line still showed "Pakwone skipped MOTACO: code GG").
  devEntry: store.get("pwe.devEntry", true),
  emaBuy: store.get("pwe.emaBuy", true),
  // ▥ Right panel (Eugenius, 2026-12-19: "fix the right side of the chart ...
  // similar to tradingview"): the chart cards stack in a docked side panel.
  rail: store.get("pwe.rail", true),
  emaLines: store.get("pwe.emaLines", true),
  sbox: store.get("pwe.sbox", false), // 📦 Session Boxes (opt-in)
  wave0: store.get("pwe.wave0", true), // 🌊 Wave-0 fast buy (his ask)
  // 🧱 Renko active (Eugenius, 2026-12-20: "can you make that happen on the
  // renko active"): Auto buys only while the last Renko brick is up (trend
  // confirmed), the entry itself still timed on the 1s candles.
  renkoActive: store.get("pwe.renkoActive", true),
  // 👨‍💻 Dev-sell exit and 📦 bundle check (Eugenius, 2026-12-21 "yes").
  devSellExit: store.get("pwe.devSellExit", true),
  bundleCheck: store.get("pwe.bundleCheck", true),
  crowdGate: store.get("pwe.crowdGate", true), // 🧠 five checks before a buy
  // 🐾 Early-wallet watch (Eugenius, 2026-12-22 "yes"): alert only.
  earlyWatch: store.get("pwe.earlyWatch", true),
  // 👑 Top holders and their thumbnails on the chart (Eugenius, 2026-12-22).
  holderPics: store.get("pwe.holderPics", true),
  // 🏷 Their trades on the candles; starts like 👑 was left.
  // Trade tags switched off before 2026-12-26 left these on: off once.
  holderTrades:
    (store.get("pwe.tradeTags", true) || store.get("pwe.tagsOff.v1", false)) &&
    store.get("pwe.holderTrades", store.get("pwe.holderPics", true)),
  // 👥 A tag on every buyer and seller, 2D and 3D (Eugenius, 2026-12-25).
  tradeTags: store.get("pwe.tradeTags", true),
  planScore: store.get("pwe.planScore", true), // 🏁 KEEP / GET RID OF points
  safety: safety.readSafety(store.get("pwe.safety", null)), // 🛡 day and size limits
  fakeMarks: store.get("pwe.fakeMarks", true), // 🚫 FAKE beside weak buy signals
  // 🟢 Buy zone only on the turning views, 3D and Quantum (Eugenius, 2026-12-26)
  buyOnly: store.get("pwe.buyOnly", true),
  // 👛 Wallet address on simulated buys and sells (Eugenius, 2026-12-25)
  simWallets: store.get("pwe.simWallets", true),
  // 🎯 One coin: Auto doesn't move the chart off it (Eugenius, 2026-12-26)
  focus: store.get("pwe.focus", true),
  waveBack: store.get("pwe.wave.back", 38.2),
  waveStep: store.get("pwe.wave.step", 2),
  // 🔓 Gates released (Eugenius, 2026-12-21: "hardgate release ... yes hard
  // block fix it"): the buy checks become advice; Auto still buys. The PWE
  // coin rule, slots, rugged coins and the rug gate (safety check) stay.
  gatesOff: store.get("pwe.gatesOff", true),
  // 🎯 Strategy only (Eugenius, 2027-01-01): practice Auto fires on the
  // picked strategy's own signal, with the add-on gates skipped. Never while
  // 🔴 Live is on.
  stratOnly: store.get("pwe.stratOnly", false),
  rulesCheck: store.get("pwe.rulesCheck", true), // 🧭 pre-buy rules check
  axiom: store.get("pwe.axiom", true), // 🔺 Axiom links (Solana, link only)
  flowBuy: store.get("pwe.flowBuy", true), // ⚡ buy on live order flow
  selfTune: store.get("pwe.selfTune", true), // 🧠 pause losing entry types
  // 🎯 Entry check and measured targets (Eugenius, 2026-12-28).
  smartPlan: store.get("pwe.smartPlan", true),
  // Selling at targets 1-3 goes past 🚨 Rug-only: his choice, 2026-12-28.
  sellTargets: store.get("pwe.sellTargets", true),
  // 💎 After TP1 hold everything instead of selling parts (js/holdgain.js).
  holdGain: store.get("pwe.holdGain", true),
  // 🔴 The red sell shade sells any time in the trade, not only after TP1.
  redAnytime: store.get("pwe.redAnytime", false),
  // ⏳ A snipe may stay open for 30 minutes instead of 10 while it is credible.
  longHold: store.get("pwe.longHold", true),
  // 💸 Auto buys only coins that move at least three times the costs.
  feeGuard: store.get("pwe.feeGuard", true),
  // 🟢 Auto buys only on a green candle of the buy shade or deeper.
  buyMedium: store.get("pwe.buyMedium", true),
  // 📈 Auto buys only when the last closed candle closed over EMA 20 and 50.
  emaGate: store.get("pwe.emaGate", true),
  emaPair: store.get("pwe.emaPair", "10/20"), // 📈 which EMAs the close must clear
  // 🧲 The same, over the point of control (the most traded price).
  pocGate: store.get("pwe.pocGate", true),
  // 🎨 The shades that buy and sell, 1 (white) to 7. He moved the buy from 4 to
  // 3 to 2 to 1 in one afternoon (Eugenius, 2026-12-29: "lets enter on shade
  // number 1 on green"), so both are his to pick.
  buyShade: gain.shadePick(store.get("pwe.buyShade", 1), 1),
  sellShade: gain.shadePick(store.get("pwe.sellShade", 3), 3),
  // 🛤 TP4 and the looser trail on strong momentum (Eugenius, 2026-12-29).
  guardRail: store.get("pwe.guardRail", true),
  maxLoss: store.get("pwe.maxLoss", true), // 🛑 stop-loss fires under rug-only
  secExits: store.get("pwe.secExits", true), // ⏱ his seconds exit rules
  sizeDown: store.get("pwe.sizeDown", true), // 📉 half size while losing
  mevGuard: store.get("pwe.mevGuard", true), // 🛡 MEV guard
  mevFee: store.get("pwe.mevFee", { level: "auto", prio: 0.0005, tip: 0.0005 }),
  highHold: store.get("pwe.highHold", true), // 🏔 High-Cap Dip trades are held
  capSize: store.get("pwe.capSize", true), // 🎒 smaller buys on small coins
  // 🟩 New coins: buy only on mid green getting darker (his rule, 2026-12-21).
  shadeRise: store.get("pwe.shadeRise.v2", false), // held: he asked to go back first
  // 💬 The hummingbird talks: what Auto is doing and why (his ask).
  birdTalk: store.get("pwe.birdTalk", true),
  // 📣 PWE CALL +3 buy (Eugenius, 2026-12-20: "another qualifier to buy is
  // when this area goes buy +3 or higher").
  callBuy: store.get("pwe.callBuy", true),
  ggOk: store.get("pwe.ggOk", true),
  // 🚨 Rug-only exits (Eugenius, 2026-12-20: "do not sell no matter what
  // except when the rug is pulled and give me the option to sell
  // notification when it reached to the top of wave 1").
  rugOnly: store.get("pwe.rugOnly", true),
  // ✅ Confirmed buys (same day: "buy it when the buy signal is accurate"):
  // GR + Renko green + PWE CALL LONG +3 + an entry trigger + safety check.
  strictBuy: store.get("pwe.strictBuy", true),
  begin: store.get("pwe.begin", false), // 🏁 Begin strategy preset
  emaWave: store.get("pwe.emaWave", false), // 🌊 EMA waves preset
  // How Auto closes: "wave" | "targets" | "rug" | "trail", see CLOSE_BY.
  closeBy: store.get("pwe.closeBy", "wave"),
  // 📉 Trailing stop's two numbers (js/trailclose.js).
  trailClose: trailc.trailCfg(store.get("pwe.trailClose", null)),
  // ✅ Confirmed needs all of Renko green, PWE CALL +3 and a trigger (true),
  // or 2 of those 3 (false, default since 2026-12-20 "not much firing").
  // GR/GG and the safety check are always required.
  strictAll: store.get("pwe.strictAll", false),
  fib786: store.get("pwe.fib786.v2", true), // 📐 0.786 entry (his default)
  sboxLen: store.get("pwe.sbox.len", 30), // minutes: 30 | 60
  // 🎵 Background music (opt-in), volume step 0-2.
  music: store.get("pwe.music", false),
  musicVol: store.get("pwe.musicVol", 0),
  levelLines: store.get("pwe.levels.lines", true),
  // 🎙 Two-host podcast play-by-play, once every 30 s (opt-in).
  podcast: store.get("pwe.podcast", false),
  // 📉 Long exits: retracement from the high + pink/dark-red candle.
  longExit: store.get("pwe.longExit", true),
  longRetr: store.get("pwe.longRetr", 38.2),
  // ⏱ Auto candles (Eugenius, 2026-12-19: "create a option buy in seconds of
  // 30 second candle for auto trading instead of 2 minutes"): "30s" | "2m".
  autoTf: AUTO_TFS.includes(store.get("pwe.autoTf", "30s"))
    ? store.get("pwe.autoTf", "30s")
    : "30s",
  whiteRed: store.get("pwe.whiteRed", true),
  // 🕰 Original strategy (Eugenius, 2026-12-19: "bring back the strategy of
  // what we had for last few days"): tonight's extra buy triggers (💉 dev
  // entry, 🎯 consensus buy, 🔥 second firing, 🌊 wave-2 re-buy) stay off.
  original: store.get("pwe.original.v1", true),
  classicFire: store.get("pwe.classicFire.v1", false)
    ? store.get("pwe.classicFire", true)
    : (store.set("pwe.classicFire.v1", true),
      store.set("pwe.classicFire", true),
      true),
  axisMc: store.get("pwe.axisMc", false), // price scale in market cap
  patterns: store.get("pwe.patterns", true), // 🐦 pattern lens on the chart
  pulley: store.get("pwe.pulley", true), // ⚛ quantum position gauge
  // 🎯 PWE AI Agents snipe (practice only): exits, guard limits, watch lists.
  agents: {
    ...agents.AGENT_DEFAULTS,
    operators: "",
    deployers: "",
    tokens: "",
    exclude: "",
    ...store.get("pwe.agents", {}),
  },
  agentsDone: store.get("pwe.agents.done", []), // one decision per token
  // 🛡 rug gate before every auto buy, 🚨 rug-watch on open practice positions
  rug: { ...rug.RUG_DEFAULTS, on: true, ...store.get("pwe.rug", {}) },
  rugWatch: store.get("pwe.rugwatch", {}),
  erp: { ...erp.ERP_DEFAULTS, on: true, ...store.get("pwe.erp", {}) },
  // 🌡 JEV × Hermes market mood: how Auto uses it, Hermes weights, the day line
  moodMode: store.get("pwe.mood.mode", "size"),
  hermes: store.get("pwe.hermes", { w: mood.START_WEIGHTS, learned: [], n: 0 }),
  moodDay: store.get("pwe.mood.day", { day: "", pts: [] }),
  moodAtEntry: store.get("pwe.mood.entries", {}),
  sophoRequire: store.get("pwe.sophoRequire", false), // darts need confluence
  mtf: store.get("pwe.mtf", "multi"), // "multi": confirm on 5m-1h; "single": this chart
  stopCfg: {
    on: true,
    stopPct: STOP_PCT,
    trailPct: 10,
    lock: true, // 🔒 profit lock: the stop tightens as the trade climbs
    devGate: true, // 👨‍💻 new coins: Auto buys only while the dev is buying
    ...store.get("pwe.stopcfg", {}),
  },
  stops: store.get("pwe.stops", {}), // "book|token" -> practice stop
  paper: store.get("pwe.practice", false), // practice wallet on
  // His ask: real-time market data is the default. A saved "sim" choice no longer
  // sticks across page opens; ?sim=1 (or picking it in the menu) still opens practice.
  source: (() => {
    const s = store.get("pwe.source", "gecko");
    // 🚀 PWE coins only stays until another source is picked.
    // 🔥 So does quick practice.
    return s === "sim" && !sim.isPweOnly() && !sim.isQuick() ? "gecko" : s;
  })(), // "gecko" | "dexscreener" | "sim" (this visit only, but see above)
  feedPools: [],
  selected: null,
  // 🔒 Timeframe lock: the page opens on the timeframe he picked last (1s at
  // first) and Auto never changes it. "" = off.
  tf: savedLock(store.get("pwe.tfLock", "1s"))
    ? savedLock(store.get("pwe.tfLock", "1s"))
    : AUTO_TFS.includes(store.get("pwe.autoTf", "30s"))
      ? store.get("pwe.autoTf", "30s")
      : "30s",
  tfLock: savedLock(store.get("pwe.tfLock", "1s")),
  side: "buy",
  slippageBps: store.get("pwe.slippageBps", TRADING.defaultSlippageBps),
  // 🧯 Loss guards for Auto's buys on real coins (lossguard.js)
  lossGuard: lossg.guardCfg(store.get("pwe.lossGuard", {})),
  watch: store.get("pwe.watch", []), // [{ pool, token, symbol }]
  held: store.get("pwe.held", []), // token addresses traded here
  quote: null,
  sellRaw: null, // exact raw amount when a % preset was used
  tokenBal: null,
  tokenDec: null,
  busy: false,
};

const SOURCES = {
  gecko: { name: "GeckoTerminal", mod: api },
  dexscreener: { name: "DEX Screener", mod: dexscreener },
  sim: { name: "Simulated launches", mod: sim },
};
// GeckoTerminal lists fall back to DEX Screener on any error, quietly.
const geckoWithFallback = new Proxy(
  {},
  {
    get:
      (_, k) =>
      async (...args) => {
        try {
          return await api[k](...args);
        } catch (err) {
          if (typeof dexscreener[k] !== "function") throw err;
          return dexscreener[k](...args);
        }
      },
  },
);
const market = () => {
  const mod = (SOURCES[state.source] || SOURCES.gecko).mod;
  return mod === api ? geckoWithFallback : mod;
};
// Launch simulator: practice-only coins generated in the browser.
const isSim = () => state.source === "sim";
const data = () => (isSim() ? sim : api); // candles, trades, token info
// For requests only the coin on screen needs: dropped from the line unsent
// once another coin is opened.
const whileOpen = (p) => () => state.selected?.pool === p.pool;
const simChain = () => state.selected?.chain || "solana";
const isSol = () => !isSim() && CHAIN.key === "solana";
// Raw decimals of the coin you pay with: real SOL has 9; paper books use 18.
const nativeDec = () => (isSol() && !state.paper ? SOLANA.nativeDecimals : 18);
// Prices of coins you hold. DEX Screener first: GeckoTerminal drops these
// background calls while charts are loading, and without a price no stop,
// trail or target can close a trade (2026-12-23: 5 of 5 slots stuck).
const heldLate = new Map(); // token -> { t, px } from GeckoTerminal
async function heldPrices(addresses, pools = {}) {
  const out = await dexscreener.tokenPrices(addresses, pools).catch(() => ({}));
  const left = addresses.filter((a) => !(out[a] > 0));
  if (!left.length) return out;
  // Its answer can take a minute, so wait 3 s and keep it for the next call.
  const late = api
    .tokenPrices(left)
    .then((got) => {
      for (const [a, px] of Object.entries(got))
        if (px > 0) heldLate.set(a, { t: Date.now(), px });
    })
    .catch(() => {});
  await Promise.race([late, new Promise((r) => setTimeout(r, 3_000))]);
  for (const a of left) {
    const had = heldLate.get(a);
    if (had && Date.now() - had.t < 120_000) out[a] = had.px;
  }
  return out;
}
let ethUsdCache = { t: 0, v: null };
// ETH in USD on Base, for practice estimates (WETH price, cached a minute).
async function baseEthUsd() {
  if (Date.now() - ethUsdCache.t < 60_000 && ethUsdCache.v)
    return ethUsdCache.v;
  const weth = "0x4200000000000000000000000000000000000006";
  let v = (await api.tokenPrices([weth]).catch(() => ({})))[weth];
  if (!(v > 0)) {
    const pools = await dexscreener.tokenPools(weth).catch(() => []);
    v = pools.find((x) => x.token.address === weth)?.priceUsd;
  }
  ethUsdCache = { t: Date.now(), v: v || ethUsdCache.v };
  return ethUsdCache.v;
}
let solUsdCache = { t: 0, v: null };
const solUsdKnown = () => (isSol() ? solUsdCache.v : 0);
async function solUsd() {
  if (Date.now() - solUsdCache.t < 60_000 && solUsdCache.v)
    return solUsdCache.v;
  // DEX Screener first: every Solana practice buy waits for this price, and
  // GeckoTerminal's queue can hold it for a long time.
  let v =
    CHAIN.key === "solana" ? await dexscreener.nativeUsd().catch(() => 0) : 0;
  if (!v) {
    const got = await api.tokenPrices([SOLANA.nativeMint]).catch(() => ({}));
    v = got[SOLANA.nativeMint] ?? solUsdCache.v;
  }
  solUsdCache = { t: Date.now(), v };
  return v;
}
// The coin you pay with: ETH on Base live; SOL or ETH in the simulator.
const nativeSym = () =>
  isSim() ? sim.NATIVE[simChain()].symbol : CHAIN.nativeSymbol;
const nativeLabel = () =>
  isSim()
    ? `${nativeSym()} (sim)`
    : isSol()
      ? "SOL"
      : `${CHAIN.nativeSymbol} on ${CHAIN.name}`;
// Practice sizes are set in ETH; Solana sims use about the same dollar size in SOL.
const sizeFor = (ethSize) =>
  (isSim() && simChain() === "solana") || isSol()
    ? String(+(Number(ethSize) * 20).toFixed(4))
    : String(ethSize);
// Practice size for signal and auto buys, in the selected coin's own coin:
// ETH on Base, SOL on Solana (each set in Settings).
const sizeSet = (chain) =>
  Number(
    (isSim() && chain === "solana") || isSol()
      ? (state.sig.sizeSol ?? +(Number(state.sig.size) * 20).toFixed(4))
      : state.sig.size,
  );
// A book with `split` buys an equal share of its starting balance per trade
// (PWE5K: $5,000 ÷ 5 = $1,000 a trade). Over five trades at once the money has
// to cover them all, with 2% left for fees: $5,000 for ten is $490 a trade.
const tradeSize = (chain = simChain()) => {
  const start = Number(paper.startAmount());
  const { split } = BOOKS[state.book] || {};
  const n = maxPick();
  const share = n > 5 ? start / (n * 1.02) : Infinity;
  const size = Math.min(split ? start / split : sizeSet(chain), share);
  return String(split || size === share ? +size.toPrecision(4) : size);
};
const decOf = (token) =>
  isSim() || (isSol() && state.paper)
    ? Promise.resolve(18)
    : isSol()
      ? api.tokenDecimals(token)
      : tokenDecimals(token);
// 📒 Named practice books. "" = the original books (kept as they are);
// "pwe300" = a fresh set starting at $300 worth of SOL/ETH per chain.
const BOOKS = {
  "": { label: "📒 Original practice book", usd: null },
  pwe300: { label: "💵 PWE300 · $300", usd: 300 },
  // Eugenius (2026-12-19): a second $-sized book, $1,000 of SOL (and of ETH
  // on Base), kept apart from PWE300.
  qta1: { label: "🪙 QTA1 · $1,000", usd: 1000 },
  // Eugenius (2026-12-20): "create a paper account of deposit of $5000 USD
  // with 5 trading multiple paper trading" → "name the paper trading to
  // Pakwone and another account to Denise B same amounts": $1,000 a trade,
  // 5 at once, each.
  pakwone: { label: "🧭 Pakwone · $5,000", usd: 5000, split: 5 },
  deniseb: { label: "💼 Denise B · $5,000", usd: 5000, split: 5 },
  // Eugenius (2026-12-28): "create a paper trading account of $5,000", a new
  // one with no trades in it; the same five $1,000 trades as the two above.
  // He named it PKWONE the same day; 🧭 Pakwone above is his older account.
  // Opened only by picking it; 🟢 Buy practice has a PKWONE of its own.
  pwe5000: { label: "💵 PKWONE · new $5,000", usd: 5000, split: 5 },
  // Eugenius (2026-12-28): "add trades to maximum to 10 coins and create a
  // paper trading account and adjust the qty of solana needed": ten trades of
  // $500 need $5,000, and buying and selling all ten costs about $100 in fees.
  // `max`: buys by hand stop at this many coins too, not only Auto's.
  pwe10: {
    label: "🔟 PWE 10 Coins · $5,100 · 10 trades of $500",
    usd: 5100,
    split: 10.2,
    max: 10,
  },
  // 📋 Terminal offer setting: its own account, so its record stays clean and
  // no other one changes. $100 a trade.
  [OFFER.book]: {
    label: `📋 ${OFFER.name} · $1,000`,
    usd: 1000,
    split: 10,
  },
  // 🔥 Opened by the button when the open book can't buy; $50 a trade.
  quick: { label: "🔥 Quick practice · $1,000", usd: 1000, split: 20 },
  // 👻 Eugenius (2026-12-31): a practice wallet tied to his real Phantom
  // wallet: it starts at the SOL really there and follows his deposits, live
  // Jupiter quotes and Solana's real fees price every fill, and nothing is
  // signed or sent (phantompractice.js). Solana only; opened from the 👻 menu.
  [PHANTOM.book]: {
    label: "👻 Phantom practice · your real SOL balance",
    usd: null,
    phantom: true,
  },
  // 🌱 Only for people who came in through the four questions (start.html).
  ...(starter.book ? { starter: starter.book } : {}),
  // 🧪 Ten simulation wallets that trade by themselves, side by side.
  ...Object.fromEntries(
    simWallets.WALLETS.map((w) => [
      w.id,
      { label: w.label, usd: simWallets.START_USD },
    ]),
  ),
};
// This browser has used the terminal before (read before the line below
// marks it): the one-time switches in beginOnce are for these browsers.
const RETURNING = store.get("pwe.bookPak.v1", false);
// One-time: open Pakwone with 5 trades at once (other books kept as they are).
if (!store.get("pwe.bookPak.v1", false)) {
  store.set("pwe.book", "pakwone");
  store.set("pwe.book.v1", true); // the older one-time PWE300 switch
  state.sig.maxOpen = 5;
  store.set("pwe.signals", state.sig);
  store.set("pwe.maxOpen.v2", true);
  store.set("pwe.maxOpen.v3", true);
  store.set("pwe.maxOpen.v5", true);
  store.set("pwe.bookPak.v1", true);
}
// ♻ Reset every practice account (Eugenius, 2026-12-20 "reset all please",
// 2026-12-21 "reset all accounts"): every paper book on every chain, live and
// simulator (Pakwone, Denise B and the others) starts again at its own
// amount with no trades. The old books are kept as a backup in this browser
// (`pwe.resetAll.backup`). Runs once per version flag, or from the
// ♻ Reset all accounts button (which then reloads every open window).
function wipeAllBooks() {
  const backup = {};
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i) || "";
      if (
        !/^pwe\.(paper(\.|$)|devcopy\.book\.|bookSince\.|bookStart\.)/.test(k)
      )
        continue;
      if (/^pwe\.(paper(\.|$)|devcopy\.book\.)/.test(k))
        backup[k] = localStorage.getItem(k);
      localStorage.removeItem(k);
    }
    state.stops = {};
    state.rugWatch = {};
    store.set("pwe.stops", {});
    store.set("pwe.rugwatch", {});
    store.set("pwe.journal.backup", null);
    store.set("pwe.simWallets", null);
    const flag = store.get("pwe.winner", null);
    if (flag) backup["pwe.winner"] = JSON.stringify(flag);
    store.set("pwe.winner", null);
  } catch {
    /* private mode */
  }
  if (Object.keys(backup).length)
    store.set("pwe.resetAll.backup", {
      at: new Date().toISOString(),
      books: backup,
    });
}
window.pweResetBackup = () => store.get("pwe.resetAll.backup", null);
if (!store.get("pwe.resetAll.v2", false)) {
  store.set("pwe.resetAll.v1", true);
  store.set("pwe.resetAll.v2", true);
  wipeAllBooks();
}
state.book = store.get("pwe.book", "");
if (!(state.book in BOOKS)) state.book = "";
// ⧉ Split screen (Eugenius, 2026-12-20: "split screens in 2 and show 2
// accounts being auto trade"): split.html opens two terminals, each with
// ?book=<name>. That window trades only its own book: it keeps only its own
// stops and rug watches and merges its saves with the other window's.
const URL_BOOK = (location.search.match(/[?&]book=(\w+)/) || [])[1] || "";
const SPLIT_BOOK = URL_BOOK in BOOKS && URL_BOOK ? URL_BOOK : "";
if (SPLIT_BOOK) state.book = SPLIT_BOOK;
const ownEntry = (x) =>
  !SPLIT_BOOK || String(x?.book || "").endsWith(`.${SPLIT_BOOK}`);
const ownOnly = (o) =>
  Object.fromEntries(Object.entries(o || {}).filter(([, v]) => ownEntry(v)));
function mergeSave(key, mine) {
  if (!SPLIT_BOOK) return store.set(key, mine);
  const others = Object.fromEntries(
    Object.entries(store.get(key, {}) || {}).filter(([, v]) => !ownEntry(v)),
  );
  store.set(key, { ...others, ...mine });
}
if (SPLIT_BOOK) {
  state.stops = ownOnly(state.stops);
  state.rugWatch = ownOnly(state.rugWatch);
  document.documentElement.dataset.splitBook = SPLIT_BOOK;
}
const bookKeyFor = (base) => (state.book ? `${base}.${state.book}` : base);
// A $-sized book whose live price wasn't known yet: rough price for now
// (ETH $3000, SOL $150, or the last one seen), fixed when the book opens.
const ROUGH_USD = { "pwe.paper": 3000, "pwe.paper.solana": 150 };
function bookStart(base, fallback) {
  if (!state.book) return fallback;
  // 👻 Starts at the real Phantom balance, set when it is first read; no
  // made-up amount, so 0 until then (and on Base, which it doesn't cover).
  if (BOOKS[state.book]?.phantom)
    return store.get(`pwe.bookStart.${bookKeyFor(base)}`, "0");
  const saved = store.get(`pwe.bookStart.${bookKeyFor(base)}`, null);
  if (saved !== null) return saved;
  const usd = BOOKS[state.book]?.usd;
  if (!usd) return fallback;
  const px =
    (base === "pwe.paper" ? ethUsdCache.v : null) ||
    ROUGH_USD[base] ||
    sim.NATIVE[base.split(".").pop()]?.usd;
  return px ? (usd / px).toFixed(6) : fallback;
}
function useSimBook(ch) {
  const base = `pwe.paper.sim.${ch}`;
  paper.useBook(bookKeyFor(base), bookStart(base, sim.NATIVE[ch].start));
}
function syncBook() {
  if (isSim()) useSimBook(simChain());
  else if (isSol())
    paper.useBook(
      bookKeyFor("pwe.paper.solana"),
      bookStart("pwe.paper.solana", "20"),
    );
  else
    paper.useBook(
      bookKeyFor("pwe.paper"),
      bookStart("pwe.paper", paper.START_ETH),
    );
}
// Starting balances for a $-sized book: $ ÷ the coin's USD price, per chain.
async function prepareBook(name) {
  const usd = BOOKS[name]?.usd;
  if (!usd) return;
  // Live prices, but never wait more than 4 s for them.
  const live = (fn) =>
    Promise.race([
      fn().catch(() => null),
      new Promise((r) => setTimeout(() => r(null), 4000)),
    ]);
  const [eth, sol] = await Promise.all([live(baseEthUsd), live(solUsd)]);
  const prices = {
    "pwe.paper.sim.solana": sim.NATIVE.solana.usd,
    "pwe.paper.sim.base": sim.NATIVE.base.usd,
    "pwe.paper": eth,
    "pwe.paper.solana": sol,
  };
  for (const [base, px] of Object.entries(prices)) {
    const key = `${base}.${name}`;
    if (store.get(`pwe.bookStart.${key}`, null) !== null) continue;
    if (!(px > 0)) continue; // live price unknown: set on a later switch
    store.set(`pwe.bookStart.${key}`, (usd / px).toFixed(6));
  }
}
const knowsStart = (name) =>
  store.get(
    `pwe.bookStart.${isSim() ? `pwe.paper.sim.${simChain()}` : isSol() ? "pwe.paper.solana" : "pwe.paper"}.${name}`,
    null,
  ) !== null;
async function setBook(name, { quiet = false } = {}) {
  if (BOOKS[name]?.phantom && !phantomReady()) {
    if ($("book-pick")) $("book-pick").value = state.book;
    return toast(
      isSol()
        ? "👻 Connect Phantom first: hover the 👻 Phantom practice button at the top and rest on Connect Phantom"
        : "👻 Phantom practice is for Solana. Pick Solana as the chain first",
      "error",
    );
  }
  // 🧪 A simulation wallet needs no live prices, so it opens at once.
  if (!simWallets.isWallet(name)) await prepareBook(name);
  // Its coins are counted from today's price, so without one it stays shut.
  if (BOOKS[name].max && !knowsStart(name)) {
    if ($("book-pick")) $("book-pick").value = state.book;
    return toast(
      `${BOOKS[name].label.split(" · ")[0]} needs the live ${nativeSym()} price to work out how much ${nativeSym()} you get. Pick it again in a moment`,
      "error",
    );
  }
  state.book = name;
  if (!SPLIT_BOOK) store.set("pwe.book", name);
  syncBook();
  const sel = $("book-pick");
  if (sel) sel.value = name;
  paintMaxOpen();
  refreshTokenBalance?.();
  loadPortfolio?.();
  const { usd, split, max } = BOOKS[name];
  if (!quiet && max)
    toast(
      `${BOOKS[name].label.split(" · ")[0]}: ${paper.startAmount()} ${nativeSym()} to start ($${usd.toLocaleString("en-US")}). Each trade is ${tradeSize()} ${nativeSym()} ($${Math.round(usd / split)}), up to ${max} coins at once, and about $${usd - Math.round(usd / split) * max} is there for fees. The other book is kept as it is.`,
      "ok",
    );
  else if (!quiet)
    toast(
      `${BOOKS[name].label}: ${paper.startAmount()} ${nativeSym()} to start${name ? "" : ""}. The other book is kept as it is.`,
      "ok",
    );
}
function bindBooks() {
  const sel = $("book-pick");
  if (!sel) return;
  sel.innerHTML = Object.entries(BOOKS)
    .map(([k, b]) => `<option value="${k}">${esc(b.label)}</option>`)
    .join("");
  sel.value = state.book;
  sel.addEventListener("change", () => setBook(sel.value));
  if (SPLIT_BOOK) sel.disabled = true; // one book per split-screen half
  // Eugenius asked (2026-12-16) to start Auto on a fresh $300 book named
  // PWE300 and keep the existing one: switch once, on the first load.
  if (!store.get("pwe.book.v1", false)) {
    store.set("pwe.book.v1", true);
    setBook("pwe300", { quiet: true }).then(() =>
      notify(
        `💵 New practice book PWE300: $300 (${paper.startAmount()} ${nativeSym()}). Your earlier practice book is saved: switch back in the 📒 journal.`,
        "review",
      ),
    );
  }
}

// ---------- toasts ----------
// 🔕 Hidden (Shift+N, remembered): cards are counted instead of shown.
let notesHidden = store.get("pwe.notesHidden", false) === true;
let missed = 0;
let missedLast = []; // the newest few, to bring back
function paintNotes() {
  const b = $("notes-btn");
  b.textContent = notesLabel(notesHidden, missed);
  b.classList.toggle("on", notesHidden);
  b.setAttribute("aria-pressed", String(notesHidden));
}
function setNotesHidden(on, save = true) {
  if (on === notesHidden) return;
  notesHidden = on;
  if (save) store.set("pwe.notesHidden", on);
  const back = missedLast;
  missed = 0;
  missedLast = [];
  if (on)
    for (const el of document.querySelectorAll(
      "#toasts .toast:not(.error, .real)",
    ))
      el.remove();
  else for (const args of back) toast(...args);
  paintNotes();
}
function bindNotes() {
  $("notes-btn").addEventListener("click", () => setNotesHidden(!notesHidden));
  // Split-screen halves and other open tabs follow.
  addEventListener("storage", (e) => {
    if (e.key === "pwe.notesHidden")
      setNotesHidden(e.newValue === "true", false);
  });
  paintNotes();
}
function toast(message, kind = "info", link) {
  if (notesHidden && !showsWhileHidden(kind)) {
    missed++;
    missedLast = [...missedLast, [message, kind, link]].slice(-RESTORE);
    return paintNotes();
  }
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.innerHTML =
    esc(message) +
    (link
      ? ` <a href="${esc(link)}" target="_blank" rel="noopener">View</a>`
      : "");
  $("toasts").append(el);
  setTimeout(() => el.remove(), kind === "error" ? 9000 : 6000);
}

// A soft notification with a sound cue: tells what just happened.
// 🔔 Chimes (Eugenius, 2026-12-19): a firing chime when a trade opens and a
// closing chime when one closes, before the profit/loss sound.
state.chimes = store.get("pwe.chimes", true);
function notify(message, sound, link, kind = "soft") {
  toast(message, kind, link);
  podcastEvent(message, sound);
  // (try: notify can run before the bird is set up)
  try {
    if (state.birdTalk && ["buy", "profit", "loss", "sell"].includes(sound)) {
      bird?.say(String(message).slice(0, 140), 9000);
      birdCoachLast = { text: "", at: Date.now() };
    }
  } catch {}
  const how = { sound, real: /\breal\b/.test(kind) };
  const closing = ["profit", "loss", "sell"].includes(sound);
  // Minimum announcements: the other notices stay on screen, without a tone.
  const audible = announceAll() || isImportant(message, how);
  if (audible && state.chimes && sound === "buy") sounds.fire?.();
  else if (audible && state.chimes && closing) sounds.close?.();
  const later = state.chimes && closing ? 650 : 0;
  setTimeout(() => {
    if (sound === "profit") {
      if (audible) sounds.win();
      winBurst();
    } else if (audible && !(state.chimes && sound === "buy")) sounds[sound]?.();
  }, later);
  callOut(message, how);
}

// 🔵 Big "Auto closed" pop-up in the Quantum node style: the result in the
// middle, nodes and links around it. Practice positions only.
function quantumPop(symbol, token, reason) {
  const g = paper.positions(paper.closed()).find((x) => x.token === token);
  const pnl = g?.pnlUsd;
  const pct = g?.costUsd > 0 ? (g.pnlUsd / g.costUsd) * 100 : null;
  const rug = /rug/i.test(reason || "");
  const win = pnl > 0;
  const emoji = rug ? "🚨" : win ? "💰" : pnl < 0 ? "🛑" : "⚪";
  const kind = rug ? "rug" : win ? "win" : "loss";
  const host = $("chart-area");
  const box = document.createElement("div");
  box.className = `qpop ${kind}`;
  box.setAttribute("role", "status");
  const nodes = ["🐦", "📈", "🛡", "⚡", "🎯", "💎", "🔍", "⏱"];
  box.innerHTML =
    `<div class="qpop-field">` +
    nodes
      .map((e, i) => {
        const ang = (i / nodes.length) * 360;
        return `<i class="qpop-link" style="transform:rotate(${ang}deg)"></i><b class="qpop-node" style="transform:rotate(${ang}deg) translate(130px) rotate(${-ang}deg);animation-delay:${i * 0.06}s">${e}</b>`;
      })
      .join("") +
    `<div class="qpop-core"><span class="qpop-emoji">${emoji}</span></div></div>` +
    `<div class="qpop-text"><small>🤖 AUTO CLOSED · practice</small><b>${esc(symbol)}</b>` +
    `<span class="qpop-pnl">${Number.isFinite(pnl) ? `${pnl >= 0 ? "+" : "−"}${fmtUsdFull(Math.abs(pnl))}${pct != null ? ` (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)` : ""}` : ""}</span>` +
    `<small>${esc(reason || "")}</small></div>`;
  (host || document.body).append(box);
  box.addEventListener("click", () => box.remove());
  setTimeout(() => box.classList.add("out"), 3800);
  setTimeout(() => box.remove(), 4500);
}

// ❄️ Freeze: Auto stops buying and changing coins, and the lists hold still,
// so the screen can be read. Exits, stops and the rug alarm never look at it.
// Kept in memory only, so a reload starts unfrozen.
let frozenAt = 0;
const frozen = () => frozenAt > 0;
// Banners he closed with ✕. Hiding one changes nothing about trading.
let bannersHidden = readHidden(store.get("pwe.bannersHidden", null));
const bannersOn = () => !bannersHidden.freeze && !bannersHidden.hold;
// Auto may look for and make new buys right now.
const autoLive = () => !!state.sig.auto && !frozen();
function paintFreeze() {
  const on = frozen();
  document.body.classList.toggle("frozen", on);
  for (const b of document.querySelectorAll("[data-freeze]")) {
    b.textContent = on ? "▶ Unfreeze" : "❄️ Freeze";
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
  paintChartState();
  // The strip over the chart says it bigger: the floating bar is for when the
  // strip can't be seen (no coin open, scrolled away, ERP full page).
  $("freeze-bar").hidden = !on || bannersHidden.freeze || chartStateSeen();
  if (!on) return;
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  $("freeze-time").textContent = frozenFor(Date.now() - frozenAt);
  $("freeze-text").textContent = frozenText({ auto: !!state.sig.auto, open });
}
// ❄️🏔 The strip on top of the chart and the frame around it: frozen, held, or
// both. It has its own row, so it never covers a candle or a card.
function paintChartState() {
  const p = state.selected;
  const on = frozen();
  const s = p ? state.stops[stopId(paper.bookKey(), p.token.address)] : null;
  const hold = holdState({
    trade: s,
    strategy: state.strategy,
    highHold: state.highHold,
    stopPct: s ? ownStopPct(s) : 0,
    cfg: highcap.HIGH_CAP,
  });
  const area = $("chart-area");
  area.classList.toggle("is-frozen", !!p && on);
  area.classList.toggle("is-held", !!p && !on && !!hold?.on);
  const showFreeze = on && !bannersHidden.freeze;
  const showHold = !!hold && !bannersHidden.hold;
  $("chart-state").hidden = !p || (!showFreeze && !showHold);
  if ($("chart-state").hidden) return;
  $("cst-freeze").hidden = $("cst-off").hidden = !showFreeze;
  if (showFreeze) {
    $("cst-time").textContent = frozenFor(Date.now() - frozenAt);
    const text = state.sig.auto
      ? "Auto makes no new buys"
      : "Auto is off, the lists stay still";
    if ($("cst-freeze-text").textContent !== text)
      $("cst-freeze-text").textContent = text;
  }
  $("cst-hold").hidden = !showHold;
  if (!showHold) return;
  $("cst-hold").classList.toggle("on", hold.on);
  // Written only on a change, so screen readers don't repeat it every second.
  if ($("cst-hold-title").textContent !== hold.title)
    $("cst-hold-title").textContent = hold.title;
  if ($("cst-hold-text").textContent !== hold.text)
    $("cst-hold-text").textContent = hold.text;
}
function chartStateSeen() {
  const el = $("chart-state");
  if (el.hidden || $("erp").classList.contains("fullpage")) return false;
  const r = el.getBoundingClientRect();
  return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
}
function setBannersHidden(next, save = true) {
  bannersHidden = readHidden(next);
  if (save) store.set("pwe.bannersHidden", bannersHidden);
  paintFlag("banners", bannersOn());
  paintFreeze();
}
function hideBanner(which) {
  setBannersHidden({ ...bannersHidden, [which]: true });
  toast("Banner hidden. 🏷 Banners above the chart brings it back", "soft");
}
function setFreeze(on) {
  if (on === frozen()) return;
  frozenAt = on ? Date.now() : 0;
  if (!on) {
    // Anything lined up before the freeze is old news: look again from now.
    scan.fireNext = null;
    scan.emaPending = null;
    scan.next = Date.now();
    loadFeed({ quiet: true });
    renderUpnext();
  }
  paintFreeze();
  paintAutoState();
  paintWmAuto();
  renderScan();
}
function bindFreeze() {
  for (const b of document.querySelectorAll("[data-freeze]"))
    b.addEventListener("click", () => setFreeze(!frozen()));
  for (const id of ["freeze-off", "cst-off"])
    $(id).addEventListener("click", () => setFreeze(false));
  for (const which of ["freeze", "hold"])
    $(`cst-${which}-x`).addEventListener("click", () => hideBanner(which));
  // Split-screen halves and other open tabs follow.
  addEventListener("storage", (e) => {
    if (e.key === "pwe.bannersHidden")
      setBannersHidden(store.get("pwe.bannersHidden", null), false);
  });
  setInterval(() => (frozen() ? paintFreeze() : paintChartState()), 1000);
  paintFreeze();
}

// ⚠️ Heads-up: when a coin turns "ready" in Auto's queue, warn before Auto
// may trade it (each coin at most once every 5 minutes).
const headsUp = new Map();
function headsUpTick() {
  if (!autoLive()) return;
  const now = Date.now();
  const ready = [];
  for (const p of upnextList()) {
    const r = upnext.readiness(
      p,
      researchVerdict(p.token.address)?.verdict || null,
      minLiqFor(p),
    );
    if (r.level !== "ready") continue;
    if (now - (headsUp.get(p.pool) || 0) < 300_000) continue;
    headsUp.set(p.pool, now);
    ready.push(p);
  }
  if (!ready.length) return;
  const names = ready.map((p) => p.token.symbol).join(", ");
  toast(
    `⚠️ Heads-up: Auto may trade ${names} next (ready in the queue; it still needs a strategy signal and the rug gate). Practice only.`,
    "warn",
  );
  if (announceAll()) {
    sounds.review?.();
    say(`Heads up. Auto may trade ${names} next.`);
  }
}

// Emoji rising up the screen for a winning trade.
function winBurst() {
  const box = document.createElement("div");
  box.className = "win-burst";
  const emoji = ["💰", "🎉", "🚀", "💎", "🤑", "🐦", "✨", "🏆"];
  for (let i = 0; i < 16; i++) {
    const e = document.createElement("span");
    e.textContent = emoji[i % emoji.length];
    e.style.left = `${5 + Math.random() * 90}%`;
    e.style.animationDelay = `${Math.random() * 0.5}s`;
    box.append(e);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3200);
}

// ---------- auto scan: Auto mode works through the screener by itself ----------
// Each candidate opens on the chart for a while so the whole check runs on it:
// launch scorecard, Multi-level, Hummingbird Hover. A dart buys with the
// practice wallet only (see practiceBuyNow's limits).
// Faster selection between trades (Eugenius, 2026-12-20: "analyze as fast
// as possible between trades selection"): 25 s per coin live (was 45 s), and
// a coin that can't be bought under his rules (a readable non-GR code, or the
// 🧱 Renko trend down) is left after 8 s once its candles are in.
// 🏔 High-Cap Dip coins get longer: 5m candles and the safety check first.
const SCAN_DWELL = () => (isSim() ? 6_000 : highHunt() ? 20_000 : 8_000); // his "speed up the scan"
const SCAN_FAST = () => (isSim() ? 2_000 : 2_500);
function scanFastSkip(now) {
  const sel = state.selected;
  if (highHunt()) return false; // 🏔 a coin in its dip isn't rising yet
  if (!sel || scan.fireNext || scan.readyHold === sel.pool) return false;
  if (now - (scan.seen.get(sel.pool) || 0) < SCAN_FAST()) return false;
  // His "scan for another winner instead of watch the sale" (2026-12-21).
  if (paper.tokenBalance(sel.token.address) > 0n)
    return `${sel.token.symbol} bought: stops run in the background`;
  if (lastRows.length < 3) {
    // No candles yet: the live order flow decides (⚡ Flow).
    const f = state.flowBuy ? flowRead(sel) : null;
    return f && !f.ok ? `${sel.token.symbol}: ${f.why}` : false;
  }
  const code = pakFor(sel)?.code || "";
  if (state.pakAlways && code && !code.includes("–") && !longOk(code))
    return `${sel.token.symbol} is ${code}`;
  if (state.renkoActive && !renkoConfirm(lastRows).up)
    return `${sel.token.symbol} Renko down`;
  return false;
}
const SCAN_MIN_LIQ = 5_000;
// 🚀 Simulated PWE launches start from a 2 SOL pool (about $720), under
// Auto's $5K floor; for practice they're exempt, so the algorithms can be
// watched on them. Real coins keep the floor.
const minLiqFor = (p) => (p?.pweSim || p?.pumpFun ? 0 : SCAN_MIN_LIQ);
// Bonding-curve launches (pump.fun, Meteora DBC, LaunchLab…) show no pool
// liquidity in the data; their market cap stands in (HITLER, 2026-12-21).
const liqOk = (p) =>
  !p?.liquidity && CURVE_DEX.test(p?.dex || "")
    ? (p.marketCap || p.fdv || 0) >= SCAN_MIN_LIQ
    : (p?.liquidity ?? 0) >= minLiqFor(p);
// 🌊 EMA waves: the coin the plan is on, see ewTick().
const EW_TF = "15s";
const EMA_WAVE_TITLE = `🌊 EMA waves: buy when a candle closes above the EMA ${emaw.EMA_WAVE.lens.join(" and ")} (wave 0), sell at the end of wave 1, buy again when wave 2 ends, sell at the end of wave 3, then the next coin. Nothing else buys while it is on. Click again to put your settings back. Practice only`;
let ew = store.get("pwe.emaWave.run", null); // { p, book, run }
let ewDone = store.get("pwe.emaWave.done", []); // tokens traded through wave 3
let ewLast = null; // the finished one, for the lines on its chart
let ewBuying = ""; // pool of the buy being made, so its stop knows the plan
const scan = {
  idx: 0,
  next: 0,
  pausedUntil: 0,
  why: "",
  seen: new Map(),
  watch: new Map(), // pool -> { p, until }: close to a buy, revisit
  decided: "", // 🏁 the launch on screen that was checked and not bought
  pick: store.get("pwe.pick", ""), // 🎯 the coin you opened yourself
  freed: "", // 🎯 the coin Next coin was pressed on
  since: 0, // 🎯 when the coin on screen came up, or its trade closed
  held: "", // 🎯 book and pool of the last trade seen open on screen
  pickAt: store.get("pwe.pickAt", 0), // 🎯 when you opened it
  passed: new Set(), // 🎯 open trades you pressed Next coin on
};
// Auto put this coin on screen and hasn't bought it: it may leave in seconds.
const lookingOnly = (p) =>
  autoLive() &&
  scan.pick !== p.pool &&
  paper.tokenBalance(p.token.address) === 0n;
// Auto can't buy the coin on screen now, or another coin's move is starting:
// no reason to keep looking at it.
function ruledOut(p) {
  if (scan.fireNext || scan.decided === p.pool) return true;
  if (lastRows.length < 3 || rowsKey(lastRows) === oldRows) return false;
  if (typeof scanFastSkip(Date.now()) === "string") return true;
  if (!state.smartPlan || isSim() || p.pweSim || state.begin) return false;
  const rows =
    secFallback.pool === p.pool && secFallback.rows.length
      ? secFallback.rows
      : lastRows;
  const c = smart.entryCheck(smart.toMinutes(rows));
  return c.known && !c.ok;
}
// Auto's open trades on other coins, the newest first.
function tradesElsewhere() {
  const open = paper.holdings().filter((h) => h.amount > 0n);
  for (const a of scan.passed)
    if (!open.some((h) => h.address === a)) scan.passed.delete(a);
  return open
    .filter(
      (h) =>
        h.address !== state.selected?.token.address &&
        !scan.passed.has(h.address),
    )
    .sort((a, b) => String(b.openedAt).localeCompare(String(a.openedAt)));
}
// A trade on this coin closed after it came on screen or you picked it. The
// journal is asked too: the page may have been reloaded since.
function tradeClosed(p) {
  if (scan.held === `${paper.bookKey()}|${p.pool}`) return true;
  return (
    scan.pick === p.pool &&
    paper
      .closed()
      .some(
        (t) =>
          t.token === p.token.address && Date.parse(t.closedAt) > scan.pickAt,
      )
  );
}
// 🎯 Why Auto has to stay on the coin on screen (js/focus.js), "" when free.
function focusStay(now = Date.now()) {
  const p = state.selected;
  const held = !!p && paper.tokenBalance(p.token.address) > 0n;
  if (held) {
    scan.since = now;
    scan.held = `${paper.bookKey()}|${p.pool}`;
  }
  // 🏁 He got rid of its plan: Auto doesn't wait there, but opening it by hand
  // leaves 30 seconds to press Undo.
  const gone = !!p && !held && planDropped(p.token.address);
  return stayOn({
    on: state.focus,
    pool: p?.pool,
    pick: gone ? "" : scan.pick,
    held,
    closed: !!p && !held && tradeClosed(p),
    active: tradesElsewhere().length > 0,
    dead: !!p && rowsKey(lastRows) !== oldRows && crashed(lastRows),
    wave: !!p && ew?.p.pool === p.pool,
    rugged: !!p && rugged.has(p.token.address),
    freed: scan.freed,
    since: scan.since,
    now,
    no: !!p && (gone || ruledOut(p)),
  });
}
// Not even a better coin may take the chart now. After its first 30 seconds a
// coin that is only being looked at, or was just sold, may be left for one.
function focusHolds(now = Date.now()) {
  const { why } = focusStay(now);
  if (why !== "look" && why !== "closed") return !!why;
  return now - scan.since < LOOK_MIN_MS;
}
function focusPick(pool) {
  scan.pick = pool;
  scan.pickAt = pool ? Date.now() : 0;
  scan.freed = "";
  store.set("pwe.pick", pool);
  store.set("pwe.pickAt", scan.pickAt);
}
// The pick is over, or Auto would stop on this coin for good the next time its
// round brings it back here. The 🌊 plan ends like this: the chart still stays
// its 30 to 60 seconds after the last sale.
function focusUnpick() {
  if (!scan.pick || scan.pick !== state.selected?.pool) return;
  scan.pick = "";
  store.set("pwe.pick", "");
}
// Next coin: Auto may leave at once.
function focusFree() {
  scan.freed = state.selected?.pool || "";
  const a = state.selected?.token.address;
  if (a && paper.tokenBalance(a) > 0n) scan.passed.add(a);
  focusUnpick();
}
window.pweFocus = () => ({
  pool: state.selected?.pool || "",
  token: state.selected?.token.address || "",
  rugged: rugged.has(state.selected?.token.address),
  pick: scan.pick,
  ...focusStay(),
});

// Coins Auto never spends time on: ones whose list check says ⛔ gibberish,
// and fake-looking pools (huge "liquidity" with almost no volume, or a
// 5-minute move over 10,000%, which is a broken price, not a pump).
function autoJunk(p) {
  // 🚀 Simulated PWE launches have no website or socials to check.
  if (p.pweWatch || p.pweSim) return false;
  if (researchVerdict(p.token?.address)?.verdict === "gibberish") return true;
  const liq = p.liquidity ?? 0;
  const vol = p.volume?.h24 ?? p.volume?.h1 ?? 0;
  if (liq >= 1_000_000 && vol < liq * 0.002) return true;
  return Math.max(p.change?.m5 ?? 0, p.change?.h1 ?? 0) > 10_000;
}

function scanCandidates(pools = state.feedPools) {
  const held = new Set(
    paper
      .holdings()
      .filter((h) => h.amount > 0n)
      .map((h) => h.address),
  );
  return pools
    .filter(
      (p) =>
        !p.placeholder &&
        liqOk(p) &&
        // 🏔 High-Cap Dip looks at big, older coins, rising or not.
        (highHunt() ? highFit(p).ok : (p.change?.m5 ?? 0) > 0) &&
        !autoLate(p) &&
        !autoJunk(p) &&
        !held.has(p.token.address),
    )
    .sort(
      (a, b) =>
        // Least recently checked first, then the strongest 5-minute move.
        (scan.seen.get(a.pool) || 0) - (scan.seen.get(b.pool) || 0) ||
        (b.change?.m5 ?? 0) - (a.change?.m5 ?? 0),
    );
}

// 🌱 Early coins (Eugenius, 2026-12-25: "the coins listed are already down, so
// we are too late"): js/early.js says where each coin is in its run. The lists
// and Auto put coins that just started rising or are in pre-launch first and
// leave dead and falling ones out. It only chooses what to look at: every buy
// check, the rug gate and the caps run afterwards, unchanged.
state.early = store.get("pwe.early", true);
const priceTrack = new early.PriceTrack();
const earlyLast = new Map(); // pool -> its newest numbers from any list
function earlySee(pools) {
  const now = Date.now();
  for (const p of pools) {
    if (!p?.pool || p.placeholder) continue;
    priceTrack.see(p, now);
    earlyLast.delete(p.pool);
    earlyLast.set(p.pool, p);
  }
  for (const k of earlyLast.keys()) {
    if (earlyLast.size <= 400) break;
    earlyLast.delete(k);
  }
  forecastSee(pools, now);
}

// 🔮 Forecast (Eugenius, 2026-12-25: "for each coin, show forward-looking
// probabilities ... with a confidence level, and let Auto use them when
// ranking and choosing coins"). js/forecast.js does the sums. Auto skips coins
// with a high crash chance and orders the rest by it; it opens no gate: the
// rug check, the caps and every buy check still run.
state.forecast = store.get("pwe.forecast", true);
const fcLogs = Object.fromEntries(
  ["real", "sim"].map((k) => [
    k,
    new fc.ForecastLog(store.get(`pwe.forecast.log.${k}`, null)),
  ]),
);
const fcKind = (p) => (p.sim ? "sim" : "real");
const fcOnSol = (p) => p.sim || CHAIN.key === "solana";
function forecastFor(p) {
  if (!state.forecast || !p || p.placeholder) return null;
  const k = fcKind(p);
  return fc.forecast(earlyLast.get(p.pool) || p, {
    model: fcModel[k],
    track: priceTrack.read(p.pool),
    live: fcLogs[k].stats(),
    foreign: !fcOnSol(p),
  });
}
const forecastAvoid = (p) =>
  !highHunt() && fc.avoid(forecastFor(p), fcModel[fcKind(p)]);
// Every reading also settles older forecasts and starts a new one.
let fcSaveAt = 0;
function forecastSee(pools, now = Date.now()) {
  if (!state.forecast) return;
  for (const p of pools) {
    if (!p?.pool || p.placeholder || !fcOnSol(p)) continue;
    const k = fcKind(p);
    fcLogs[k].see(p, now);
    fcLogs[k].note(p, forecastFor(p), fcModel[k].base, now);
  }
  if (now - fcSaveAt < 15_000) return;
  fcSaveAt = now;
  for (const k in fcLogs) store.set(`pwe.forecast.log.${k}`, fcLogs[k]);
}
// Coins that dropped off the lists (often the ones that died) are looked up
// when their ten minutes are over, so the score isn't made of survivors only.
async function forecastSettle() {
  if (!state.forecast || document.hidden || frozen()) return;
  const k = isSim() ? "sim" : "real";
  if (k === "real" && CHAIN.key !== "solana") return;
  const due = fcLogs[k].due().slice(0, 30);
  if (!due.length) return;
  const list = await (isSim() ? sim : dexscreener)
    .getPools(due)
    .catch(() => []);
  for (const p of list) fcLogs[k].see(p);
}
const fcWhat = (p, f) =>
  `Chances for the next 10 minutes: up 5% or more ${Math.round(f.up * 100)}%, about flat ${Math.round(f.flat * 100)}%, down 5% or more ${Math.round(f.down * 100)}%, crash or rug (half the price or the liquidity gone) ${Math.round(f.rug * 100)}%. Confidence ${f.confidence}: ${f.why}. From how ${p.sim ? "simulated" : "recorded"} coins with similar numbers did; not a promise about this one`;
const forecastChip = (p) => {
  const f = forecastFor(p);
  return f
    ? `<span class="fc-line ${f.confidence}${fc.avoid(f, fcModel[fcKind(p)]) ? " bad" : ""}" title="${esc(fcWhat(p, f))}">🔮 ${fc.forecastLine(f)}</span>`
    : "";
};
function forecastCard(p) {
  if (!state.forecast) return "";
  const f = forecastFor(p);
  if (!f)
    return `<div class="fc-card"><small>🔮 Next 10 min</small><b class="muted">No trades in 5 min</b></div>`;
  const bar = [
    ["up", f.up],
    ["flat", f.flat],
    ["down", f.down],
    ["rug", f.rug],
  ]
    .map(([k, v]) => `<i class="${k}" style="flex-grow:${v.toFixed(3)}"></i>`)
    .join("");
  const log = fcLogs[fcKind(p)].stats();
  return `<div class="fc-card" title="${esc(fcWhat(p, f))}">
      <small>🔮 Next 10 min · confidence <b class="${f.confidence}">${f.confidence}</b></small>
      <span class="fc-bar">${bar}</span>
      <span class="fc-nums"><b class="up">▲ up ${Math.round(f.up * 100)}%</b><span>flat ${Math.round(f.flat * 100)}%</span><b class="down">▼ down ${Math.round(f.down * 100)}%</b><b class="rug">💥 crash ${Math.round(f.rug * 100)}%</b></span>
      <small>${log.n ? `Checked here: ${log.n} earlier forecasts, ${log.skill > 0 ? `${Math.round(log.skill * 100)}% closer than the averages` : "no better than the averages"}` : "None of its forecasts here has run its 10 minutes yet"}</small>
    </div>`;
}
window.pweForecast = () => ({
  real: fcLogs.real.stats(),
  sim: fcLogs.sim.stats(),
  queue: autoOrder([...earlyLast.values()]).map((p) => p.token.symbol),
  coins: [...earlyLast.values()].map((p) => ({
    sym: p.token.symbol,
    ...forecastFor(p),
    avoid: forecastAvoid(p),
  })),
});
const stageFor = (p) =>
  early.stageOf(earlyLast.get(p.pool) || p, priceTrack.read(p.pool));
// Dead and falling coins and ones whose run is behind them, which Auto skips
// (the lists still show coins that already ran, further down). 🏔 High-Cap Dip buys dips on
// purpose, so it keeps its own rule.
const autoLate = (p) => {
  if (!state.early || highHunt() || p.pweSim || p.pweWatch) return false;
  const s = stageFor(p);
  return s.out || s.key === "ran";
};
const isHeld = (p) => paper.tokenBalance(p.token.address) > 0n;
// Auto's order: just rising, then off the floor, then the rest; the Pakwone
// long code decides inside each group. Coins checked in the last 90 s wait.
function autoOrder(list) {
  if (highHunt()) return list;
  if (!state.early) return list.filter((p) => !forecastAvoid(p));
  const now = Date.now();
  return list
    .filter((p) => !autoLate(p) && !forecastAvoid(p))
    .map((p, i) => {
      const s = stageFor(p);
      const f = forecastFor(p);
      return {
        p,
        i,
        s,
        armed: p.agentSnipe?.armed ? 0 : 1,
        seen: now - (scan.seen.get(p.pool) || 0) < 90_000 ? 1 : 0,
        code: longOk(pakFor(p)?.code) ? 0 : 1,
        edge: f && f.confidence !== "low" ? fc.edgeOf(f) : 0,
      };
    })
    .sort(
      (a, b) =>
        a.armed - b.armed ||
        a.seen - b.seen ||
        a.s.rank - b.s.rank ||
        a.code - b.code ||
        b.edge - a.edge ||
        b.s.score - a.s.score ||
        a.i - b.i,
    )
    .map((x) => x.p);
}
// The 🌱 tab: rising coins, and pre-launch ones with more buyers than sellers.
function earlyShown(p) {
  if (p.pweSim) return true;
  if (!liqOk(p) || autoJunk(p)) return false;
  const s = stageFor(p);
  const t = p.txns?.m5 || {};
  return (
    s.key === "rising" ||
    s.key === "floor" ||
    (s.pre && s.key === "quiet" && (t.buys || 0) > (t.sells || 0))
  );
}

// Coins are followed from the moment a list first shows them, because a brand
// new coin has no rise to see yet: new pools, the 5-minute trending list, DEX
// Screener's latest and boosted coins and pump.fun's launches. Their numbers
// then come from DEX Screener, which allows far more calls than GeckoTerminal.
const EARLY_KEEP_MS = 30 * 60_000;
const EARLY_MAX = 120; // 4 DEX Screener calls a pass
const earlyWatch = new Map(); // token -> { at first seen, p from its list }
let earlySrcAt = 0;
let earlyPools = { key: "", at: 0, list: [] };
let earlyJob = null;
function earlyNote(token, p = null) {
  if (!token) return;
  const had = earlyWatch.get(token);
  if (!had) earlyWatch.set(token, { at: Date.now(), p, seen: Date.now() });
  else if (p) Object.assign(had, { p, seen: Date.now() });
}
function earlySources() {
  if (Date.now() - earlySrcAt < 60_000) return [];
  earlySrcAt = Date.now();
  const chain = CHAIN.key;
  return [
    () => sharedFeed("early-new", () => api.newPools()),
    () => sharedFeed("early-5m", () => api.trendingPools(1, "5m")),
    () => dexscreener.newPools(),
    () => dexscreener.trendingPools(),
  ].map((fn) =>
    fn()
      .then((l) => {
        if (chain !== CHAIN.key) return;
        for (const p of l) earlyNote(p.token?.address, p);
      })
      .catch(() => {}),
  );
}
async function earlyRead() {
  const key = CHAIN.key;
  if (earlyPools.key !== key) {
    earlyPools = { key, at: 0, list: [] };
    earlyWatch.clear();
    earlySrcAt = 0;
  }
  const jobs = earlySources();
  // The first pass waits for one source; later ones never wait.
  if (!earlyWatch.size) await Promise.race(jobs);
  if (!earlyWatch.size) await Promise.all(jobs);
  if (isSol()) for (const c of pumpNew) earlyNote(c.mint);
  const now = Date.now();
  for (const [t, { at }] of earlyWatch)
    if (now - at > EARLY_KEEP_MS) earlyWatch.delete(t);
  // Too many: coins that aren't rising go first, oldest first.
  if (earlyWatch.size > EARLY_MAX) {
    const up = new Set(
      earlyPools.list
        .filter((p) => stageFor(p).key === "rising")
        .map((p) => p.token.address),
    );
    for (const t of [...earlyWatch.keys()]) {
      if (earlyWatch.size <= EARLY_MAX) break;
      if (!up.has(t)) earlyWatch.delete(t);
    }
  }
  const list = await dexscreener
    .bestPairs([...earlyWatch.keys()])
    .catch(() => []);
  if (key !== CHAIN.key) return [];
  // DEX Screener lists a coin about a minute after launch; until then (or
  // when it doesn't answer) the numbers of the list that showed the coin do.
  const got = new Set(list.map((p) => p.token.address));
  for (const [t, w] of earlyWatch)
    if (w.p && !got.has(t) && now - w.seen < 3 * 60_000) list.push(w.p);
  const born = new Map(pumpNew.map((c) => [c.mint, c]));
  for (const p of list) {
    const c = born.get(p.token.address);
    if (!c) continue;
    p.createdAt ||= new Date(c.at).toISOString();
    p.devAddr ||= c.trader;
  }
  earlySee(list);
  earlyPools = { key, at: Date.now(), list };
  return list;
}
async function earlyCoins() {
  if (isSim()) {
    const list = await sim.newPools();
    earlySee(list);
    return list;
  }
  if (earlyPools.key === CHAIN.key && Date.now() - earlyPools.at < 8_000)
    return earlyPools.list;
  earlyJob ||= earlyRead().finally(() => (earlyJob = null));
  return earlyJob;
}
// Auto never waits for a slow read: it takes the last one instead.
const earlyForAuto = () =>
  Promise.race([
    earlyCoins(),
    new Promise((r) => setTimeout(() => r(earlyPools.list), 3000)),
  ]).catch(() => []);
window.pweStages = () =>
  [...earlyLast.values()].map((p) => ({ sym: p.token.symbol, ...stageFor(p) }));

function scanPause(why, ms = 120_000) {
  if (!state.sig.auto) return;
  scan.pausedUntil = Date.now() + ms;
  scan.why = why;
  renderScan();
}

// Events for add-on panels (for example the trade analysis card).
function emit(name, detail) {
  window.dispatchEvent(new CustomEvent(`pwe:${name}`, { detail }));
}

// 🤖 Why Auto hasn't bought: the strategy step of each coin it left (30 min).
const autoWhy = [];
// 📊 Every reason also goes into the "Skipped since start" tally (skiptally.js).
let skipTally = skipt.newTally();
autoWhy.push = function (...xs) {
  for (const x of xs) skipt.note(skipTally, x?.why);
  return Array.prototype.push.apply(this, xs);
};
function autoWhyText() {
  const cut = Date.now() - 30 * 60_000;
  const m = new Map();
  for (const x of autoWhy)
    if (x.t >= cut) m.set(x.why, (m.get(x.why) || 0) + 1);
  if (!m.size) return "";
  return ` · not bought (30 min): ${[...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([w, n]) => `${n}× ${w}`)
    .join(", ")}`;
}
// 🎯 Ready qualifiers (Eugenius, 2026-12-19): coins that pass the survey
// right now (Pakwone long code + Top picks score 2+), or that Auto left in
// the buy zone / at a dart, not held, not junk, not a PWE coin. When two or
// more qualify he gets an alert, and after an Auto buy Auto moves straight on
// to the next one (a second firing) while practice slots are free.
const QUAL_MIN = 2;
let qualNote = { at: 0, sig: "" };
function readyQualifiers() {
  if (state.scanMode === "agents") return [];
  const held = new Set(
    paper
      .holdings()
      .filter((h) => h.amount > 0n)
      .map((h) => h.address),
  );
  const ok = (p) =>
    p?.token &&
    !held.has(p.token.address) &&
    !autoJunk(p) &&
    !p.pweWatch &&
    !isPweCoin(p.token.address) &&
    !(state.early && !highHunt() && stageFor(p).rank > early.STAGES.floor.rank);
  const out = new Map();
  const now = Date.now();
  for (const w of scan.watch.values())
    if (["hover-zone", "dart"].includes(w.phase) && now < w.until && ok(w.p))
      out.set(w.p.pool, {
        p: w.p,
        why: w.phase === "dart" ? "at a dart" : "in the buy zone",
      });
  (lastTop?.list || []).forEach((x, i) => {
    if (out.has(x.p.pool) || x.code !== pakLong() || x.score < QUAL_MIN) return;
    if (ok(x.p))
      out.set(x.p.pool, {
        p: x.p,
        why: `🏆 #${i + 1} · ${x.code} · score ${x.score}`,
      });
  });
  return [...out.values()];
}
function qualText(q) {
  if (!q.length) return "";
  return ` · 🎯 ${q.length} ready: ${q
    .slice(0, 4)
    .map((x) => x.p.token.symbol)
    .join(", ")}${q.length > 4 ? "…" : ""}`;
}
function qualAlert(q) {
  if (!autoLive() || q.length < 2) return;
  const sig = q
    .slice(0, 4)
    .map((x) => x.p.pool)
    .join(",");
  const now = Date.now();
  if (sig === qualNote.sig || now - qualNote.at < 180_000) return;
  qualNote = { at: now, sig };
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  const free = Math.max(0, autoMaxOpen() - open);
  notify(
    `🎯 ${q.length} coins qualify now: ${q
      .slice(0, 4)
      .map((x) => `${x.p.token.symbol} (${x.why})`)
      .join(
        ", ",
      )}. ${free ? `Auto checks them in order · ${free} practice slot${free === 1 ? "" : "s"} free` : `all ${maxPick()} practice slots are full`}`,
    "queue",
  );
}
// After an Auto buy: if another coin qualifies and a slot is free, move to it
// in 2 s instead of waiting out the dwell.
function secondFiring(bought) {
  if (state.original || state.focus || state.emaWave) return;
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  if (open >= autoMaxOpen()) return;
  const q = readyQualifiers().filter((x) => x.p.pool !== bought?.pool);
  if (!q.length) return;
  scan.fireNext = q[0].p;
  scan.next = Date.now() + 2000;
  toast(
    `🔥 Second firing: ${q.length} more coin${q.length === 1 ? "" : "s"} qualify, moving to ${q[0].p.token.symbol} (${open}/${autoMaxOpen()} slots used)`,
    "info",
  );
}

function renderScan() {
  const on = !!state.sig.auto;
  renderAgentsStatus();
  emit("scan", {
    on,
    next: scan.next,
    pausedUntil: scan.pausedUntil,
    mode: state.scanMode,
  });
  $("scan-bar").hidden = !on;
  document.body.classList.toggle("scanning", on);
  if (!on) return;
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  const now = Date.now();
  const p = state.selected;
  const left = Math.max(0, Math.round((scan.next - now) / 1000));
  const stay = focusStay(now);
  const stayText = focusText(
    stay.why,
    p?.token.symbol,
    Math.ceil((stay.until - now) / 1000),
  );
  let text;
  if (state.scanMode === "offer" && !state.emaWave && !frozen())
    text = `📋 ${OFFER.name} · ${offerRun.coins} trending and migrated coins, ${offerRun.read} looks${offerRun.last ? ` · ${offerRun.last}` : ""} · ${open}/${autoMaxOpen()} positions open`;
  else if (frozen())
    text = `❄️ FROZEN${p ? ` on ${p.token.symbol}` : ""} · no new buys, no coin changes · ${open}/${autoMaxOpen()} positions open`;
  else if (stayText)
    text = `${stayText}${beginAsideOn() ? " · 🏁 still buying new launches" : ""} · ${open}/${autoMaxOpen()} positions open`;
  else if (now < scan.pausedUntil)
    text = `${beginAsideOn() ? "chart stays" : "paused"} ${Math.round((scan.pausedUntil - now) / 1000)} s (${scan.why})${p ? ` · on ${p.token.symbol}` : ""}${beginAsideOn() ? " · 🏁 still buying new launches" : ""}`;
  else
    text = `${p ? `checking ${p.token.symbol}` : "starting"} · ${scanCandidates().length} coins in the queue · next in ${left} s · ${open}/${autoMaxOpen()} positions open${open >= autoMaxOpen() ? " (full: looking only, no new buys)" : ""}`;
  if (isSim() && highHunt())
    text = `🏔 High-Cap Dip can't buy in the simulator: it needs coins 3+ hours old and simulated ones live 2 hours. Pick another strategy · ${text}`;
  if (simRenewDue() && simHeld())
    text = `⌛ no launches left in this session: a new one starts when your open trades close · ${text}`;
  if (state.begin) text = `🏁 Begin only · ${text}`;
  if (state.emaWave)
    text = `🌊 EMA waves only${ew ? ` · ${ew.p.token.symbol} ${emaw.phaseText(ew.run)}` : ""} · ${text}`;
  const junk = state.feedPools.filter(
    (x) => !x.placeholder && autoJunk(x),
  ).length;
  const q = on ? readyQualifiers() : [];
  qualAlert(q);
  $("scan-text").textContent =
    `${text}${otherOpenText()}${qualText(q)} · practice wallet only${junk ? ` · ${junk} ⛔/fake coins skipped` : ""}${autoWhyText()}`;
}

// The simulator keeps a Solana and a Base wallet per book; the count above is
// the one on screen, so trades in the other one are named too.
function otherOpenText() {
  if (!isSim()) return "";
  const ch = simChain() === "solana" ? "base" : "solana";
  const n = paper.holdingsFrom([bookKeyFor(`pwe.paper.sim.${ch}`)]).length;
  return n ? ` (+${n} on ${ch === "base" ? "Base" : "Solana"})` : "";
}

// Values set further down this file may not exist yet on the first paint.
function readLate(read, fallback) {
  try {
    return read();
  } catch {
    return fallback;
  }
}
// ⛔ Why Auto isn't buying, in one plain line with one button (Eugenius,
// 2026-12-28: "STILL NO FIRING"). Old settings could keep it silent for hours
// while everything read "Active". stuck: it can't buy until this changes.
function autoBlock(now = Date.now()) {
  const stuck = (text) => ({ stuck: true, text });
  if (!state.sig.auto) return stuck("Auto is off");
  if (frozen()) return stuck("Freeze is on");
  if (simWallets.isWallet(state.book))
    return stuck(
      `${BOOKS[state.book].label.split(" · ")[0]} is open, and it trades by itself. Auto needs another practice book`,
    );
  // 📋 Real prices mode switched Begin off and buys its own way (2026-12-31).
  if (state.scanMode === "offer")
    return { text: offerWait(readLate(() => offerRun.last, "")) };
  if (state.begin && state.scanMode !== "agents")
    return stuck(
      "Begin is on, but Auto scan is set to another way of finding coins",
    );
  if (state.scanMode === "agents" && !state.agents.scout)
    return stuck("Launch Scout is off, so no new launches are looked at");
  if (state.scanMode === "agents" && !(scoutMaxMin() > 0))
    return stuck("the highest coin age is set to 0 minutes");
  if (isSim() && highHunt())
    return stuck(
      "High-Cap Dip needs coins 3+ hours old, and simulated ones live 2 hours",
    );
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  if (open >= autoMaxOpen())
    return stuck(
      `all ${maxPick()} practice places are taken until a trade closes`,
    );
  // Under 1% of the start is too little for any buy.
  if (Number(paper.ethBalance()) / 1e18 < Number(paper.startAmount()) / 100)
    return stuck("this practice book has run out of money");
  if (starter.roomUsd() !== null && starter.roomUsd() < 1)
    return stuck("today's practice loss limit is reached");
  if (dayStopped()) return stuck(dayStopText());
  if (simRenewDue() && simHeld())
    return stuck(
      "this session has no launches left, and a trade is still open",
    );
  // 🌊 The plan waits for its candle, also on a coin you picked.
  if (state.emaWave) {
    const p = ew?.p || (focusStay(now).why === "pick" ? state.selected : null);
    return {
      text: p
        ? `🌊 EMA waves on ${p.token.symbol}: ${emaw.phaseText(ew?.run)}`
        : "🌊 EMA waves waits for a coin whose candle closes above the EMA",
    };
  }
  const tuned =
    state.selfTune && state.scanMode === "agents" && tuneBad().size > 0;
  if (tuned)
    return stuck("self-tune paused snipes after losses in the last 3 hours");
  if (!beginAsideOn() && focusStay(now).why === "pick")
    return stuck(
      `the chart stays on ${state.selected.token.symbol}, which you picked, so no other coin is checked`,
    );
  if (!isSim() && state.begin)
    return {
      text: beginWait({
        maxMin: scoutMaxMin(),
        sol: isSol(),
        feedOn: readLate(() => pumpOn, true),
        feedState: readLate(() => pumpState, ""),
        lastSkip: lastAutoWhy() || readLate(() => agentStats.lastReason, ""),
      }),
    };
  // Seen on his screen (2026-12-28): Auto on for a day, 0 trades. The rules
  // read a trend, and a coin a few seconds old has none yet.
  if (isSim() && state.begin && !state.gatesOff)
    return stuck(
      "the buy rules are locked (🔒 Gates), and a brand-new coin almost never passes GR only",
    );
  const last = lastAutoWhy();
  return {
    text: last
      ? `still checking coins. Last skip: ${last}`
      : "waiting for a coin that passes the checks",
  };
}
// The notice that said this over the chart, with its two buttons, is gone
// (Eugenius, 2026-12-29: "get rid of that altogether"). The reason stays under
// stand-by in the P&L box, and 🔥 is a quiet on/off button in the coin list.
const QUICK_TITLE = PC_COPY
  ? "🔥 Start practice buying (your PC copy): real coins from GeckoTerminal with practice money, Strategy scan, Begin off, Auto on. Live stays off. Click again to put your settings back"
  : document.querySelector("[data-quick]").title;
function paintQuick() {
  const undo = quickUndo();
  paintFlag("quick", !!undo);
  const title = undo
    ? `🔥 Practice buying is on. What it changed: ${undo.changed.join(" · ") || "a new session"}. Click again to put your settings back`
    : QUICK_TITLE;
  for (const b of document.querySelectorAll("[data-quick]"))
    if (b.title !== title) b.title = title;
}
// 🔥 One click that gets practice buying whatever was set before: simulated
// launches at the quick pace, 🏁 Begin, Auto on, nothing paused. The open book
// stays when it can still buy; otherwise the quick book opens and the other
// one is kept as it is. Practice only.
async function quickPractice() {
  if (PC_COPY) return realPractice();
  if (offerSaved()) await offerOff({ quiet: true });
  const before = quickUndo() || {
    auto: !!state.sig.auto,
    begin: !!state.begin,
    emaWave: !!state.emaWave,
    agents: {
      scout: state.agents.scout,
      scoutMaxAgeMin: state.agents.scoutMaxAgeMin,
    },
    scanMode: state.scanMode,
    book: state.book,
    pick: scan.pick,
    source: sourcePick(),
    frozen: frozen(),
    changed: [],
  };
  // Begin's own switches and the buy rules, also when Begin was on already:
  // one of them turned back on later kept Auto from buying.
  before.flags ??= Object.fromEntries(
    QUICK_FLAGS.map(([k]) => [k, !!state[k]]),
  );
  const changed = new Set(before.changed);
  if (sourcePick() !== "sim" || !sim.isQuick())
    changed.add(
      "Data is Simulated launches, with a new coin every 20 to 40 seconds",
    );
  // 🌊 The EMA wave plan stays; otherwise 🏁 Begin does the buying.
  const waves = state.emaWave;
  if (!waves && !state.begin)
    changed.add(
      "Begin is on, and Rug-only, My rules, GR-only and Confirmed buys are off with it",
    );
  if (!waves && state.scanMode !== "agents")
    changed.add("Auto scan is AI Agents snipe");
  if (!state.agents.scout) changed.add("Launch Scout is on");
  if (!(state.agents.scoutMaxAgeMin >= 1))
    changed.add(
      `highest coin age is ${agents.AGENT_DEFAULTS.scoutMaxAgeMin} minutes`,
    );
  if (!state.sig.auto) changed.add("Auto is on");
  if (frozen()) changed.add("Freeze is off");
  if (frozen()) $("freeze-btn").click();
  scan.pausedUntil = 0;
  scan.next = 0;
  scan.fireNext = null;
  focusPick("");
  Object.assign(state.agents, { scout: true });
  if (!(state.agents.scoutMaxAgeMin >= 1))
    state.agents.scoutMaxAgeMin = agents.AGENT_DEFAULTS.scoutMaxAgeMin;
  store.set("pwe.agents", state.agents);
  $("ag-scout").checked = true;
  $("ag-age").value = state.agents.scoutMaxAgeMin;
  if (sim.isPweOnly()) sim.setPweOnly(false);
  state.source = "sim";
  store.set("pwe.source", "sim");
  newSimSession(() => sim.setQuick(true));
  $("source").value = sourcePick();
  // 🌊 needs none of this: its buys skip the chart-reading gates already.
  if (!waves) {
    setBegin(true, { startAuto: false, real: false });
    for (const [k, , , v, label] of QUICK_FLAGS)
      if (before.flags[k] !== v && (before.begin || k === "gatesOff"))
        changed.add(label);
    setQuickFlags(Object.fromEntries(QUICK_FLAGS.map(([k, , , v]) => [k, v])));
    if (state.scanMode !== "agents") setScanModeTo("agents");
  }
  if (!SPLIT_BOOK && !quickBookOk()) {
    if (state.book !== "quick") {
      await setBook("quick", { quiet: true });
      changed.add(
        `practice book is ${BOOKS.quick.label}. Your other books are kept as they are`,
      );
    }
    if (refillQuickBook())
      changed.add("$1,000 of practice money was added to the quick book");
  }
  if (!state.sig.auto) $("auto-btn").click();
  store.set(QUICK_UNDO, { ...before, changed: [...changed] });
  paintQuick();
  toast(
    `🔥 Quick practice is on: a simulated launch every 20 to 40 seconds, and Auto buys the ones that pass. Practice money only. Click 🔥 Start practice buying again to put your settings back`,
    "ok",
  );
}
// 🖥 🔥 on his PC copy: real coins, practice money, Strategy scan, Begin off,
// Auto on. Live is never touched. The second click puts it all back.
async function realPractice() {
  if (offerSaved()) await offerOff({ quiet: true });
  const before = quickUndo() || {
    auto: !!state.sig.auto,
    begin: !!state.begin,
    emaWave: !!state.emaWave,
    agents: { scout: state.agents.scout, scoutMaxAgeMin: state.agents.scoutMaxAgeMin },
    scanMode: state.scanMode,
    book: state.book,
    pick: scan.pick,
    source: sourcePick(),
    frozen: frozen(),
    changed: [],
  };
  const changed = new Set(before.changed);
  if (state.begin) {
    setBegin(false, { startAuto: false });
    changed.add("Begin is off");
  }
  if (isSim() || sim.isQuick()) {
    if (sim.isQuick()) sim.setQuick(false);
    $("source").value = "gecko";
    $("source").dispatchEvent(new Event("change", { bubbles: true }));
    changed.add("Data is GeckoTerminal, real coins");
  }
  if (state.scanMode !== "strategy") {
    setScanModeTo("strategy");
    changed.add("Auto scan is Strategy scan");
  }
  if (!state.paper) {
    setPractice(true);
    changed.add("practice wallet is on");
  }
  if (frozen()) {
    $("freeze-btn").click();
    changed.add("Freeze is off");
  }
  scan.pausedUntil = 0;
  scan.next = 0;
  if (!state.sig.auto) {
    $("auto-btn").click();
    changed.add("Auto is on");
  }
  store.set(QUICK_UNDO, { ...before, changed: [...changed] });
  paintQuick();
  toast(
    "🔥 Practice buying on real coins: GeckoTerminal prices, practice money, Strategy scan. Live stays off. Click 🔥 again to put your settings back",
    "ok",
  );
}

// Both chain wallets of the open book need a free place and money.
function quickBookOk() {
  if (simWallets.isWallet(state.book)) return false;
  try {
    return ["solana", "base"].every((ch) => {
      useSimBook(ch);
      return (
        paper.holdings().filter((h) => h.amount > 0n).length < autoMaxOpen() &&
        !bookLow()
      );
    });
  } finally {
    syncBook();
  }
}
// The quick book ran low: its starting amount is added once more. Its trades
// and journal stay, and no other book is touched.
function refillQuickBook() {
  let done = false;
  for (const ch of ["solana", "base"]) {
    useSimBook(ch);
    if (bookLow()) {
      paper.topUp();
      done = true;
    }
  }
  syncBook();
  return done;
}
const bookLow = () =>
  Number(paper.ethBalance()) / 1e18 <= Number(paper.startAmount()) / 10;
// What the button changed, and the way back. Live settings are never part
// of it: nothing here reads or writes them.
const QUICK_UNDO = "pwe.quick.undo";
// [state key, saved under, button, value while quick practice runs, words]
const QUICK_FLAGS = [
  ["original", "pwe.original.v1", "original", true, "Original strategy is on"],
  ["rugOnly", "pwe.rugOnly", "rugonly", false, "Rug-only is off"],
  ["myExits", "pwe.myExits", "myexits", false, "My rules is off"],
  ["pakAlways", "pwe.pakAlways.v1", "pakalways", false, "GR-only is off"],
  ["strictBuy", "pwe.strictBuy", "strictbuy", false, "Confirmed buys is off"],
  [
    "gatesOff",
    "pwe.gatesOff",
    "gatesoff",
    true,
    "🔓 Gates are released, so the buy rules advise and don't block",
  ],
];
function setQuickFlags(want) {
  for (const [k, key, attr] of QUICK_FLAGS) {
    if (!(k in want) || state[k] === want[k]) continue;
    state[k] = want[k];
    store.set(key, state[k]);
    paintFlag(attr, state[k]);
  }
}
const quickUndo = () =>
  isSim() && sim.isQuick() ? store.get(QUICK_UNDO, null) : null;
async function undoQuick() {
  const u = quickUndo();
  if (!u) return;
  store.set(QUICK_UNDO, null);
  // Auto goes off first, so nothing is bought half way back.
  if (state.sig.auto && !u.auto) $("auto-btn").click();
  if (!u.emaWave) setEmaWave(false, { back: false });
  setBegin(!!u.begin, { startAuto: false });
  if (u.flags) setQuickFlags(u.flags);
  Object.assign(state.agents, u.agents);
  store.set("pwe.agents", state.agents);
  $("ag-scout").checked = !!state.agents.scout;
  $("ag-age").value = state.agents.scoutMaxAgeMin;
  if (state.scanMode !== u.scanMode) setScanModeTo(u.scanMode);
  if (!SPLIT_BOOK && state.book !== u.book && u.book in BOOKS)
    await setBook(u.book, { quiet: true });
  if (u.emaWave) setEmaWave(true, { startAuto: false });
  focusPick(u.pick || "");
  $("source").value = u.source;
  $("source").dispatchEvent(new Event("change", { bubbles: true }));
  if (u.frozen && !frozen()) $("freeze-btn").click();
  paintQuick();
  toast("↩ Your settings from before are back. Practice trades are kept", "ok");
}

// ---------- 📋 Terminal offer setting (js/offer.js) ----------
// One click: real coin prices, practice money, trending and just migrated
// coins, in its own practice account. Every setting it changes is saved first
// and comes back with a second click. It never touches Live: that has to be off.
const OFFER_KEY = "pwe.offer.undo";
// What was set before, or null while the setting is off.
const offerSaved = () => (isSim() ? null : store.get(OFFER_KEY, null));
// Still as it was set up: no other preset, scan or account took over.
const offerRuns = () =>
  state.scanMode === "offer" &&
  state.book === OFFER.book &&
  !state.begin &&
  !state.emaWave &&
  !!state.sig.auto &&
  !frozen();
function setOfferFlags(want) {
  for (const [k, key, attr] of OFFER_FLAGS) {
    if (!(k in want)) continue;
    state[k] = want[k];
    store.set(key, want[k]);
    paintFlag(attr, want[k]);
  }
  guide = null;
}
const offerFlagsNow = () =>
  Object.fromEntries(OFFER_FLAGS.map(([k]) => [k, !!state[k]]));
let offerBusy = false;
async function offerOn() {
  if (offerBusy) return;
  offerBusy = true;
  try {
    await offerStart();
  } finally {
    offerBusy = false;
    paintQuick();
  }
}
async function offerStart() {
  if (SPLIT_BOOK)
    return toast("Open the terminal in one window for this setting", "error");
  if (liveDesk.isOn())
    return toast(
      "🔴 Live is on. Turn it off first: this setting is for practice money",
      "error",
    );
  // The other chain needs a fresh page, which then does the rest.
  if (CHAIN.key !== "solana") {
    location.href = `${location.pathname}?offer=1`;
    return;
  }
  const startKey = `pwe.bookStart.pwe.paper.solana.${OFFER.book}`;
  if (store.get(startKey, null) === null) {
    toast("📋 Reading the live SOL price for the $1,000 account…", "soft");
    // Longer than prepareBook waits: Auto's own requests may be ahead of it.
    const px = await Promise.race([
      solUsd().catch(() => null),
      new Promise((r) => setTimeout(() => r(null), 20_000)),
    ]);
    if (px > 0) store.set(startKey, (BOOKS[OFFER.book].usd / px).toFixed(6));
  }
  if (store.get(startKey, null) === null)
    return toast(
      "The live SOL price didn't come in, so the $1,000 account can't open yet. Nothing was changed. Try again in a moment",
      "error",
    );
  const was = offerSaved() || {
    auto: !!state.sig.auto,
    begin: !!state.begin,
    emaWave: !!state.emaWave,
    scanMode: state.scanMode,
    book: state.book,
    pick: scan.pick,
    source: sourcePick(),
    quick: isSim() && sim.isQuick(),
    frozen: frozen(),
    practice: !!state.paper,
    chain: OFFER_LINK ? CHAIN_BEFORE : CHAIN.key,
    maxOpen: state.sig.maxOpen,
    closeBy: state.closeBy,
    sellTargets: state.sellTargets,
    stratAuto: state.stratAuto,
    flagsOn: offerFlagsNow(), // with 🏁 Begin on, if it is
    flags: null, // without it
  };
  // Auto rests while the settings change, so nothing is bought half way.
  if (state.sig.auto) $("auto-btn").click();
  if (!state.paper) setPractice(true);
  if (isSim()) {
    // 🔥 Quick practice stays as it is, so turning this off returns to its session.
    state.source = "gecko";
    store.set("pwe.source", "gecko");
    sourceChanged();
  }
  if (state.emaWave) setEmaWave(false, { back: false });
  if (state.begin) setBegin(false);
  // After Begin: that puts back the switches it had changed itself.
  was.flags ??= offerFlagsNow();
  store.set(OFFER_KEY, was);
  setOfferFlags(Object.fromEntries(OFFER_FLAGS.map(([k, , , v]) => [k, v])));
  setCloseBy("targets");
  setStratAuto(true);
  state.sig.maxOpen = OFFER.maxOpen;
  store.set("pwe.signals", state.sig);
  if (state.book !== OFFER.book) await setBook(OFFER.book, { quiet: true });
  paintMaxOpen();
  focusPick("");
  scan.watch.clear();
  scan.fireNext = null;
  scan.pausedUntil = 0;
  setScanModeTo("offer");
  if (frozen()) $("freeze-btn").click();
  if (!state.sig.auto) $("auto-btn").click();
  paintOffer();
  toast(
    `📋 ${OFFER.name} is on: real coin prices with $1,000 of practice money. Auto looks at trending coins and coins that migrated in the last ${OFFER.hours} hours. Your PWE coins stay in the practice simulator. Click 📋 again to put your settings back`,
    "ok",
  );
}
// `source`: the Data menu picked this one, so it isn't put back.
async function offerOff({ quiet = false, source = "" } = {}) {
  const u = offerSaved();
  if (!u) return;
  if (state.sig.auto) $("auto-btn").click();
  store.set(OFFER_KEY, null);
  if (state.emaWave) setEmaWave(false, { back: false });
  if (state.begin) setBegin(false);
  setOfferFlags(u.flags);
  setCloseBy(u.closeBy);
  if (state.sellTargets !== u.sellTargets) {
    state.sellTargets = u.sellTargets;
    store.set("pwe.sellTargets", u.sellTargets);
    paintFlag("selltargets", u.sellTargets);
  }
  setStratAuto(u.stratAuto);
  state.sig.maxOpen = u.maxOpen;
  store.set("pwe.signals", state.sig);
  setScanModeTo(u.scanMode);
  scanDefault();
  // 📡 Real data stays (Eugenius, 2026-12-31: Begin on real pump.fun launches,
  // "that's what I prefer"). Leaving Real prices no longer puts back made-up
  // coins from before; picking Simulated in the Data menu still does.
  const keptReal = !source && (u.source === "sim" || u.source === "pwe");
  const src = keptReal ? state.source : source || u.source;
  if (src === "sim" || src === "pwe") {
    if (!u.quick || source) setSource(src);
    else {
      state.source = "sim";
      store.set("pwe.source", "sim");
    }
  } else if (src !== state.source) setSource(src);
  sourceChanged();
  if (u.book in BOOKS && state.book !== u.book)
    await setBook(u.book, { quiet: true });
  paintMaxOpen();
  if (u.begin) setBegin(true, { startAuto: false, real: false });
  if (u.emaWave) setEmaWave(true, { startAuto: false });
  // Begin sets its own switches; what he had on top of them comes back too.
  setOfferFlags(u.flagsOn);
  if (keptReal) {
    if (!state.paper) setPractice(true); // real prices, practice money only
  } else if (!isSim() && u.practice !== state.paper) setPractice(u.practice);
  focusPick(u.pick || "");
  if (u.frozen && !frozen()) $("freeze-btn").click();
  if (u.auto && !state.sig.auto) $("auto-btn").click();
  paintOffer();
  paintQuick();
  if (!quiet)
    toast(
      `↩ ${OFFER.name} is off and your settings from before are back. Its practice trades are kept${keptReal ? ". Data stays on real coins; pick Simulated in Data for made-up ones" : ""}`,
      "ok",
    );
  if (!isSim() && u.chain !== CHAIN.key) {
    store.set("pwe.chain", u.chain);
    location.reload();
  }
}
// Its buttons stand in several places: coin list, simulator banner, chart.
document.addEventListener("click", (e) => {
  if (!e.target.closest?.("[data-offer]")) return;
  (offerSaved() ? offerOff() : offerOn()).catch((err) =>
    toast(err.message, "error"),
  );
});
const paintOffer = () => paintFlag("offer", !!offerSaved());
// 🎓 Coins that left their launchpad in the last day. Jupiter says when; one
// small request a minute, because Auto shares its free limit with the prices.
const migrated = new Migrated();
let migratedTurn = 0;
async function migratedPools() {
  if (isSim() || !isSol()) return [];
  try {
    const r = await fetch(
      `${API.jupiterPrice}/tokens/v2/${LISTS[migratedTurn++ % LISTS.length]}?limit=100`,
    );
    if (r.ok) migrated.add(await r.json(), Date.now());
  } catch {
    /* the coins it knows already stay */
  }
  const mints = migrated.mints();
  return mints.length ? dexscreener.bestPairs(mints) : [];
}
const offerList = async () =>
  offerCoins({
    migrated: await feedPools("migrated"),
    trending: await feedPools("trending"),
    blocked: isPweCoin,
  });
registerScanSource(
  "offer",
  "📋 Trending + migrated coins (real prices)",
  async () => (isSim() ? [] : offerReady(await offerList())),
);
const offerSeen = new Map(); // pool -> when its candles were read last
const offerRun = { busy: false, next: 0, coins: 0, read: 0, last: "" };
// Coins that may be bought now, the one read longest ago first.
const offerReady = (list) =>
  list
    .filter(
      (p) =>
        liqOk(p) &&
        !autoJunk(p) &&
        !offLimits(p.token.address) &&
        !(paper.tokenBalance(p.token.address) > 0n) &&
        worthReading(p),
    )
    .sort(
      (a, b) => (offerSeen.get(a.pool) || 0) - (offerSeen.get(b.pool) || 0),
    );
// One coin's one-minute candles at a time, without opening its chart: hopping
// from chart to chart used up GeckoTerminal's free limit before most coins had
// any candles, and nothing was ever bought (8 minutes on the real market).
async function offerStep() {
  const now = Date.now();
  if (offerRun.busy || now < offerRun.next || isSim()) return;
  if (dayStopped()) return;
  if (paper.holdings().filter((h) => h.amount > 0n).length >= autoMaxOpen())
    return;
  offerRun.busy = true;
  offerRun.next = now + 5_000;
  try {
    const list = await offerList();
    offerRun.coins = list.length;
    const p = offerReady(list)[0];
    if (!p) {
      offerRun.last = "no coin on the two lists is worth reading now";
      offerRun.next = now + 15_000;
      return;
    }
    offerSeen.set(p.pool, now);
    if (!state.selected) selectPool(p, { auto: true });
    const rows = await api.ohlcv(p.pool, "1m", p.side, api.PRIO.chart);
    offerRun.read++;
    const minutes =
      smart
        .toMinutes(rows)
        ?.filter((r) => (r.time + 60) * 1000 <= Date.now()) ?? [];
    const s = offerSignal(minutes, {
      now: Date.now(),
      capPct: state.stopCfg.stopPct,
      costPct: planCost(p),
      prime: primeCfg,
    });
    // 🟢 📈 🧲 His entry rules, on the candles this setting reads.
    const hold =
      s.buy &&
      gain.minuteEntry(minutes, {
        shade: state.buyMedium ? state.buyShade : 0,
        emas: state.emaGate,
        poc: state.pocGate,
        lens: gain.emaLensOf(state.emaPair),
      });
    if (hold) Object.assign(s, { buy: false, why: hold });
    offerRun.last = `${p.token.symbol}: ${s.why}`;
    if (!s.buy) return void autoWhy.push({ t: Date.now(), why: s.why });
    await offerBuy(p, s);
  } catch (err) {
    offerRun.last = `prices refused for a moment (${err.message})`;
    offerRun.next = Date.now() + 10_000;
  } finally {
    offerRun.busy = false;
  }
}
let offerBuying = null; // { pool, plan } while its buy is on the way
async function offerBuy(p, s) {
  const mayStill = () =>
    autoLive() &&
    state.scanMode === "offer" &&
    !state.begin &&
    !state.emaWave &&
    state.selected?.pool === p.pool;
  if (state.selected?.pool !== p.pool) selectPool(p, { auto: true });
  // The crowd and safety checks read the coin on screen: give it a moment.
  await new Promise((r) => setTimeout(r, 4000));
  if (!mayStill()) return;
  offerBuying = { pool: p.pool, plan: s.plan };
  try {
    await practiceBuyNow(tradeSize(), `${OFFER_WHY}: ${s.why}, not chasing`, {
      skipReview: true,
      ownPlan: true,
    });
  } finally {
    offerBuying = null;
  }
  offerRun.last = paper.tokenBalance(p.token.address)
    ? `${p.token.symbol} bought: ${s.why}`
    : `${p.token.symbol} had a setup, but a safety check said no: ${autoWhy.at(-1)?.why || "no reason given"}`;
}
// Targets and stop of its buy, moved to the price it was really filled at.
function offerStop(entry) {
  const { plan } = offerBuying;
  const k = entry / plan.entry;
  return {
    offer: true,
    tps: [plan.tp1, plan.tp2, plan.tp3].map((v) => v * k),
    planStop: plan.stop * k,
    ...smartTrade(plan),
    tpHit: 0,
  };
}
window.pweOffer = () => ({
  on: !!offerSaved(),
  runs: offerRuns(),
  migrated: migrated.at.size,
  ...offerRun,
});

// Candidate sources (js/scansources.js); the default is this strategy scan.
// 🛠 Creator: your coins, with any address you saved in the Creator tab
// taking the place of the one in config.js.
const creatorStore = store.get("pwe.creator", {}); // sym -> { addr, dev, ck: [] }
const creatorCoins = () =>
  PWE_COINS.map((c) => ({
    ...c,
    address: creatorStore[c.symbol]?.addr || c.address,
    dev: creatorStore[c.symbol]?.dev || "",
  }));
const isPweCoin = (addr) =>
  creatorCoins().some(
    (c) => isChainAddress(c.address) && normAddr(c.address) === normAddr(addr),
  );

// Auto can read several screener lists at once (each cached for a minute).
const FEEDS = {
  list: ["This list", null],
  new: ["New pairs", () => sharedFeed("new", () => market().newPools())],
  trending: [
    "Trending",
    () => sharedFeed("trending", () => market().trendingPools()),
  ],
  launch: ["Launch scan", () => launchFeed()],
  axiom: ["🔺 Axiom (coins you pasted)", () => axiomPools()],
  fomo: [
    "🔥 FOMO",
    async () => (state.fomoOn ? (await loadFomoFeed()).pools : []),
  ],
  migrated: ["🎓 Migrated in the last day", () => migratedPools()],
  watch: ["Watchlist", () => market().getPools(state.watch.map((w) => w.pool))],
  pwe: ["PWE coins (watch and alert only)", () => loadPweCoins()],
  pwelaunch: ["🚀 Launch only (simulated PWE coins)", () => pweLaunchFeed()],
};
state.scanFeeds = store.get("pwe.scanFeeds", ["list"]);
// One-time: Auto reads all five areas he wants to paper trade (Eugenius,
// 2026-12-28), not only the list on screen. Unticked later, it stays so.
if (
  !store.get("pwe.scanFeeds.areas.v1", false) &&
  !store.get("pwe.starter", null) // a newcomer's answers picked the lists
) {
  state.scanFeeds = [...new Set([...state.scanFeeds, ...PAPER_AREAS])];
  store.set("pwe.scanFeeds", state.scanFeeds);
  store.set("pwe.scanFeeds.areas.v1", true);
}
const feedCache = new Map();
// A stale list is served at once and refreshed in the background, and a
// first fetch gives up after 8 s, so Auto never stands still waiting in the
// market-data line (seen live 2026-12-19: "next in 1 s" for minutes).
const feedLoading = new Map();
function feedFetch(key) {
  if (feedLoading.has(key)) return feedLoading.get(key);
  const c = feedCache.get(key);
  const job = Promise.resolve()
    .then(() => FEEDS[key][1]())
    .catch(() => c?.pools || [])
    .then((pools) => {
      const out = inArea(
        (pools || []).filter((p) => !p.placeholder),
        key,
      );
      if (key === "pwe") for (const p of out) if (!p.pweSim) p.pweWatch = true;
      feedCache.set(key, { at: Date.now(), pools: out });
      return out;
    })
    .finally(() => feedLoading.delete(key));
  feedLoading.set(key, job);
  return job;
}
async function feedPools(key) {
  if (key === "list") return state.feedPools;
  const c = feedCache.get(key);
  if (c && Date.now() - c.at < 60_000) return c.pools;
  if (c) {
    feedFetch(key);
    return c.pools;
  }
  return Promise.race([
    feedFetch(key),
    new Promise((r) => setTimeout(() => r([]), 8000)),
  ]);
}
const pumpPoolCache = new Map(); // mint -> { at, p }
// PumpPortal streams trades only to funded API keys (since late 2026), so
// without them the launches' order flow comes from DEX Screener: free, but it
// lists a coin about a minute after launch and can't say how many wallets buy.
let pumpSlow = { at: 0, list: [] };
async function pumpPoolsSlow() {
  const now = Date.now();
  if (now - pumpSlow.at < 10_000) return pumpSlow.list;
  pumpSlow.at = now;
  const by = new Map(
    pumpNew
      .filter((c) => now - c.at <= PUMP_MAX_AGE && !offLimits(c.mint))
      .slice(0, 60)
      .map((c) => [c.mint, c]),
  );
  const pairs = by.size
    ? await dexscreener.bestPairs([...by.keys()]).catch(() => [])
    : [];
  pumpSlow.list = pairs
    .filter((p) => by.has(p.token.address) && pp.slowBurst(p))
    .sort((a, b) => (b.volume?.m5 || 0) - (a.volume?.m5 || 0))
    .slice(0, 5)
    .map((p) => {
      const c = by.get(p.token.address);
      return {
        ...p,
        createdAt: p.createdAt || new Date(c.at).toISOString(),
        pumpFun: true,
        devAddr: p.devAddr || c.trader,
        pumpBurst: pp.slowBurst(p),
      };
    });
  return pumpSlow.list;
}
const burstText = (b) =>
  b.buyers == null
    ? `${b.buys} buys / ${b.sells} sells in 5 min (DEX Screener)`
    : `${b.buys} buys from ${b.buyers} wallets in 60 s`;
async function pumpPools({ minBuys = 4, minBuyers = 3 } = {}) {
  if (!isSol() || pumpLive?.state !== "live") return [];
  if (pumpLive.noTrades) return pumpPoolsSlow();
  const now = Date.now();
  const hot = pumpNew
    .filter((c) => now - c.at <= PUMP_MAX_AGE && !offLimits(c.mint))
    .map((c) => ({ c, b: pumpBurst(c.mint, now) }))
    .filter(
      ({ b }) => b.buys >= minBuys && b.buyers >= minBuyers && b.buys > b.sells,
    )
    .sort((a, b) => b.b.buyUsd - a.b.buyUsd)
    .slice(0, 5);
  const out = [];
  for (const { c, b } of hot) {
    let hit = pumpPoolCache.get(c.mint);
    if (!hit || now - hit.at > 60_000) {
      const p = (await dexscreener.tokenPools(c.mint).catch(() => []))[0];
      hit = { at: now, p: p || null };
      pumpPoolCache.set(c.mint, hit);
    }
    if (!hit.p) continue;
    out.push({
      ...hit.p,
      createdAt: hit.p.createdAt || new Date(c.at).toISOString(),
      pumpFun: true,
      devAddr: hit.p.devAddr || c.trader,
      pumpBurst: b,
    });
  }
  return out;
}
registerScanSource("pump", "🔴 pump.fun live launches (Solana)", async () =>
  inArea(await pumpPools(), "launch"),
);

registerScanSource("strategy", "Strategy scan", async () => {
  const keys = state.scanFeeds.length ? state.scanFeeds : ["list"];
  const byPool = new Map();
  for (const k of keys)
    // A coin on several lists belongs to the first one that has it.
    for (const p of await feedPools(k))
      byPool.set(p.pool, { ...p, area: byPool.get(p.pool)?.area || p.area });
  if (state.early && !highHunt())
    for (const p of await earlyForAuto())
      byPool.set(p.pool, {
        ...p,
        area: byPool.get(p.pool)?.area || "early",
      });
  const all = [...byPool.values()];
  const pumpHot = inArea(await pumpPools().catch(() => []), "launch");
  // 📣 High-buzz coins are looked at first.
  const cands = scanCandidates(all.filter((p) => !p.pweWatch))
    .map((p, i) => ({ p, i, b: buzzScore(p).score }))
    .sort((a, b) => (b.b >= 5) - (a.b >= 5) || b.b - a.b || a.i - b.i)
    .map((x) => x.p);
  // PWE coins are watched for alerts even without a 5-minute move.
  return [
    ...pumpHot.filter((p) => !byPool.has(p.pool)),
    ...cands,
    ...all.filter((p) => p.pweWatch && !scan.seen.has(p.pool)),
  ];
});
state.scanMode = store.get("pwe.scanMode", "strategy");
async function scanQueue() {
  const src = SCAN_SOURCES[state.scanMode] || SCAN_SOURCES.strategy;
  try {
    const held = new Set(
      paper
        .holdings()
        .filter((h) => h.amount > 0n)
        .map((h) => h.address),
    );
    const list = await src.list({
      pools: state.feedPools,
      chain: CHAIN.key,
      isSim: isSim(),
    });
    const out = (list || []).filter(
      (p) => p?.pool && !held.has(p.token?.address) && !autoJunk(p),
    );
    // 🏆 The Top picks survey decides the order Auto visits coins in
    // (Eugenius, 2026-12-18): ranked coins first, best score first; a coin
    // with Pakwone GR ahead of the rest. Coins the survey hasn't ranked go last.
    if (state.scanMode !== "agents" && lastTop?.list?.length) {
      const rank = new Map(lastTop.list.map((x, i) => [x.p.pool, i]));
      const gr = (p) =>
        lastTop.list[rank.get(p.pool)]?.code === pakLong() ? 0 : 1;
      out.sort((a, b) => {
        const ra = rank.has(a.pool) ? 0 : 1;
        const rb = rank.has(b.pool) ? 0 : 1;
        if (ra !== rb) return ra - rb;
        if (!ra) return gr(a) - gr(b) || rank.get(a.pool) - rank.get(b.pool);
        return 0;
      });
    }
    if (state.feed === "pwelaunch")
      out.splice(0, out.length, ...out.filter((p) => p.pweSim));
    // 🌱 Early coins come before the survey's order.
    if (["strategy", "agents", "pump"].includes(state.scanMode))
      out.splice(0, out.length, ...autoOrder(out));
    // 🚀 PWE launch practice (Eugenius: "let pwe coins autotrade" in the
    // simulator): the simulated PWE launches go to the front of the queue.
    // Simulated coins only; real PWE coins stay watch-only.
    if (isSim() && sim.info().pwe && state.scanMode !== "agents") {
      const now = Date.now() / 1000;
      for (const c of sim.pweLaunches()) {
        if (c.launch > now || held.has(c.token)) continue;
        if (out.some((p) => p.pool === c.pool)) continue;
        const pool = await sim.getPool(c.pool);
        if (pool) out.push({ ...pool, area: "pwelaunch" });
      }
      out.sort(
        (a, b) =>
          (b.pweFeatured ? 1 : 0) - (a.pweFeatured ? 1 : 0) ||
          (b.pweSim ? 1 : 0) - (a.pweSim ? 1 : 0),
      );
    }
    // 🌊 Its waves are over, so the plan looks for the next coin.
    return state.emaWave
      ? out.filter((p) => !ewDone.includes(p.token?.address))
      : out;
  } catch {
    return scanCandidates();
  }
}

async function scanTick() {
  if (scan.busy) return;
  scan.busy = true;
  try {
    await scanStep();
  } finally {
    scan.busy = false;
  }
}

// ⭐ Auto watch list (same day: he named PILLAMA as a 3rd trade forming):
// coins by name that Auto looks up and visits first, every 60 s, while not
// held. They still buy only under the confirmed-buy rules.
let autoWatch = store.get("pwe.autoWatch.v1", null);
if (!autoWatch) {
  autoWatch = ["PILLAMA"];
  store.set("pwe.autoWatch.v1", autoWatch);
}
const watchCache = new Map(); // SYMBOL → { at, p }
async function watchPool(sym) {
  const k = sym.toUpperCase();
  const c = watchCache.get(k);
  if (c && Date.now() - c.at < 5 * 60_000) return c.p;
  let p = null;
  try {
    const list = await market().searchPools(sym);
    p =
      list
        .filter((x) => x.token?.symbol?.toUpperCase() === k)
        .sort((a, b) => (b.liquidity || 0) - (a.liquidity || 0))[0] || null;
  } catch {}
  watchCache.set(k, { at: Date.now(), p });
  return p;
}
async function nextWatched(now) {
  for (const sym of autoWatch) {
    const k = sym.toUpperCase();
    const p =
      (scan.lastQueue || []).find(
        (x) => x.token?.symbol?.toUpperCase() === k,
      ) || (isSim() ? null : await watchPool(sym));
    if (!p || p.pool === state.selected?.pool) continue;
    if (offLimits(p.token.address)) continue;
    if (paper.tokenBalance(p.token.address) > 0n) continue;
    if (now - (scan.seen.get(p.pool) || 0) < 60_000) continue;
    return p;
  }
  return null;
}
function toggleAutoWatch() {
  const sym = state.selected?.token.symbol;
  if (!sym) return toast("Open a coin first", "error");
  const k = sym.toUpperCase();
  autoWatch = autoWatch.some((x) => x.toUpperCase() === k)
    ? autoWatch.filter((x) => x.toUpperCase() !== k)
    : [...autoWatch, sym];
  store.set("pwe.autoWatch.v1", autoWatch);
  paintAutoWatch();
  toast(
    autoWatch.length
      ? `⭐ Auto watch: ${autoWatch.join(", ")} (visited first, buys only when confirmed)`
      : "⭐ Auto watch list is empty",
    "soft",
  );
}
function paintAutoWatch() {
  const on = autoWatch.some(
    (x) => x.toUpperCase() === state.selected?.token.symbol?.toUpperCase(),
  );
  for (const b of document.querySelectorAll("[data-autowatch]")) {
    b.classList.toggle("active", on);
    b.title = `⭐ Auto watch: Auto visits these coins first, every minute: ${autoWatch.join(", ") || "none"}. Click to add or remove the coin on screen; right-click to clear`;
  }
}
window.pweWatch = () => autoWatch;

// 🔥 Hot jump (Eugenius, 2026-12-20: "you missed the good trade ... even now
// zepup ... you are actually 20-30 seconds too slow"): every 2 s, look at
// every coin in the scan list at once (their 5-minute move from the feed)
// and jump straight to the one pumping hardest instead of waiting for the
// coin-by-coin turn. GR coins only while 🧭 GR-only is on; held coins and
// coins visited in the last 30 s are skipped. Buys still follow the rules.
// 👀 The prices of all listed coins every 4 s (js/pricewatch.js): the lists
// are up to a minute old, so a move was seen that much too late.
const watch = new PriceWatch();
let watchAt = 0;
let watchTurn = 0;
let watchList = []; // the coins being watched
let watchLast = null; // { symbol, up, at }: the last move it caught
async function watchTick() {
  const now = Date.now();
  if (!autoLive() || ["agents", "offer"].includes(state.scanMode)) return;
  if (highHunt()) return;
  if (!isSim() && !isSol()) return;
  if (["pick", "held", "wave"].includes(focusStay(now).why)) return;
  if (!isSim() && now - watchAt < WATCH_MS) return;
  watchAt = now;
  const list = [
    ...new Map(
      [
        ...(isSim() ? await scanQueue() : scan.lastQueue || []),
        ...state.feedPools,
      ]
        .filter((p) => p?.pool && p.token?.address && !p.placeholder)
        .map((p) => [p.pool, p]),
    ).values(),
  ];
  watchList = list;
  if (isSim()) {
    for (const p of list) watch.see(p.pool, Number(p.priceUsd), now);
    return;
  }
  // More coins than one request holds: they take turns.
  const pages = Math.max(1, Math.ceil(list.length / MAX_COINS));
  const at = (watchTurn++ % pages) * MAX_COINS;
  const part = list.slice(at, at + MAX_COINS);
  if (!part.length) return;
  try {
    const px = await jupiterPrices(part.map((p) => p.token.address));
    for (const p of part) watch.see(p.pool, px[p.token.address]);
  } catch {
    watchAt = Date.now() + 10_000; // refused: leave it alone for a while
  }
}
// Jumps to the listed coin whose move has just started, if one has.
function moveJump(now) {
  // The coin on screen is starting itself: it keeps its look.
  if (state.selected && watch.start(state.selected.pool, now)) return false;
  let best = null;
  for (const p of watchList) {
    if (p.pool === state.selected?.pool) continue;
    if (isPweCoin(p.token.address) || offLimits(p.token.address)) continue;
    if (state.emaWave && ewDone.includes(p.token.address)) continue;
    if (paper.tokenBalance(p.token.address) > 0n) continue;
    if (now - (scan.seen.get(p.pool) || 0) < 30_000) continue;
    const up = watch.start(p.pool, now);
    if (up === null || (best && up <= best.up)) continue;
    if (autoJunk(p) || autoLate(p) || !liqOk(p) || forecastAvoid(p)) continue;
    if (state.pakAlways && !longOk(pakFor(p)?.code)) continue;
    // The entry check would refuse it, so the look would be wasted.
    if (state.smartPlan && !isSim() && Number(p.change?.h1) >= 16) continue;
    best = { p, up };
  }
  if (!best) return false;
  watchLast = { symbol: best.p.token.symbol, up: best.up, at: now };
  hotLast = { pool: best.p.pool, at: now, floor: false };
  scan.fireNext = best.p;
  scan.next = now;
  toast(
    `👀 Move starting: ${best.p.token.symbol} +${(best.up * 100).toFixed(1)}% off its low, checking it now`,
    "info",
  );
  scanTick();
  return true;
}
window.pweMoves = () => ({
  watched: watchList.length,
  prices: watch.by.size,
  last: watchLast,
});
const HOT_MIN_M5 = 8; // % in 5 minutes
let hotBusy = false;
let hotLast = { pool: "", at: 0 };
async function hotTick() {
  if (!autoLive() || hotBusy) return;
  if (highHunt()) return; // 🏔 never chases a pump or a new launch
  if (state.scanMode === "offer") return; // 📋 nor does the offer setting
  const now = Date.now();
  const stay = focusStay(now);
  if (focusHolds(now)) return;
  if (now < scan.pausedUntil) return;
  if (scan.fireNext) return;
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  if (open >= autoMaxOpen()) return;
  if (isSol() && !scan.fireNext) {
    const jump = (await pumpPools().catch(() => [])).find(
      (p) =>
        p.pool !== state.selected?.pool &&
        !paper.tokenBalance(p.token.address) &&
        now - (scan.seen.get(p.pool) || 0) > 60_000 &&
        (!state.begin ||
          now - Date.parse(p.createdAt) <= scoutMaxMin() * 60_000),
    );
    if (jump) {
      scan.fireNext =
        state.scanMode === "agents" && !agentsSkip(jump.token.address)
          ? {
              ...jump,
              agentSnipe: {
                why: `pump.fun live: ${burstText(jump.pumpBurst)}`,
                scout: true,
              },
            }
          : jump;
      scan.next = now;
      return;
    }
  }
  if (state.scanMode === "agents") return;
  if (moveJump(now)) return;
  if (stay.why) return;
  hotBusy = true;
  try {
    // 🌱 The queue is built afresh, so a rise is seen while Auto is still
    // waiting on another coin.
    const q =
      isSim() || (state.early && state.scanMode === "strategy")
        ? await scanQueue()
        : scan.lastQueue || [];
    if (frozen()) return;
    let best = null;
    for (const p of q) {
      if (!p?.token || p.pool === state.selected?.pool) continue;
      if (isPweCoin(p.token.address) || offLimits(p.token.address)) continue;
      if (paper.tokenBalance(p.token.address) > 0n) continue;
      if (now - (scan.seen.get(p.pool) || 0) < 30_000) continue;
      const m5 = Number(p.change?.m5);
      const h1 = Number(p.change?.h1);
      // 🧱 Floor bounce (his "floor and ceiling is the runs we are looking
      // for, scan fast via the floor level"): fell hard this hour and the
      // last 5 minutes turned up = wave 0 off the floor.
      const st = state.early ? stageFor(p) : null;
      const floor = st ? st.key === "floor" : h1 <= -20 && m5 >= 2;
      if (st ? st.key !== "rising" && !floor : !(m5 >= HOT_MIN_M5 || floor))
        continue;
      if (state.pakAlways && !longOk(pakFor(p)?.code)) continue;
      if (forecastAvoid(p)) continue;
      // Floor bounces rank first (earliest in the run), then the biggest push.
      // 🌱 With early coins on, a fresh start beats both.
      const score = st
        ? (floor ? 0 : st.pre ? 500 : 1000) + st.score
        : (floor ? 1000 : 0) + m5;
      if (!best || score > best.score) best = { ...p, score, floor };
    }
    if (!best) return;
    // Stay on a coin on screen that is itself hot and GR.
    const cur = state.selected;
    // 🌱 A coin that is itself just rising gets one normal look first.
    if (
      state.early &&
      cur &&
      now - (scan.seen.get(cur.pool) || 0) < SCAN_DWELL() &&
      stageFor(cur).key === "rising" &&
      (!state.pakAlways || longOk(pakFor(cur)?.code))
    )
      return;
    if (
      !state.early &&
      cur &&
      !best.floor &&
      Number(cur.change?.m5) >= Number(best.change.m5) &&
      (!state.pakAlways || longOk(pakFor(cur)?.code))
    )
      return;
    hotLast = { pool: best.pool, at: now, floor: best.floor };
    scan.fireNext = q.find((x) => x.pool === best.pool) || best;
    scan.next = now;
    toast(
      best.floor
        ? `🧱 Floor bounce: ${best.token.symbol} ${Number(best.change.h1).toFixed(0)}% this hour, +${Number(best.change.m5).toFixed(1)}% in 5 min (GR). Checking wave 0 now`
        : `${state.early ? "🌱 Just rising" : "🔥 Hot jump"}: ${best.token.symbol} +${Number(best.change.m5).toFixed(1)}% in 5 min (GR), checking it now`,
      "info",
    );
    scanTick();
  } catch {
  } finally {
    hotBusy = false;
  }
}
window.pweHot = () => hotLast;
window.pweHotList = async () =>
  (isSim() ? await scanQueue() : scan.lastQueue || []).map((p) => [
    p.token?.symbol,
    p.change?.m5,
    p.change?.h1,
    pakFor(p)?.code,
  ]);

async function scanStep() {
  if (!autoLive()) return renderScan();
  const now = Date.now();
  if (now < scan.pausedUntil) {
    beginAside().catch(() => {});
    return renderScan();
  }
  if (state.scanMode === "offer" && !state.emaWave) {
    offerStep(); // not awaited: it takes its own time and never throws
    return renderScan();
  }
  const stay = focusStay(now);
  if (stay.why) {
    // Coins lined up meanwhile would be old news by the time it may move.
    if (!["look", "closed"].includes(stay.why)) scan.fireNext = null;
    // 🏁 Nothing more to buy here: it goes on beside this coin.
    if (
      stay.why !== "look" ||
      [scan.decided, scan.pick].includes(state.selected.pool)
    )
      beginAside().catch(() => {});
    scan.next = Math.max(
      scan.next,
      stay.why === "look" ? stay.until : now + 1000,
    );
    return renderScan();
  }
  // Launches that wait for their green candle are looked at beside the chart.
  beginAside().catch(() => {});
  const fast =
    now < scan.next
      ? scanFastSkip(now) ||
        (state.focus && !!state.selected && ruledOut(state.selected))
      : false;
  if (now < scan.next && !fast) return renderScan();
  if (fast) scan.extra = state.selected?.pool; // no extra dwell either
  // 🎯 Done with this coin: the chart goes to the trade Auto has open.
  if (state.focus) {
    focusUnpick();
    const from = state.selected;
    for (const h of tradesElsewhere()) {
      const p = await heldPool(h.address);
      // You, Freeze or the Auto switch may have come first.
      if (frozen() || !autoLive() || state.selected !== from) return;
      if (!p) continue;
      scan.fireNext = null;
      scan.seen.set(p.pool, now);
      useAutoTf();
      selectPool(p, { auto: true });
      return renderScan();
    }
  }
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  // A coin at a dart, or one in the zone, gets more time before moving on.
  const phase = $("strat-phase").className;
  // A survey-ready coin gets 3 minutes for a ⚡ BUY to show up.
  const sel = state.selected;
  if (
    sel &&
    !state.focus && // 🎯 it had its 30 to 60 seconds
    scan.readyHold !== sel.pool &&
    !scan.fireNext &&
    !paper.tokenBalance(sel.token.address) &&
    !forecastAvoid(sel) &&
    !ruledOut(sel) &&
    readyQualifiers().some((x) => x.p.pool === sel.pool)
  ) {
    scan.readyHold = sel.pool;
    scan.next = now + 30_000; // moves are seen on every coin meanwhile
    return renderScan();
  }
  if (
    !state.focus &&
    /hover-zone|dart/.test(phase) &&
    scan.extra !== state.selected?.pool &&
    !scan.fireNext &&
    !(state.selected && paper.tokenBalance(state.selected.token.address))
  ) {
    scan.extra = state.selected?.pool;
    scan.next = now + SCAN_DWELL();
    return renderScan();
  }
  // Full: keep moving through new coins to look, but buys stay blocked.
  const queue = await scanQueue();
  scan.lastQueue = queue;
  let list = queue.filter(
    (p) =>
      p.pool !== state.selected?.pool &&
      !offLimits(p.token?.address) &&
      !(p.token?.address && paper.tokenBalance(p.token.address) > 0n) &&
      // 🏁 Begin buys launch snipes only, so it doesn't spend its turn (30 s a
      // coin with 🎯 One coin on) on coins that it can't buy.
      (!state.begin || p.agentSnipe) &&
      // 🌊 Nor the EMA wave plan on coins whose waves are done.
      (!state.emaWave || !ewDone.includes(p.token?.address)),
  );
  // Quiet market: nothing rising, so look at the other listed coins anyway
  // (least recently checked first) instead of sitting on one coin.
  // When this list is all junk (new Base pairs often are), Trending is read too.
  if (
    !list.length &&
    !state.begin &&
    ["strategy", "agents"].includes(state.scanMode)
  ) {
    const ok = (p) =>
      !p.placeholder &&
      !(p.token?.address && paper.tokenBalance(p.token.address) > 0n) &&
      !offLimits(p.token?.address) &&
      !p.pweWatch &&
      !autoJunk(p) &&
      !autoLate(p) &&
      p.pool !== state.selected?.pool &&
      liqOk(p) &&
      (!highHunt() || highFit(p).ok);
    let pool = state.feedPools.filter(ok);
    if (!pool.length && !state.scanFeeds.includes("trending")) {
      // Use Trending from the cache; a fetch runs in the background so Auto
      // never stands still waiting in the market-data line.
      const c = feedCache.get("trending");
      if (!c || Date.now() - c.at > 60_000)
        feedPools("trending").catch(() => {});
      pool = (c?.pools || []).filter(ok);
    }
    list = pool.sort(
      (a, b) => (scan.seen.get(a.pool) || 0) - (scan.seen.get(b.pool) || 0),
    );
  }
  if (!list.length && !scan.fireNext) {
    // A simulated launch is looked for every 2 s: no request limit there.
    scan.next = now + (isSim() && state.begin ? 2_000 : 10_000);
    return renderScan();
  }
  // Why the coin we are leaving wasn't bought: its strategy step.
  const prev = state.selected;
  if (prev && !paper.tokenBalance(prev.token.address)) {
    const why =
      lastStrat?.pool === prev.pool
        ? lastStrat.title.replace(/\s*·.*$/, "")
        : "no strategy reading yet";
    autoWhy.push({ t: now, why });
    // A coin close to a buy (pushing, hovering, in the zone) gets revisited
    // for 10 minutes, so a setup that needs a few candles isn't missed.
    if (
      lastStrat?.pool === prev.pool &&
      ["hover-zone", "hover", "push", "dart"].includes(lastStrat.phase)
    )
      scan.watch.set(prev.pool, {
        p: prev,
        until: now + 10 * 60_000,
        phase: lastStrat.phase,
      });
  }
  autoWhy.splice(0, autoWhy.findIndex((x) => now - x.t < 30 * 60_000) >>> 0);
  const gap = isSim() ? 40_000 : 90_000;
  for (const [k, w] of scan.watch) if (now > w.until) scan.watch.delete(k);
  const back = [...scan.watch.values()].find(
    (w) =>
      !state.begin &&
      w.p.pool !== state.selected?.pool &&
      now - (scan.seen.get(w.p.pool) || 0) >= gap &&
      !autoLate(w.p) &&
      !offLimits(w.p.token.address) &&
      !paper.tokenBalance(w.p.token.address),
  );
  // 🔥 Second firing: the next qualifier goes first.
  const fire = scan.fireNext;
  scan.fireNext = null;
  const fireOk =
    fire &&
    fire.pool !== state.selected?.pool &&
    !offLimits(fire.token.address) &&
    !paper.tokenBalance(fire.token.address);
  // Looking a watched name up can sit in the market-data line for half a
  // minute; Auto moves on after 2 s and visits it once the answer is in.
  const starred =
    fireOk || state.begin
      ? null
      : await Promise.race([
          nextWatched(now),
          new Promise((r) => setTimeout(() => r(null), 2000)),
        ]);
  if (frozen()) return renderScan(); // frozen while the queue was loading
  const p = (fireOk && fire) || starred || back?.p || list[0];
  if (!p) {
    scan.next = now + 10_000;
    return renderScan();
  }
  scan.seen.set(p.pool, now);
  scan.next = now + SCAN_DWELL();
  scan.extra = null;
  scan.readyHold = null;
  useAutoTf();
  selectPool(p, { auto: true });
  // 🏔 reads its own 5m candles, so it doesn't wait for the chart's.
  if (highHunt())
    setTimeout(() => {
      if (state.selected?.pool === p.pool && !lastRows.length) runStrategy();
    }, 2000);
  renderScan();
  if (p.agentSnipe)
    agentSnipe(p).then(() => {
      if (
        state.selected?.pool !== p.pool ||
        scan.pick === p.pool ||
        paper.tokenBalance(p.token.address) > 0n
      )
        return; // bought, or picked by you: it keeps the chart
      // Decided and not bought: with 🎯 One coin on it leaves after 30 seconds
      // instead of 60. 🏁 Begin with One coin off goes on at once.
      scan.decided = p.pool;
      if (state.begin) scan.next = Date.now();
    });
}

function bindScan() {
  const sel = $("scan-mode");
  sel.innerHTML = Object.entries(SCAN_SOURCES)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`)
    .join("");
  if (!SCAN_SOURCES[state.scanMode]) state.scanMode = "strategy";
  const feeds = $("scan-feeds");
  feeds.innerHTML = Object.entries(FEEDS)
    .map(
      ([k, [label]]) =>
        `<label class="check"><input type="checkbox" value="${esc(k)}"${state.scanFeeds.includes(k) ? " checked" : ""}/> ${esc(label)}</label>`,
    )
    .join("");
  feeds.addEventListener("change", () => {
    state.scanFeeds = [...feeds.querySelectorAll("input:checked")].map(
      (i) => i.value,
    );
    store.set("pwe.scanFeeds", state.scanFeeds);
    scan.next = 0;
  });
  const showFeeds = () => (feeds.hidden = state.scanMode !== "strategy");
  showFeeds();
  sel.addEventListener("change", showFeeds);
  sel.value = state.scanMode;
  sel.addEventListener("change", (e) => {
    state.scanMode = sel.value;
    store.set("pwe.scanMode", state.scanMode);
    // 🔎 Remembered only when he picks it himself, not when Begin or quick
    // practice set it, so scanDefault() never overrides his own choice.
    if (e.isTrusted) store.set("pwe.scanMode.byHand", state.scanMode);
    scan.next = 0;
    // 🎯 Asking for another way to hunt lets Auto leave the coin on screen.
    scan.freed = state.selected?.pool || "";
    renderAgents();
    if (state.emaWave && state.scanMode === "agents")
      toast(
        "🌊 EMA waves is on, so launch snipes don't buy. Turn 🌊 EMA waves off to trade with this scan",
        "info",
      );
    if (state.begin && state.scanMode !== "agents")
      toast(
        "🏁 Begin is on, so only its launch snipes buy. Turn 🏁 Begin off to trade with this scan",
        "info",
      );
  });
  scanDefault();
  $("scan-skip").addEventListener("click", () => {
    scan.pausedUntil = 0;
    scan.next = 0;
    focusFree();
    scanTick();
  });
  $("scan-stop").addEventListener("click", () => {
    if (state.focus && state.selected) focusPick(state.selected.pool);
    scanPause("staying on this coin", 10 * 60_000);
  });
  setInterval(scanTick, 1000);
  const run = (job) => job.catch((err) => toast(err.message, "error"));
  for (const b of document.querySelectorAll("[data-quick]"))
    b.addEventListener("click", () =>
      run(quickUndo() ? undoQuick() : quickPractice()),
    );
  paintOffer();
  setInterval(paintQuick, 1000);
  renderScan();
}

// ---------- 🔜 Up next: the coins Auto checks next ----------
state.upnextOn = store.get("pwe.upnext", true);
let upnextBusy = false;
let upnextForce = false; // opened from the tab on a short chart
function upnextList() {
  const sel = state.selected?.pool;
  // Reuse the scan's own last queue: no extra market-data calls.
  const list =
    state.sig.auto && scan.lastQueue?.length
      ? scan.lastQueue
      : scanCandidates();
  const out = [];
  for (const p of list)
    if (p?.pool && p.pool !== sel && !out.some((x) => x.pool === p.pool)) {
      out.push(p);
      if (out.length === 12) break;
    }
  // Potentials first: ready, then watch, then skip, each in queue order.
  const rank = { ready: 0, watch: 1, skip: 2 };
  return out
    .map((p, i) => ({
      p,
      i,
      r: upnext.readiness(
        p,
        researchVerdict(p.token.address)?.verdict || null,
        minLiqFor(p),
      ),
    }))
    .sort((a, b) => rank[a.r.level] - rank[b.r.level] || a.i - b.i)
    .slice(0, 4)
    .map((x) => x.p);
}
function placeUpnext() {
  // Sit inside the candle chart, left of its price scale.
  const area = $("chart-area");
  const chartEl = $("chart");
  const box = $("upnext");
  const tab = $("upnext-tab");
  const shown = chartEl.offsetWidth > 0;
  const scale = chart?.priceScale?.("right")?.width?.() || 64;
  const a = area.getBoundingClientRect();
  const c = chartEl.getBoundingClientRect();
  const right = shown ? a.right - c.right + scale + 6 : 8;
  box.style.right = tab.style.right = `${Math.max(6, right)}px`;
}
async function renderUpnext() {
  const box = $("upnext");
  const tab = $("upnext-tab");
  // On a short chart the panel would cover the candles: start as the tab.
  const short = $("chart").clientHeight > 0 && $("chart").clientHeight < 320;
  const show = state.upnextOn && (!short || upnextForce);
  box.hidden = !show;
  tab.hidden = show;
  tab.setAttribute("aria-expanded", String(state.upnextOn));
  placeUpnext();
  if (!show || upnextBusy || document.hidden) return;
  if (frozen() && $("upnext-list").children.length) return;
  upnextBusy = true;
  try {
    const list = upnextList();
    $("upnext-sub").textContent = state.sig.auto
      ? "Auto queue · ready first"
      : "Auto off · rising coins";
    const ol = $("upnext-list");
    if (!list.length) {
      ol.innerHTML = `<li class="muted small">Nothing rising with enough liquidity right now.</li>`;
      return;
    }
    // Updated in place (same rows kept, only text and order change), so the
    // panel doesn't blink every refresh.
    if (ol.querySelector("li:not([data-pool])")) ol.innerHTML = "";
    const keep = new Map(
      [...ol.querySelectorAll("li[data-pool]")].map((li) => [
        li.dataset.pool,
        li,
      ]),
    );
    list.forEach((p, i) => {
      const v = researchVerdict(p.token.address)?.verdict || null;
      const r = upnext.readiness(p, v, SCAN_MIN_LIQ);
      const tag = { ready: "✅ Ready", watch: "👀 Watch", skip: "⛔ Skip" }[
        r.level
      ];
      const m5 = p.change?.m5;
      const top = `<span class="un-n">${i + 1}</span><b>${esc(p.token.symbol)}</b><i class="un-tag ${r.level}">${tag}</i>`;
      const bottom = `<span class="${pctClass(m5)}">${m5 === undefined || m5 === null ? "–" : fmtPct(m5)} 5m</span><span class="muted">liq ${fmtUsd(p.liquidity ?? 0)}</span><span class="muted">${fmtAge(p.createdAt)}</span>${researchBadge(p.token.address)}${xBadge(p)}${forecastChip(p)}`;
      let li = keep.get(p.pool);
      if (!li) {
        li = document.createElement("li");
        li.dataset.pool = p.pool;
        li.tabIndex = 0;
        li.innerHTML = `<div class="un-row"></div><canvas class="un-spark" data-spark="${esc(p.pool)}"></canvas><div class="un-row small"></div>`;
      }
      keep.delete(p.pool);
      const [r1, r2] = li.querySelectorAll(".un-row");
      if (r1.innerHTML !== top) r1.innerHTML = top;
      if (r2.innerHTML !== bottom) r2.innerHTML = bottom;
      li.title = r.why.join(" · ");
      if (ol.children[i] !== li) ol.insertBefore(li, ol.children[i] || null);
    });
    for (const li of keep.values()) li.remove();
    for (const p of list) {
      const cv = ol.querySelector(`canvas[data-spark="${CSS.escape(p.pool)}"]`);
      // Live market data is rate-limited and shared with the chart, so the
      // mini charts only load candles in the simulator; live ones draw a rough
      // path from the % changes the coin list already has.
      const rows = isSim()
        ? await cached(`upnext:${p.pool}`, 20_000, () =>
            data().ohlcv(p.pool, "5m", p.side),
          ).catch(() => null)
        : null;
      const s = upnext.sparkPoints(p, rows);
      upnext.drawSpark(cv, s.points);
      if (cv && s.from === "changes")
        cv.title = "Rough path from the 24h, 6h, 1h and 5m changes";
    }
  } catch {
    // keep the last list
  } finally {
    upnextBusy = false;
  }
}
function bindUpnext() {
  const set = (on) => {
    state.upnextOn = on;
    store.set("pwe.upnext", on);
    renderUpnext();
  };
  $("upnext-hide").addEventListener("click", () => {
    upnextForce = false;
    set(false);
  });
  $("upnext-tab").addEventListener("click", () => {
    upnextForce = true;
    set(true);
  });
  const open = (e) => {
    const li = e.target.closest("[data-pool]");
    if (!li) return;
    const p =
      state.feedPools.find((x) => x.pool === li.dataset.pool) ||
      [...feedCache.values()]
        .flatMap((c) => c.pools || [])
        .find((x) => x.pool === li.dataset.pool);
    if (!p) return;
    scanPause("you opened a coin from Up next");
    selectPool(p);
  };
  $("upnext-list").addEventListener("click", open);
  $("upnext-list").addEventListener(
    "keydown",
    (e) => e.key === "Enter" && open(e),
  );
  window.addEventListener("resize", placeUpnext);
  // Full page, view switches and dragged splits change the chart size.
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => {
      renderUpnext();
      placeLowTag();
    });
    ro.observe($("chart"));
    ro.observe($("chart-area"));
  }
  setInterval(renderUpnext, isSim() ? 4_000 : 10_000);
  renderUpnext();
}

// ---------- Timeframes pinned on top of the chart (also in full page) ----------
const TF_LOCK_TITLE =
  "🔒 Timeframe lock: the chart stays on the timeframe you pick, through coin changes, trades and reloads, until you pick another. Auto keeps reading fast candles underneath. Click to let Auto switch the chart";
const BUY_SHADE_TITLE =
  "🟢 Buy shade: how green a closed candle must be before Auto buys, from 1 (white) to 7 (darkest). A lower number buys earlier. At 1 a white candle turning up after a red one buys at once. Click: one deeper, after 7 comes 1. Right-click: one paler. Practice only";
const SELL_SHADE_TITLE =
  "🔴 Sell shade: how red a closed candle must be to sell a trade that 💎 Hold the gain is holding, from 1 (white) to 7 (darkest). A lower number sells earlier. Click: one deeper, after 7 comes 1. Right-click: one paler. Practice only";
const buyShadeLabel = () => `🟢 Buy shade ${state.buyShade}/7`;
const sellShadeLabel = () => `🔴 Sell shade ${state.sellShade}/7`;
function setTradeShade(side, n) {
  const key = side === "buy" ? "buyShade" : "sellShade";
  state[key] = ((((n - 1) % 7) + 7) % 7) + 1;
  store.set(`pwe.${key}`, state[key]);
  const label = side === "buy" ? buyShadeLabel() : sellShadeLabel();
  for (const b of document.querySelectorAll(`[data-${side}shade]`))
    b.textContent = label;
  const off =
    side === "buy"
      ? state.buyMedium
        ? ""
        : " It counts once 🟢 Buy by shade is on"
      : state.holdGain
        ? ""
        : " It counts once 💎 Hold the gain is on";
  toast(
    `${label}: a lower number ${side === "buy" ? "buys" : "sells"} earlier.${off}`,
    "soft",
  );
}
const tfLockLabel = () => (state.tfLock ? `🔒 ${state.tfLock}` : "🔓 TF");
function bindTfFloat() {
  const src = $("tf");
  const box = $("tf-float");
  // 🧠 Auto-pick leads the row (Eugenius, 2026-12-28: "add this to the top of
  // the chart where the menu is"). The same button is kept on every rebuild.
  const pick = $("strat-auto");
  const build = () => {
    box.innerHTML =
      // 🎨 First after Auto-pick (Eugenius, 2026-12-29: "add 7 shades candle to
      // the menu on the chart"): the row scrolls and its end is easy to miss.
      `<button type="button" data-shades class="${state.candleShades ? "active" : ""}" aria-pressed="${state.candleShades}" title="🎨 7 shades: up candles go from white to dark green and down candles from white to dark red, by how strong the move is. The number is the shade of the candle forming now. Off: plain green and red candles. It changes the colors only, not what Auto does">🎨 7 shades<span class="shade-now"></span></button>` +
      `<button type="button" data-buyshade title="${BUY_SHADE_TITLE}">${buyShadeLabel()}</button>` +
      `<button type="button" data-sellshade title="${SELL_SHADE_TITLE}">${sellShadeLabel()}</button>` +
      `<button type="button" data-emagate class="${state.emaGate ? "active" : ""}" aria-pressed="${state.emaGate}" title="📈 Above EMA ${state.emaPair}: Auto buys only when the last closed candle closed over both lines. A coin needs 12 candles first. 📋 Terminal offer setting uses it on one-minute candles. EMA waves and Green Only don't use it. Practice only">📈 Above EMA <span data-emapairtext>${state.emaPair}</span></button>` +
      `<button type="button" data-emapair data-dwell aria-label="Switch the EMA close check between EMA 10/20 and EMA 20/50">⇄ ${state.emaPair === "10/20" ? "20/50" : "10/20"}</button>` +
      `<button type="button" data-pocgate class="${state.pocGate ? "active" : ""}" aria-pressed="${state.pocGate}" title="🧲 Above POC: Auto buys only when the last closed candle closed above the point of control, the price where most of the coin was traded so far. A coin needs 12 candles first. 📋 Terminal offer setting uses it on one-minute candles. EMA waves and Green Only don't use it. Practice only">🧲 Above POC</button>` +
      `<button type="button" data-holdgain class="${state.holdGain ? "active" : ""}" aria-pressed="${state.holdGain}" title="💎 Hold the gain: once target 1 is reached nothing is sold in parts. The stop keeps 60% of the best gain, then 70%, 80% and 88% as targets 2, 3 and 4 are reached, and a closed red candle of the sell shade (5-second candles) sells everything. A coin rugged in one go falls through any stop, and then the whole trade is lost. Practice only">💎 Hold the gain</button>` +
      `<button type="button" data-feeguard class="${state.feeGuard ? "active" : ""}" aria-pressed="${state.feeGuard}" title="💸 Beat the fees: Auto buys only coins that moved at least 9% in the last 5 minutes, three times the usual costs of a trade, plus what the trade itself pushes the price. Fewer trades. On recorded real coins it left a third of the buys and 45 in 100 won instead of 20, with an average result of about zero after costs. Practice only">💸 Beat the fees</button>` +
      // First, so nobody has to scroll the row for it (Eugenius, 2026-12-26)
      (isSim()
        ? `<button type="button" data-simwallets class="${state.simWallets ? "active" : ""}" aria-pressed="${state.simWallets}" title="👛 Wallet address on the simulated buys and sells: on the 2D and 3D chart's trade tags, the full-wave orders and the wave demo. Off leaves BUY or SELL and the amount">👛 Wallet address</button>`
        : "") +
      `<button type="button" data-tradetags class="${state.tradeTags ? "active" : ""}" aria-pressed="${state.tradeTags}" title="👥 Trade tags: a tag on every buyer (under the candle) and seller (over it) with the wallet, BUY or SELL and the amount, on the 2D and the 3D chart. Click one to open the trade in the explorer. Information only">👥 Trade tags</button>` +
      `<button type="button" data-planscore class="${state.planScore ? "active" : ""}" aria-pressed="${state.planScore}" title="🏁 Plan points: a large notification that gives the trade plan points out of 100 and says KEEP or GET RID OF. You choose. Get rid of takes the plan off the chart and Auto leaves that coin alone until you press Undo. The points alone never change what Auto does">🏁 Plan points</button>` +
      `<button type="button" data-fakemarks class="${state.fakeMarks ? "active" : ""}" aria-pressed="${state.fakeMarks}" title="🚫 FAKE marks: a large red FAKE next to the candle when a buy signal doesn't meet the rules of the strategy in use, or when sentiment, X or social media says NO. It also says when the developer is the one buying. Marks only: Auto's own checks stay as they are. A green LEGIT CAUSE strip means the project and its market standing hold up all the same: see ⚖ above the chart">🚫 FAKE marks</button>` +
      `<button type="button" data-focus class="${state.focus ? "active" : ""}" aria-pressed="${state.focus}" title="🎯 One coin: the chart stays on the coin you pick, and on a coin Auto buys until its trade closes. Before a buy, and again after a close, Auto stays 30 to 60 seconds. Next coin moves on. Off = Auto jumps between coins every few seconds">🎯 One coin</button>` +
      [...src.querySelectorAll("[data-tf]")]
        .map(
          (b) =>
            `<button type="button" data-tf="${esc(b.dataset.tf)}"${b.classList.contains("active") ? ' class="active"' : ""}>${esc(b.dataset.tf)}</button>`,
        )
        .join("") +
      `<button type="button" data-mc class="mc-toggle${state.axisMc ? " active" : ""}" aria-pressed="${state.axisMc}" title="Price scale in market cap (MC) instead of price">MC</button>` +
      `<button type="button" data-autofit class="${state.autoFit ? "active" : ""}" aria-pressed="${state.autoFit}" title="Auto-fit: keep your buy and the live price in view, no panning (a drag pauses it for 10 s)">📌 Auto</button>` +
      `<button type="button" data-pakfollow title="🧭 Pakwone codes Auto follows: GR/RG (long GR, short RG) or GG/RR (long GG, short RR). Click to switch">🧭 ${pakLong()}/${pakShort()}</button>` +
      `<button type="button" data-tradelamp class="trade-lamp" title="Auto light: dim = Auto off · glowing = Auto searching · flashing = in a practice trade. Click to turn Auto on or off">💡</button>` +
      `<button type="button" data-hype title="🔥 Hype score 1-10 for this coin (click to read it)">🔥 <b class="hype-n">–</b></button>` +
      `<button type="button" data-classic class="${state.classicFire ? "active" : ""}" aria-pressed="${state.classicFire}" title="🔁 Classic firing: the earlier, looser Auto gates. Pakwone doesn't block (non-GR buys at half size, snipes skip it), no bearish-pattern skip. Stops and the color rule stay. Practice only">🔁 Classic</button>` +
      `<button type="button" data-buymedium class="${state.buyMedium ? "active" : ""}" aria-pressed="${state.buyMedium}" title="🟢 Buy by shade: Auto buys only after a closed green candle of the buy shade or deeper. 📋 Terminal offer setting uses it on one-minute candles. EMA waves and Green Only buy on their own candles. Practice only">🟢 Buy by shade</button>` +
      `<button type="button" data-redanytime class="${state.redAnytime ? "active" : ""}" aria-pressed="${state.redAnytime}" title="🔴 Red sells any time: a closed red candle of the sell shade sells everything from the moment of the buy. Off: only after target 1. On recorded real coins selling any time won fewer trades (29 instead of 46 in 100) with about the same average result. Needs 💎 Hold the gain. Practice only">🔴 Red sells any time</button>` +
      `<button type="button" data-longhold class="${state.longHold ? "active" : ""}" aria-pressed="${state.longHold}" title="⏳ Longer hold: when a snipe's own time limit is over it stays open, up to 30 minutes, while the coin is credible: price not under the buy, buyers not outnumbered, no warning from the five checks. 🏁 Begin's snipes always close at their time limit. Practice only">⏳ Longer hold</button>` +
      `<button type="button" data-whitered class="${state.whiteRed ? "active" : ""}" aria-pressed="${state.whiteRed}" title="⚪→🔴 Exit hold: on the coin on screen, SELL signals, wave exits, targets and the trailing stop wait until a candle turns white and then red and the hummingbird has been red for 5 seconds. The hard stop-loss still fires. Practice only">⚪→🔴 Exit</button>` +
      `<button type="button" data-rail class="${state.rail ? "active" : ""}" aria-pressed="${state.rail}" title="▥ Side panel: the chart cards (P&L, levels and strength, cross rates, strategy, Auto) stack in a panel on the right, like TradingView, so they don't cover the chart. Click to float them on the chart again">▥ Panel</button>` +
      `<button type="button" data-podcast class="${state.podcast ? "active" : ""}" aria-pressed="${state.podcast}" title="🎙 PWE Podcast: two hosts talk you through what's happening, once every 30 seconds (trades, the coin on screen, strength, hype, Auto's scan). Close talk is the exit rules, not a forecast. Uses your browser's voices; follows Mute">🎙 Podcast</button>` +
      `<button type="button" data-music class="${state.music ? "active" : ""}" aria-pressed="${state.music}" title="🎵 Trading music: original music made in your browser that follows the trade (calm while scanning, build-up when a buy is close, upbeat in profit, darker in the red). Ducks under the podcast. Right-click for volume. Follows Mute">🎵 ${"▁▃▅"[state.musicVol] || "▁"}</button>` +
      `<button type="button" data-emalines class="${state.emaLines ? "active" : ""}" aria-pressed="${state.emaLines}" title="〰 EMA 34 and EMA 89 on the chart: green while price is over a rising line, red otherwise">〰 EMA</button>` +
      `<button type="button" data-maxopen title="🔢 How many practice trades Auto may hold at once (different coins). Click: one more · right-click: one less (1 to 10)">🔢 ${maxPick()} trade${maxPick() === 1 ? "" : "s"}</button>` +
      `<button type="button" data-sellnow class="sell-now" title="💰 SELL NOW: close the practice trade on this coin at once (also Shift+S, or say &quot;sell&quot;)">💰 SELL NOW</button>` +
      `<button type="button" data-myexits class="${state.myExits ? "active" : ""}" aria-pressed="${state.myExits}" title="🐦 My rules: buy on 1s at the 0.786 Fib or Elliott wave 0 (GR only). Close only when the bird turns red after the wave-1 top, or the trailing stop goes red. TPs, SELL signals and the other exits wait. Rug-watch, the hard stop-loss and 💰 SELL NOW always close. Click to turn off">🐦 My rules</button>` +
      `<button type="button" data-pakalways class="${state.pakAlways ? "active" : ""}" aria-pressed="${state.pakAlways}" title="🧭 Pakwone always: every Auto buy needs GR (long). RG closes an Auto long and opens a practice short, covered on GR. Practice only">🧭 GR/RG</button>` +
      `<button type="button" data-tflock class="${state.tfLock ? "active" : ""}" aria-pressed="${!!state.tfLock}" title="${TF_LOCK_TITLE}">${tfLockLabel()}</button>` +
      `<button type="button" data-banners class="${bannersOn() ? "active" : ""}" aria-pressed="${bannersOn()}" title="🏷 Banners over the chart: ❄️ FROZEN, 🏔 HOLDING and 🏔 HOLD ON. Off hides them; freeze and hold keep working the same">🏷 Banners</button>` +
      `<button type="button" data-wave0 class="${state.wave0 ? "active" : ""}" aria-pressed="${state.wave0}" title="🌊 Wave-0 fast buy: in Elliott wave-1 mode with Auto on, buy as soon as point 0 is placed and a green candle comes with strong volume. Skips the scorecard and slow checks; the safety check, slots and PWE-coin rule stay. Practice only">🌊 W0</button>` +
      `<button type="button" data-renkoactive class="${state.renkoActive ? "active" : ""}" aria-pressed="${state.renkoActive}" title="🧱 Renko active: Auto buys only while the last Renko brick is up (trend confirmed on bricks); the entry is still timed on the 1s candles. Practice only">🧱 Renko</button>` +
      `<button type="button" data-shaderise class="${state.shadeRise ? "active" : ""}" aria-pressed="${state.shadeRise}" title="🟩 New coins (under 24 h): Auto buys only when the 1s candle is mid green (4 of 7 shades) or deeper and the green is getting darker. Practice only">🟩 Mid green</button>` +
      `<button type="button" data-devsell class="${state.devSellExit ? "active" : ""}" aria-pressed="${state.devSellExit}" title="👨‍💻 Dev-sell exit: when the coin's dev wallet sells after Auto bought, the practice trade closes at once (counts as a rug exit, so 🚨 Rug-only lets it through) and Auto never re-buys that coin. Practice only">👨‍💻 Dev sell</button>` +
      `<button type="button" data-secexits class="${state.secExits ? "active" : ""}" aria-pressed="${state.secExits}" title="⏱ Seconds exits (every strategy): a SELL signal after the buy closes; from +150% a give-back of 8% from the top closes and +300% closes (rug zone); wave 1 ends when price falls 23.6% of the wave's vertical height (top − point 0) from the top, which works as the trailing stop; a red candle alone never closes. 🛑 Max loss still works. Practice only">⏱ Sec exits</button>` +
      `<button type="button" data-smartplan class="${state.smartPlan ? "active" : ""}" aria-pressed="${state.smartPlan}" title="🎯 Smart entry: Auto leaves a real coin alone when it has already run (up 16%+ in an hour, 7%+ in 15 minutes, or far over its average) or swings too wildly, and sets targets 1-3 from the coin's own swings. Off = the strategy's own levels. Practice only">🎯 Smart entry</button>` +
      `<button type="button" data-selltargets class="${state.sellTargets ? "active" : ""}" aria-pressed="${state.sellTargets}" title="🌺 Sell at targets: 50% at target 1, 25% at target 2, 25% at target 3, even with 🚨 Rug-only on. Off = the targets are lines only while Rug-only is on. Practice only">🌺 Sell at targets</button>` +
      `<button type="button" data-guardrail class="${state.guardRail ? "active" : ""}" aria-pressed="${state.guardRail}" title="🛤 Guard rail: adds TP4, an extended target. At target 3 the trade closes, or keeps half of what is left for TP4 while momentum is strong. While closed candles keep rising with strong momentum the trailing stop hangs further back, never under the planned stop loss, a target already reached, or 20% under the top. Practice only">🛤 Guard rail</button>` +
      `<button type="button" data-maxloss class="${state.maxLoss ? "active" : ""}" aria-pressed="${state.maxLoss}" title="🛑 Max loss: the planned stop-loss on each practice trade fires even with 🚨 Rug-only on, so a slow bleed can't run far past the plan. Off = rug-only holds through it. Practice only">🛑 Max loss</button>` +
      `<button type="button" data-sizedown class="${state.sizeDown ? "active" : ""}" aria-pressed="${state.sizeDown}" title="📉 Size down: while fewer than 35% of the last 3 hours' practice trades (5+) won, Auto buys half size. Practice only">📉 Size</button>` +
      `<button type="button" data-mevguard class="${state.mevGuard ? "active" : ""}" aria-pressed="${state.mevGuard}" title="🛡 MEV guard: buys go out with the tightest slippage that still fits the coin's usual move, with your priority fee and tip. Auto skips bundled launches and waits while sandwich bots work a pool. Sells keep your full slippage so you can always get out">🛡 MEV</button>` +
      `<button type="button" data-highhold class="${state.highHold ? "active" : ""}" aria-pressed="${state.highHold}" title="🏔 High-Cap hold: new High-Cap Dip trades are held the channel's way: half sold at +150%, the rest out at the entry price, stop at −35%, and the 🚨 rug alarm. Off = your ⏱ seconds exits close them like every other trade. Practice only">🏔 High-Cap hold</button>` +
      `<button type="button" data-capsize class="${state.capSize ? "active" : ""}" aria-pressed="${state.capSize}" title="🎒 PWE Small Fry sizing by market cap: Auto buys a quarter of the normal size under $50K market cap (half when the coin's story is strong), half from $50K to $100K, and full size from $100K. The 🏁 Begin preset keeps its own size. Practice only">🎒 Small Fry size</button>` +
      `<button type="button" data-selftune class="${state.selfTune ? "active" : ""}" aria-pressed="${state.selfTune}" title="🧠 Self-tune: an Auto entry type (⚡ Flow, 🎯 snipe, 📣 CALL, 🌊 wave 0…) with 4+ trades, under 40% wins and a loss in the last 3 h is paused until it recovers. Click ⏱ 3 h in the Practice journal to see the numbers. Practice only">🧠 Tune</button>` +
      `<button type="button" data-axiom class="${state.axiom ? "active" : ""}" aria-pressed="${state.axiom}" title="🔺 Axiom links: shows a button that opens the Solana coin on axiom.trade in a new tab, by the coin's name and in the 📊 Trades table. A link only: no wallet is connected and Auto never trades there">🔺 Axiom</button>` +
      `<button type="button" data-flowbuy class="${state.flowBuy ? "active" : ""}" aria-pressed="${state.flowBuy}" title="⚡ Flow buy: with Auto on, buys the coin on screen as soon as the live order flow is strong (15+ buys and 1.5× more buys than sells in 5 min with a +3% to +150% move, or on pump.fun 4+ buys from 3+ wallets in 60 s), without waiting for candles. Sell mode, slots and the safety check still apply. Practice only">⚡ Flow</button>` +
      `<button type="button" data-rulescheck class="${state.rulesCheck ? "active" : ""}" aria-pressed="${state.rulesCheck}" title="🧭 Rules check: when a coin opens, a notification reads your rules on it (👍 passes / ⏳ wait / ⛔ skip) with the reasons, before you buy. A reading of your rules, not advice">🧭 Check</button>` +
      `<button type="button" data-gatesoff class="${state.gatesOff ? "active" : ""}" aria-pressed="${state.gatesOff}" title="🔓 Gates released: Renko, Mid green, patterns, Fib, candle color, BUY-only, GR-only, ✅ Confirmed, bundle, research, dev-buying and the scorecard review no longer stop an Auto buy; they show as advice. The safety check (rug gate), PWE-coin rule, slots and rugged coins still block. Practice only">🔓 Gates off</button>` +
      `<button type="button" data-bundle class="${state.bundleCheck ? "active" : ""}" aria-pressed="${state.bundleCheck}" title="📦 Bundle check: Auto skips a coin when 4 or more wallets (not the dev) bought in its first 3 seconds, a bundled or sniped launch. If the launch trades can't be seen, it doesn't block. Practice only">📦 Bundle</button>` +
      `<button type="button" data-earlywatch class="${state.earlyWatch ? "active" : ""}" aria-pressed="${state.earlyWatch}" title="🐾 Early-wallet watch: tells you when wallets that bought in the coin's launch second (often the dev team's side wallets or snipers) start selling. Watches the coin on screen and your open practice trades. Alert only: it never sells">🐾 Early</button>` +
      `<button type="button" data-holderpics class="${state.holderPics ? "active" : ""}" aria-pressed="${state.holderPics}" title="👑 Top holders: thumbnails of the coin's biggest wallets on the chart, on the buy side while they hold or buy and on the sell side once they sell. Click a thumbnail for the wallet's profile: what it holds, the market caps and the themes. Shows wallets, never trades">👑 Holders</button>` +
      `<button type="button" data-holdertrades class="${state.holderTrades ? "active" : ""}" aria-pressed="${state.holderTrades}" title="🏷 Holder trades: marks each candle where one of the top holders bought (under it) or sold (over it), with the wallet and the amount. Click a mark for the wallet's profile. Information only">🏷 Holder trades</button>` +
      `<button type="button" data-forecast class="${state.forecast ? "active" : ""}" aria-pressed="${state.forecast}" title="🔮 Forecast: each coin's chances for the next 10 minutes (up, down, crash) with a confidence level. While it is on, Auto skips coins with a high crash chance and orders the rest by the forecast. All other checks stay. Not a promise">🔮 Forecast</button>` +
      `<button type="button" data-onestrat class="${state.oneStrat ? "active" : ""}" aria-pressed="${state.oneStrat}" title="🧭 One strategy: only the coin's active strategy may buy. Each extra trigger belongs to one strategy and stays quiet under the others. Off = every trigger may buy beside it. Practice only">🧭 One strategy</button>` +
      `<button type="button" data-callbuy class="${state.callBuy ? "active" : ""}" aria-pressed="${state.callBuy}" title="📣 PWE CALL +3 buy: Auto buys a GR coin when the PWE CALL card reads LONG +3 or higher (Renko check and safety check stay). −3 or lower never buys. Practice only">📣 +3</button>` +
      `<a class="tf-link" href="split.html${isSim() ? "?sim=1" : ""}" title="⧉ Split screen: Pakwone and Denise B auto-trading side by side (opens in this tab; each half trades only its own book)">⧉ 2 accounts</a>` +
      `<button type="button" data-ggok class="${state.ggOk ? "active" : ""}" aria-pressed="${state.ggOk}" title="🟢 GG too: a green coin side (GR or GG) counts as long for Auto. RG and RR never buy. Off = GR only">🟢 GR+GG</button>` +
      `<button type="button" data-autowatch title="⭐ Auto watch">⭐ Watch</button>` +
      `<button type="button" data-linespop title="👁 Choose which lines and labels show on the chart, and hide the buy/sell pressure bars">👁 Lines</button>` +
      `<button type="button" data-rugonly class="${state.rugOnly ? "active" : ""}" aria-pressed="${state.rugOnly}" title="🚨 Rug-only exits: Auto never sells on its own except on a rug alarm. Wave-1 top asks you with a SELL button; 💰 SELL NOW always works. Hard stop, trailing stop and the bird exit are held while this is on; targets too, unless 🌺 Sell at targets is on. Practice only">🚨 Rug-only</button>` +
      `<button type="button" data-strictbuy class="${state.strictBuy ? "active" : ""}" aria-pressed="${state.strictBuy}" title="✅ Confirmed buys: Auto buys only on GR/GG with the safety check passed, plus 2 of 3 (or all 3) of: Renko trend green, PWE CALL LONG +3 or higher, an entry trigger. Right-click to switch 2 of 3 ⇄ all 3. Practice only">${strictLabel()}</button>` +
      `<button type="button" data-birdtalk class="${state.birdTalk ? "active" : ""}" aria-pressed="${state.birdTalk}" title="💬 The hummingbird says what Auto is doing and why (out loud too when Settings → Announcements is on Everything). Rules, not a forecast">💬 Bird</button>` +
      `<button type="button" data-fib786 class="${state.fib786 ? "active" : ""}" aria-pressed="${state.fib786}" title="📐 0.786 entry: with Auto on, buy when price dips to the 0.786 Fibonacci of the last climb (not under 0.886) and a green candle closes back at it. Practice only">📐 .786</button>` +
      `<button type="button" data-sbox class="${state.sbox ? "active" : ""}" aria-pressed="${state.sbox}" title="📦 Session Boxes: opening-range box over the first ${state.sboxLen} min of Tokyo, London and New York (and a young coin's launch), on the seconds, 1m, 2m and 5m charts. A close above the box = BOX BREAK ↑ (with Auto on, a practice buy), below = BOX BREAK ↓. Right-click: 30 ⇄ 60 min. Practice only, not a forecast">📦 Box ${state.sboxLen}m</button>` +
      `<button type="button" data-longexit class="${state.longExit ? "active" : ""}" aria-pressed="${state.longExit}" title="📉 Long exit: close 100% when price falls under the ${state.longRetr}% retracement from the high since the buy, or on a pink (medium red) or dark red candle. Closes at once, no white→red wait. Right-click to change the retracement %. Practice only">📉 ${state.longRetr}%</button>` +
      `<button type="button" data-autotf class="active" title="⏱ Auto candles: Auto trades on ${state.autoTf} candles (with the 🔒 timeframe lock off the chart switches to them when Auto moves to a coin, and the 📈 EMA sweep reads them). Click to switch 30s ⇄ 2m. Practice only">⏱ Auto ${state.autoTf}</button>` +
      `<button type="button" data-emabuy class="${state.emaBuy ? "active" : ""}" aria-pressed="${state.emaBuy}" title="📈 EMA buy: with Auto on, the coin on screen gets a practice buy the moment price crosses over the EMA 34, without waiting for the strategy. Rug gate and slots stay. Practice only">📈 EMA buy</button>` +
      `<button type="button" data-begin class="${state.begin ? "active" : ""}" aria-pressed="${state.begin}" title="🏁 Begin strategy: 🎯 AI Agents + Launch Scout paper-snipes fresh launches with the agents exits, and no other strategy or trigger buys. Safety checks and the rug alarm stay on. Click again to put your settings back. Practice only">🏁 Begin</button>` +
      `<button type="button" data-emawave class="${state.emaWave ? "active" : ""}" aria-pressed="${state.emaWave}" title="${EMA_WAVE_TITLE}">🌊 EMA waves</button>` +
      `<button type="button" data-original class="${state.original ? "active" : ""}" aria-pressed="${state.original}" title="🕰 Original strategy: Auto buys the way it did over the last few days. Tonight's extra buy triggers (💉 dev entry, 🎯 consensus buy, 🔥 second firing, 🌊 wave-2 re-buy) stay off. Click to switch them on. Practice only">🕰 Original</button>` +
      `<button type="button" data-deventry class="${state.devEntry ? "active" : ""}" aria-pressed="${state.devEntry}" title="💉 Dev injection entry: on a new coin (under 24 h), Auto buys right after the dev wallet's own buy shows up, before the strategy confirms. Rug gate, slots and PWE-coin rule stay. Practice only">💉 Dev</button>` +
      `<button type="button" data-scalpi class="${state.scalpi ? "active" : ""}" aria-pressed="${state.scalpi}" title="⚡ Scalpi Pro: VWAP, EMA 34/89 and the opening range, LONG/SHORT arrows where 3 of 4 line up. A reading, not advice">⚡ Scalpi</button>` +
      `<button type="button" data-fib class="${state.fib ? "active" : ""}" aria-pressed="${state.fib}" title="📐 Fibonacci on the last swing: entry zone 0.5-0.786, TP1 swing high, TP2 1.272, TP3 1.618. When on, Auto buys only in the zone and uses these TPs">📐 Fib</button>` +
      `<button type="button" data-light title="Chart background: dark → white → grey">${BG_ICON[state.chartBg] || "🌙"}</button>` +
      `<button type="button" data-to3d title="3D chart with the strategy plan">🧊 3D</button>`;
    if (pick && !pick.closest(".c3-hud")) box.prepend(pick);
  };
  build();
  box.addEventListener("contextmenu", (e) => {
    if (e.target.closest("[data-music]")) {
      e.preventDefault();
      return setMusicVol((state.musicVol + 1) % MUSIC_VOLS.length);
    }
    for (const side of ["buy", "sell"])
      if (e.target.closest(`[data-${side}shade]`)) {
        e.preventDefault();
        return setTradeShade(side, state[`${side}Shade`] - 1);
      }
    if (e.target.closest("[data-maxopen]")) {
      e.preventDefault();
      return setMaxOpen(Math.max(1, maxPick() - 1));
    }
    if (e.target.closest("[data-sbox]")) {
      e.preventDefault();
      return setSbox(true, state.sboxLen === 30 ? 60 : 30);
    }
    if (e.target.closest("[data-strictbuy]")) {
      e.preventDefault();
      state.strictAll = !state.strictAll;
      store.set("pwe.strictAll", state.strictAll);
      for (const b of document.querySelectorAll("[data-strictbuy]"))
        b.textContent = strictLabel();
      return toast(
        state.strictAll
          ? "✅ Confirmed: all 3 (Renko green + PWE CALL +3 + a trigger). Fewest buys"
          : "✅ Confirmed: 2 of 3 (Renko green / PWE CALL +3 / a trigger). GR/GG and the safety check always required",
        "soft",
      );
    }
    if (!e.target.closest("[data-longexit]")) return;
    e.preventDefault();
    const i = LONG_RETR.indexOf(state.longRetr);
    setLongExit(true, LONG_RETR[(i + 1) % LONG_RETR.length]);
  });
  // The main timeframe bar stays the one source of truth.
  box.addEventListener("click", (e) => {
    if (e.target.closest("[data-emapair]")) return setEmaPair();
    if (e.target.closest("[data-mc]")) return setAxisMc(!state.axisMc);
    if (e.target.closest("[data-autofit]")) return setAutoFit(!state.autoFit);
    if (e.target.closest("[data-fib]")) return setFib(!state.fib);
    if (e.target.closest("[data-scalpi]")) return setScalpi(!state.scalpi);
    if (e.target.closest("[data-emabuy]")) return setEmaBuy(!state.emaBuy);
    if (e.target.closest("[data-rail]")) return setRail(!state.rail);
    if (e.target.closest("[data-podcast]")) return setPodcast(!state.podcast);
    if (e.target.closest("[data-longexit]"))
      return setLongExit(!state.longExit);
    if (e.target.closest("[data-music]")) return setMusic(!state.music);
    if (e.target.closest("[data-sbox]")) return setSbox(!state.sbox);
    if (e.target.closest("[data-tflock]")) return setTfLock(!state.tfLock);
    if (e.target.closest("[data-banners]")) {
      const hide = bannersOn();
      setBannersHidden({ freeze: hide, hold: hide });
      return toast(
        hide
          ? "🏷 Banners off: freeze and hold keep working, only the bars are hidden"
          : "🏷 Banners on",
        "soft",
      );
    }
    if (e.target.closest("[data-sellnow]")) return void sellNow();
    for (const side of ["buy", "sell"])
      if (e.target.closest(`[data-${side}shade]`))
        return setTradeShade(side, state[`${side}Shade`] + 1);
    if (e.target.closest("[data-maxopen]"))
      return setMaxOpen((maxPick() % maxCap()) + 1);
    if (e.target.closest("[data-myexits]")) {
      state.myExits = !state.myExits;
      store.set("pwe.myExits", state.myExits);
      for (const b of document.querySelectorAll("[data-myexits]")) {
        b.classList.toggle("active", state.myExits);
        b.setAttribute("aria-pressed", String(state.myExits));
      }
      return toast(
        state.myExits
          ? "🐦 My rules on: buy at 0.786 / wave 0 on GR; close on a red bird after the wave-1 top or a red trailing stop"
          : "🐦 My rules off: all of Auto's exits (TPs, SELL signals, long exits…) close trades again",
        "soft",
      );
    }
    if (e.target.closest("[data-pakalways]")) {
      state.pakAlways = !state.pakAlways;
      store.set("pwe.pakAlways.v1", state.pakAlways);
      if (state.pakAlways) {
        state.pakFollow = "grrg";
        store.set("pwe.pak.follow", "grrg");
      }
      for (const b of document.querySelectorAll("[data-pakalways]")) {
        b.classList.toggle("active", state.pakAlways);
        b.setAttribute("aria-pressed", String(state.pakAlways));
      }
      return toast(
        state.pakAlways
          ? "🧭 Pakwone always on: Auto buys only on GR; RG closes the long and opens a practice short"
          : "🧭 Pakwone always off: earlier Pakwone rules (Classic etc.)",
        "soft",
      );
    }
    if (e.target.closest("[data-fib786]")) {
      state.fib786 = !state.fib786;
      store.set("pwe.fib786.v2", state.fib786);
      for (const b of document.querySelectorAll("[data-fib786]")) {
        b.classList.toggle("active", state.fib786);
        b.setAttribute("aria-pressed", String(state.fib786));
      }
      return toast(
        state.fib786
          ? "📐 0.786 entry on: Auto buys a dip to the 0.786 Fibonacci that turns green (practice)"
          : "📐 0.786 entry off",
        "soft",
      );
    }
    if (e.target.closest("[data-begin]")) return setBegin(!state.begin);
    if (e.target.closest("[data-emawave]")) return setEmaWave(!state.emaWave);
    if (e.target.closest("[data-shaderise]")) {
      state.shadeRise = !state.shadeRise;
      store.set("pwe.shadeRise.v2", state.shadeRise);
      paintFlag("shaderise", state.shadeRise);
      return toast(
        state.shadeRise
          ? "🟩 New coins: Auto buys only on mid green (4/7+) getting darker on the 1s candles"
          : "🟩 Mid-green rule off",
        "soft",
      );
    }
    if (e.target.closest("[data-devsell]")) {
      state.devSellExit = !state.devSellExit;
      store.set("pwe.devSellExit", state.devSellExit);
      for (const b of document.querySelectorAll("[data-devsell]")) {
        b.classList.toggle("active", state.devSellExit);
        b.setAttribute("aria-pressed", String(state.devSellExit));
      }
      return toast(
        state.devSellExit
          ? "👨‍💻 Dev-sell exit on: a dev wallet sell after the buy closes the practice trade"
          : "👨‍💻 Dev-sell exit off",
        "soft",
      );
    }
    for (const [attr, key, on, off] of [
      [
        "secexits",
        "secExits",
        "⏱ Seconds exits on: SELL signal, rug zone +150–300%, wave-1 vertical trail; red candles don't close",
        "⏱ Seconds exits off",
      ],
      [
        "smartplan",
        "smartPlan",
        "🎯 Smart entry on: no chasing coins that already ran, targets from the coin's own swings",
        "🎯 Smart entry off: the strategy's own entries and targets",
      ],
      [
        "selltargets",
        "sellTargets",
        "🌺 Sell at targets on: 50% at target 1, 25% at target 2, 25% at target 3",
        "🌺 Sell at targets off: Rug-only holds through the targets",
      ],
      [
        "guardrail",
        "guardRail",
        "🛤 Guard rail on: TP4 as an extended target, looser trailing stop while momentum is strong",
        "🛤 Guard rail off: target 3 closes the trade, the trailing stop keeps its normal distance",
      ],
      [
        "maxloss",
        "maxLoss",
        "🛑 Max loss on: the stop-loss fires even under rug-only",
        "🛑 Max loss off: rug-only holds through the stop",
      ],
      [
        "sizedown",
        "sizeDown",
        "📉 Size down on: half size while the last 3 h record is poor",
        "📉 Size down off",
      ],
      [
        "mevguard",
        "mevGuard",
        "🛡 MEV guard on: tight slippage on buys, no bundled launches, waits out sandwich bots",
        "🛡 MEV guard off: your full slippage on every trade, normal fees",
      ],
      [
        "highhold",
        "highHold",
        "🏔 High-Cap hold on: new High-Cap Dip trades are held the channel's way",
        "🏔 High-Cap hold off: your ⏱ seconds exits close them like every other trade",
      ],
      [
        "capsize",
        "capSize",
        "🎒 PWE Small Fry sizing on: ¼ size under $50K market cap, ½ to $100K, full above",
        "🎒 PWE Small Fry sizing off: same size on every coin",
      ],
      [
        "earlywatch",
        "earlyWatch",
        "🐾 Early-wallet watch on: an alert when launch-second wallets sell. It never sells for you",
        "🐾 Early-wallet watch off",
      ],
      [
        "holderpics",
        "holderPics",
        "👑 Top holders on: thumbnails on the chart, click one for the wallet's profile",
        "👑 Top holders off",
      ],
      [
        "holdertrades",
        "holderTrades",
        "🏷 Holder trades on: the candles show which top holder bought or sold, and how much",
        "🏷 Holder trades off",
      ],
      [
        "holdgain",
        "holdGain",
        "💎 Hold the gain on: after TP1 nothing is sold in parts, the stop tightens and a red candle of your sell shade sells everything",
        "💎 Hold the gain off: parts are sold at targets 1 to 3 again",
      ],
      [
        "feeguard",
        "feeGuard",
        "💸 Beat the fees on: Auto buys only coins that move at least three times the costs",
        "💸 Beat the fees off: quiet coins may be bought again",
      ],
      [
        "longhold",
        "longHold",
        "⏳ Longer hold on: up to 30 minutes while the coin is credible",
        "⏳ Longer hold off: snipes close at their own time limit",
      ],
      [
        "redanytime",
        "redAnytime",
        "🔴 Your red sell shade sells any time in the trade",
        "🔴 Your red sell shade sells only after TP1",
      ],
      [
        "pocgate",
        "pocGate",
        "🧲 Auto buys only after a candle closed above the point of control",
        "🧲 Auto buys without looking at the point of control",
      ],
      [
        "emagate",
        "emaGate",
        "📈 Auto buys only after a candle closed above both EMAs (⇄ picks 10/20 or 20/50)",
        "📈 Auto buys without looking at the EMA close",
      ],
      [
        "buymedium",
        "buyMedium",
        "🟢 Auto buys only on a green candle of your buy shade or deeper",
        "🟢 Auto's other buy rules decide without the buy shade",
      ],
      [
        "tradetags",
        "tradeTags",
        "👥 Trade tags on: every buyer and seller has a tag with the wallet and the amount",
        "👥 Trade tags off",
      ],
      [
        "planscore",
        "planScore",
        "🏁 Plan points on: every trade plan gets points and a KEEP or GET RID OF",
        "🏁 Plan points off. Coins whose plan you got rid of stay off Auto's list",
      ],
      [
        "fakemarks",
        "fakeMarks",
        "🚫 FAKE marks on: a buy signal that fails your strategy's rules gets a red FAKE",
        "🚫 FAKE marks off",
      ],
      [
        "forecast",
        "forecast",
        "🔮 Forecast on: chances for the next 10 minutes on every coin, and Auto uses them",
        "🔮 Forecast off: Auto orders coins without it",
      ],
      [
        "focus",
        "focus",
        "🎯 One coin on: the chart stays on the coin you pick or Auto buys",
        "🎯 One coin off: Auto moves between coins every few seconds",
      ],
      [
        "onestrat",
        "oneStrat",
        "🧭 One strategy on: only the coin's active strategy may buy",
        "🧭 One strategy off: every buy trigger may fire beside it",
      ],
      [
        "simwallets",
        "simWallets",
        "👛 Wallet addresses show on the simulated buys and sells",
        "👛 Wallet addresses hidden. To remove the whole tag, use 👥 Trade tags next to it",
      ],
    ])
      if (e.target.closest(`[data-${attr}]`)) {
        state[key] = !state[key];
        store.set(`pwe.${key}`, state[key]);
        for (const b of document.querySelectorAll(`[data-${attr}]`)) {
          b.classList.toggle("active", state[key]);
          b.setAttribute("aria-pressed", String(state[key]));
        }
        if (key === "holderPics" || key === "holderTrades") renderHolders();
        if (key === "tradeTags") {
          // Off means no trade tags at all, so the holder marks that rest
          // under them don't come back in their place (2026-12-26).
          if (!state.tradeTags && state.holderTrades)
            document.querySelector("#tf-float [data-holdertrades]").click();
          tradeTagsChanged();
        }
        if (key === "simWallets") simWalletsChanged();
        if (key === "fakeMarks") paintFakes();
        if (key === "planScore") planScoreTick();
        // 🚪 The same switch as "How Auto closes", so the two never disagree.
        if (
          key === "sellTargets" &&
          state.sellTargets === (state.closeBy === "rug")
        )
          setCloseBy(state.sellTargets ? "targets" : "rug");
        if (key === "guardRail") {
          runStrategy();
          drawStopLine();
        }
        if (key === "smartPlan") {
          guide = null;
          runStrategy();
        }
        if (key === "focus") {
          scan.freed = "";
          // Switched on: the coin on screen is the one to stay on.
          if (state.focus && state.selected) focusPick(state.selected.pool);
          else scan.next = 0;
          renderScan();
        }
        if (key === "forecast") {
          scan.next = 0;
          renderFeed();
          renderHead();
          renderUpnext();
        }
        if (key === "mevGuard") mevChanged();
        return toast(state[key] ? on : off, "soft");
      }
    if (e.target.closest("[data-selftune]")) {
      state.selfTune = !state.selfTune;
      store.set("pwe.selfTune", state.selfTune);
      for (const b of document.querySelectorAll("[data-selftune]")) {
        b.classList.toggle("active", state.selfTune);
        b.setAttribute("aria-pressed", String(state.selfTune));
      }
      return toast(
        state.selfTune
          ? "🧠 Self-tune on: entry types losing in the last 3 h pause"
          : "🧠 Self-tune off",
        "soft",
      );
    }
    if (e.target.closest("[data-axiom]")) {
      state.axiom = !state.axiom;
      store.set("pwe.axiom", state.axiom);
      for (const b of document.querySelectorAll("[data-axiom]")) {
        b.classList.toggle("active", state.axiom);
        b.setAttribute("aria-pressed", String(state.axiom));
      }
      renderHead();
      renderTrades();
      return toast(
        state.axiom
          ? "🔺 Axiom links on: Solana coins open on Axiom in a new tab"
          : "🔺 Axiom links off",
        "soft",
      );
    }
    if (e.target.closest("[data-flowbuy]")) {
      state.flowBuy = !state.flowBuy;
      store.set("pwe.flowBuy", state.flowBuy);
      for (const b of document.querySelectorAll("[data-flowbuy]")) {
        b.classList.toggle("active", state.flowBuy);
        b.setAttribute("aria-pressed", String(state.flowBuy));
      }
      return toast(
        state.flowBuy
          ? "⚡ Flow buy on: Auto buys on strong live buying without waiting for candles"
          : "⚡ Flow buy off",
        "soft",
      );
    }
    if (e.target.closest("[data-rulescheck]")) {
      state.rulesCheck = !state.rulesCheck;
      store.set("pwe.rulesCheck", state.rulesCheck);
      for (const b of document.querySelectorAll("[data-rulescheck]")) {
        b.classList.toggle("active", state.rulesCheck);
        b.setAttribute("aria-pressed", String(state.rulesCheck));
      }
      return toast(
        state.rulesCheck
          ? "🧭 Rules check on: a 👍 / ⏳ / ⛔ reading pops up when a coin opens"
          : "🧭 Rules check off",
        "soft",
      );
    }
    if (e.target.closest("[data-gatesoff]")) {
      state.gatesOff = !state.gatesOff;
      store.set("pwe.gatesOff", state.gatesOff);
      for (const b of document.querySelectorAll("[data-gatesoff]")) {
        b.classList.toggle("active", state.gatesOff);
        b.setAttribute("aria-pressed", String(state.gatesOff));
      }
      return toast(
        state.gatesOff
          ? "🔓 Gates released: buy checks are advice only; the safety check, slots and PWE-coin rule still block"
          : "🔒 Gates back on: every buy check blocks again",
        "soft",
      );
    }
    if (e.target.closest("[data-bundle]")) {
      state.bundleCheck = !state.bundleCheck;
      store.set("pwe.bundleCheck", state.bundleCheck);
      for (const b of document.querySelectorAll("[data-bundle]")) {
        b.classList.toggle("active", state.bundleCheck);
        b.setAttribute("aria-pressed", String(state.bundleCheck));
      }
      return toast(
        state.bundleCheck
          ? "📦 Bundle check on: Auto skips coins with 4+ wallets buying in the first 3 s"
          : "📦 Bundle check off",
        "soft",
      );
    }
    if (e.target.closest("[data-renkoactive]")) {
      state.renkoActive = !state.renkoActive;
      store.set("pwe.renkoActive", state.renkoActive);
      for (const b of document.querySelectorAll("[data-renkoactive]")) {
        b.classList.toggle("active", state.renkoActive);
        b.setAttribute("aria-pressed", String(state.renkoActive));
      }
      return toast(
        state.renkoActive
          ? "🧱 Renko active: Auto buys only while the Renko trend is up, timed on 1s candles"
          : "🧱 Renko active off: Auto buys without the Renko trend check",
        "soft",
      );
    }
    if (e.target.closest("[data-autowatch]")) return toggleAutoWatch();
    if (e.target.closest("[data-ggok]")) {
      state.ggOk = !state.ggOk;
      store.set("pwe.ggOk", state.ggOk);
      for (const b of document.querySelectorAll("[data-ggok]")) {
        b.classList.toggle("active", state.ggOk);
        b.setAttribute("aria-pressed", String(state.ggOk));
      }
      return toast(
        state.ggOk
          ? "🟢 GR + GG: Auto buys green-coin codes (GR or GG); RG/RR never"
          : "🧭 GR only again",
        "soft",
      );
    }
    if (e.target.closest("[data-linespop]"))
      return toggleLinesPop(e.target.closest("[data-linespop]"));
    if (e.target.closest("[data-rugonly]")) {
      state.rugOnly = !state.rugOnly;
      store.set("pwe.rugOnly", state.rugOnly);
      for (const b of document.querySelectorAll("[data-rugonly]")) {
        b.classList.toggle("active", state.rugOnly);
        b.setAttribute("aria-pressed", String(state.rugOnly));
      }
      return toast(
        state.rugOnly
          ? "🚨 Rug-only exits on: Auto sells only on a rug alarm; wave-1 top asks you. A slow bleed with no rug alarm won't close by itself"
          : "🚨 Rug-only exits off: stops, trail and your bird rule close trades again",
        "soft",
      );
    }
    if (e.target.closest("[data-strictbuy]")) {
      state.strictBuy = !state.strictBuy;
      store.set("pwe.strictBuy", state.strictBuy);
      for (const b of document.querySelectorAll("[data-strictbuy]")) {
        b.classList.toggle("active", state.strictBuy);
        b.setAttribute("aria-pressed", String(state.strictBuy));
      }
      return toast(
        state.strictBuy
          ? `✅ Confirmed buys on: GR + ${state.strictAll ? "all 3" : "2 of 3"} of Renko green / PWE CALL +3 / a trigger + safety. Right-click to switch 2 of 3 ⇄ all 3`
          : "✅ Confirmed buys off: each trigger buys on its own rules",
        "soft",
      );
    }
    if (e.target.closest("[data-callbuy]")) {
      state.callBuy = !state.callBuy;
      store.set("pwe.callBuy", state.callBuy);
      for (const b of document.querySelectorAll("[data-callbuy]")) {
        b.classList.toggle("active", state.callBuy);
        b.setAttribute("aria-pressed", String(state.callBuy));
      }
      return toast(
        state.callBuy
          ? "📣 PWE CALL +3 buy on: Auto buys a GR coin at LONG +3 or higher"
          : "📣 PWE CALL +3 buy off",
        "soft",
      );
    }
    if (e.target.closest("[data-birdtalk]")) {
      state.birdTalk = !state.birdTalk;
      store.set("pwe.birdTalk", state.birdTalk);
      for (const b of document.querySelectorAll("[data-birdtalk]")) {
        b.classList.toggle("active", state.birdTalk);
        b.setAttribute("aria-pressed", String(state.birdTalk));
      }
      if (!state.birdTalk) bird?.say("");
      else birdCoachLast = { text: "", at: 0 };
      return toast(
        state.birdTalk ? "💬 Bird talk on" : "💬 Bird talk off",
        "soft",
      );
    }
    if (e.target.closest("[data-wave0]")) {
      state.wave0 = !state.wave0;
      store.set("pwe.wave0", state.wave0);
      for (const b of document.querySelectorAll("[data-wave0]")) {
        b.classList.toggle("active", state.wave0);
        b.setAttribute("aria-pressed", String(state.wave0));
      }
      return toast(
        state.wave0
          ? "🌊 Wave-0 fast buy on: Elliott wave-1 + Auto buys at point 0 with strong volume (safety check stays)"
          : "🌊 Wave-0 fast buy off",
        "soft",
      );
    }
    if (e.target.closest("[data-emalines]")) {
      state.emaLines = !state.emaLines;
      store.set("pwe.emaLines", state.emaLines);
      for (const b of document.querySelectorAll("[data-emalines]")) {
        b.classList.toggle("active", state.emaLines);
        b.setAttribute("aria-pressed", String(state.emaLines));
      }
      if (chartRows.length) drawScalpi(chartRows);
      return;
    }
    if (e.target.closest("[data-autotf]"))
      return setAutoTf(state.autoTf === "30s" ? "2m" : "30s");
    if (e.target.closest("[data-shades]")) {
      setShades(!state.candleShades);
      return toast(
        state.candleShades
          ? "🎨 7 shades on: white to dark green going up, white to dark red going down"
          : "🎨 7 shades off: plain green and red candles",
        "soft",
      );
    }
    if (e.target.closest("[data-whitered]")) {
      state.whiteRed = !state.whiteRed;
      store.set("pwe.whiteRed", state.whiteRed);
      for (const b of document.querySelectorAll("[data-whitered]")) {
        b.classList.toggle("active", state.whiteRed);
        b.setAttribute("aria-pressed", String(state.whiteRed));
      }
      return toast(
        state.whiteRed
          ? "⚪→🔴 Exit hold on: closes wait for a white then red candle and a hummingbird red for 5 s (hard stop-loss still fires)"
          : "⚪→🔴 Exit hold off: exits close on their own signals again",
        "soft",
      );
    }
    if (e.target.closest("[data-original]"))
      return setOriginal(!state.original);
    if (e.target.closest("[data-deventry]"))
      return setDevEntry(!state.devEntry);
    if (e.target.closest("[data-classic]"))
      return setClassic(!state.classicFire);
    if (e.target.closest("[data-hype]")) return showHype(true);
    if (e.target.closest("[data-pakfollow]")) return setPakFollow();
    if (e.target.closest("[data-tradelamp]")) return void $("auto-btn").click();
    if (e.target.closest("[data-light]")) return cycleChartBg();
    if (e.target.closest("[data-to3d]"))
      return $("view").querySelector('[data-view="3d"]')?.click();
    const b = e.target.closest("[data-tf]");
    if (b) src.querySelector(`[data-tf="${b.dataset.tf}"]`)?.click();
  });
  // Centered over the candle pane (not over the Quantum view beside it).
  const place = () => {
    const a = $("chart-area").getBoundingClientRect();
    const c = $("chart").getBoundingClientRect();
    if (!(c.width > 0)) return;
    const scale = chart?.priceScale?.("right")?.width?.() || 64;
    // Centered, but never over the big live price at the top left.
    const lp = $("live-price");
    const lpRight =
      lp && !lp.hidden && !lp.classList.contains("rides")
        ? lp.getBoundingClientRect().right - a.left + 8
        : 0;
    const half = box.offsetWidth / 2;
    box.style.left = `${Math.max(c.left - a.left + (c.width - scale) / 2, lpRight + half)}px`;
    box.style.maxWidth = `${Math.max(160, c.width - scale - 260)}px`;
  };
  if (window.ResizeObserver) {
    new ResizeObserver(place).observe($("chart"));
    new ResizeObserver(place).observe($("live-price"));
  }
  place();
  new MutationObserver(build).observe(src, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
}

// ---------- ⚡ Quick order on the chart: 25% / 50% / 100% ----------
// First click fills the trade panel (side, size, quote); a second click on
// "Confirm" places it through the normal trade button, so the research gate,
// practice/real wallet checks and wallet signing all still apply.
const quick = { side: null, pct: 0, timer: null };
function quickReset() {
  clearTimeout(quick.timer);
  quick.side = null;
  $("qo-confirm").hidden = true;
  for (const b of document.querySelectorAll("#quick-order [data-qo]"))
    b.classList.remove("armed");
}
async function quickOrder(side, pct, btn) {
  if (!state.selected) return toast("Pick a coin first", "error");
  quickReset();
  if (state.side !== side) setSide(side);
  if (side === "buy") {
    if (state.paper) ethBal = paper.ethBalance();
    if (ethBal === null || ethBal <= 0n)
      return toast(
        state.paper
          ? "Practice wallet is empty"
          : "Connect a wallet with funds first",
        "error",
      );
    // A real wallet keeps 3% back at 100% so the network fee can be paid.
    const keep = !state.paper && pct === 100 ? 97n : BigInt(pct);
    const amt = (ethBal * keep) / 100n;
    $("amount").value = formatUnits(amt, nativeDec(), 9);
    state.sellRaw = null;
  } else {
    await refreshTokenBalance();
    if (
      state.tokenBal === null ||
      state.tokenBal <= 0n ||
      state.tokenDec === null
    )
      return toast(
        `You hold no ${state.selected.token.symbol}${state.paper ? " in the practice wallet" : ""}`,
        "error",
      );
    state.sellRaw = percentOf(state.tokenBal, pct);
    $("amount").value = formatUnits(
      state.sellRaw,
      state.tokenDec,
      state.tokenDec,
    );
  }
  renderBalanceLine();
  scheduleQuote();
  quick.side = side;
  quick.pct = pct;
  btn?.classList.add("armed");
  const c = $("qo-confirm");
  c.className = `qo-confirm ${side}`;
  c.textContent = `✓ Confirm ${state.paper ? "practice " : ""}${side.toUpperCase()} ${pct}%`;
  c.hidden = false;
  quick.timer = setTimeout(quickReset, 12_000);
}
// 🧾 Order ticket on the chart (Eugenius, 2026-12-21: "redesign the sell
// and buy with a traditional panel on the chart"): big BUY / SELL, buy size
// (½× 1× 2× the per-trade size), live price, the position with live P&L and
// part sells. Practice trades place in one click; a real wallet still asks
// to confirm.
let otMult = store.get("pwe.ot.mult", 1);
const otSize = () => String(+(Number(tradeSize()) * otMult).toPrecision(4));
async function otPlace(side, pct = 100) {
  if (!state.selected) return toast("Pick a coin first", "error");
  if (side === "buy") {
    quickReset();
    if (state.side !== "buy") setSide("buy");
    $("amount").value = otSize();
    state.sellRaw = null;
    renderBalanceLine();
    scheduleQuote();
  } else await quickOrder("sell", pct);
  if (!state.paper) return; // real wallet: the ✓ Confirm button places it
  quickReset();
  for (let i = 0; i < 20 && !state.quote; i++)
    await new Promise((r) => setTimeout(r, 150));
  if (!state.quote)
    return tradeBanner(
      false,
      `❌ ${side.toUpperCase()} NOT ACCEPTED<div>No price quote yet, try again</div>`,
    );
  return onTradeClick();
}
let otUsd = null;
async function paintTicket() {
  const p = state.selected;
  if (!$("ot-sym")) return;
  $("ot-sym").textContent = p ? p.token.symbol : "–";
  const px = Number(p?.priceUsd) || 0;
  $("ot-px").textContent = px ? fmtPrice(px) : "–";
  otUsd = (await nativeUsdNow().catch(() => null)) || otUsd;
  const sz = otSize();
  const usd = otUsd ? Number(sz) * otUsd : null;
  $("ot-size-txt").textContent =
    `${sz} ${nativeSym()}${usd ? ` ≈ ${fmtUsd(usd)}` : ""}`;
  $("ot-buy-sub").textContent = usd ? fmtUsd(usd) : `${sz} ${nativeSym()}`;
  for (const b of document.querySelectorAll("[data-otsize]"))
    b.classList.toggle("on", Number(b.dataset.otsize) === otMult);
  const h = p
    ? paper
        .holdings()
        .find((x) => x.address === p.token.address && x.amount > 0n)
    : null;
  const pos = $("ot-pos");
  if (!h || !state.paper) {
    pos.textContent = p ? `No ${p.token.symbol} position` : "No position";
    pos.className = "ot-pos";
    return;
  }
  const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
  const val = px ? units * px : null;
  const pnl = val != null && h.costUsd > 0 ? val - h.costUsd : null;
  const pct = pnl != null ? (pnl / h.costUsd) * 100 : null;
  pos.innerHTML = `Position <b>${fmtAmount(units)}</b>${val != null ? ` · ${fmtUsd(val)}` : ""}${
    pnl != null
      ? ` · <b class="${pnl >= 0 ? "up" : "down"}">${pnl >= 0 ? "+" : "−"}${fmtUsdFull(Math.abs(pnl))} (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)</b>`
      : ""
  }`;
  pos.className = `ot-pos held ${pnl != null && pnl < 0 ? "loss" : "gain"}`;
}
// ⠿ The order box floats on the chart: drag it, or hide it down to a small
// ⚡ Order tag (Eugenius, 2026-12-28: "floating and draggable and hide").
let otFolded = store.get("pwe.ot.folded", false) === true;
function placeOrder() {
  const el = $("quick-order");
  if (!el.offsetWidth || dragPos("order", el)) return;
  el.style.left = el.style.top = el.style.bottom = "";
}
function setOrderFolded(on) {
  otFolded = on;
  store.set("pwe.ot.folded", on);
  if (on) quickReset(); // never leave a trade waiting to confirm out of sight
  paintOrderFold();
}
function paintOrderFold() {
  $("quick-order").classList.toggle("folded", otFolded);
  const b = $("ot-fold");
  b.textContent = otFolded ? "▴" : "–";
  b.title = otFolded ? "Show the order box" : "Hide the order box";
  b.setAttribute("aria-label", b.title);
  b.setAttribute("aria-expanded", String(!otFolded));
  placeOrder();
}
function bindQuickOrder() {
  const box = $("quick-order");
  makeDraggable(box, "order", placeOrder);
  // The hint belongs to the top line, not to BUY and SELL.
  box.querySelector(".ot-head").title = box.title;
  box.removeAttribute("title");
  paintOrderFold();
  every(1000, paintTicket);
  every(1000, placeOrder); // the chart may have changed size
  window.addEventListener("resize", placeOrder);
  box.addEventListener("click", (e) => {
    if (otFolded) setOrderFolded(false);
    else if (e.target.closest("#ot-fold")) setOrderFolded(true);
  });
  box.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.otsize) {
      otMult = Number(b.dataset.otsize);
      store.set("pwe.ot.mult", otMult);
      return paintTicket();
    }
    if (b.id === "ot-buy") return otPlace("buy");
    if (b.id === "ot-sell") return otPlace("sell", 100);
    if (b.dataset.qo === "sell" && state.paper)
      return otPlace("sell", Number(b.dataset.qpct));
    if (b.id === "qo-confirm") {
      // Wait briefly for the quote, then use the normal trade path.
      for (let i = 0; i < 20 && !state.quote; i++)
        await new Promise((r) => setTimeout(r, 150));
      if (!state.quote) return toast("No price quote yet, try again", "error");
      quickReset();
      return onTradeClick();
    }
    if (b.dataset.qo) quickOrder(b.dataset.qo, Number(b.dataset.qpct), b);
  });
  window.addEventListener("pwe:select", quickReset);
}

// ---------- ✏️ Drawing tools on the left of the chart ----------
const DRAW_COLORS = {
  trend: "#f5c04a",
  ray: "#60a5fa",
  extended: "#93c5fd",
  arrow: "#fb923c",
  hline: "#e879f9",
  hray: "#f0abfc",
  vline: "#a5b4fc",
  channel: "#2dd4bf",
  rect: "#2dd4bf",
  ellipse: "#38bdf8",
  fib: "#cbd5e1",
  fibext: "#fde68a",
  text: "#f8fafc",
  pricelabel: "#facc15",
  ruler: "#e2e8f0",
  long: "#22c55e",
  short: "#ef4444",
};
const drawState = {
  tool: "cursor",
  list: [],
  pool: null,
  start: null, // {t, p} while dragging
  preview: null,
  hidden: store.get("pwe.draw.hidden", false),
  magnet: store.get("pwe.draw.magnet", false),
  locked: store.get("pwe.draw.locked", false),
  stage: 0, // 3-point tools: 1 after the first drag
  groupTool: store.get("pwe.draw.groupTool", {}), // last tool used per group
};
const drawKey = (pool) => `pwe.draw.${pool}`;
function drawLoad() {
  const pool = state.selected?.pool || null;
  if (pool === drawState.pool) return;
  drawState.pool = pool;
  drawState.list = pool ? store.get(drawKey(pool), []) : [];
  drawState.start = drawState.preview = null;
}
function drawSave() {
  if (drawState.pool) store.set(drawKey(drawState.pool), drawState.list);
}
// Pane rectangle of the candle chart inside #chart-area (no price/time axes).
function drawPane() {
  const area = $("chart-area").getBoundingClientRect();
  const c = $("chart").getBoundingClientRect();
  if (!chart || !(c.width > 0)) return null;
  const w = chart.timeScale().width();
  const h = c.height - chart.timeScale().height();
  return { left: c.left - area.left, top: c.top - area.top, w, h };
}
const toXY = (pt) => {
  const L = draw.logicalOf(shownTimes, pt.t);
  const x = L === null ? null : chart.timeScale().logicalToCoordinate(L);
  const y = candles.priceToCoordinate(pt.p);
  return x === null || y === null ? null : { x, y };
};
const fromXY = (x, y) => {
  const L = chart.timeScale().coordinateToLogical(x);
  const p = candles.coordinateToPrice(y);
  if (L === null || p === null) return null;
  return { t: draw.timeAt(shownTimes, L), p };
};
function drawRender() {
  const cv = $("draw-layer");
  const pane = drawPane();
  if (!cv || !pane) return;
  const dpr = window.devicePixelRatio || 1;
  Object.assign(cv.style, {
    left: `${pane.left}px`,
    top: `${pane.top}px`,
    width: `${pane.w}px`,
    height: `${pane.h}px`,
  });
  if (cv.width !== Math.round(pane.w * dpr))
    cv.width = Math.round(pane.w * dpr);
  if (cv.height !== Math.round(pane.h * dpr))
    cv.height = Math.round(pane.h * dpr);
  const ctx = cv.getContext("2d");
  haloText(ctx);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, pane.w, pane.h);
  cv.classList.toggle("active", drawState.tool !== "cursor");
  if (drawState.hidden || !shownTimes.length) return;
  const items = drawState.preview
    ? [...drawState.list, drawState.preview]
    : drawState.list;
  ctx.font = "11px system-ui, sans-serif";
  for (const d of items) drawItem(ctx, d, pane, d === drawState.preview);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  drawPatterns(ctx, pane);
}

// ---------- 🐦 pattern lens: classic patterns drawn on the chart ----------
const patLens = { list: [], hist: {}, histKey: "", histAt: 0, rows: [] };
// The patterns Auto reads: the chart's, or under a slow chart the 1s candles'.
const patUnder = { list: [], hist: {}, histKey: "", histAt: 0, rows: [] };
const autoPat = () => (isSlowTf(state.tf) ? patUnder : patLens);
const PAT_COL = { bull: "#4ade80", bear: "#f87171", neutral: "#facc15" };
// Text on the drawing canvas gets a thin outline on white/grey so colored
// labels stay readable on any background; on light colors the fill deepens.
function haloText(ctx) {
  if (ctx.__halo) return;
  ctx.__halo = true;
  const fill = ctx.fillText.bind(ctx);
  ctx.fillText = (text, x, y, max) => {
    if (!state.chartLight) return fill(text, x, y, max);
    ctx.save();
    const deep = lc(String(ctx.fillStyle));
    ctx.fillStyle = deep;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.strokeText(text, x, y, max);
    fill(text, x, y, max);
    ctx.restore();
  };
}
function patternRows() {
  // The candles on screen (Heikin Ashi too); Renko bricks have no fixed
  // times, so patterns are read only on candles.
  if (!candles || state.ctype === "renko") return [];
  return (candles.data?.() || []).filter((r) => r.close != null);
}
function updatePatterns() {
  if (!state.patterns || !state.selected) {
    patLens.list = [];
    patUnder.list = [];
    return;
  }
  readPatterns(patLens, patternRows(), state.tf);
  if (isSlowTf(state.tf)) readPatterns(patUnder, lastRows, "1s");
}
function readPatterns(lens, rows, tf) {
  lens.rows = rows;
  lens.list = pat.detect(rows);
  // Past hit rates: replayed at most every 30 s per coin and timeframe.
  const key = `${state.selected.pool}|${tf}|${state.ctype}`;
  if (key !== lens.histKey || Date.now() - lens.histAt > 30_000) {
    lens.hist = pat.replay(rows.slice(-400));
    lens.histKey = key;
    lens.histAt = Date.now();
  }
}
function drawPatterns(ctx, pane) {
  if (!state.patterns || !patLens.list.length) return;
  const rows = patLens.rows;
  const at = (pt) =>
    rows[pt.i] ? toXY({ t: rows[pt.i].time, p: pt.price }) : null;
  ctx.font = "bold 11px system-ui, sans-serif";
  patLens.list.slice(0, 2).forEach((p, n) => {
    const col = lc(PAT_COL[p.bias]);
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.globalAlpha = n ? 0.55 : 0.95;
    for (const [u, v] of p.lines) {
      const a = at(u);
      const b = at(v);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const q of p.points || []) {
      const a = at(q);
      if (!a) continue;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(q.label, a.x + 5, q.type === "H" ? a.y - 6 : a.y + 14);
    }
    // Target: a short dashed line ahead of the last candle.
    const end = at({ i: p.end, price: p.target });
    if (end) {
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(Math.min(pane.w, end.x + 70), end.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText("target", Math.min(pane.w - 40, end.x + 30), end.y - 4);
    }
    const s0 = at({ i: p.start, price: rows[p.start]?.high ?? p.breakout });
    if (s0) {
      const label = `🐦 ${p.name} · ${p.state}`;
      const w = ctx.measureText(label).width + 10;
      const y = Math.max(14, s0.y - 12 - n * 18);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = "#0b1414";
      ctx.fillRect(s0.x - 2, y - 12, w, 16);
      ctx.fillStyle = col;
      ctx.globalAlpha = 1;
      ctx.fillText(label, s0.x + 3, y);
    }
  });
  ctx.globalAlpha = 1;
}
function patternSummary() {
  const p = patLens.list[0];
  if (!state.patterns || !p) return null;
  const learnt = pat.learned(paper.positions(paper.closedFrom(journalBooks())));
  const d = pat.describe(p, patLens.hist, learnt);
  const opt =
    d.fit && $("strategy")?.querySelector(`option[value="${d.fit.strategy}"]`);
  return { p, d, opt };
}

function drawItem(ctx, d, pane, preview) {
  const col = DRAW_COLORS[d.type] || "#fff";
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 1;
  ctx.setLineDash(preview ? [5, 4] : []);
  const a = toXY(d.a);
  if (!a) return;
  const line = (p, q) => {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  };
  const dot = (p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };
  const tag = (text, x, y, bg = "#0b1414e6", fg = col) => {
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = bg;
    ctx.fillRect(x - 2, y - 11, w, 15);
    ctx.fillStyle = fg;
    ctx.fillText(text, x + 2, y);
    ctx.fillStyle = col;
  };
  const yOf = (p) => candles.priceToCoordinate(p);
  // One-point drawings.
  if (d.type === "hline") {
    line({ x: 0, y: a.y }, { x: pane.w, y: a.y });
    const label = fmtPrice(d.a.p);
    ctx.fillText(label, pane.w - ctx.measureText(label).width - 6, a.y - 4);
    return;
  }
  if (d.type === "hray") {
    line(a, { x: pane.w, y: a.y });
    dot(a);
    ctx.fillText(fmtPrice(d.a.p), a.x + 4, a.y - 4);
    return;
  }
  if (d.type === "vline") {
    line({ x: a.x, y: 0 }, { x: a.x, y: pane.h });
    return;
  }
  if (d.type === "text") {
    ctx.font = "bold 13px system-ui, sans-serif";
    tag(d.text || "", a.x, a.y);
    ctx.font = "11px system-ui, sans-serif";
    return;
  }
  if (d.type === "pricelabel") {
    dot(a);
    tag(`◀ ${fmtPrice(d.a.p)}`, a.x + 5, a.y + 4, col, "#111");
    return;
  }
  if (d.type === "emoji") {
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText(d.text || "", a.x - 11, a.y + 8);
    ctx.font = "11px system-ui, sans-serif";
    return;
  }
  const b = d.b && toXY(d.b);
  if (!b) return;
  if (d.type === "trend" || d.type === "ray") {
    line(a, d.type === "ray" ? draw.extendTo(a, b, pane.w) : b);
    dot(a);
    dot(b);
  } else if (d.type === "extended") {
    const [l, r] = draw.extendBoth(a, b, pane.w);
    line(l, r);
    dot(a);
    dot(b);
  } else if (d.type === "arrow") {
    line(a, b);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(
      b.x - 11 * Math.cos(ang - 0.45),
      b.y - 11 * Math.sin(ang - 0.45),
    );
    ctx.lineTo(
      b.x - 11 * Math.cos(ang + 0.45),
      b.y - 11 * Math.sin(ang + 0.45),
    );
    ctx.closePath();
    ctx.fill();
  } else if (d.type === "channel") {
    line(a, b);
    const off = d.c ? draw.channelOffset(d.a, d.b, d.c) : 0;
    const a2 = toXY({ t: d.a.t, p: d.a.p + off });
    const b2 = toXY({ t: d.b.t, p: d.b.p + off });
    if (a2 && b2 && d.c) {
      line(a2, b2);
      ctx.globalAlpha = 0.1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([3, 3]);
      line({ x: a.x, y: (a.y + a2.y) / 2 }, { x: b.x, y: (b.y + b2.y) / 2 });
      ctx.globalAlpha = 1;
    }
  } else if (d.type === "rect") {
    ctx.globalAlpha = 0.12;
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.globalAlpha = 1;
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  } else if (d.type === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      Math.abs(b.x - a.x) / 2 || 1,
      Math.abs(b.y - a.y) / 2 || 1,
      0,
      0,
      Math.PI * 2,
    );
    ctx.globalAlpha = 0.1;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
  } else if (d.type === "fib" || d.type === "fibext") {
    const levels =
      d.type === "fib"
        ? draw.fibLevels(d.a.p, d.b.p)
        : d.c
          ? draw.fibExtLevels(d.a.p, d.b.p, d.c.p)
          : [];
    const c = d.c && toXY(d.c);
    const x1 = Math.min(a.x, b.x, c?.x ?? a.x);
    const x2 = Math.max(a.x, b.x, c?.x ?? b.x, x1 + 60) + 40;
    for (const lv of levels) {
      const y = yOf(lv.price);
      if (y === null) continue;
      ctx.globalAlpha =
        lv.f === 0.5 || lv.f === 0.618 || lv.f === 1.618 ? 1 : 0.7;
      ctx.strokeStyle = lv.f === 0.618 || lv.f === 1.618 ? "#f5c04a" : col;
      line({ x: x1, y }, { x: x2, y });
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillText(
        `${(lv.f * 100).toFixed(1)}%  ${fmtPrice(lv.price)}`,
        x1 + 3,
        y - 3,
      );
    }
    ctx.globalAlpha = 1;
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = col;
    line(a, b);
    if (c) line(b, c);
  } else if (d.type === "ruler") {
    const r = draw.ruler(d.a, d.b, shownTimes);
    const up = r.dp >= 0;
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = up ? "#22c55e" : "#ef4444";
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = up ? "#22c55e" : "#ef4444";
    line(a, b);
    const text = `${up ? "+" : ""}${r.pct?.toFixed(2) ?? "–"}% · ${fmtPrice(Math.abs(r.dp))}${r.bars !== null ? ` · ${r.bars} bars` : ""} · ${draw.fmtDuration(r.secs)}`;
    tag(
      text,
      (a.x + b.x) / 2 - ctx.measureText(text).width / 2,
      Math.min(a.y, b.y) - 6,
      up ? "#14532d" : "#7f1d1d",
      "#fff",
    );
  } else if (d.type === "long" || d.type === "short") {
    const bx = draw.positionBox(d.type, d.a, d.b);
    const yE = yOf(bx.entry);
    const yT = yOf(bx.target);
    const yS = yOf(bx.stop);
    if (yE === null || yT === null || yS === null) return;
    const x1 = Math.min(a.x, b.x);
    const w = Math.max(60, Math.abs(b.x - a.x));
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(x1, Math.min(yE, yT), w, Math.abs(yT - yE));
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x1, Math.min(yE, yS), w, Math.abs(yS - yE));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#e2e8f0";
    line({ x: x1, y: yE }, { x: x1 + w, y: yE });
    ctx.font = "10px system-ui, sans-serif";
    tag(
      `Target ${fmtPrice(bx.target)} (${bx.tpPct >= 0 ? "+" : ""}${bx.tpPct.toFixed(1)}%)`,
      x1 + 3,
      yT + (yT < yE ? 12 : -4),
      "#14532dcc",
      "#bbf7d0",
    );
    tag(
      `Stop ${fmtPrice(bx.stop)} (${bx.slPct >= 0 ? "+" : ""}${bx.slPct.toFixed(1)}%)`,
      x1 + 3,
      yS + (yS > yE ? -4 : 12),
      "#7f1d1dcc",
      "#fecaca",
    );
    tag(
      `${d.type === "long" ? "LONG" : "SHORT"} · entry ${fmtPrice(bx.entry)} · R:R ${bx.rr?.toFixed(1)}`,
      x1 + 3,
      yE - 4,
      "#0b1414e6",
      "#e2e8f0",
    );
    ctx.font = "11px system-ui, sans-serif";
  }
}
function drawPick(x, y) {
  // The drawing nearest the click (within 8 px), for the eraser.
  let best = -1;
  let bestD = 8;
  const pane = drawPane();
  const W = pane?.w || 9e3;
  drawState.list.forEach((d, i) => {
    const a = toXY(d.a);
    if (!a) return;
    let dist = Infinity;
    const b = d.b && toXY(d.b);
    if (d.type === "hline") dist = Math.abs(y - a.y);
    else if (d.type === "hray")
      dist = x >= a.x - 6 ? Math.abs(y - a.y) : Infinity;
    else if (d.type === "vline") dist = Math.abs(x - a.x);
    else if (["text", "pricelabel", "emoji"].includes(d.type))
      dist = Math.hypot(x - a.x - 10, y - a.y) / 2;
    else if (!b) return;
    else if (["rect", "ellipse", "ruler", "long", "short"].includes(d.type)) {
      const inX =
        x >= Math.min(a.x, b.x) - 6 && x <= Math.max(a.x, b.x, a.x + 60) + 6;
      const inY = y >= Math.min(a.y, b.y) - 6 && y <= Math.max(a.y, b.y) + 6;
      dist = inX && inY ? 0 : Infinity;
    } else if (d.type === "fib" || d.type === "fibext") {
      const lv =
        d.type === "fib"
          ? draw.fibLevels(d.a.p, d.b.p)
          : d.c
            ? draw.fibExtLevels(d.a.p, d.b.p, d.c.p)
            : [];
      dist = Math.min(
        draw.distToSegment({ x, y }, a, b),
        ...lv.map((l) =>
          Math.abs(y - (candles.priceToCoordinate(l.price) ?? -1e9)),
        ),
      );
    } else if (d.type === "extended") {
      const [l, r] = draw.extendBoth(a, b, W);
      dist = draw.distToSegment({ x, y }, l, r);
    } else if (d.type === "channel" && d.c) {
      const off = draw.channelOffset(d.a, d.b, d.c);
      const a2 = toXY({ t: d.a.t, p: d.a.p + off });
      const b2 = toXY({ t: d.b.t, p: d.b.p + off });
      dist = Math.min(
        draw.distToSegment({ x, y }, a, b),
        a2 && b2 ? draw.distToSegment({ x, y }, a2, b2) : Infinity,
      );
    } else {
      const end = d.type === "ray" ? draw.extendTo(a, b, W) : b;
      dist = draw.distToSegment({ x, y }, a, end);
    }
    if (dist < bestD) {
      bestD = dist;
      best = i;
    }
  });
  return best;
}
function setDrawTool(tool) {
  drawState.tool = tool;
  drawState.start = drawState.preview = null;
  drawState.stage = 0;
  const g = draw.GROUPS.find((x) => x.tools.includes(tool));
  if (g) {
    drawState.groupTool[g.key] = tool;
    store.set("pwe.draw.groupTool", drawState.groupTool);
  }
  renderDrawBar();
  drawRender();
}
// Magnet: snap a point to the nearest open/high/low/close of its candle.
function snapPt(pt) {
  if (!drawState.magnet || !pt) return pt;
  const rows = candles?.data?.() || [];
  const L = Math.round(draw.logicalOf(shownTimes, pt.t) ?? -1);
  const row = rows[L];
  if (!row || row.close == null) return pt;
  return { t: row.time, p: draw.snapToCandle(row, pt.p) };
}
function renderDrawBar() {
  const bar = $("draw-bar");
  const T = draw.TOOLS;
  bar.innerHTML =
    draw.GROUPS.map((g) => {
      const cur = drawState.groupTool[g.key] || g.tools[0];
      const t = T[cur] ? cur : g.tools[0];
      const on = g.tools.includes(drawState.tool);
      return `<button type="button" class="draw-btn${on ? " active" : ""}${g.tools.length > 1 ? " has-more" : ""}" data-group="${g.key}" data-tool="${t}" title="${esc(`${T[t].label}${g.tools.length > 1 ? ` · ${g.label}: click again or right-click for more` : ""}`)}" aria-label="${esc(T[t].label)}">${T[t].icon}</button>`;
    }).join("") +
    `<span class="draw-sep"></span>
     <button type="button" class="draw-btn${drawState.magnet ? " active" : ""}" data-act="magnet" title="Magnet: snap points to the candle's open, high, low or close" aria-label="Magnet" aria-pressed="${drawState.magnet}">🧲</button>
     <button type="button" class="draw-btn${drawState.locked ? " active" : ""}" data-act="lock" title="Lock drawings: no erasing or clearing" aria-label="Lock drawings" aria-pressed="${drawState.locked}">${drawState.locked ? "🔒" : "🔓"}</button>
     <button type="button" class="draw-btn${drawState.hidden ? " off" : ""}" data-act="hide" title="Hide or show drawings" aria-label="Hide or show drawings">👁</button>
     <button type="button" class="draw-btn${drawState.tool === "erase" ? " active" : ""}" data-tool="erase" title="Eraser: click a drawing to remove it" aria-label="Eraser">⌫</button>
     <button type="button" class="draw-btn" data-act="undo" title="Undo the last drawing" aria-label="Undo">↶</button>
     <button type="button" class="draw-btn" data-act="clear" title="Clear all drawings on this coin (click twice)" aria-label="Clear all">🗑</button>`;
}
function openDrawFly(group, btn) {
  const fly = $("draw-fly");
  const g = draw.GROUPS.find((x) => x.key === group);
  if (!g || g.tools.length < 2) return closeDrawFly();
  const T = draw.TOOLS;
  fly.innerHTML =
    `<div class="draw-fly-head">${esc(g.label)}</div>` +
    g.tools
      .map(
        (t) =>
          `<button type="button" class="draw-fly-item${drawState.tool === t ? " active" : ""}" data-tool="${t}"><span>${T[t].icon}</span>${esc(T[t].label.split(":")[0])}</button>`,
      )
      .join("");
  const a = $("chart-area").getBoundingClientRect();
  const r = btn.getBoundingClientRect();
  fly.style.left = `${r.right - a.left + 6}px`;
  fly.style.top = `${Math.max(4, r.top - a.top - 4)}px`;
  fly.hidden = false;
}
function closeDrawFly() {
  const fly = $("draw-fly");
  if (fly) fly.hidden = true;
}
let textBox = null;
function placeText(pt, x, y) {
  textBox?.remove();
  const inp = document.createElement("input");
  inp.className = "draw-text-input";
  inp.placeholder = "Type, then Enter";
  const pane = drawPane();
  inp.style.left = `${(pane?.left || 0) + x}px`;
  inp.style.top = `${(pane?.top || 0) + y - 12}px`;
  $("chart-area").append(inp);
  textBox = inp;
  // Focus after the click that placed it has finished, or it blurs at once.
  setTimeout(() => {
    inp.focus();
    inp.addEventListener("blur", () => done(true));
  }, 60);
  const done = (save) => {
    if (textBox !== inp) return;
    textBox = null;
    const v = inp.value.trim().slice(0, 80);
    inp.remove();
    if (save && v) {
      drawState.list.push({ type: "text", a: pt, text: v });
      drawSave();
    }
    setDrawTool("cursor");
  };
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") done(true);
    if (e.key === "Escape") done(false);
  });
}
function bindDraw() {
  const bar = $("draw-bar");
  renderDrawBar();
  $("chart-area").classList.add("has-draw");
  let armed = null;
  const fly = $("draw-fly");
  fly.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tool]");
    if (!b) return;
    closeDrawFly();
    setDrawTool(b.dataset.tool);
  });
  document.addEventListener("pointerdown", (e) => {
    if (!fly.hidden && !e.target.closest("#draw-fly, #draw-bar"))
      closeDrawFly();
  });
  bar.addEventListener("contextmenu", (e) => {
    const b = e.target.closest("[data-group]");
    if (!b) return;
    e.preventDefault();
    openDrawFly(b.dataset.group, b);
  });
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    drawLoad();
    if (b.dataset.group) {
      // A second click on the active group (or a click on its corner) opens
      // the fly-out with the group's other tools.
      const r = b.getBoundingClientRect();
      const corner = e.clientX > r.right - 9 && e.clientY > r.bottom - 9;
      const g = draw.GROUPS.find((x) => x.key === b.dataset.group);
      if (g.tools.length > 1 && (corner || g.tools.includes(drawState.tool)))
        return fly.hidden ? openDrawFly(g.key, b) : closeDrawFly();
      closeDrawFly();
      return setDrawTool(b.dataset.tool);
    }
    closeDrawFly();
    if (b.dataset.tool) {
      if (b.dataset.tool === "erase" && drawState.locked)
        return toast("🔒 Drawings are locked: unlock them to erase", "soft");
      return setDrawTool(b.dataset.tool);
    }
    const act = b.dataset.act;
    if (act === "undo") {
      if (drawState.locked) return toast("🔒 Drawings are locked", "soft");
      drawState.list.pop();
      drawSave();
    } else if (act === "hide") {
      drawState.hidden = !drawState.hidden;
      store.set("pwe.draw.hidden", drawState.hidden);
    } else if (act === "magnet") {
      drawState.magnet = !drawState.magnet;
      store.set("pwe.draw.magnet", drawState.magnet);
    } else if (act === "lock") {
      drawState.locked = !drawState.locked;
      store.set("pwe.draw.locked", drawState.locked);
      if (drawState.locked && drawState.tool === "erase") setDrawTool("cursor");
    } else if (act === "clear") {
      if (drawState.locked) return toast("🔒 Drawings are locked", "soft");
      if (!armed) {
        b.classList.add("confirm");
        armed = setTimeout(() => {
          armed = null;
          b.classList.remove("confirm");
        }, 3000);
        return;
      }
      clearTimeout(armed);
      armed = null;
      drawState.list = [];
      drawSave();
    }
    renderDrawBar();
    drawRender();
  });
  const cv = $("draw-layer");
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const finish = (item) => {
    drawState.list.push(item);
    drawSave();
    setDrawTool("cursor");
  };
  cv.addEventListener("pointerdown", (e) => {
    if (drawState.tool === "cursor" || e.button !== 0) return;
    drawLoad();
    const { x, y } = at(e);
    if (drawState.tool === "erase") {
      const i = drawPick(x, y);
      if (i >= 0) {
        drawState.list.splice(i, 1);
        drawSave();
        drawRender();
      }
      return;
    }
    const pt = snapPt(fromXY(x, y));
    if (!pt) return;
    const spec = draw.TOOLS[drawState.tool] || {};
    // Third point of a channel or Fib extension.
    if (drawState.stage === 1 && drawState.preview) {
      finish({ ...drawState.preview, c: pt });
      return;
    }
    if (spec.pts === 1) {
      if (drawState.tool === "text") {
        e.preventDefault();
        return placeText(pt, x, y);
      }
      if (spec.emoji) return finish({ type: "emoji", a: pt, text: spec.emoji });
      return finish({ type: drawState.tool, a: pt });
    }
    cv.setPointerCapture(e.pointerId);
    drawState.start = pt;
    drawState.preview = { type: drawState.tool, a: pt, b: pt };
    drawRender();
  });
  cv.addEventListener("pointermove", (e) => {
    const { x, y } = at(e);
    if (drawState.stage === 1 && drawState.preview) {
      const pt = snapPt(fromXY(x, y));
      if (pt) drawState.preview = { ...drawState.preview, c: pt };
      return drawRender();
    }
    if (!drawState.start) return;
    const pt = snapPt(fromXY(x, y));
    if (!pt) return;
    drawState.preview = { type: drawState.tool, a: drawState.start, b: pt };
    drawRender();
  });
  cv.addEventListener("pointerup", (e) => {
    if (!drawState.start) return;
    const p = drawState.preview;
    const a = p && toXY(p.a);
    const b = p && toXY(p.b);
    cv.releasePointerCapture?.(e.pointerId);
    // A click without a drag makes nothing; keep the tool for another try.
    if (a && b && Math.hypot(a.x - b.x, a.y - b.y) > 4) {
      drawState.start = null;
      if ((draw.TOOLS[p.type]?.pts || 2) === 3) {
        drawState.stage = 1; // now move to the third point and click
        drawState.preview = { ...p, c: p.b };
        drawRender();
        return;
      }
      finish({ type: p.type, a: p.a, b: p.b });
    } else {
      drawState.start = drawState.preview = null;
      drawRender();
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawState.tool !== "cursor")
      setDrawTool("cursor");
  });
  // On a very short chart the toolbars would cover the candles: they show
  // again in full page (F) or when the chart is dragged taller.
  const fitBars = () => {
    $("chart-area").classList.toggle("short", $("chart").clientHeight < 240);
    drawRender();
  };
  if (window.ResizeObserver) new ResizeObserver(fitBars).observe($("chart"));
  fitBars();
  // Price scale and new candles move things: redraw a few times a second.
  setInterval(() => {
    drawLoad();
    if (
      drawState.list.length ||
      drawState.preview ||
      $("draw-layer").classList.contains("active")
    )
      drawRender();
  }, 250);
  window.addEventListener("pwe:select", () => {
    drawLoad();
    drawRender();
  });
}

// ---------- 🎯 PWE AI Agents snipe (practice only) ----------
const tracker = agents.createTracker({ store });
const agentsExcluded = () =>
  new Set([
    ...PWE_COINS.filter((c) => isChainAddress(c.address)).map((c) =>
      normAddr(c.address),
    ),
    ...agents.parseAddresses(state.agents.exclude),
  ]);
const agentsSkip = (token) =>
  state.agentsDone.includes(normAddr(token)) ||
  agentsExcluded().has(normAddr(token));
function agentsLog(kind, text) {
  tracker.log(kind, text);
  if (kind === "block") autoWhy.push({ t: Date.now(), why: text });
  renderAgents();
}
// 🏁 Begin's two minutes, or less if you set less.
const scoutMaxMin = () =>
  state.begin
    ? Math.min(state.agents.scoutMaxAgeMin, agents.BEGIN_MAX_AGE_MIN)
    : state.agents.scoutMaxAgeMin;
const agentsBase = () =>
  isSim() || CHAIN.key === "base" || CHAIN.key === "solana";

// What the agents saw on their last pass, so a quiet market doesn't look broken.
const agentStats = {
  lastScan: 0,
  sources: {}, // name -> "ok · n" | error text
  seen: 0,
  fresh: 0,
  armedPools: 0,
  passed: 0,
  blocked: 0,
  lastReason: "",
  ms: 0, // how long the last pass took
};
async function scoutPools() {
  const feeds = isSim()
    ? [["Simulator", () => sim.newPools(), "new"]]
    : [
        ["GeckoTerminal new pools", () => api.newPools(), "new"],
        ["DEX Screener latest", () => dexscreener.newPools(), "new"],
        ["DEX Screener boosted", () => dexscreener.trendingPools(), "trending"],
        ...(isSol()
          ? [["pump.fun live (PumpPortal)", () => pumpPools(), "launch"]]
          : []),
      ];
  const lists = await Promise.all(
    feeds.map(async ([name, fn, area]) => {
      try {
        const l = (await fn()).map((p) => ({
          ...p,
          area: p.pweSim ? "pwelaunch" : area,
        }));
        agentStats.sources[name] = `ok · ${l.length}`;
        return l;
      } catch (err) {
        agentStats.sources[name] = /fetch|busy/i.test(err.message)
          ? "unreachable from this browser"
          : err.message;
        return [];
      }
    }),
  );
  const byPool = new Map();
  for (const p of lists.flat()) if (p?.pool) byPool.set(p.pool, p);
  return [...byPool.values()];
}

registerScanSource(
  "agents",
  "🎯 PWE AI Agents snipe (Solana + Base)",
  async (ctx) => {
    if (!agentsBase()) return [];
    const t0 = performance.now();
    const out = [];
    if (!ctx.isSim)
      for (const a of tracker.armed()) {
        if (agentsSkip(a.token)) continue;
        const pools = await dexscreener.tokenPools(a.token).catch(() => []);
        if (pools[0])
          out.push({ ...pools[0], agentSnipe: { why: a.why, armed: true } });
      }
    agentStats.armedPools = out.length;
    if (!out.length && state.agents.scout) {
      const maxMs = scoutMaxMin() * 60_000;
      const all = await scoutPools();
      agentStats.seen = all.length;
      const fresh = all.filter(
        (p) => p.createdAt && Date.now() - Date.parse(p.createdAt) <= maxMs,
      );
      agentStats.fresh = fresh.length;
      // pump.fun bonding-curve coins often show no "liquidity"; their live
      // buyer burst (checked in pumpPools) stands in for it.
      const ok = fresh.filter(
        (p) =>
          ((p.liquidity || 0) >= state.agents.scoutMinLiqUsd ||
            p.pumpFun ||
            p.pweSim) && // 🚀 2 SOL pools, under the floor on purpose
          !agentsSkip(p.token.address),
      );
      if (!fresh.length)
        agentStats.lastReason = `no pool under ${scoutMaxMin()} min old from the sources that answered`;
      else if (!ok.length)
        agentStats.lastReason = `all ${fresh.length} fresh pools already checked or under $${state.agents.scoutMinLiqUsd} liquidity`;
      if (!ok.length) skipt.noteScan(skipTally);
      ok.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      for (const p of ok)
        out.push({
          ...p,
          agentSnipe: {
            why: p.pumpFun
              ? `pump.fun live: ${burstText(p.pumpBurst)}, ${fmtAge(p.createdAt)} old`
              : `Launch Scout: new pool ${fmtAge(p.createdAt)} old`,
            scout: true,
          },
        });
    }
    agentStats.lastScan = Date.now();
    agentStats.ms = Math.round(performance.now() - t0);
    renderAgents();
    return out;
  },
);

async function agentsPoll() {
  if (!autoLive() || state.scanMode !== "agents") return;
  if (isSim() || CHAIN.key !== "base") return renderAgents();
  await tracker.poll({
    operators: agents.parseOperators(state.agents.operators),
    deployers: agents.parseAddresses(state.agents.deployers),
    tokens: agents.parseAddresses(state.agents.tokens),
    quoteTokens: QUOTE_TOKENS,
  });
  renderAgents();
}

// 🏁 Begin buys at most 5% of the pool: price impact is about the trade's
// share of the pool, once going in and once coming out. The $1,000 book size
// in a 2 SOL pool (about $720) lost more to that than any exit could win.
const BEGIN_POOL_SHARE = 0.05;
const SNIPE_TRIES = 8;
async function snipeSize(p) {
  const size = tradeSize();
  if (!(state.begin || state.emaWave) || !(p.liquidity > 0)) return size;
  const px = await nativeUsdNow().catch(() => null);
  const most = px > 0 ? (p.liquidity * BEGIN_POOL_SHARE) / px : Infinity;
  return Number(size) > most ? String(+most.toPrecision(3)) : size;
}
// Guard, then one practice buy, then the playbook's exits take over.
async function agentSnipe(p) {
  const token = normAddr(p.token.address);
  if (agentsSkip(token)) return;
  const cfg = { ...state.agents };
  agentsLog("guard", `🛡 Guard checking ${p.token.symbol}…`);
  // The honeypot.is / GoPlus guard reads EVM (Base) contracts only. On
  // Solana the buy still passes the terminal's bundle check and rug gate.
  const v = p.sim
    ? { pass: true, reasons: [], notes: ["simulated coin: guard simulated"] }
    : CHAIN.key === "solana"
      ? {
          pass: true,
          reasons: [],
          notes: ["Solana: bundle check and rug gate run on the buy"],
        }
      : await agents.runGuard(token, cfg, { excluded: agentsSkip(token) });
  if (frozen()) return; // not marked done: it can come back after the freeze
  state.agentsDone = [...state.agentsDone, token].slice(-500);
  store.set("pwe.agents.done", state.agentsDone);
  emit("agents", { pool: p, guard: v, ...agentsDetail() });
  if (v.pass) agentStats.passed++;
  else {
    agentStats.blocked++;
    agentStats.lastReason = `${p.token.symbol}: ${v.reasons.join("; ")}`;
  }
  if (!v.pass) {
    agentsLog(
      "block",
      `🛡 Guard blocked ${p.token.symbol}: ${v.reasons.join("; ")}`,
    );
    return;
  }
  if (state.selected?.pool !== p.pool) return;
  shadeWait.delete(token);
  // A launch moves fast, so a fill often misses the slippage limit. The limit
  // stays; the buy is tried again every 2 s, with every check anew.
  for (let i = 0; i < SNIPE_TRIES; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2000));
    if (state.selected?.pool !== p.pool || !autoLive()) break;
    missedFill = "";
    await practiceBuyNow(
      await snipeSize(p),
      `${agents.SNIPE_WHY} ${p.token.symbol}: ${p.agentSnipe.why}`,
      { skipReview: true },
    );
    // 🟢🧠💸 Not yet at its green candle, its checks or its move: the coin
    // stays on the chart for these tries and comes back later after them.
    const waits = shadeWait.delete(token) || shadeWait.delete(p.token.address);
    if (waits && i < SNIPE_TRIES - 1) continue;
    if (waits) shadeWait.add(token);
    if (missedFill !== p.pool) break;
    agentsLog(
      "block",
      `⏩ ${p.token.symbol}: fill missed, try ${i + 1} of ${SNIPE_TRIES}`,
    );
  }
  // 🟩 Held back only by the shade rule: let the scout look at it again.
  if (shadeWait.has(p.token.address) || shadeWait.has(token)) {
    state.agentsDone = state.agentsDone.filter((x) => x !== token);
    store.set("pwe.agents.done", state.agentsDone);
  }
  const held = paper
    .holdings()
    .some((h) => h.amount > 0n && h.address === p.token.address);
  if (!held) return;
  addStop(p, agentsStop(cfg));
  if (!p.sim) tracker.disarm(token);
  agentsLog(
    "buy",
    `🎯 Practice snipe ${p.token.symbol} (${p.agentSnipe.why}) · TP +${cfg.takeProfitPct}% · SL −${cfg.stopLossPct}% · ${cfg.maxHoldSec}s max`,
  );
}

// The agents playbook's exits for a trade opened now.
const agentsStop = (cfg) => ({
  agents: {
    cfg: {
      takeProfitPct: cfg.takeProfitPct,
      drawdownArmPct: cfg.drawdownArmPct,
      drawdownPct: cfg.drawdownPct,
      stopLossPct: cfg.stopLossPct,
      maxHoldSec: cfg.maxHoldSec,
    },
    openedAt: Date.now() / 1000,
    peakPct: 0,
  },
});

// 🏁 Begin beside the coin on the chart (Eugenius, 2026-12-28: "nothing is
// firing"). 🎯 One coin keeps your coin on the chart, and Auto used to stop
// looking for launches while it stayed there. In the simulator Begin now buys
// them without moving the chart, by the same rules as on screen: two minutes
// old at most, the trades-at-once limit, bundle check, forecast, self-tune,
// mood and pool share. Only the reading of the chart's last SELL is missing,
// because that coin has no chart open. Its exits run off screen already.
const aside = { busy: false, next: 0, tries: new Map(), said: new Map() };
const beginAsideOn = () =>
  isSim() &&
  state.begin &&
  state.scanMode === "agents" &&
  autoLive() &&
  !simWallets.isWallet(state.book) && // 🧪 its own engine buys
  starter.roomUsd() === null; // 🌱 the starter set-up has its own rules
async function beginAside() {
  if (aside.busy || Date.now() < aside.next || !beginAsideOn()) return;
  aside.busy = true;
  aside.next = Date.now() + 2000;
  try {
    const list = (await scanQueue()).filter(
      (p) => p.agentSnipe && p.sim && !offLimits(p.token.address),
    );
    // Every launch still young enough, newest first: one that waits for its
    // green candle or its checks is looked at again next time.
    for (const p of list) {
      if (!beginAsideOn()) break;
      await asideSnipe(p);
    }
  } finally {
    aside.busy = false;
  }
}
async function asideSnipe(p) {
  const { symbol, address } = p.token;
  const token = normAddr(address);
  const cfg = { ...state.agents };
  const why = `${agents.SNIPE_WHY} ${symbol}: ${p.agentSnipe.why}`;
  const done = (text) => {
    aside.tries.delete(token);
    state.agentsDone = [...state.agentsDone, token].slice(-500);
    store.set("pwe.agents.done", state.agentsDone);
    if (text) agentsLog("block", text);
  };
  const avoid = forecastAvoid(p);
  if (avoid)
    return done(
      `🔮 ${symbol} left alone: ${Math.round(forecastFor(p).rug * 100)}% crash chance in the next 10 minutes`,
    );
  const pg = pakGate(p);
  if (!pg.pass && !state.gatesOff)
    return done(`🧭 Pakwone skipped ${symbol}: ${pg.why}`);
  const adv = mood.moodAdvice(lastMood?.score ?? null, state.moodMode);
  if (adv.pause && !state.gatesOff)
    return done(`🧊 ${symbol}: cold meme market (mood ${lastMood.score})`);
  // These three are looked at again in 2 s, while the coin is young enough.
  const wait = (text) => {
    if (aside.said.get(token) === text.slice(0, 2)) return;
    aside.said.set(token, text.slice(0, 2));
    agentsLog("block", text);
  };
  const crowd = crowdStop(p); // 🧠 the five checks
  if (crowd) return wait(`🧠 ${symbol}: ${crowd}, waiting`);
  if (
    !stratOnly() &&
    (state.buyMedium || state.feeGuard || state.emaGate || state.pocGate)
  ) {
    const rows = await sim.ohlcv(p.pool, "1s");
    if (state.buyMedium && !gain.entryNow(rows, state.buyShade))
      return wait(
        `🟢 ${symbol}: waiting for a green candle of ${state.buyShade}/7 or deeper`,
      );
    if (state.emaGate && !gain.aboveEmas(rows, gain.emaLensOf(state.emaPair)))
      return wait(
        `📈 ${symbol}: ${gain.emaWaitText(gain.emaLensOf(state.emaPair))}`,
      );
    if (state.pocGate && !gain.abovePoc(rows))
      return wait(`🧲 ${symbol}: waiting for a close above the POC`);
    const quiet = state.feeGuard && tooQuiet(p, rows);
    if (quiet) return wait(quiet);
  }
  if (state.shadeRise && !state.gatesOff) {
    const g = greenDeepening(await sim.ohlcv(p.pool, "1s"));
    if (!g.ok) return; // looked at again in 2 s, like on screen
  }
  if (state.bundleCheck && !state.gatesOff) {
    const b = await bundleFor(p);
    if (b.known && b.bundled) {
      rugged.add(address);
      return done(`📦 ${symbol}: ${b.why}`);
    }
  }
  // Auto or Begin may have gone off, or ❄️ on, while the checks ran.
  if (!beginAsideOn()) return;
  const a3 = state.sizeDown ? recent3h() : null;
  const factor =
    Math.min(1, adv.factor || 1) *
    (a3?.trades >= 5 && a3.winRate < 0.35 ? 0.5 : 1);
  const px = sim.NATIVE[p.chain].usd;
  let bought = null;
  // No await from here: the open book is the coin's chain until syncBook().
  useSimBook(p.chain);
  try {
    const open = paper.holdings().filter((h) => h.amount > 0n);
    // Full: not marked done, so it is still bought if a trade closes in time.
    if (open.length >= autoMaxOpen()) return;
    // The coin on the chart may be bought there at this very moment.
    if (autoBuying.has(p.pool) || open.some((h) => h.address === address))
      return;
    const size = affordable(
      Math.min(
        Number(tradeSize(p.chain)) * factor,
        (p.liquidity * BEGIN_POOL_SHARE) / px,
      ),
    );
    const amountIn = parseUnits(String(+size.toPrecision(3)), 18);
    if (paper.ethBalance() < amountIn)
      return done(`👛 ${symbol}: not enough practice money left for this buy`);
    let f;
    try {
      f = sim.fill({
        side: "buy",
        pool: p.pool,
        amountIn,
        mev: state.mevGuard
          ? {
              slippageBps: mevFor(p, "buy", size * px).slippageBps,
              maxBps: state.slippageBps,
              feeUsd: mevFeeUsd({ amountInUsd: size * px }, p.chain),
            }
          : null,
      });
    } catch {
      const n = (aside.tries.get(token) || 0) + 1;
      aside.tries.set(token, n);
      agentsLog(
        "block",
        `⏩ ${symbol}: fill missed, try ${n} of ${SNIPE_TRIES}`,
      );
      if (n >= SNIPE_TRIES) done();
      return;
    }
    paper.applyTrade({
      side: "buy",
      token: address,
      symbol,
      decimals: 18,
      amountIn: f.amountIn,
      amountOut: f.amountOut,
      usdIn: f.amountInUsd,
      usdOut: f.amountOutUsd,
      why: null,
    });
    addStop(p, agentsStop(cfg));
    rugWatchAdd(p);
    moodRemember(address);
    xRemember(p);
    crowdRemember(p);
    paper.tagPosition(address, {
      via: "auto",
      why: why.slice(0, 120),
      preset: "agents",
      label: "🎯 AI Agents snipe",
      riskPct: cfg.stopLossPct ?? null,
    });
    devCopy.followBuy(address, why);
    bought = f;
  } finally {
    syncBook();
  }
  done();
  saveStops();
  agentStats.passed++;
  agentsLog(
    "buy",
    `🎯 Practice snipe ${symbol} (${p.agentSnipe.why}) · TP +${cfg.takeProfitPct}% · SL −${cfg.stopLossPct}% · ${cfg.maxHoldSec}s max`,
  );
  notify(
    `🟢 Practice buy: ${symbol} for ${fmtUsd(bought.amountInUsd)}. Your coin stays on the chart`,
    "buy",
  );
  emit("buy", { pool: p, reason: why });
  loadPortfolio();
}

const agentsDetail = () => ({
  armed: tracker.armed(),
  devs: tracker.devs(),
  events: tracker.events.slice(0, 12),
});

function renderAgents() {
  const on = state.scanMode === "agents";
  $("agents").hidden = !on;
  if (!on) return;
  const d = agentsDetail();
  const ops = agents.parseOperators(state.agents.operators).length;
  const deps = agents.parseAddresses(state.agents.deployers).length;
  renderAgentsStatus();
  $("agents-state").textContent = !agentsBase()
    ? "Base only: switch the chain to Base."
    : isSim()
      ? "Simulator: no wallets to watch, so the Launch Scout paper-snipes fresh practice launches."
      : !state.sig.auto
        ? "Turn 🤖 Auto on to start the agents."
        : `Watching ${ops} operator${ops === 1 ? "" : "s"} and ${deps} deployer${deps === 1 ? "" : "s"} every 20 s · ${d.devs.length} armed dev wallet${d.devs.length === 1 ? "" : "s"} · ${d.armed.length} armed token${d.armed.length === 1 ? "" : "s"}${state.agents.scout ? " · Launch Scout on" : ""}`;
  $("agents-armed").innerHTML =
    [
      ...d.devs.map(
        (x) =>
          `<li>🔫 dev wallet <code>${esc(shortAddr(x.wallet))}</code> · ${esc(x.label)} sent ${x.eth.toFixed(3)} ETH</li>`,
      ),
      ...d.armed.map(
        (x) =>
          `<li>🎯 token <code>${esc(shortAddr(x.token))}</code> · ${esc(x.why)}</li>`,
      ),
    ].join("") || `<li class="muted">Nothing armed yet</li>`;
  $("agents-log").innerHTML =
    d.events
      .map(
        (e) =>
          `<li class="${esc(e.kind)}"><small>${new Date(e.at).toLocaleTimeString()}</small> ${esc(e.text)}</li>`,
      )
      .join("") || `<li class="muted">No agent activity yet</li>`;
  emit("agents", agentsDetail());
}

// Live line, redrawn every second by the scan bar.
function renderAgentsStatus() {
  const el = $("agents-live");
  if (!el || state.scanMode !== "agents") return;
  const A = agentStats;
  const now = Date.now();
  const open = paper.holdings().filter((h) => h.amount > 0n).length;
  const blockers = [];
  if (!state.sig.auto) blockers.push("🤖 Auto is off");
  if (frozen()) blockers.push("❄️ frozen");
  if (open >= autoMaxOpen())
    blockers.push(
      `${open}/${autoMaxOpen()} practice positions open: no new snipes until one closes`,
    );
  if (now < scan.pausedUntil)
    blockers.push(`paused ${Math.round((scan.pausedUntil - now) / 1000)} s`);
  const src = Object.entries(A.sources)
    .map(([k, v]) => `${v.startsWith("ok") ? "✅" : "❌"} ${k}: ${v}`)
    .join(" · ");
  el.innerHTML = [
    blockers.length
      ? `<b class="down">⛔ ${esc(blockers.join(" · "))}</b>`
      : `<b class="up">● running</b> · next look in ${Math.max(0, Math.round((scan.next - now) / 1000))} s`,
    A.lastScan
      ? `Last check ${Math.round((now - A.lastScan) / 1000)} s ago (${A.ms} ms) · ${A.seen} pools seen · ${A.fresh} under ${scoutMaxMin()} min · ${A.armedPools} armed · guard ${A.passed} passed / ${A.blocked} blocked`
      : "No check yet",
    A.lastReason ? `Last skip: ${esc(A.lastReason)}` : "",
    rugLast
      ? `🛡 Rug gate ${rugLast.pass ? "✅" : "⛔"} ${esc(rugLast.symbol || "")} in ${rugLast.ms} ms${rugLast.fails.length ? `: ${esc(rugLast.fails.slice(0, 2).join("; "))}` : ""}${rugLast.unknown.length ? ` · unknown: ${esc(rugLast.unknown.join(", "))}` : ""}`
      : "",
    Object.keys(state.rugWatch).length
      ? `🚨 Rug-watch on ${Object.values(state.rugWatch)
          .map((w) => `${esc(w.symbol)}${w.lastMs ? ` (${w.lastMs} ms)` : ""}`)
          .join(", ")} · every 4 s`
      : "",
    src ? `<small>${esc(src)}</small>` : "",
  ]
    .filter(Boolean)
    .map((x) => `<div>${x}</div>`)
    .join("");
}

function bindAgents() {
  const nums = {
    "ag-tp": "takeProfitPct",
    "ag-arm": "drawdownArmPct",
    "ag-dd": "drawdownPct",
    "ag-sl": "stopLossPct",
    "ag-hold": "maxHoldSec",
    "ag-tax": "maxBuyTaxPct",
    "ag-age": "scoutMaxAgeMin",
  };
  const texts = {
    "ag-ops": "operators",
    "ag-deps": "deployers",
    "ag-tokens": "tokens",
    "ag-exclude": "exclude",
  };
  const save = () => store.set("pwe.agents", state.agents);
  for (const [id, k] of Object.entries(nums)) {
    $(id).value = state.agents[k];
    $(id).addEventListener("change", () => {
      const v = Number($(id).value);
      if (!(v >= 0)) return ($(id).value = state.agents[k]);
      state.agents[k] = v;
      if (k === "maxBuyTaxPct") state.agents.maxSellTaxPct = v;
      save();
    });
  }
  for (const [id, k] of Object.entries(texts)) {
    $(id).value = state.agents[k];
    $(id).addEventListener("change", () => {
      state.agents[k] = $(id).value;
      save();
      renderAgents();
    });
  }
  $("ag-scout").checked = state.agents.scout;
  $("ag-scout").addEventListener("change", () => {
    state.agents.scout = $("ag-scout").checked;
    save();
    renderAgents();
  });
  $("ag-reset").addEventListener("click", () => {
    Object.assign(state.agents, {
      ...agents.AGENT_DEFAULTS,
      operators: state.agents.operators,
      deployers: state.agents.deployers,
      tokens: state.agents.tokens,
      exclude: state.agents.exclude,
    });
    save();
    for (const [id, k] of Object.entries(nums)) $(id).value = state.agents[k];
    $("ag-scout").checked = state.agents.scout;
  });
  $("agents-risk").innerHTML = agents.RISK_NOTES.map(
    (t) => `<li>${esc(t)}</li>`,
  ).join("");
  renderAgents();
}

// ---------- 🛡 rug gate and 🚨 rug-watch ----------
const rugCache = new Map(); // token -> { at, res }
let rugLast = null; // last gate result, for the panels
// 🛟 Solana: pool liquidity seen per coin, to catch it being pulled before a
// buy (in the Begin replay 3 of 17 real coins lost their liquidity).
const liqSeen = new Map(); // token -> [{ t, usd }]
function noteLiq(token, usd) {
  if (!Number.isFinite(usd) || usd < 0) return;
  const now = Date.now();
  const list = (liqSeen.get(token) || []).filter((x) => now - x.t <= 600_000);
  if (!list.length || now - list[list.length - 1].t >= 5_000)
    list.push({ t: now, usd });
  liqSeen.set(token, list.slice(-60));
  if (liqSeen.size > 500) liqSeen.delete(liqSeen.keys().next().value);
}
// A cached verdict still blocks when the liquidity was pulled since.
function liqGuard(token, res) {
  if (!res?.pass || CHAIN.key !== "solana") return res;
  const drop = liquidityDrop(liqSeen.get(token), Date.now());
  if (drop == null || drop < state.rug.liqDropPct) return res;
  return {
    ...res,
    pass: false,
    fails: [
      `liquidity dropped ${drop.toFixed(0)}% in the last few minutes: it may be getting pulled`,
      ...res.fails,
    ],
  };
}
async function rugGate(p) {
  const token = p.token.address;
  if (!p.sim && CHAIN.key === "solana") noteLiq(token, p.liquidity);
  const hit = rugCache.get(token);
  if (hit && Date.now() - hit.at < 120_000) return liqGuard(token, hit.res);
  let res;
  if (p.sim) {
    // Simulated coins have no contract to read: rug-watch still guards them.
    res = {
      pass: true,
      fails: [],
      ok: [],
      unknown: [
        "simulated coin: on-chain checks don't exist, rug-watch still on",
      ],
      ms: 0,
      sources: {},
    };
  } else {
    const chain = CHAIN.key === "solana" ? "solana" : "base";
    const { facts, ms, sources, liquidity } = await rug.fetchRugFacts(
      token,
      chain,
      { jupiter: API.jupiter },
    );
    if (chain === "solana" && liquidity != null) noteLiq(token, liquidity);
    res = {
      ...rug.rugVerdict(facts, state.rug),
      ms,
      sources,
      devAddr: facts?.devAddr || null,
      topHolder: facts?.topHolder ?? null,
      top10: facts?.top10 ?? null,
      holders: Number.isFinite(facts?.holders) ? facts.holders : null,
    };
  }
  res.symbol = p.token.symbol;
  rugCache.set(token, { at: Date.now(), res });
  res = liqGuard(token, res);
  rugLast = res;
  emit("rug", { pool: p, ...res });
  return res;
}

const rugId = (book, token) => `${book}|${token}`;
// Rug-watch runs on every practice position, gate on or off.
function rugWatchAdd(p) {
  const book = paper.bookKey();
  const id = rugId(book, p.token.address);
  if (state.rugWatch[id]) return;
  state.rugWatch[id] = {
    book,
    start: paper.startAmount(),
    token: p.token.address,
    pool: p.pool,
    symbol: p.token.symbol,
    sim: !!p.sim,
    chain: p.sim ? "sim" : CHAIN.key,
    liq: p.sim ? p.liquidity || 0 : fillDepth(p, solUsdKnown()),
    liqEntry: p.liquidity || 0,
    px: [],
    since: Date.now(),
    dev: p.devAddr || null,
  };
  mergeSave("pwe.rugwatch", state.rugWatch);
}

let rugBusy = false;
// Practice positions opened before rug-watch knew them (or from another
// screen) join the watch when their pool is on the coin list.
function rugWatchAdopt() {
  if (simWallets.isWallet(state.book)) return; // 🧪 its engine watches it
  for (const h of paper.holdings()) {
    if (!(h.amount > 0n)) continue;
    if (state.rugWatch[rugId(paper.bookKey(), h.address)]) continue;
    const p =
      state.selected?.token?.address === h.address
        ? state.selected
        : state.feedPools.find((x) => x.token?.address === h.address);
    if (p?.pool) rugWatchAdd(p);
  }
}
function rugAlert(msg) {
  document.body.dataset.rugMsg = `🚨 ${msg}`;
  document.body.classList.remove("rug-alarm");
  void document.body.offsetWidth;
  document.body.classList.add("rug-alarm");
  setTimeout(() => document.body.classList.remove("rug-alarm"), 5000);
}
// 👨‍💻 Dev-sell exit: the coin's dev wallet sold after Auto bought → close
// it like a rug (passes 🚨 Rug-only). Trades of the coin on screen come from
// its live trade list; other held coins are read every 45 s (simulator:
// every tick), one per tick so the free data limit isn't spent.
function devAddrOf(w) {
  if (w.dev) return w.dev;
  const a =
    pumpDevs.get(w.token) ||
    (w.sim ? sim.devOf?.(w.token) : rugCache.get(w.token)?.res?.devAddr) ||
    null;
  if (a) w.dev = a;
  return a;
}
let devFetching = false;
const devTrades = new Map(); // pool -> its last read, used once
async function devSellAlarm(w) {
  if (!state.devSellExit) return null;
  const dev = devAddrOf(w);
  if (!dev) return null;
  if (!w.since) w.since = Date.now();
  let tr = null;
  if (state.selected?.token.address === w.token)
    tr = [...state.tradeBuf.values()];
  else if (w.sim) tr = await sim.trades(w.pool).catch(() => null);
  else {
    // One read at a time, never waited for: a slow answer must not hold up the
    // price checks of the other open coins. It is used on the next round.
    tr = devTrades.get(w.pool) || null;
    devTrades.delete(w.pool);
    const gap = Math.max(45_000, Object.keys(state.rugWatch).length * 9_000);
    if (!tr && !devFetching && Date.now() - (w.devAt || 0) > gap) {
      devFetching = true;
      w.devAt = Date.now();
      api
        .trades(w.pool, w.token)
        .then((got) => devTrades.set(w.pool, got))
        .catch(() => {})
        .finally(() => (devFetching = false));
    }
  }
  if (!tr) return null;
  earlyFeed(w.token, tr);
  const ds = devw.devSoldSince(tr, dev, w.since);
  return ds
    ? `dev wallet sold${ds.usd > 0 ? ` $${Math.round(ds.usd).toLocaleString()}` : ""} after the buy`
    : null;
}
// Base addresses come back in mixed case; Solana's are case-sensitive.
const poolId = (a) => (/^0x/i.test(a) ? a.toLowerCase() : a);
async function rugWatchTick() {
  rugWatchAdopt();
  const list = Object.entries(state.rugWatch);
  if (!list.length || rugBusy) return;
  rugBusy = true;
  try {
    // All open coins in one request (up to 30), so ten are read as fast as one.
    const t0 = Date.now();
    const real = list.filter(([, w]) => !w.sim && w.chain === CHAIN.key);
    const live = new Map();
    for (let i = 0; i < real.length; i += 30)
      for (const p of await dexscreener
        .getPools(real.slice(i, i + 30).map(([, w]) => w.pool))
        .catch(() => []))
        live.set(poolId(p.pool), p);
    for (const [id, w] of list) {
      if (!w.sim && w.chain !== CHAIN.key) continue;
      paper.useBook(w.book, w.start);
      const held = paper.tokenBalance(w.token);
      syncBook();
      if (held === 0n) {
        delete state.rugWatch[id];
        continue;
      }
      const pool = w.sim
        ? await sim.getPool(w.pool).catch(() => null)
        : live.get(poolId(w.pool));
      if (!pool) continue;
      w.lastMs = Date.now() - t0;
      w.px.push({ t: Date.now(), px: pool.priceUsd });
      w.px = w.px.filter((x) => Date.now() - x.t <= 90_000);
      w.liqNow = pool.liquidity ?? w.liqNow;
      coinFlow.set(w.token, {
        at: Date.now(),
        flow: pool.txns?.m5,
        warning: crowdFor(pool).stop,
      });
      if (pool.priceUsd > 0) w.peak = Math.max(w.peak || 0, pool.priceUsd);
      let pakCode = null;
      if (pool.change && lastPak)
        pakCode = pak.code(pool, lastPak.index, "tf", state.pakQuote);
      const devAlarm = await devSellAlarm(w);
      const alarm =
        devAlarm ||
        rug.rugAlarm(
          {
            liqEntry: w.liqEntry,
            liqNow: w.liqNow,
            pxHistory: w.px,
            peak: w.peak,
            pakCode,
          },
          Date.now(),
          // 🚨 Rug-only exits: only a real rug sells (liquidity pulled, or a
          // −30% dump inside a minute). The 35% retrace and the RG −15% exits
          // were closing trades as "rug" alarms at small losses (his report:
          // "auto is activating but losing few dollars at a time").
          state.rugOnly
            ? { ...state.rug, retracePct: Infinity, pakDropPct: Infinity }
            : state.rug,
        );
      if (!alarm) continue;
      delete state.rugWatch[id];
      rugAlert(`RUG-WATCH ${w.symbol}: ${alarm}. Practice trade closed`);
      toast(
        `🚨 RUG-WATCH ${w.symbol}: ${alarm}. Selling the practice position now.`,
        "error",
      );
      await fireStop(w, false, pool.priceUsd, {
        share: 1n,
        label: `🚨 RUG-WATCH (${alarm})`,
      });
      emit("rug", { alarm, symbol: w.symbol, token: w.token });
      // After a rug (Eugenius, 2026-12-20: "after rug pull i want you to look
      // for other opportunities instead of waiting the short move"): never
      // come back to this coin, and leave it now if it's on screen.
      rugged.add(w.token);
      rebuyWatch.delete(w.token);
      for (const [k, v] of scan.watch)
        if (v.p?.token?.address === w.token) scan.watch.delete(k);
      if (state.sig.auto && state.selected?.token.address === w.token) {
        scan.next = Date.now();
        scanTick();
      }
      if (state.scanMode === "agents")
        agentsLog("block", `🚨 ${w.symbol}: ${alarm} → sold`);
    }
  } finally {
    mergeSave("pwe.rugwatch", state.rugWatch);
    rugBusy = false;
  }
}

function bindRug() {
  const nums = {
    "rug-top10": "maxTop10Pct",
    "rug-dev": "maxDevPct",
    "rug-lp": "minLpSafePct",
    "rug-liq": "liqDropPct",
  };
  const save = () => store.set("pwe.rug", state.rug);
  for (const [id, k] of Object.entries(nums)) {
    $(id).value = state.rug[k];
    $(id).addEventListener("change", () => {
      const v = Number($(id).value);
      if (!(v >= 0 && v <= 100)) return ($(id).value = state.rug[k]);
      state.rug[k] = v;
      rugCache.clear();
      save();
    });
  }
  for (const [id, k] of [
    ["rug-on", "on"],
    ["rug-strict", "strict"],
    ["rug-vouch", "vouch"],
  ]) {
    $(id).checked = state.rug[k];
    $(id).addEventListener("change", () => {
      state.rug[k] = $(id).checked;
      rugCache.clear();
      save();
    });
  }
}

// ---------- forex market sessions ----------
let fxPrev = null;
function renderFx() {
  const now = Date.now();
  $("fx-utc").textContent = `UTC ${new Date(now).toISOString().slice(11, 19)}`;
  $("fx-hub").textContent = `${fx.HUB.name} ${fx.clockIn(now)}`;
}
function renderFxSessions() {
  const nowMs = Date.now();
  const st = fx.status(nowMs);
  for (const s of st.list) Object.assign(s, fx.nextEdges(s, nowMs));
  $("fx-list").innerHTML = st.list
    .map(
      (s) =>
        `<span class="fx-s${s.isOpen ? " open" : ""}" title="${esc(s.name)} ${s.open}:00–${s.close}:00 ${esc(s.name)} time. In ${esc(fx.HUB.name)} time: opens ${s.openAt ? fx.timeIn(s.openAt) : "–"}, closes ${s.closeAt ? fx.timeIn(s.closeAt) : "–"}"><i></i>${s.flag} ${esc(s.name)} ${
          s.isOpen ? "open" : "closed"
        } <small>${s.inMs === null ? "" : `${s.isOpen ? "closes" : "opens"} ${fx.timeIn(s.isOpen ? s.closeAt : s.openAt)} ${fx.HUB.short} · in ${fx.fmtIn(s.inMs)}`}</small></span>`,
    )
    .join("");
  $("fx-overlap").textContent = !st.marketOpen
    ? "Forex weekend: markets closed"
    : st.overlaps.length
      ? `🔥 ${st.overlaps.join(", ")} overlap`
      : "";
  // Call out a session opening or closing (not on the first draw).
  const now = Object.fromEntries(st.list.map((s) => [s.key, s.isOpen]));
  if (fxPrev)
    for (const s of st.list)
      if (fxPrev[s.key] !== now[s.key])
        notify(
          `🔔 ${s.name} forex session ${s.isOpen ? "open" : "closed"}${
            s.isOpen && st.overlaps.some((o) => o.includes(s.name))
              ? `, ${st.overlaps.find((o) => o.includes(s.name))} overlap`
              : ""
          }`,
          "session",
        );
  fxPrev = now;
}
function bindFx() {
  renderFx();
  renderFxSessions();
  setInterval(renderFx, 1000);
  setInterval(renderFxSessions, 30_000);
}

// Small time-based cache so repeated checks don't use up the free API limits.
const cacheMap = new Map();
const inflight = new Map(); // key -> promise, so two callers share one fetch
async function cached(key, ms, fn) {
  const hit = cacheMap.get(key);
  if (hit && Date.now() - hit.t < ms) return hit.v;
  if (inflight.has(key)) return inflight.get(key);
  const run = (async () => {
    try {
      const v = await fn();
      cacheMap.set(key, { t: Date.now(), v });
      return v;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, run);
  return run;
}

// ---------- feed ----------
function feedRow(p) {
  const img = safeImageUrl(p.token.image);
  const watched = state.watch.some((w) => w.pool === p.pool);
  const active = state.selected?.pool === p.pool ? " active" : "";
  const tx1h = (p.txns.h1.buys || 0) + (p.txns.h1.sells || 0);
  const s = stageFor(p);
  // Short, because the row is narrow: 🥚 marks a pre-launch coin.
  const stageText = !s.pre
    ? `${s.icon} ${s.label}`
    : s.key === "quiet"
      ? "🥚 Pre-launch"
      : `🥚${s.icon} ${s.label}`;
  const stage = `<i class="stage ${s.pre && !s.out ? "pre" : s.key}" title="${esc(`${s.pre ? "Pre-launch: still on its launchpad's bonding curve, before the open market. " : ""}${s.why}. What it has done so far, not a forecast`)}">${stageText}</i>`;
  return `<li class="row${active}" data-pool="${esc(p.pool)}" tabindex="0">
    <span class="tok">
      ${img ? `<img src="${esc(img)}" alt="" loading="lazy" />` : `<i class="ph">${esc(p.token.symbol.slice(0, 2))}</i>`}
      <span><b>${p.pweFeatured ? "⭐ " : p.pweSim ? "🚀 " : ""}${esc(p.token.symbol)}</b><small>${ewDone.includes(p.token.address) ? `<i class="stage ew-done" title="🌊 EMA waves traded this coin through wave 3 and closed. It isn't bought again">✅ Waves done</i>` : ""}${p.pweFeatured ? "Main attraction · PWE launch (sim) · " : p.pweSim ? "PWE launch (sim) · " : ""}${stage}${esc(p.token.name || p.name)} · ${esc(p.pair.symbol)}</small></span>
      <button class="star${watched ? " on" : ""}" data-star="${esc(p.pool)}" title="Watchlist" aria-label="Toggle watchlist">★</button>
      ${state.feed === "axiom" ? axiomDrop(p.pool, p.token.symbol) : ""}
    </span>
    <span class="rb-cell" data-rb="${esc(p.token.address)}">${researchBadge(p.token.address)}</span>
    <span>${p.sim ? `<i class="chain-tag ${p.chain}">${p.chain === "solana" ? "SOL" : "BASE"}</i>` : ""}${buzzTag(p)}${xCell(p)} ${fmtAge(p.createdAt)}</span>
    <span>${fmtUsd(p.liquidity)}</span>
    <span>${fmtUsd(p.marketCap)}</span>
    <span title="${tx1h} trades in the last hour">${fmtUsd(p.volume.h1)}</span>
    <span class="${pctClass(p.change.m5)}">${fmtPct(p.change.m5)}</span>
    <span class="${pctClass(p.change.h1)}">${fmtPct(p.change.h1)}</span>
    ${p.fomo ? `<span class="fomo-line" title="${esc(`Held by ${p.fomo.names.join(", ")}`)}">${esc(fomoLine(p.fomo))}</span>` : ""}
    ${forecastChip(p)}
  </li>`;
}

function renderFeed() {
  const minLiq = parseFloat($("f-minliq").value) || 0;
  const hideFlat = $("f-hide-flat").checked;
  const onEarly = state.feed === "early";
  const tidy = onEarly || (state.early && EARLY_FEEDS.includes(state.feed));
  const kept = tidy
    ? early.earlyFirst(
        onEarly
          ? state.feedPools.filter((p) => isHeld(p) || earlyShown(p))
          : state.feedPools,
        stageFor,
        (p) => p.pweSim || isHeld(p),
      )
    : { list: state.feedPools, hidden: 0 };
  const hidden = onEarly
    ? state.feedPools.length - kept.list.length
    : kept.hidden;
  const rows = kept.list.filter((p) => {
    if (p.placeholder) return true;
    if (minLiq && (p.liquidity || 0) < minLiq) return false;
    if (hideFlat && !((p.txns.h24.buys || 0) + (p.txns.h24.sells || 0)))
      return false;
    return true;
  });
  sortFeedRows(rows);
  $("feed-list").innerHTML = rows.length
    ? rows
        .map((p) =>
          p.placeholder
            ? `<li class="row placeholder"><span class="tok"><i class="ph">${esc(p.symbol.slice(0, 2))}</i><span><b>${esc(
                p.symbol,
              )}</b><small>${esc(p.name)}${/sim launch|unlocks/.test(p.name) ? "" : ` · ${esc(p.why || `not live on ${CHAIN.key === "solana" ? "Solana" : "Base"} yet`)}`}</small></span></span>${p.axiomPool ? axiomDrop(p.axiomPool, p.symbol) : ""}</li>`
            : feedRow(p),
        )
        .join("")
    : `<li class="muted small pad">${feedWaiting ? `Loading ${esc(AREAS[state.feed] || "the list")}…` : state.feed === "watch" ? "Star a pair to add it here." : onEarly ? (state.feedPools.length ? "No coin is just starting to rise right now. This list checks again every 10 seconds." : "Looking for coins that just started rising…") : state.feed === "axiom" ? (isSim() || CHAIN.key !== "solana" ? "" : "Copy a coin's link on Axiom and paste it above. It opens here with live prices, ready for a practice trade.") : "No pairs match."}</li>`;
  $("axiom-add").hidden = state.feed !== "axiom";
  if (hidden)
    $("feed-list").insertAdjacentHTML(
      "beforeend",
      onEarly
        ? `<li class="muted small pad">Following ${hidden} more coin${hidden === 1 ? "" : "s"} that ${hidden === 1 ? "is" : "are"} falling, quiet, too small or already ran.</li>`
        : `<li class="muted small pad">🔻 ${hidden} falling or dead coin${hidden === 1 ? "" : "s"} hidden. <button class="link small" type="button" data-early-off>Show them</button></li>`,
    );
}
// Lists the 🌱 switch tidies. Search, Watchlist and PWE coins are his own
// choice of coins, so they always show everything.
const EARLY_FEEDS = ["new", "trending", "launch", "fomo"];
function setEarly(on) {
  state.early = on;
  store.set("pwe.early", on);
  $("early-on").checked = on;
  scan.next = 0;
  renderFeed();
  renderTop();
}

// ↕ Sort the coin list by any column header (desc → asc → off).
const SORT_KEYS = {
  token: (p) => (p.token?.symbol || "").toLowerCase(),
  check: (p) => researchVerdict(p.token?.address)?.total ?? -1,
  age: (p) => (p.createdAt ? Date.parse(p.createdAt) : -Infinity), // newest first
  liq: (p) => p.liquidity ?? -Infinity,
  mcap: (p) => p.marketCap ?? -Infinity,
  vol: (p) => p.volume?.h1 ?? -Infinity,
  m5: (p) => p.change?.m5 ?? -Infinity,
  h1: (p) => p.change?.h1 ?? -Infinity,
};
function sortFeedRows(rows) {
  const s = state.feedSort;
  const f = s && SORT_KEYS[s.key];
  if (f) {
    const sign = s.dir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (a.placeholder || b.placeholder)
        return (a.placeholder ? 1 : 0) - (b.placeholder ? 1 : 0);
      const x = f(a);
      const y = f(b);
      return (typeof x === "string" ? x.localeCompare(y) : x - y) * sign;
    });
  }
  for (const el of document.querySelectorAll(".feed-head [data-sort]")) {
    const on = s?.key === el.dataset.sort;
    el.classList.toggle("sorted", on);
    el.dataset.dir = on ? s.dir : "";
  }
}
function bindFeedSort() {
  document.querySelectorAll(".feed-head [data-sort]").forEach((el) =>
    el.addEventListener("click", () => {
      const key = el.dataset.sort;
      const cur = state.feedSort;
      // Text sorts A→Z first; numbers biggest (or newest) first.
      const first = key === "token" ? "asc" : "desc";
      const second = first === "asc" ? "desc" : "asc";
      state.feedSort =
        cur?.key !== key
          ? { key, dir: first }
          : cur.dir === first
            ? { key, dir: second }
            : null;
      store.set("pwe.feedSort", state.feedSort);
      renderFeed();
    }),
  );
}

let feedToken = 0;
let feedWaiting = false; // the list on screen hasn't answered yet
// Live lists: when two windows are open (⧉ split screen) they share one
// fetch through localStorage, so the free GeckoTerminal limit (about 10
// calls a minute for both) isn't spent twice and the lists stay current.
const FEED_SHARE_MS = 25_000;
function sharedFeed(kind, fetcher) {
  if (isSim()) return fetcher();
  const key = `pwe.feedShare.${state.source}.${CHAIN.key}.${kind}`;
  const had = store.get(key, null);
  if (had && Date.now() - had.at < FEED_SHARE_MS && Array.isArray(had.pools)) {
    feedAt = had.at;
    return Promise.resolve(had.pools);
  }
  return fetcher().then((pools) => {
    try {
      store.set(key, { at: Date.now(), pools });
    } catch {
      /* storage full: this window keeps its own copy */
    }
    return pools;
  });
}
// GeckoTerminal's line can hold a list for half a minute, and the tab stood
// empty all that time (measured 2026-12-28). After 4 s the same kind of list
// from DEX Screener stands in, and `later` runs once the real one is here.
async function quickFeed(kind, fn, later) {
  const main = sharedFeed(kind, () => market()[fn]());
  if (state.source !== "gecko" || !later) return main;
  main.catch(() => {}); // awaited below, or not needed any more
  const quick = new Promise((r) => setTimeout(r, 4000))
    .then(() => dexscreener[fn]())
    .catch(() => []);
  let standIn = true;
  const got = await Promise.race([
    main.then((l) => ((standIn = false), l)),
    quick.then((l) => (l.length ? l : main)),
  ]);
  if (standIn) main.then(later, () => {});
  return got;
}
let feedAt = 0; // when the list on screen was fetched
let rowsAt = 0; // when the rows' prices and % were last refreshed
const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
};
function paintFeedAge() {
  const el = $("feed-status");
  if (
    !el ||
    !feedAt ||
    feedWaiting ||
    !["early", "new", "trending", "watch"].includes(state.feed)
  )
    return;
  const live = !isSim();
  const last = Math.max(feedAt, rowsAt);
  const s = (Date.now() - last) / 1000;
  el.innerHTML = live
    ? `<b class="feed-live ${s > 45 ? "stale" : "on"}">● LIVE</b> prices ${ago(last)} ago · list ${ago(feedAt)} ago`
    : `<b class="feed-live sim">● SIM</b> updated ${ago(feedAt)} ago`;
}
// ⚡ Real-time rows (Eugenius, 2026-12-20 "the category is not in real
// time"): GeckoTerminal's free limit lets the list itself refresh only every
// 30-90 s, so every 10 s the rows' price, % change, buys/sells, volume and
// liquidity (and so their GR/RG code) are refreshed from DEX Screener, which
// allows many more calls. New coins still join the list on its own refresh.
// 📣 Buzz score 0–10 (Eugenius, 2026-12-21: "trade ones that has great
// traffic with X, sentiment, social media"). X posts can't be read without
// X's paid API, so it is built from what the data does show:
//   X/Twitter link +2 · Telegram +1 · website +1   (DEX Screener profile)
//   DEX Screener boosts +1 (+2 at 50+)             (paid promotion = attention)
//   trades last hour: 300+ +2, 100+ +1             (crowd)
//   buys ≥ 1.5× sells in 5 min +1 · 5m move > 0 +1 (sentiment of the flow)
function buzzScore(p) {
  if (!p) return { score: 0, parts: [] };
  const parts = [];
  const soc = p.links?.socials || [];
  const has = (re) => soc.some((x) => re.test(`${x.type} ${x.url}`));
  if (has(/twitter|x\.com/i)) parts.push(["X link", 2]);
  if (has(/telegram|t\.me/i)) parts.push(["Telegram", 1]);
  if ((p.links?.websites || []).length) parts.push(["website", 1]);
  if (p.boosts >= 50) parts.push([`${p.boosts} boosts`, 2]);
  else if (p.boosts > 0) parts.push([`${p.boosts} boosts`, 1]);
  const h1 = (p.txns?.h1?.buys || 0) + (p.txns?.h1?.sells || 0);
  if (h1 >= 300) parts.push([`${h1} trades/h`, 2]);
  else if (h1 >= 100) parts.push([`${h1} trades/h`, 1]);
  const b5 = p.txns?.m5?.buys || 0;
  const s5 = p.txns?.m5?.sells || 0;
  if (b5 >= 10 && b5 >= s5 * 1.5) parts.push([`${b5}/${s5} buys/sells 5m`, 1]);
  if (Number(p.change?.m5) > 0) parts.push(["rising 5m", 1]);
  const score = Math.min(
    10,
    parts.reduce((a, [, n]) => a + n, 0),
  );
  return { score, parts };
}
const buzzTag = (p) => {
  const b = buzzScore(p);
  return `<i class="buzz b${b.score >= 7 ? "hi" : b.score >= 4 ? "mid" : "lo"}" title="📣 Buzz ${b.score}/10: ${esc(b.parts.map(([w, n]) => `${w} +${n}`).join(", ") || "no social links or traffic seen")}. X posts are the separate 𝕏 flag">📣${b.score}</i>`;
};

const ROW_FIELDS = [
  "priceUsd",
  "change",
  "txns",
  "volume",
  "liquidity",
  "marketCap",
  "fdv",
  "links",
  "boosts",
];
let rowsBusy = false;
async function refreshFeedRows() {
  if (state.feed === "early") return loadFeed({ quiet: true });
  if (frozen() || isSim() || rowsBusy || state.source !== "gecko") return;
  if (!["new", "trending", "watch"].includes(state.feed)) return;
  const want = state.feedPools.filter((p) => !p.placeholder && p.pool);
  if (!want.length) return;
  rowsBusy = true;
  try {
    const fresh = await dexscreener
      .getPools(want.slice(0, 30).map((p) => p.pool))
      .catch(() => []);
    if (!fresh.length || frozen()) return;
    const by = new Map(fresh.map((f) => [String(f.pool).toLowerCase(), f]));
    let n = 0;
    for (const p of state.feedPools) {
      const f = by.get(String(p.pool).toLowerCase());
      if (!f) continue;
      for (const k of ROW_FIELDS) if (f[k] != null) p[k] = f[k];
      n++;
    }
    earlySee(state.feedPools);
    if (!n) return;
    rowsAt = Date.now();
    renderFeed();
    paintFeedAge();
  } finally {
    rowsBusy = false;
  }
}
async function loadFeed({ quiet = false } = {}) {
  if (quiet && frozen()) return;
  const mine = ++feedToken;
  if (!quiet) {
    $("feed-status").textContent = "Loading…";
    feedWaiting = !state.feedPools.length;
    if (feedWaiting) renderFeed();
  }
  // Only a list that is still empty needs a stand-in.
  const later = state.feedPools.length
    ? null
    : () => mine === feedToken && loadFeed({ quiet: true });
  try {
    let pools;
    let status = "";
    const t0 = Date.now();
    if (state.feed === "early") pools = await earlyCoins();
    else if (state.feed === "new")
      pools = await quickFeed("new", "newPools", later);
    else if (state.feed === "trending")
      pools = await quickFeed("trending", "trendingPools", later);
    else if (state.feed === "watch")
      pools = await market().getPools(state.watch.map((w) => w.pool));
    else if (state.feed === "pwe") pools = await loadPweCoins();
    else if (state.feed === "launch") pools = await launchFeed(later);
    else if (state.feed === "axiom")
      ({ pools, status } = await loadAxiomFeed());
    else if (state.feed === "pwelaunch") {
      pools = await pweLaunchFeed();
      status = isSim()
        ? `${pools.filter((p) => !p.placeholder).length} of ${pools.length} launched · ${pools.filter((p) => ewDone.includes(p.token?.address)).length} finished their waves · simulated, practice only`
        : 'Your PWE coins haven\'t launched for real. Pick "PWE coins only (simulated)" under Data to trade their practice launches here.';
    } else if (state.feed === "fomo")
      ({ pools, status } = await loadFomoFeed());
    else return; // search results stay until the user picks another tab
    if (mine !== feedToken || (quiet && frozen())) return;
    feedWaiting = false;
    pools = inArea(pools, state.feed);
    state.feedPools = pools;
    if (state.feed !== "early") earlySee(pools);
    renderFeed();
    if (feedAt < t0) feedAt = Date.now();
    if (status) $("feed-status").textContent = status;
    else if (state.feed === "launch")
      $("feed-status").textContent =
        `${pools.length} launches under ${state.launch.maxAgeHours}h, biggest first push first. Open a coin for the full launch check.`;
    else paintFeedAge();
  } catch (err) {
    if (mine !== feedToken) return;
    feedWaiting = false;
    if (!quiet) renderFeed();
    $("feed-status").textContent = err.message;
  }
}

// 🔺 Axiom tab (Eugenius, 2026-12-28: paper trade Axiom's coins too). Axiom has
// no public list a page may read, so these are the coins he finds there and
// pastes the link of. Nothing is sent to Axiom.
const AXIOM_MAX = 30;
state.axiomCoins = store.get("pwe.axiom.coins", []); // [{ pool, symbol, name }]
const saveAxiom = () => store.set("pwe.axiom.coins", state.axiomCoins);
const axiomDrop = (pool, symbol) =>
  `<button type="button" class="star" data-axdrop="${esc(pool)}" title="Take ${esc(symbol)} off this list. A practice trade on it stays open" aria-label="Take ${esc(symbol)} off the Axiom list">✕</button>`;
// DEX Screener first: GeckoTerminal's line is the slow one.
async function axiomPools() {
  const want = state.axiomCoins.map((c) => c.pool);
  if (!want.length || !isSol()) return [];
  const got = await dexscreener.getPools(want).catch(() => []);
  const have = new Set(got.map((p) => p.pool));
  const left = want.filter((a) => !have.has(a));
  if (left.length) got.push(...(await api.getPools(left).catch(() => [])));
  const by = new Map(got.map((p) => [p.pool, p]));
  return state.axiomCoins.map(
    (c) =>
      by.get(c.pool) || {
        placeholder: true,
        axiomPool: c.pool,
        symbol: c.symbol,
        name: c.name || c.symbol,
        why: "no price right now",
      },
  );
}
async function loadAxiomFeed() {
  if (isSim())
    return {
      pools: [],
      status: "Axiom coins are real. Switch Data to GeckoTerminal to use them.",
    };
  if (CHAIN.key !== "solana")
    return {
      pools: [],
      status: "Axiom coins are on Solana. Switch the chain to Solana.",
    };
  const pools = await axiomPools();
  const n = pools.length;
  return {
    pools,
    status: n
      ? `${n} coin${n === 1 ? "" : "s"} you added from Axiom · live prices`
      : "Axiom has no public list to read, so paste the coins you find there",
  };
}
// The pool of a pasted address, which may be the pool's own or the coin's.
async function poolOf(address) {
  for (const src of [dexscreener, api]) {
    const own = await src.getPool(address).catch(() => null);
    if (own) return own;
    const best = (await src.tokenPools(address).catch(() => []))[0];
    if (best) return best;
  }
  return null;
}
async function addAxiomCoin(text) {
  const say = (t) => ($("feed-status").textContent = t);
  const c = coinFromText(text);
  if (!c)
    return say("That isn't a coin link. Copy the coin's page link on Axiom");
  if (isSim())
    return say(
      "Axiom coins are real. Switch Data to GeckoTerminal, then paste it again",
    );
  if (c.chain !== "solana" || CHAIN.key !== "solana")
    return say("Axiom coins are on Solana. Switch the chain to Solana first");
  const mine = ++feedToken;
  say("Looking the coin up…");
  const p = await poolOf(c.address);
  if (!p) {
    if (mine === feedToken)
      say("No price for this coin yet. Brand-new coins take about a minute");
    return;
  }
  state.axiomCoins = [
    { pool: p.pool, symbol: p.token.symbol, name: p.token.name },
    ...state.axiomCoins.filter((x) => x.pool !== p.pool),
  ].slice(0, AXIOM_MAX);
  saveAxiom();
  feedCache.delete("axiom");
  $("axiom-link").value = "";
  if (mine !== feedToken) return; // he went on to another list meanwhile
  scanPause("you opened a coin");
  selectPool({ ...p, area: "axiom" });
  document.querySelector('.tab[data-feed="axiom"]').click();
}
function bindAxiom() {
  $("axiom-add").addEventListener("submit", (e) => {
    e.preventDefault();
    addAxiomCoin($("axiom-link").value);
  });
}

// 🔥 FOMO tab: coins the top FOMO traders hold (Eugenius, 2026-12-22 "add
// fomo in the pwe"). The switch hides the tab and stops its wallet reads.
state.fomoOn = store.get("pwe.fomo.on", true);
async function loadFomoFeed() {
  if (isSim())
    return {
      pools: [],
      status:
        "FOMO traders hold real coins. Switch Data to GeckoTerminal to see them.",
    };
  if (CHAIN.key !== "solana")
    return {
      pools: [],
      status:
        "FOMO traders are followed on Solana. Switch the chain to Solana.",
    };
  return fomoFeed(() => {
    if (state.feed === "fomo") loadFeed({ quiet: true });
  });
}
function applyFomo() {
  const tab = document.querySelector('.tab[data-feed="fomo"]');
  tab.hidden = !state.fomoOn;
  $("fomo-on").checked = state.fomoOn;
  if (!state.fomoOn) stopFomo();
  if (!state.fomoOn && state.feed === "fomo")
    document.querySelector('.tab[data-feed="new"]').click();
}
function bindFomo() {
  $("fomo-on").addEventListener("change", (e) => {
    state.fomoOn = e.target.checked;
    store.set("pwe.fomo.on", state.fomoOn);
    applyFomo();
  });
  applyFomo();
}

// New launches inside the launch window, strongest first push (1h change) first.
function launchScan(pools) {
  const maxMs = state.launch.maxAgeHours * 3.6e6;
  return pools
    .filter((p) => p.createdAt && Date.now() - Date.parse(p.createdAt) <= maxMs)
    .sort(
      (a, b) =>
        (b.pweFeatured ? 1 : 0) - (a.pweFeatured ? 1 : 0) ||
        (b.pweSim ? 1 : 0) - (a.pweSim ? 1 : 0) ||
        (b.change.h1 ?? -1e9) - (a.change.h1 ?? -1e9),
    );
}
// 🚀 Launch scan feed; with PWE launch practice on, every simulated PWE coin
// that has launched is listed too, at the top (Eugenius, 2026-12-19).
async function launchFeed(later = null) {
  const pools = [...(await quickFeed("new", "newPools", later))];
  if (isSim() && sim.info().pwe) {
    const now = Date.now() / 1000;
    const have = new Set(pools.map((p) => p.pool));
    for (const c of sim.pweLaunches()) {
      if (c.launch > now || have.has(c.pool)) continue;
      const p = await sim.getPool(c.pool);
      if (p) pools.push(p);
    }
  }
  return launchScan(pools);
}

// 🚀 Launch only (Eugenius, 2026-12-28: "add PWE coins to launch only category
// and close it after my Elliott wave trades"): the simulated PWE launches and
// nothing else. While this list is open Auto buys from it alone, and a coin
// that went through its waves stays listed, marked as finished.
const pweLaunchFeed = async () =>
  isSim() && sim.info().pwe ? loadPweCoins() : [];

async function loadPweCoins() {
  const out = [];
  // 🚀 Simulator with PWE launch practice: the simulated launches (upcoming
  // ones as "launches at …" rows).
  if (isSim() && sim.info().pwe) {
    const now = Date.now() / 1000;
    const hm = (t) =>
      new Date(t).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
    const live = new Map(sim.pweLaunches().map((c) => [c.symbol, c]));
    for (const d of sim.pweSchedule()) {
      const c = live.get(d.symbol);
      const pool = c && c.launch <= now ? await sim.getPool(c.pool) : null;
      out.push(
        pool || {
          placeholder: true,
          symbol: d.symbol,
          name: c
            ? `${d.name} · sim launch at ${hm(c.launch * 1000)}${d.today ? " · today's launch" : ""}`
            : `${d.name} · day ${d.day + 1}: unlocks ${new Date(d.unlockAt).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}`,
          address: "",
        },
      );
    }
    return out;
  }
  for (const coin of creatorCoins()) {
    if (!isChainAddress(coin.address)) {
      out.push({ placeholder: true, ...coin });
      continue;
    }
    const pools = await market().tokenPools(normAddr(coin.address));
    if (pools[0]) out.push(pools[0]);
    else out.push({ placeholder: true, ...coin });
  }
  return out;
}

async function runSearch(query) {
  let q = query.trim();
  if (!q) return;
  // A pasted link: an Axiom one goes to the 🔺 Axiom list, any other site's is
  // looked up by the address in it.
  const link = coinFromText(q);
  if (link?.axiom) return addAxiomCoin(q);
  if (link) q = link.address;
  feedToken++;
  feedWaiting = false;
  state.feed = "search";
  document
    .querySelectorAll(".tab")
    .forEach((t) => t.classList.remove("active"));
  $("feed-status").textContent = "Searching…";
  try {
    let pools = [];
    if (isChainAddress(q)) {
      pools = await market().tokenPools(normAddr(q));
      if (!pools.length) {
        const pool = await market().getPool(normAddr(q));
        if (pool) pools = [pool];
      }
    } else {
      pools = await market().searchPools(q);
    }
    state.feedPools = pools;
    renderFeed();
    $("feed-status").textContent =
      `${pools.length} result${pools.length === 1 ? "" : "s"} for “${q}”`;
    if (pools.length && isChainAddress(q)) selectPool(pools[0]);
  } catch (err) {
    $("feed-status").textContent = err.message;
  }
}

function toggleWatch(poolAddr) {
  const i = state.watch.findIndex((w) => w.pool === poolAddr);
  if (i >= 0) state.watch.splice(i, 1);
  else {
    const p =
      state.feedPools.find((x) => x.pool === poolAddr) || state.selected;
    if (p)
      state.watch.push({
        pool: p.pool,
        token: p.token.address,
        symbol: p.token.symbol,
      });
  }
  store.set("pwe.watch", state.watch);
  renderFeed();
  renderHead();
}

// ---------- selected token ----------
// 🔺 Opens the coin on Axiom in a new tab; empty when off or not on Solana.
function axiomLink(coin, symbol, label) {
  const url = state.axiom ? axiomUrl(coin) : null;
  return url
    ? `<a class="axiom-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Open ${esc(symbol)} on Axiom in a new tab" aria-label="Open ${esc(symbol)} on Axiom">${label}</a>`
    : "";
}
function renderHead() {
  const p = state.selected;
  if (!p) return;
  const img = safeImageUrl(p.token.image);
  const watched = state.watch.some((w) => w.pool === p.pool);
  $("token-head").innerHTML = `
    <div class="th-main">
      ${img ? `<img src="${esc(img)}" alt="" />` : `<i class="ph big">${esc(p.token.symbol.slice(0, 2))}</i>`}
      <div>
        <h2>${esc(p.token.symbol)} <small>${esc(p.token.name)}</small>
          <button class="star${watched ? " on" : ""}" data-star="${esc(p.pool)}" aria-label="Toggle watchlist">★</button></h2>
        <div class="addr">
          <button class="link" data-copy="${esc(p.token.address)}" title="Copy token address">${esc(shortAddr(p.token.address))} ⧉</button>
          ${
            p.sim
              ? `<span class="sim-tag">${p.pweFeatured ? "⭐ MAIN ATTRACTION · " : ""}${p.pweSim ? "🚀 PWE LAUNCH PRACTICE · " : ""}SIMULATED · ${p.chain === "solana" ? "Solana" : "Base"}</span>`
              : `<a href="${CHAIN.explorer}/token/${esc(p.token.address)}" target="_blank" rel="noopener">${CHAIN.key === "solana" ? "Solscan" : "Basescan"}</a>
          <a href="https://www.geckoterminal.com/${CHAIN.geckoNetwork}/pools/${esc(p.pool)}" target="_blank" rel="noopener">GeckoTerminal</a>
          <a href="https://dexscreener.com/${CHAIN.dexscreenerChain}/${esc(p.pool)}" target="_blank" rel="noopener">DEX Screener</a>
          ${axiomLink({ chain: CHAIN.key, pool: p.pool, token: p.token.address, sim: p.sim }, p.token.symbol, "🔺 Axiom")}`
          }
          <span class="muted">${esc(p.dex)} · ${esc(p.token.symbol)}/${esc(p.pair.symbol)}</span>
        </div>
      </div>
      <div class="price"><b>${fmtPrice(p.priceUsd)}</b><span class="${pctClass(p.change.h24)}">${fmtPct(p.change.h24)} 24h</span></div>
    </div>
    <div class="stats">
      <div><small>Market cap</small><b>${fmtUsd(p.marketCap)}</b></div>
      <div><small>Liquidity</small><b>${fmtUsd(p.liquidity)}</b></div>
      <div><small>Vol 24h</small><b>${fmtUsd(p.volume.h24)}</b></div>
      <div><small>Buys / sells 24h</small><b><span class="up">${p.txns.h24.buys ?? "–"}</span> / <span class="down">${p.txns.h24.sells ?? "–"}</span></b></div>
      <div><small>Pair age</small><b>${fmtAge(p.createdAt)}</b></div>
      <div><small>5m · 1h · 6h</small><b><span class="${pctClass(p.change.m5)}">${fmtPct(p.change.m5)}</span> · <span class="${pctClass(
        p.change.h1,
      )}">${fmtPct(p.change.h1)}</span> · <span class="${pctClass(p.change.h6)}">${fmtPct(p.change.h6)}</span></b></div>
      ${forecastCard(p)}
    </div>`;

  const warnings = [];
  const ageH = p.createdAt
    ? (Date.now() - Date.parse(p.createdAt)) / 3.6e6
    : null;
  if (ageH !== null && ageH < RISK.youngPoolHours)
    warnings.push(
      `New pair (under ${RISK.youngPoolHours}h old): info only, it does not block a buy.`,
    );
  if ((p.liquidity ?? 0) < RISK.lowLiquidityUsd)
    warnings.push(
      `Liquidity is below ${fmtUsd(RISK.lowLiquidityUsd)}; prices can move sharply.`,
    );
  if (p.txns.h24.buys > 20 && !p.txns.h24.sells)
    warnings.push("No sells in 24h despite buys: the token may block selling.");
  $("risk").hidden = !warnings.length;
  $("risk").textContent = warnings.length ? "⚠ " + warnings.join(" ") : "";
}

// auto: Auto opened it, not you.
async function selectPool(p, { auto = false } = {}) {
  if (state.selected?.pool !== p.pool) {
    oldRows = rowsKey(engine().rows);
    // The last coin's candles go now, not when the new ones arrive: a trade
    // opened in between was closed at the LAST coin's price (a paper buy ended
    // at a false +576% within a second on live data, 2026-12-28).
    lastRows = [];
  }
  state.selected = p;
  chartPost(p);
  scan.since = Date.now();
  scan.freed = scan.held = scan.decided = "";
  if (!auto) focusPick(p.pool);
  lastLivePx = null;
  lastCall = null;
  syncBook();
  state.tradeBuf = new Map();
  state.tradesSince = null;
  lowRows = [];
  state.sigSeen = new Set();
  state.gate = null;
  lastLaunch = null;
  clearLaunchLines();
  $("launch-score").textContent = "";
  $("launch-parts").innerHTML = "";
  $("launch-gate").hidden = true;
  $("launch-buy").hidden = true;
  $("launch-state").textContent = "Checking the launch…";
  quantum?.reset(p.token.symbol, p.pool);
  history.replaceState(
    null,
    "",
    p.sim
      ? `?sim=1#pool=${p.pool}`
      : location.pathname + coinLink(location.search, CHAIN.key, p.pool),
  );
  document.title = `${p.token.symbol} · PWE Terminal`;
  renderHead();
  renderFeed();
  resetTradeInputs();
  renderTradeToken();
  loadChart();
  loadTrades();
  refreshTokenBalance();
  crossCheck();
  runLaunch();
  researchLast = null;
  renderResearch();
  setTimeout(
    () => {
      if (state.selected?.pool === p.pool) runResearch(p).catch(() => {});
    },
    isSim() ? 1500 : 4_000,
  );
  mtfFrames = null;
  // Let the chart, trades and launch check load first; then the longer timeframes.
  const wait = isSim() ? 500 : auto ? 14_000 : 8_000;
  mtfAfter = Date.now() + wait;
  setTimeout(loadMtf, wait + 100);
  emit("select", { pool: p });
}

// Shows the same pool's numbers from the other data source, so the two can be compared.
async function crossCheck() {
  const p = state.selected;
  const el = $("xsrc");
  if (!p) return;
  if (p.sim) {
    el.innerHTML = p.pweSim
      ? `<span class="sim-tag">SIMULATED</span> 🚀 Practice launch of your ${esc(p.token.symbol)} (2 SOL pool, random fate). Not your real token: nothing is deployed or sent to any chain. Auto may trade it here to show how the algorithms behave; your real PWE coins stay watch-only.`
      : `<span class="sim-tag">SIMULATED</span> Practice coin on ${p.chain === "solana" ? "Solana" : "Base"} (sim). Not a real token; trades use the ${esc(nativeSym())} practice wallet.`;
    return;
  }
  const otherKey = state.source === "dexscreener" ? "gecko" : "dexscreener";
  const other = SOURCES[otherKey];
  el.textContent = `Checking ${other.name}…`;
  try {
    const q = await other.mod.getPool(p.pool);
    if (state.selected?.pool !== p.pool) return;
    el.innerHTML = q
      ? `<span>${esc(other.name)}:</span><span>Price <b>${fmtPrice(q.priceUsd)}</b></span><span>Liq <b>${fmtUsd(q.liquidity)}</b></span><span>MCap <b>${fmtUsd(
          q.marketCap,
        )}</b></span><span>Vol 24h <b>${fmtUsd(q.volume.h24)}</b></span><span>Buys/sells 24h <b>${q.txns.h24.buys ?? "–"}/${q.txns.h24.sells ?? "–"}</b></span>`
      : `${esc(other.name)} has no data for this pair yet.`;
  } catch {
    // The second source is only a comparison: if it can't answer, leave it out.
    if (state.selected?.pool === p.pool) el.textContent = "";
  }
}

async function refreshPool() {
  if (!state.selected) return;
  try {
    const fresh = await market().getPool(state.selected.pool);
    if (fresh && fresh.pool === state.selected?.pool) {
      state.selected = { ...fresh, area: state.selected.area };
      renderHead();
    }
  } catch {
    /* next tick retries */
  }
}

// ---------- chart ----------
let chart, candles, volumes;
const AFTER_CLOSE_S = 120; // a closed trade stays in full view this long
const TRADE_ROOM_RIGHT = 90; // pixels free after the newest candle in a trade
const RIGHT_GAP = 14; // bars of space after the latest candle
let shownCount = 0; // candles currently on the chart
let shownTimes = []; // their times, oldest first
let fullPlan = false; // double-click: show the whole plan, TP3 to stop
// The current price sits in the middle of the chart: on for every new chart and
// after a double-click or ◎ Live, off while you drag the price up or down.
let centered = true;
let tradeFrom = Infinity; // when that trade was bought, in seconds
let tradeHeld = false;
let planShown = false; // no trade: the view starts at the plan's entry
let tradeView = false; // the chart shows a trade, from its buy to now
let currentPx = null; // the newest candle's price
let fittedFor = ""; // the chart that was fitted when it opened
let autoFitFocus = null; // { lo, hi } prices auto-fit keeps on screen
let autoFitKey = "";

// Pixels to keep free left of the buy candle, so the drawing tools and the
// cards on the left side of the chart don't cover it (Eugenius, 2026-12-29:
// "show buy and current candles"). Grows within a trade, never shrinks, so the
// chart doesn't jump.
let buyRoomNow = { id: "", px: 0 };
function buyRoom(pool, candle) {
  const id = `${pool}|${tradeFrom}`;
  if (buyRoomNow.id !== id) buyRoomNow = { id, px: 0 };
  const c = $("chart").getBoundingClientRect();
  // The candle and the ENTRY BUY mark under it.
  const top = c.top + (candles.priceToCoordinate(candle?.high) ?? 0) - 10;
  const bottom =
    c.top + (candles.priceToCoordinate(candle?.low) ?? c.height) + 80;
  let px = 0;
  for (const el of document.querySelectorAll([".draw-bar", ...CARD_SEL])) {
    const r = el.getBoundingClientRect();
    if (!r.width || r.left - c.left > c.width * 0.1) continue;
    const covers = top < r.bottom && bottom > r.top;
    // A card wider than a third of the chart would leave no room to trade.
    if (covers && r.right - c.left < c.width / 3)
      px = Math.max(px, r.right - c.left + 12);
  }
  buyRoomNow.px = Math.max(buyRoomNow.px, px, 24);
  return buyRoomNow.px;
}
// The same on the right: the 📋 Trade plan opens there, over the newest candle.
let liveRoomNow = { id: "", px: 0 };
function liveRoom(pool, candle) {
  const id = `${pool}|${tradeFrom}`;
  if (liveRoomNow.id !== id) liveRoomNow = { id, px: 0 };
  const c = $("chart").getBoundingClientRect();
  const width = chart.timeScale().width();
  const right = c.left + width;
  const top = c.top + (candles.priceToCoordinate(candle?.high) ?? 0) - 10;
  const bottom =
    c.top + (candles.priceToCoordinate(candle?.low) ?? c.height) + 10;
  let px = Math.min(TRADE_ROOM_RIGHT, width * 0.1);
  for (const el of document.querySelectorAll(CARD_SEL)) {
    const r = el.getBoundingClientRect();
    if (!r.width || right - r.right > width * 0.1) continue;
    const covers = top < r.bottom && bottom > r.top;
    if (covers && r.left < right && right - r.left < width / 3)
      px = Math.max(px, right - r.left + 12);
  }
  liveRoomNow.px = Math.max(liveRoomNow.px, px);
  return liveRoomNow.px;
}

// 📌 Auto-fit: what a double-click does, done for you every 1.5 s. Shows the
// candles from your open practice buy (or the latest BUY marker) up to the
// live price, and keeps the entry price and the live price on the scale.
// A drag pauses it for 10 s.
// once: also with 📌 off. trade: only when there is a trade to show.
function autoFitTick({ once = false, trade = false } = {}) {
  drawBuyLine();
  drawFib();
  if (!(state.autoFit || once || trade) || !chart || !shownTimes.length) return;
  if (Date.now() - lastDragAt < 10_000) return;
  const p = state.selected;
  if (!p) return;
  const held = paper
    .holdings()
    .find((h) => h.amount > 0n && h.address === p.token.address);
  const last = candles?.data?.()?.at(-1)?.close;
  let entry = null;
  let start = null;
  if (held) {
    const units = Number(held.amount) / 10 ** (held.decimals ?? 18);
    entry = units > 0 && held.costUsd > 0 ? held.costUsd / units : null;
    if (held.openedAt) start = Math.floor(Date.parse(held.openedAt) / 1000);
  } else {
    // A trade that just closed stays in view, from its buy.
    const t = newestTrade(
      paper.history().filter((x) => x.token === p.token.address),
    );
    if (t?.to && Date.now() / 1000 - t.to < AFTER_CLOSE_S)
      start = Math.floor(t.from);
  }
  // The whole move from the buy to now fills the chart, up and down as well
  // (Eugenius, 2026-12-29: "so i can see the total chart movements").
  // No trade: from the entry of the plan on the chart (Eugenius, 2026-12-29:
  // "scale it to see entry to current coin rate").
  const plan = start === null ? planEntry() : null;
  planShown = Boolean(plan);
  if (plan) {
    start = plan.entryTime;
    entry = plan.entry;
  }
  tradeView = start !== null;
  tradeHeld = Boolean(held);
  tradeFrom = start ?? Infinity;
  if (trade && !tradeView) return;
  if (start === null) {
    const buys = baseMarkers
      .filter((m) => /BUY/.test(m.text || ""))
      .map((m) => m.time);
    if (buys.length) start = Math.max(...buys);
  }
  // The next take-profit line stays on screen too, except in a trade's own
  // view, where a far target would squash its candles.
  const st =
    held && !tradeView
      ? state.stops[stopId(paper.bookKey(), p.token.address)]
      : null;
  const nextTp = st?.tps?.[st.tpHit || 0] || 0;
  if (entry && last > 0)
    autoFitFocus = {
      lo: Math.min(entry, last) * (tradeView ? 1 : 0.995),
      hi: Math.max(entry, last, nextTp) * (tradeView ? 1 : 1.005),
    };
  else autoFitFocus = null;
  // The candle it was bought on: the last one that started by then.
  let idx =
    start === null
      ? Math.max(0, shownCount - 60)
      : Math.max(
          0,
          shownTimes.findLastIndex((t) => t <= start),
        );
  // Keep at least 20 candles on screen so it never zooms in too far.
  idx = Math.min(idx, Math.max(0, shownCount - 20));
  const { from, to } = tradeView
    ? viewWithRoom(
        idx,
        shownCount - 1,
        chart.timeScale().width(),
        buyRoom(p.pool, candles.data()[idx]),
        liveRoom(p.pool, candles.data().at(-1)),
      )
    : { from: Math.max(-1, idx - 4), to: shownCount - 1 + RIGHT_GAP };
  const key = `${p.pool}|${tradeView}|${from}|${to}|${autoFitFocus?.lo}|${autoFitFocus?.hi}`;
  if (key === autoFitKey) return;
  autoFitKey = key;
  centered = true; // also after a drag, once its 10 s are over
  fitPrice();
  chart.timeScale().setVisibleLogicalRange({ from, to });
  candles.applyOptions({});
}
// For tests and the console: what auto-fit sees.
window.pweQ = () => api.apiQueueStats();
window.pweRows = () => lastRows.slice(-8);
window.pweScan = () => ({
  busy: scan.busy,
  next: scan.next - Date.now(),
  paused: scan.pausedUntil - Date.now(),
  why: scan.why,
});
window.pweRug = () => (state.selected ? rugGate(state.selected) : null);
window.pweSmart = async () =>
  state.selected && ((await smartBlock(state.selected)) || "may buy");
window.pweWhy = () => {
  const m = {};
  for (const x of autoWhy) m[x.why] = (m[x.why] || 0) + 1;
  return m;
};
window.pweFib = () => ({
  n: lastRows.length,
  fib: lastFib,
  sw: fibm.swing(lastRows),
});
window.pweFlash = (side) =>
  announceFlash({ side, time: Math.floor(Date.now() / 1000), price: 0 });
window.pweFit = () => ({
  times: [shownTimes[0], shownTimes.at(-1), shownCount],
  vis: chart?.timeScale().getVisibleLogicalRange(),
  focus: autoFitFocus,
  key: autoFitKey,
  centered,
  trade: tradeView,
  held: tradeHeld,
  plan: planShown,
  buy: shownTimes.findLastIndex((t) => t <= tradeFrom),
  buyX: chart
    ?.timeScale()
    .logicalToCoordinate(shownTimes.findLastIndex((t) => t <= tradeFrom)),
  buyY: candles?.priceToCoordinate(
    candles.data()[shownTimes.findLastIndex((t) => t <= tradeFrom)]?.low ?? 0,
  ),
  marks: baseMarkers
    .map((m) => m.text)
    .filter((t) => /ENTRY BUY|Entry Buy|YOU SELL/.test(t)),
  room: buyRoomNow.px,
  roomRight: liveRoomNow.px,
  width: chart?.timeScale().width(),
  liveX: chart?.timeScale().logicalToCoordinate(shownCount - 1),
  fakes: fakeDrawn,
  n: shownCount,
  ...fitSpan(
    candles,
    chart,
    shownCount,
    autoFitFocus ? [autoFitFocus.lo, autoFitFocus.hi] : [],
  ),
  px: currentPx,
  y: currentPx ? candles?.priceToCoordinate(currentPx) : null,
  h: chart ? $("chart").clientHeight - chart.timeScale().height() : 0,
});
// 📐 Fibonacci levels on the chart (and in Auto's entry and TPs when on).
let fibLines = [];
let fibKey = "";
let lastFib = null;
function setFib(on) {
  state.fib = on;
  store.set("pwe.fib", on);
  for (const b of document.querySelectorAll("[data-fib]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  fibKey = "";
  drawFib();
  toast(
    on
      ? "📐 Fibonacci on: Auto buys only in the 0.5-0.786 zone, TPs at the swing high, 1.272 and 1.618"
      : "📐 Fibonacci off: back to the strategy's own entry and TPs",
    "soft",
  );
}
function drawFib() {
  if (!candles) return;
  lastFib = state.fib && lastRows.length >= 6 ? fibm.fibPlan(lastRows) : null;
  const key = lastFib
    ? `${state.selected?.pool}|${lastFib.low}|${lastFib.high}`
    : "";
  if (key === fibKey) return;
  fibKey = key;
  for (const l of fibLines) candles.removePriceLine(l);
  fibLines = [];
  if (!lastFib) return;
  for (const l of lastFib.levels) {
    const zone = l.k >= fibm.ENTRY_ZONE[0] && l.k <= fibm.ENTRY_ZONE[1];
    fibLines.push(
      candles.createPriceLine({
        price: l.price,
        color: l.kind === "extend" ? "#c084fc" : zone ? "#f5c04a" : "#94a3b8",
        lineWidth: zone ? 2 : 1,
        lineStyle: l.kind === "extend" ? 0 : 3,
        axisLabelVisible: zone || l.kind === "extend",
        title: `📐 ${l.k}${zone ? " entry" : ""}${l.kind === "extend" ? " ext" : ""}`,
      }),
    );
  }
}

// ⚡ Scalpi Pro (from Eugenius's Pakwone desk): VWAP, EMA 34/89 and the
// opening range on the chart, LONG/SHORT arrows where 3 of 4 checks line up.
// A chart reading for now; it doesn't trade by itself.
let scalpiSeries = null;
let lastScalpi = null; // on the chart
let autoScalpi = null; // on the candles Auto reads
let scalpiLines = [];
// 🎙 PWE Podcast ---------------------------------------------------------------
const podMem = {};
let podEvents = [];
let podLast = null; // last segment shown in the transcript
function podcastEvent(message, sound) {
  if (!state.podcast) return;
  const kind =
    sound === "buy"
      ? "buy"
      : sound === "profit"
        ? "win"
        : sound === "loss"
          ? "loss"
          : sound === "sell"
            ? "sell"
            : sound === "extend"
              ? "extend"
              : null;
  if (!kind) return;
  const m = String(message);
  const sym =
    m.match(/\b[A-Z][A-Z0-9]{2,11}\b/)?.[0] || state.selected?.token.symbol;
  const pc = m.match(/([+−-]\d+(?:\.\d+)?)%/)?.[1];
  podEvents.push({
    kind,
    symbol: sym || "a coin",
    at: Date.now(),
    pnlPct: pc ? Number(pc.replace("−", "-")) : null,
  });
  podEvents = podEvents.slice(-6);
}
function podcastSnap() {
  const p = state.selected;
  const snap = {
    auto: !!state.sig.auto,
    tf: state.autoTf,
    lastSkip: state.sig.auto ? spoken(lastAutoWhy() || "") : "",
    events: podEvents,
  };
  const day = new Date().toDateString();
  const today = paper
    .closedFrom(journalBooks())
    .filter((t) => t.closedAt && new Date(t.closedAt).toDateString() === day);
  snap.todayPnl = today.reduce(
    (a, t) => a + (Number.isFinite(t.pnlUsd) ? t.pnlUsd : 0),
    0,
  );
  snap.todayTrades = paper.positions(today).length;
  if (!p) return snap;
  snap.symbol = p.token.symbol;
  const px = Number(p.priceUsd);
  if (lastLv?.pool === p.pool) {
    snap.strength = lastLv.st || null;
    snap.dayPos = lastLv.L?.dayPos;
    snap.abovePdh = lastLv.L?.abovePdh;
    snap.belowPdl = lastLv.L?.belowPdl;
    snap.buyShare = lastLv.buyShare;
    snap.momentum = lastLv.momentum;
  }
  // 📐 Geometric reasoner (Sophonics geometry + chart patterns + Pakwone).
  try {
    const geoRows = lastRows.filter((r) => r.close > 0);
    const A =
      lastSopho || (geoRows.length >= 10 ? sophonics.analyze(geoRows) : null);
    const at = px > 0 ? px : geoRows.at(-1)?.close;
    if (A && at > 0) {
      const c = A.confluence(at);
      const hp = A.patterns?.[0];
      const cp = autoPat().list[0];
      snap.geo = {
        score: c.score,
        hits: c.hits.map(spoken),
        harmonic: hp
          ? {
              name: hp.name,
              bullish: !!hp.bullish,
              complete: !!hp.complete,
              przPct: hp.prz > 0 ? (hp.prz / at - 1) * 100 : null,
            }
          : null,
        chartPattern: cp
          ? {
              name: cp.name,
              state: cp.state,
              targetPct: cp.target > 0 ? (cp.target / at - 1) * 100 : null,
            }
          : null,
        abcdPct: A.abcd?.target > 0 ? (A.abcd.target / at - 1) * 100 : null,
        pakwone: (() => {
          const m5 = Number(p.change?.m5);
          const ix = lastPak?.index?.tf?.m5?.change;
          if (!lastPak || !Number.isFinite(m5) || !Number.isFinite(ix))
            return null;
          const coinL = m5 - ix > 0.5 ? "G" : m5 - ix < -0.5 ? "R" : null;
          const usdL = pak.usdLetter(lastPak.index, "m5");
          return coinL && /^[GR]$/.test(usdL) ? coinL + usdL : null;
        })(),
      };
    }
  } catch (e) {
    snap.geoErr = String(e?.message || e);
  }
  try {
    const h = hype.hypeScore({ pool: p });
    if (Number.isFinite(h?.score)) {
      snap.hype = h.score;
      snap.hypeWord = spoken(hype.HYPE_WORD(h.score));
    }
  } catch {}
  const s = state.stops[stopId(paper.bookKey(), p.token.address)];
  if (s && s.entry > 0 && px > 0 && paper.tokenBalance(p.token.address) > 0n) {
    const lvS = shownStop(s);
    const tp = s.tps?.[s.tpHit || 0];
    snap.trade = {
      pnlPct: (px / s.entry - 1) * 100,
      nextTpPct: tp > px ? (tp / px - 1) * 100 : null,
      stopPct: lvS.level > 0 ? (lvS.level / px - 1) * 100 : null,
      trailing: !!lvS.trailing,
      tpHit: s.tpHit || 0,
      whiteRed: state.whiteRed !== false,
    };
  }
  return snap;
}
function podVoices() {
  const list = voiceList();
  const a = pickVoice(list) || list[0] || null;
  const en = list.filter((v) => /^en/i.test(v.lang));
  const b = en.find((v) => v !== a && v.name !== a?.name) || a;
  return [a, b];
}
function podcastSpeak(lines) {
  if (isMuted() || !voiceAvailable() || !announceAll()) return;
  const [va, vb] = podVoices();
  for (const l of lines) {
    const u = new SpeechSynthesisUtterance(spoken(l.text));
    const v = l.host ? vb : va;
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    // Same voice for both hosts: tell them apart by pitch.
    u.pitch = va === vb ? (l.host ? 0.8 : 1.2) : 1;
    u.rate = 1.02;
    u.volume = 0.95;
    speechSynthesis.speak(u);
  }
}
function renderPodcast() {
  const el = $("chart-podcast");
  if (!el) return;
  el.hidden = !state.podcast;
  if (!state.podcast) return;
  el.innerHTML =
    `<div class="pod-head">🎙 PWE Podcast <small>every 30 s · not advice</small></div>` +
    (podLast
      ? podLast.lines
          .map(
            (l) =>
              `<p class="pod-l h${l.host}"><b>${esc(podcast.HOSTS[l.host])}</b> ${esc(l.text)}</p>`,
          )
          .join("")
      : `<p class="pod-l">On air in a moment…</p>`);
}
function podcastTick() {
  if (!state.podcast) return;
  if (voiceAvailable() && (speechSynthesis.speaking || speechSynthesis.pending))
    return;
  const seg = podcast.segment(podcastSnap(), podMem);
  podEvents = [];
  if (!seg) return;
  podLast = seg;
  renderPodcast();
  podcastSpeak(seg.lines);
}
window.pwePod = () => podcastSnap();
// 🎵 Music ------------------------------------------------------------------
const music = new Music();
// A sound feature was switched on while the main switch is off: say why it is
// quiet instead of looking broken.
function soundOffHint() {
  if (isMuted())
    toast("🔇 Sound is off. Click “🔇 OFF” in the top bar to hear it", "soft");
}
function paintMusicBtn() {
  for (const b of document.querySelectorAll("[data-music]")) {
    b.classList.toggle("active", state.music);
    b.setAttribute("aria-pressed", String(state.music));
    b.textContent = `🎵 ${"▁▃▅"[state.musicVol] || "▁"}`;
  }
}
function setMusic(on) {
  state.music = on;
  store.set("pwe.music", on);
  paintMusicBtn();
  if (on) {
    music.setVolume(MUSIC_VOLS[state.musicVol] || MUSIC_VOLS[0]);
    musicTick();
    toast(
      "🎵 Trading music on: original music made in your browser, it follows the trade. Right-click 🎵 for volume",
      "soft",
    );
    soundOffHint();
  } else music.stop();
}
function setMusicVol(i) {
  state.musicVol = i;
  store.set("pwe.musicVol", i);
  music.setVolume(MUSIC_VOLS[i]);
  paintMusicBtn();
}
function musicTick() {
  if (!state.music || isMuted() || document.hidden) {
    if (music.playing) music.stop();
    return;
  }
  if (!music.playing) {
    music.setVolume(MUSIC_VOLS[state.musicVol] || MUSIC_VOLS[0]);
    music.start();
  }
  const p = state.selected;
  const s = p ? state.stops[stopId(paper.bookKey(), p.token.address)] : null;
  const px = Number(p?.priceUsd);
  const inTrade =
    !!s && s.entry > 0 && px > 0 && paper.tokenBalance(p.token.address) > 0n;
  const anyOpen = paper.holdings().some((h) => h.amount > 0n);
  music.setMood(
    moodFor({
      inTrade,
      pnlPct: inTrade ? (px / s.entry - 1) * 100 : null,
      armed: !!scan.fireNext || !!scan.emaPending || (!inTrade && anyOpen),
    }),
  );
  if (music.ctx?.state === "suspended") music.ctx.resume?.();
  music.duck(
    "speechSynthesis" in window &&
      (speechSynthesis.speaking || speechSynthesis.pending),
  );
}

function setLongExit(on, retr = state.longRetr) {
  state.longExit = on;
  state.longRetr = retr;
  store.set("pwe.longExit", on);
  store.set("pwe.longRetr", retr);
  for (const b of document.querySelectorAll("[data-longexit]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
    b.textContent = `📉 ${retr}%`;
  }
  toast(
    on
      ? `📉 Long exit on: closes under the ${retr}% retracement from the high, or on a pink / dark red candle. Practice only`
      : "📉 Long exit off: the earlier exits (trail, white→red hold) decide",
    "soft",
  );
}
function setPodcast(on) {
  state.podcast = on;
  store.set("pwe.podcast", on);
  for (const b of document.querySelectorAll("[data-podcast]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  if (!on && voiceAvailable()) speechSynthesis.cancel();
  podEvents = [];
  renderPodcast();
  if (on) {
    toast(
      "🎙 PWE Podcast on: Nova and Ace talk you through it every 30 seconds. Practice trades, not advice",
      "soft",
    );
    if (!announceAll())
      toast(
        "🎙 The podcast is text only while Announcements is set to Important only. To hear it, pick Everything in Settings",
        "soft",
      );
    soundOffHint();
    setTimeout(podcastTick, 800);
  }
}

// ▥ Side panel ---------------------------------------------------------------
const RAIL_IDS = [
  "chart-pnl",
  "chart-levels",
  "chart-podcast",
  "chart-cross",
  "chart-strat",
  "chart-badge",
  "pulley-box",
];
function setRail(on) {
  state.rail = on;
  store.set("pwe.rail", on);
  for (const b of document.querySelectorAll("[data-rail]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  syncRail();
}
function railWanted() {
  const a = $("chart-area");
  if (!state.rail || !a || !state.selected) return false;
  if (
    a.classList.contains("view-quantum") ||
    a.classList.contains("view-erp") ||
    a.classList.contains("cramped")
  )
    return false;
  // Split view keeps the Quantum panel on the right: the panel needs the
  // chart on its own (Chart view or full page) and room for it.
  const solo =
    a.classList.contains("view-candles") || a.classList.contains("fullpage");
  return solo && a.clientWidth >= 720;
}
// The status, P&L and order cards stand in a column on the 3D chart
// (Eugenius, 2026-12-26: "as in the 2D chart"). They are the same cards.
const DOCK_IDS = ["chart-badge", "chart-pnl", "quick-order"];
function syncDock() {
  const a = $("chart-area");
  const dock = $("c3-dock");
  const on = a.classList.contains("view-3d");
  if (on === !!dock.childElementCount) return;
  if (on) for (const id of DOCK_IDS) dock.append($(id));
  else a.append(...dock.children);
  // The menu row is hidden there: 🧠 Auto-pick goes beside the 3D view's picker.
  const pick = $("strat-auto");
  if (on) document.querySelector("#chart3d .c3-pick").after(pick);
  else $("tf-float").prepend(pick);
  renderChartStatus();
  renderChartPnl();
}
// Views without room for the chart's cards.
const noCards = (a) =>
  a.classList.contains("view-quantum") ||
  (a.classList.contains("view-erp") && !a.classList.contains("view-3d"));
function syncRail() {
  const a = $("chart-area");
  const rail = $("chart-rail");
  if (!a || !rail) return;
  const on = railWanted();
  // A change of view drops the class but leaves the panel open.
  if (on !== a.classList.contains("has-rail") || on === rail.hidden) {
    a.classList.toggle("has-rail", on);
    rail.hidden = !on;
    requestAnimationFrame(placeLivePrice);
    if (on) for (const id of RAIL_IDS) $(id) && rail.append($(id));
    else {
      for (const id of RAIL_IDS) $(id) && a.append($(id));
      $("chart-levels").hidden = true;
      renderCross();
      renderChartPnl();
    }
  }
  syncDock();
}

// 📊 Levels & strength card (in the side panel) + PDH/PDL/PWH/PWL lines.
const lvDaily = { pool: "", at: 0, rows: [], busy: false };
let lvLines = { series: null, key: "", objs: [] };
async function lvLoadDaily(p) {
  if (lvDaily.busy) return;
  if (lvDaily.pool === p.pool && Date.now() - lvDaily.at < 300_000) return;
  lvDaily.busy = true;
  try {
    const rows = await data()
      .ohlcv(p.pool, "1d", p.side, 1, whileOpen(p))
      .catch(() => null);
    if (state.selected?.pool !== p.pool) return;
    lvDaily.pool = p.pool;
    lvDaily.at = Date.now();
    lvDaily.rows = Array.isArray(rows) ? rows : [];
  } finally {
    lvDaily.busy = false;
  }
}
function lvDrawLines(L) {
  const want =
    state.levelLines && L && candles
      ? L.lines.filter((l) => ["pdh", "pdl", "pwh", "pwl"].includes(l.key))
      : [];
  const key = want.map((l) => `${l.key}:${l.price}`).join("|");
  if (lvLines.series === candles && lvLines.key === key) return;
  if (lvLines.series === candles)
    for (const o of lvLines.objs) {
      try {
        candles.removePriceLine(o);
      } catch {}
    }
  const TITLE = { pdh: "PDH", pdl: "PDL", pwh: "PWH", pwl: "PWL" };
  lvLines = {
    series: candles,
    key,
    objs: want.map((l) =>
      candles.createPriceLine({
        price: l.price,
        color: l.key.startsWith("pd") ? "#f0a020" : "#a77bff",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: TITLE[l.key],
      }),
    ),
  };
}
let lastLv = null;
let lvSel = { pool: "", at: 0 };
function renderLevels() {
  const el = $("chart-levels");
  const p = state.selected;
  if (!el) return;
  const show = !!p && $("chart-area")?.classList.contains("has-rail");
  if (!p) return lvDrawLines(null);
  // Day candles load 8 s after a coin is opened (not while Auto flips
  // through coins), so they don't crowd the chart's own requests.
  if (lvSel.pool !== p.pool) lvSel = { pool: p.pool, at: Date.now() };
  // Day candles wait until Auto stays on a coin: they would only hold up the
  // next coin's chart.
  if (Date.now() - lvSel.at > (lookingOnly(p) ? 20_000 : 8_000)) lvLoadDaily(p);
  const px = Number(p.priceUsd);
  const L = lvDaily.pool === p.pool ? lv.computeLevels(lvDaily.rows, px) : null;
  lvDrawLines(L);
  el.hidden = !show;
  const ixH1 = lastPak?.index?.tf?.h1?.change;
  const cH1 = Number(p.change?.h1);
  const b = Number(p.txns?.h1?.buys);
  const sl = Number(p.txns?.h1?.sells);
  const st = lv.strength({
    vsIndex:
      Number.isFinite(cH1) && Number.isFinite(ixH1) ? cH1 - ixH1 : undefined,
    rsi: lv.rsi(lastRows) ?? undefined,
    momentum: birdMomentum(lastRows)?.m,
    buyShare: b + sl > 0 ? b / (b + sl) : undefined,
    dayPos: L?.dayPos ?? undefined,
  });
  lastLv = {
    pool: p.pool,
    L,
    st,
    buyShare: b + sl > 0 ? b / (b + sl) : null,
    momentum: birdMomentum(lastRows)?.m ?? null,
  };
  if (!show) return;
  const pctTxt = (v) =>
    Number.isFinite(v)
      ? `<i class="${v > 0 ? "up" : v < 0 ? "down" : ""}">${v > 0 ? "+" : ""}${Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)}%</i>`
      : "<i>–</i>";
  const bar = (f, cls = "") =>
    Number.isFinite(f)
      ? `<span class="lv-bar ${cls}"><b style="left:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%"></b></span>`
      : `<span class="lv-bar"></span>`;
  let ladder = "";
  if (L) {
    const rows = [...L.lines];
    const at = rows.findIndex((l) => l.price < px);
    rows.splice(at < 0 ? rows.length : at, 0, { key: "px", price: px });
    ladder = rows
      .map((l) =>
        l.key === "px"
          ? `<div class="lv-row lv-now"><span>▶ Price</span><b>${fmtPrice(px)}</b><i></i></div>`
          : `<div class="lv-row lv-${l.key.startsWith("pw") ? "pw" : l.key.startsWith("pd") ? "pd" : l.key.startsWith("w") ? "w" : "d"}"><span>${esc(l.label)}</span><b>${fmtPrice(l.price)}</b>${pctTxt(l.away)}</div>`,
      )
      .join("");
  } else ladder = `<div class="lv-row"><span>Loading day candles…</span></div>`;
  const young =
    L && !L.prevDay
      ? `<div class="lv-note">New coin: no previous day yet${L.ageDays < 1 ? ` (${Math.max(1, Math.round(L.ageDays * 24))} h old)` : ""}</div>`
      : "";
  const elev =
    L?.abovePdh === true
      ? `<div class="lv-tag up">⬆ Above previous day high</div>`
      : L?.belowPdl === true
        ? `<div class="lv-tag down">⬇ Below previous day low</div>`
        : "";
  el.innerHTML =
    `<div class="lv-head">📊 Levels &amp; strength <label title="Draw PDH/PDL/PWH/PWL on the chart"><input type="checkbox" data-lvlines${state.levelLines ? " checked" : ""}/> lines</label></div>` +
    ladder +
    young +
    elev +
    `<div class="lv-rng"><span>Day range</span>${bar(L?.dayPos)}<em>${Number.isFinite(L?.dayPos) ? Math.round(L.dayPos * 100) + "%" : "–"}</em></div>` +
    `<div class="lv-rng"><span>Week range</span>${bar(L?.weekPos)}<em>${Number.isFinite(L?.weekPos) ? Math.round(L.weekPos * 100) + "%" : "–"}</em></div>` +
    (st
      ? `<div class="lv-str ${st.label.toLowerCase()}"><span>💪 Strength</span>${bar(st.score / 100, "str")}<b>${st.score} ${st.label}</b></div>` +
        `<div class="lv-parts">${st.parts.map((q) => `${esc(q.k)} ${Math.round(q.v)}`).join(" · ")}</div>`
      : "") +
    `<div class="lv-note">A reading of past prices, not advice</div>`;
}

function setAutoTf(tf) {
  if (!AUTO_TFS.includes(tf)) return;
  state.autoTf = tf;
  store.set("pwe.autoTf", tf);
  for (const b of document.querySelectorAll("[data-autotf]"))
    b.textContent = `⏱ Auto ${tf}`;
  if ($("auto-tf")) $("auto-tf").value = tf;
  useAutoTf();
  emaSwept.clear();
  toast(
    `⏱ Auto candles: ${tf}. Auto reads and buys on ${tf} candles${tf === "30s" ? " (built from live trades)" : ""}. Practice only`,
    "soft",
  );
}
// Puts the chart on Auto's candles (Auto on only).
// After a 📐 0.786 buy the chart sits on 2s for about a minute (his ask),
// then goes back to the Auto candles and the strategy reads the coin again.
let tfHold = null; // { pool, back, until, timer }
function tfHoldStart(p, tf, ms) {
  if (state.tfLock) return; // 🔒 the chart stays on its locked timeframe
  if (tfHold) clearTimeout(tfHold.timer);
  const back = state.tf === tf ? state.autoTf : state.tf;
  showTf(tf);
  tfHold = {
    pool: p.pool,
    back,
    until: Date.now() + ms,
    timer: setTimeout(() => {
      const h = tfHold;
      tfHold = null;
      if (state.tfLock || state.selected?.pool !== h.pool) return;
      showTf(h.back);
      toast(
        `🔄 1 minute in on 2s: back to ${h.back} and re-reading ${p.token.symbol}`,
        "soft",
      );
      setTimeout(runStrategy, 1500);
    }, ms),
  };
  toast(`📐 In position: chart on ${tf} for about a minute`, "soft");
}
window.pweHold = (ms = 60_000) =>
  state.selected && tfHoldStart(state.selected, "2s", ms);
// Puts a timeframe on the chart. His own picks go through pickTf, which also
// locks it; anything automatic must check state.tfLock first.
function showTf(tf) {
  state.tf = tf;
  for (const b of $("tf").querySelectorAll("[data-tf]"))
    b.classList.toggle("active", b.dataset.tf === tf);
  tfMinute = false;
  paintTfTag();
  if (readsTrades()) loadTrades();
  loadChart();
}
function pickTf(tf) {
  saveTfLock(tf);
  showTf(tf);
}
function saveTfLock(tf) {
  state.tfLock = tf;
  store.set("pwe.tfLock", tf);
  for (const b of document.querySelectorAll("[data-tflock]")) {
    b.classList.toggle("active", !!tf);
    b.setAttribute("aria-pressed", String(!!tf));
    b.textContent = tfLockLabel();
  }
  paintTfTag();
}
function setTfLock(on) {
  saveTfLock(on ? state.tf : "");
  toast(
    on
      ? `🔒 Chart locked on ${state.tf} until you pick another timeframe`
      : `🔓 Timeframe lock off: Auto switches the chart to its ${state.autoTf} candles. Pick a timeframe to lock it again`,
    "soft",
  );
}
let tfMinute = false; // too few live trades: 1m candles stand in for seconds
function paintTfTag() {
  const [name, note] = $("tf-tag").children;
  name.textContent = tfTag(state);
  note.hidden = !tfMinute;
}
function useAutoTf() {
  if (state.tfLock) return;
  if (tfHold && Date.now() < tfHold.until) return;
  if (!state.sig?.auto || state.tf === state.autoTf) return;
  showTf(state.autoTf);
}

// ---------- 📦 Session Boxes (Eugenius, 2026-12-20: "an opening-range box
// break, extended from 30m to 1h, but time frame will be in seconds and 1m,
// and 5 minutes") ----------
const sboxData = { pool: "", at: 0, rows: [], busy: false };
const sboxSeen = new Set(); // breaks already marked / acted on
let sboxPrim = null; // { series, prim }
let sboxShown = []; // boxes drawn on the chart
let sboxBusy = false;
window.pweBox = () => ({
  on: state.sbox,
  tf: state.tf,
  rows5m: sboxData.rows.length,
  pool: sboxData.pool,
  shown: sboxShown,
  attached: !!sboxPrim,
});
function setSbox(on, len = state.sboxLen) {
  state.sbox = on;
  state.sboxLen = len;
  store.set("pwe.sbox", on);
  store.set("pwe.sbox.len", len);
  for (const b of document.querySelectorAll("[data-sbox]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
    b.textContent = `📦 Box ${len}m`;
  }
  sboxData.at = 0;
  toast(
    on
      ? `📦 Session Boxes on: ${len}-minute opening range of Tokyo, London, New York and the coin's launch, on seconds/1m/2m/5m charts. A close above the box marks BOX BREAK ↑ and, with Auto on, makes a practice buy. Right-click for ${len === 30 ? 60 : 30} min`
      : "📦 Session Boxes off",
    "soft",
  );
  sboxTick();
}
async function sboxLoad(p) {
  if (sboxData.busy) return;
  if (sboxData.pool === p.pool && Date.now() - sboxData.at < 120_000) return;
  sboxData.busy = true;
  try {
    const rows = await data()
      .ohlcv(p.pool, "5m", p.side, 1, whileOpen(p))
      .catch(() => null);
    if (state.selected?.pool !== p.pool) return;
    sboxData.pool = p.pool;
    sboxData.at = Date.now();
    sboxData.rows = Array.isArray(rows) ? rows : [];
  } finally {
    sboxData.busy = false;
  }
}
// Chart time → x pixel, between bars too (5m box edges on a 30s chart).
function sboxX(t) {
  const ts = shownTimes;
  if (!chart || !ts?.length) return null;
  let lo = 0;
  let hi = ts.length - 1;
  if (t <= ts[0]) return chart.timeScale().logicalToCoordinate(0);
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ts[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  const step =
    lo + 1 < ts.length
      ? ts[lo + 1] - ts[lo]
      : ts.length > 1
        ? ts[lo] - ts[lo - 1]
        : 60;
  return chart
    .timeScale()
    .logicalToCoordinate(lo + Math.min((t - ts[lo]) / (step || 60), 1e4));
}
const SBOX_COLORS = {
  tokyo: "236, 72, 153",
  london: "59, 130, 246",
  newyork: "245, 158, 11",
  launch: "45, 212, 191",
};
class SboxPrimitive {
  attached({ requestUpdate }) {
    this.req = requestUpdate;
  }
  detached() {
    this.req = null;
  }
  update() {
    this.req?.();
  }
  updateAllViews() {}
  paneViews() {
    return [
      {
        zOrder: () => "bottom",
        renderer: () => ({
          draw: (target) =>
            target.useMediaCoordinateSpace(({ context: ctx }) => {
              if (!candles) return;
              const now = Math.floor(Date.now() / 1000);
              for (const b of sboxShown) {
                const x1 = sboxX(b.start);
                const xe = sboxX(b.end);
                const x2 = sboxX(Math.min(b.until, now));
                const y1 = candles.priceToCoordinate(b.high);
                const y2 = candles.priceToCoordinate(b.low);
                if ([x1, xe, x2, y1, y2].some((v) => v === null)) continue;
                const rgb = SBOX_COLORS[b.kind] || "148, 163, 184";
                // The opening window: filled box.
                ctx.fillStyle = `rgba(${rgb}, 0.14)`;
                ctx.fillRect(x1, y1, Math.max(xe - x1, 2), y2 - y1);
                ctx.strokeStyle = `rgba(${rgb}, 0.9)`;
                ctx.lineWidth = 1.5;
                ctx.setLineDash([]);
                ctx.strokeRect(x1, y1, Math.max(xe - x1, 2), y2 - y1);
                // Top and bottom carried on through the session, dashed.
                if (x2 > xe) {
                  ctx.setLineDash([5, 4]);
                  ctx.beginPath();
                  ctx.moveTo(xe, y1);
                  ctx.lineTo(x2, y1);
                  ctx.moveTo(xe, y2);
                  ctx.lineTo(x2, y2);
                  ctx.stroke();
                  ctx.setLineDash([]);
                }
                ctx.fillStyle = `rgba(${rgb}, 1)`;
                ctx.font = "600 11px system-ui, sans-serif";
                ctx.fillText(
                  `📦 ${b.name}${b.forming ? " (forming)" : ""}`,
                  x1 + 3,
                  y1 - 4,
                );
              }
            }),
        }),
      },
    ];
  }
}
function sboxDraw(boxes) {
  sboxShown = boxes;
  if (!candles) return;
  if (sboxPrim && sboxPrim.series !== candles) sboxPrim = null;
  if (!sboxPrim && boxes.length) {
    const prim = new SboxPrimitive();
    try {
      candles.attachPrimitive(prim);
      sboxPrim = { series: candles, prim };
    } catch {
      return;
    }
  }
  sboxPrim?.prim.update();
}
// Every 5 s: load the 5m day, build the boxes, widen the forming one with
// the chart's own candles, mark breaks and (Auto on) buy an upside break.
async function sboxTick() {
  const p = state.selected;
  // Slow charts show no boxes, but Auto still trades their breaks.
  const draws = sbox.boxTf(state.tf);
  const on =
    state.sbox && p && (draws || isSlowTf(state.tf)) && state.ctype !== "renko";
  if ((!on || !draws) && sboxShown.length) sboxDraw([]);
  if (!on) return;
  await sboxLoad(p);
  if (state.selected?.pool !== p.pool || sboxData.pool !== p.pool) return;
  // Launch box: only when the data reaches back to the launch.
  const created = Date.parse(p.createdAt) / 1000;
  const first = sboxData.rows[0]?.time ?? lastRows[0]?.time;
  const launchAt =
    created > 0 && first && created >= first - 600 ? created : null;
  const now = Math.floor(Date.now() / 1000);
  const rows = lastRows.filter((r) => r.close > 0);
  const boxes = sbox
    .sessionBoxes(sboxData.rows, { lenMin: state.sboxLen, now, launchAt })
    .map((b) => {
      const w = rows.length ? sbox.widen(b, rows) : b;
      // The chart's candles find the break sooner than the 5m day does.
      const brk = w.forming ? null : sbox.findBreak(w, rows) || w.brk;
      return { ...w, brk };
    })
    .filter((b) => b.until >= (rows[0]?.time ?? now - 6 * 3600));
  if (draws) sboxDraw(boxes);
  for (const b of boxes) {
    if (!b.brk) continue;
    const key = `${p.pool}:${b.key}:${b.brk.dir}`;
    if (sboxSeen.has(key)) continue;
    sboxSeen.add(key);
    const fresh = now - b.brk.time < 15 * 60;
    const ml = stratMarks.get(p.pool) || [];
    ml.push({
      ts: b.brk.time,
      text: `📦 ${b.name.toUpperCase()} BOX BREAK ${b.brk.dir === "up" ? "↑" : "↓"}`,
    });
    stratMarks.set(p.pool, ml.slice(-20));
    if (!fresh) continue;
    notify(
      `📦 ${p.token.symbol} ${b.brk.dir === "up" ? "closed above" : "closed under"} the ${b.name} ${state.sboxLen}-min box (${fmtPrice(b.brk.dir === "up" ? b.high : b.low)})`,
      "signal",
    );
    if (
      b.brk.dir === "up" &&
      autoLive() &&
      !sboxBusy &&
      paper.tokenBalance(p.token.address) === 0n
    ) {
      sboxBusy = true;
      try {
        await practiceBuyNow(
          tradeSize(),
          `Auto practice buy on 📦 ${b.name} box break ↑ (${state.sboxLen}-min opening range)`,
          { early: true },
        );
      } finally {
        sboxBusy = false;
      }
    }
  }
}

// ---------- 📁 Strategies folder (Eugenius, 2026-12-20: "add a tab that has
// a folder of all strategies I am developing") ----------
// Menu strategies switch with the strategy picker; the rest are the on/off
// buttons of the chart's tool strip, so one click here = one click there.
const STRAT_FOLDER = [
  {
    group: "🏁 Presets (one click)",
    items: [
      {
        btn: "offer",
        on: () => !!offerSaved(),
        name: `📋 ${OFFER.name}`,
        since: "Dec 29",
        what: `Real coin prices with $1,000 of practice money in an account of its own, $100 a trade, up to ${OFFER.maxOpen} at once. Auto looks only at trending coins and at coins that left their launchpad for the open market in the last ${OFFER.hours} hours, a few seconds each on one-minute candles. It leaves coins alone that already ran, sells at targets 1, 2 and 3, and otherwise closes on the stop-loss or a rug alarm, never on a single red candle. PWE coins are never bought here; they stay in the practice simulator. In tests on real coins rules like these lost less, but none made money after costs. Click again to put your settings back.`,
      },
      {
        btn: "emawave",
        on: () => state.emaWave,
        name: "🌊 EMA waves · 0 to 1, then 2 to 3",
        since: "Dec 28",
        what: `A candle closes above the EMA ${emaw.EMA_WAVE.lens.join(" and ")}: wave 0 line and a buy. Sells everything when wave 1 ends (${emaw.EMA_WAVE.push}% up or more, then a red candle closing under the low of the one before). Waits for a pullback of ${emaw.EMA_WAVE.back * 100}% or more, buys again on the green candle that ends wave 2, and sells everything at the wave 3 target (${emaw.EMA_WAVE.ext} times wave 1) or when wave 3 turns down over the wave 1 top. Then the next coin. A wave gets ${emaw.EMA_WAVE.maxMin} minutes at most. Reads the candles on your chart from 1s to 30s, or ${EW_TF} candles under a slower chart. While it is on, nothing else buys; the stop-loss, rug gate and rug alarm stay. Practice only, not a forecast.`,
      },
      {
        btn: "begin",
        on: () => state.begin,
        name: "🏁 Begin strategy",
        since: "Dec 21",
        what: "🎯 AI Agents mode with the Launch Scout paper-sniping fresh launches (under 2 minutes old, $3,000+ in the pool). While it is on, no other strategy or trigger buys. Each trade closes on the agents playbook (take profit, drawdown from the top, stop-loss, max hold time) or a rug alarm. Keeps the guard, rug gate, rug-watch, 📦 bundle check and 👨‍💻 dev-sell exit. On real data it snipes real launches from the Live pump.fun feed (Solana) and new pools, with practice money only and nothing signed; new launches can show up about a minute late when the live feed has no trades. Pick Simulated in Data to run it on made-up coins. Click again to put your settings back.",
      },
    ],
  },
  {
    group: "📂 Buy strategies (strategy menu, one at a time)",
    items: [
      {
        pick: "hummingbird",
        name: "🐦 PWE Hummingbird Hover",
        since: "first build",
        what: "Scout → top fixed → hover → dart: buys the dart after a push and a calm hover.",
      },
      {
        pick: "elliott",
        mode: "w1",
        name: "🌊 Elliott · buy at 0, sell end of wave 1",
        since: "Dec 19",
        what: "Buys within 6% of a fresh swing low on a green turn candle; the green trail rides 4% under the top once +5%, and a red candle through it closes.",
      },
      {
        pick: "elliott",
        mode: "w3",
        name: "🌊 Elliott · wave 3",
        since: "earlier",
        what: "Buys the 50% pullback after wave 1, aiming for wave 3.",
      },
      {
        pick: "elliott",
        mode: "quick",
        name: "⚡ Elliott · full wave, quick (simulated)",
        since: "Dec 25",
        what: "Reads 2 to 5 second moves. Sells wave 1, buys the 38.2% or 50% pullback, sells wave 3 at 161.8% or by the trailing stop. A wave takes about 1 minute, 5 at most. Uses a made-up holder's coins in the simulator: your practice balance and Auto are not touched.",
      },
      {
        pick: "elliott",
        mode: "swing",
        name: "🌊 Elliott · full wave, long swing (simulated)",
        since: "Dec 25",
        what: "The same plan on waves of 1 to 5 minutes, stretched to 15 at most. Simulator only.",
      },
      {
        pick: "breakout",
        name: "📏 PWE ATR Breakout",
        since: "earlier",
        what: "Buys a close over the recent range by more than the average true range.",
      },
      {
        pick: "pattern",
        name: "🔷 Pattern",
        since: "Dec 19",
        what: "Buys a bullish chart pattern (double bottom, inverse H&S, ascending triangle, falling wedge, bull flag) breaking out on a green candle, not past half way to its target.",
      },
      {
        pick: "micro",
        name: "🔬 Micro Strategy",
        since: "Dec 20",
        what: "First 30 min of a launch: safety (rug gate) first, dev bought and didn't sell, a burst of 5+ buyers in 30 s with buys 2× sells, and a break over the 3-minute high. Stop 12%, trail 8%, TPs +15/+30/+60% at 25/25/50.",
      },
      {
        pick: "smallport",
        name: "🎒 PWE Small Fry",
        since: "Dec 22",
        what: "For a small account. Waits for a coin of $20K+ market cap to spike out of a quiet stretch, then buys the dip on a green candle, never the top. Skips a coin when one wallet holds 10%+ (where the data shows it). Sells 15% at each of +20/+40/+70/+110/+150% and lets the last 25% ride; your seconds exits, max loss and rug alarm still close the rest. While it's picked, Auto makes no other kind of buy.",
      },
      {
        pick: "highcap",
        name: "🏔 High-Cap Dip",
        since: "Dec 22",
        what: "The Floop channel's main method. Trending coins only, never new launches: $100K+ market cap (better $500K+), $50K+ liquidity, 3+ hours old. Waits for a 40–85% drop from the high on 5m candles, a floor that holds 15 minutes, and a green candle. Buys half, and the other half 15% lower if it dips. Stop −35%, sells half at +150%, holds the rest and gets out at entry. The rug alarm always works. While it's picked, Auto makes no other kind of buy.",
      },
      {
        pick: "primeswing",
        name: "🔱 Prime Swing Pro",
        since: "Dec 23",
        what: "Our own build of the rules in the Prime Trader Academy video (not the original indicator). Buys when a closed candle breaks out of a band around an adaptive average, with the average steeper and price further away than usual. Buys part now and the rest on a small pullback. Sells a slice of what's left at each of three targets, and again each time the move overheats. Edit all the numbers under ⚙️ below. After the third target the stop moves up to your entry. On the opposite signal it asks you to sell. Your code, safety check, seconds exits, max loss and rug alarm stay in charge. Unproven here: the video tested Bitcoin 4h and gold 1h only. While it's picked, Auto makes no other kind of buy.",
      },
      {
        pick: "greenonly",
        name: "🟢 Green Only",
        since: "Dec 28",
        what: "Buys the white candle at once: the moment a candle turns up after a red one, without waiting for it to close. White is the palest of the 7 shades, where every up move starts. The color is read again just before the order. A red candle never buys. One trade per hit, never more than 3 candles or 8% late. Sells the whole trade when a candle closes red, the first one included, with your stop-loss and the rug alarm underneath. No targets and no trailing stop. Picking it switches off 🌊 EMA waves, 🏁 Begin and 🧠 Auto-pick, because they would keep it from buying. While it's picked, Auto makes no other kind of buy. Practice only, 🔴 Live doesn't copy it: replayed on real trades of 26 coins (1s to 1m candles, 3% costs), 1 to 6 of 100 trades won and the average trade lost about 3%, the same as when it waited for the close, because the moves are smaller than the fees.",
      },
      {
        pick: "custom",
        name: "⚙️ Custom settings",
        since: "earlier",
        what: "Your own pullback settings.",
      },
    ],
  },
  {
    group: "📂 Extra buy triggers (on top of the strategy)",
    items: [
      {
        btn: "renkoactive",
        on: () => state.renkoActive,
        name: "🧱 Renko active",
        since: "Dec 20",
        what: "Trend check on Renko bricks (size from the brick % setting): Auto buys only while the last brick is up. The entry is still timed on the 1s candles. Agents snipes skip it (brand-new pools have no bricks).",
      },
      {
        btn: "smartplan",
        on: () => state.smartPlan,
        name: "🎯 Smart entry",
        since: "Dec 28",
        what: "Learned from real Solana coins, dead ones included. Auto leaves a coin alone when it has already run or swings too wildly, and targets 1-3 come from the coin's own one-minute swings. In a replay it lost less per trade than before; it has not been shown to make money after costs. Doesn't apply to simulated coins' entries, 🏁 Begin or 🎯 Agents snipes.",
      },
      {
        btn: "selltargets",
        on: () => state.sellTargets,
        name: "🌺 Sell at targets",
        since: "Dec 28",
        what: "Auto sells 50% at target 1, 25% at target 2 and the last 25% at target 3, even with 🚨 Rug-only on. After target 1 the stop loss moves up to where the rest pays its own costs.",
      },
      {
        btn: "ggok",
        on: () => state.ggOk,
        name: "🟢 GR + GG",
        since: "Dec 20",
        what: "A green coin side counts as long: GR or GG. Runners often read GG when the dollar side is green too. RG and RR never buy. Off = GR only.",
      },
      {
        btn: "strictbuy",
        on: () => state.strictBuy,
        name: "✅ Confirmed buys",
        since: "Dec 20",
        what: "Every Auto buy needs GR/GG and the safety check, plus 2 of these 3: Renko trend green, PWE CALL LONG +3 or higher, an entry trigger (wave 0, 0.786 + EMA, EMA buy, Micro pullback or the strategy's BUY). Right-click the ✅ button for all 3. The buy shows the checklist.",
      },
      {
        btn: "shaderise",
        on: () => state.shadeRise,
        name: "🟩 Mid green getting darker (new coins)",
        since: "Dec 21",
        what: "On coins under 24 hours old, every Auto buy (🏁 Begin snipes too) waits until the 1s candle is mid green (shade 4 of 7) or deeper and darker than the candle before, on the closed or the forming candle. A snipe that is waiting gets another look later.",
      },
      {
        btn: "devsell",
        on: () => state.devSellExit,
        name: "👨‍💻 Dev-sell exit",
        since: "Dec 21",
        what: "When the coin's dev wallet sells after Auto bought, the practice trade closes at once and the coin is never bought again. Counts as a rug exit, so it works with 🚨 Rug-only. Needs the dev wallet to be known (launch data, the safety check or the simulator).",
      },
      {
        btn: "copylead",
        on: devTrader.isOn,
        name: "🎭 Copy practice (Developer + Trader)",
        since: "Dec 23",
        what: "Follows up to 5 leader wallets on Solana and copies their buys on paper: $50 each, stop −30%, target +100%, out when the leader sells. A leader has to be in profit after costs over its last 20 copies before Auto follows it with the practice wallet. Every copy also needs $250K+ market cap, $25K+ liquidity, 24 hours of age, a top 10 under 30%, GR or GG, and the safety check. Coins that were sent to a leader instead of bought are never copied, and neither are PWE coins. Auto asks before selling at +100% or when the leader sells. Open the 🎭 tab on the right edge.",
      },
      {
        btn: "capsize",
        on: () => state.capSize,
        name: "🎒 PWE Small Fry sizing (by market cap)",
        since: "Dec 22",
        what: "Smaller coins get smaller Auto buys, because they fall to zero more easily: a quarter of the normal size under $50K market cap (half when the coin's story is strong), half from $50K to $100K, full size from $100K.",
      },
      {
        btn: "gatesoff",
        on: () => state.gatesOff,
        name: "🔓 Gates released",
        since: "Dec 21",
        what: "The buy checks (Renko, Mid green, patterns, Fib, candle color, BUY-only, GR-only, ✅ Confirmed, bundle, research, dev-buying, scorecard review) become advice: Auto notes them and still buys. Still blocking: the safety check (rug gate: liquidity, honeypot, authorities), the PWE-coin rule, open-trade slots and coins already rugged.",
      },
      {
        btn: "bundle",
        on: () => state.bundleCheck,
        name: "📦 Bundle check",
        since: "Dec 21",
        what: "Before any Auto buy: if 4 or more wallets other than the dev bought in the coin's first 3 seconds (a bundled or sniped launch), Auto skips it. When the launch trades are older than the trade history we can read, it can't tell and doesn't block.",
      },
      {
        btn: "mevguard",
        on: () => state.mevGuard,
        name: "🛡 MEV guard",
        since: "Dec 22",
        what: "Defence against bots that trade around you. Buys go out with the tightest slippage that still fits the coin's usual move, so a sandwich can take less. Auto skips launches bought by a bundle of wallets and waits while the pool's trades show sandwich bots. Priority fee and tip are set in the trade panel, never above 1% of the trade. Sells keep your full slippage.",
      },
      {
        btn: "earlywatch",
        on: () => state.earlyWatch,
        name: "🐾 Early-wallet watch (alert only)",
        since: "Dec 22",
        what: "Tells you when wallets that bought in the coin's launch second start selling: at the first sell, when half have sold, and when all have. These are often the dev team's side wallets or snipers, but the trades can't prove who owns them. It watches the coin on screen and your open practice trades, and never sells for you. When the launch trades can't be read, 👥 Who's buying says so.",
      },
      {
        btn: "holderpics",
        on: () => state.holderPics,
        name: "👑 Top holders (information only)",
        since: "Dec 22",
        what: "Shows who holds the most of the coin on screen. Thumbnails sit on the buy side while a wallet holds or buys, and move to the sell side when its newest trade we can read is a sell. Click one for the wallet's profile: the coins it holds, their market caps, their themes and its total value. Pools and lockers are left out. It never changes what Auto buys or sells.",
      },
      {
        btn: "holdertrades",
        on: () => state.holderTrades,
        name: "🏷 Holder trades on the candles (information only)",
        since: "Dec 23",
        what: "Marks the candles where a top holder traded: buys under the candle in green, sells over it in red, with the wallet and the dollar amount. Where marks would overlap, only the thumbnail shows; point at it to read it. It shows the newest 16 of the trades we can read, so a holder who traded earlier has no mark. While 👥 Trade tags is on, the holders' thumbnails sit inside those tags instead.",
      },
      {
        btn: "tradetags",
        on: () => state.tradeTags,
        name: "👥 Trade tags (information only)",
        since: "Dec 25",
        what: "Puts a tag on every buyer and seller on the 2D and the 3D chart: the wallet, BUY or SELL, and the dollar amount. Buys sit under the candle in green, sells over it in red, up to the newest 60 trades we can read. Where a candle has no room left its dot gets a yellow ring; point at it to read the rest. Click a tag to open that trade in the explorer.",
      },
      {
        btn: "planscore",
        on: () => state.planScore,
        name: "🏁 Plan points, KEEP or GET RID OF",
        since: "Dec 29",
        what: "Gives the trade plan on the chart up to 100 points: reward against risk 20, what is left after costs 15, the price against the entry 20, the strategy's own rules 15, the five crowd checks 15 and safety 15. What can't be read isn't counted. 60 or more says KEEP, less says GET RID OF. A plan that doesn't pay after costs, a price at the stop loss, a failed rug gate, a rug alarm or a crash chance of 50% or more always says GET RID OF. Press Keep and the notification makes room until the points fall. Press Get rid of and the plan leaves the chart and Auto leaves the coin alone until you press Undo; an open practice trade is not sold. The points alone never change what Auto buys or sells. The point limits are chosen by hand: a KEEP can still lose.",
      },
      {
        btn: "fakemarks",
        on: () => state.fakeMarks,
        name: "🚫 FAKE marks (information only)",
        since: "Dec 29",
        what: "Puts a large red FAKE next to the candle when a buy signal (⚡ LONG, ⚡ SCALPI LONG or the pullback BUY) doesn't meet the rules of the strategy in use on that candle or the two before it, read from the chart's own candles. A signal is also FAKE when sentiment, X or social media says NO and none of them says yes. If the coin's developer wallet is one of the buyers, the mark says DEVELOPER BUYING. A green LEGIT CAUSE strip on the mark means the coin still has a legitimate offering (own website and X account, or verified) and a real market standing (pool, holders, age), with nothing against the developer's record. Press ⚖ above the chart for the evidence. What can't be read never counts. 🏔 High-Cap Dip reads other candles, so its rules aren't checked here. The mark on the forming candle can still change until it closes. It never changes what Auto buys or sells, and a signal without the mark can still lose.",
      },
      {
        btn: "forecast",
        on: () => state.forecast,
        name: "🔮 Forecast (Auto uses it)",
        since: "Dec 25",
        what: "Shows each coin's chance of being up 5%+, down 5%+ or crashed ten minutes from now, with a confidence level. Learned from recorded Solana coins and tested on coins it had not seen. Auto skips coins whose crash chance is high and orders the rest by the forecast; the rug gate, the caps and every buy check still run. It checks its own forecasts here, and the confidence drops when they do no better than the averages. Coins on Base always show low confidence, and Auto ignores low ones.",
      },
      {
        btn: "focus",
        on: () => state.focus,
        name: "🎯 One coin (Auto stays on it)",
        since: "Dec 26",
        what: "Keeps the chart on one coin. A coin you pick stays until you pick another, press Next coin, or it crashes 90%; once its own trade has closed it also gives way to a trade Auto has open on another coin. A coin Auto buys stays until its trade closes. Before a buy, and again after a trade closes, Auto stays on the coin for at least 30 seconds, and up to a minute while it could still buy it. Buys and sells themselves never wait. After a rug alarm, or when you press Next coin, it leaves at once. Auto buys only the coin on the chart, so it makes fewer trades and can miss a coin that jumps meanwhile. Off brings back the fast scan.",
      },
      {
        btn: "onestrat",
        on: () => state.oneStrat,
        name: "🧭 One strategy per coin",
        since: "Dec 26",
        what: "Only the coin's active strategy may buy. 🧠 Auto-pick reads the market (just launched, turning up from a low, sideways, strong push and so on), picks the strategy whose rules look for that, and keeps it for the coin. The extra triggers belong to one strategy each: 🌊 wave 0, wave 2 and 📐 0.786 to Elliott Wave; ⚡ Flow, 💉 dev buys and 🔬 pullbacks to Micro; 📈 EMA, 📣 PWE CALL +3 and 🎯 consensus to Hummingbird; 📦 box breaks to ATR Breakout. Fewer buys than with all of them running. 🎯 Agents snipe and 🏁 Begin keep their own rules.",
      },
      {
        btn: "simwallets",
        on: () => state.simWallets,
        name: "👛 Wallet address on simulated trades (simulator only)",
        since: "Dec 25",
        what: "Shows or hides the wallet address on the simulated buys and sells: the chart's trade tags, the full-wave orders and the wave demo.",
      },
      {
        btn: "rugonly",
        on: () => state.rugOnly,
        name: "🚨 Rug-only exits",
        since: "Dec 20",
        what: "Auto never sells by itself except on a rug alarm. At the wave-1 top (bird red after +3%) it asks you with a 💰 SELL button and a sound; 💰 SELL NOW always works. With this on, a slow bleed without a rug alarm stays open.",
      },
      {
        btn: "callbuy",
        on: () => state.callBuy,
        name: "📣 PWE CALL +3 buy",
        since: "Dec 20",
        what: "Auto buys a GR coin when the PWE CALL card reads LONG +3 or higher, once per 15 s. The Renko trend check, slots and safety check stay. −3 or lower never buys; closing stays with your exit rules.",
      },
      {
        btn: "birdtalk",
        on: () => state.birdTalk,
        name: "💬 Talking hummingbird",
        since: "Dec 20",
        what: "The bird says what Auto is doing and why: GR code, Renko trend, wave 0 / 0.786 + EMA / Micro waits, the open trade and your exit rules, plus short memecoin tips. Out loud only when Settings → Announcements is on Everything. Rules, not a forecast.",
      },
      {
        btn: "wave0",
        on: () => state.wave0,
        name: "🌊 Wave-0 fast buy",
        since: "Dec 20",
        what: "Elliott wave-1 mode + Auto: buys as soon as point 0 is placed (1 candle after the low, price within 10% of it) and a green candle comes with strong volume. Skips the scorecard and slow checks, keeps the safety check. Explains why on screen and out loud.",
      },
      {
        btn: "pakalways",
        on: () => state.pakAlways,
        name: "🧭 Pakwone always · GR only",
        since: "Dec 20",
        what: "Every Auto buy (wave-0, Micro, 0.786, EMA, Session Box, dev entry, snipes) needs code GR. RG = no buy. Buys only, no shorts.",
      },
      {
        btn: "fib786",
        on: () => state.fib786,
        name: "📐 Fibonacci 0.786 entry",
        since: "Dec 20",
        what: "Read on 1s candles: Auto buys when price dips to the 0.786 retracement of the last climb (not under 0.886) and ticks back up at it. With the 🔒 1s lock on (default) the chart stays on 1s; with it off, the chart sits on 2s for a minute after the buy, then goes back and re-reads the coin. Note: on a straight run with no dip it never fires.",
      },
      {
        btn: "sbox",
        on: () => state.sbox,
        name: "📦 Session Boxes",
        since: "Dec 20",
        what: () =>
          `Opening-range box over the first ${state.sboxLen} min of Tokyo, London, New York and the coin's launch, on seconds/1m/2m/5m. A close above the box = practice buy. Right-click its chart button for 30/60 min.`,
      },
      {
        btn: "emabuy",
        on: () => state.emaBuy,
        name: "📈 EMA buy + 🟢 green lines",
        since: "Dec 19",
        what: "Buys when price crosses over EMA 34/89, or when both lines are green and rising with a green candle. The EMA sweep looks across New and Trending.",
      },
      {
        btn: "deventry",
        on: () => state.devEntry,
        name: "💉 Dev injection entry",
        since: "Dec 19",
        what: "On coins under 24 h, buys right after the dev wallet's own buy shows up.",
      },
      {
        btn: "classic",
        on: () => state.classicFire,
        name: "🔁 Classic firing",
        since: "Dec 19",
        what: "The looser earlier gates: Pakwone doesn't block (non-GR at half size), no bearish-pattern skip.",
      },
      {
        btn: "original",
        on: () => state.original,
        name: "🕰 Original",
        since: "Dec 19",
        what: "On = the extra triggers from Dec 19 night (dev entry, consensus, second firing, wave-2 re-buy) stay off.",
      },
      {
        btn: "fib",
        on: () => state.fib,
        name: "📐 Fibonacci zone",
        since: "earlier",
        what: "Buys only inside the 0.5–0.786 zone of the last swing; TPs at the swing high, 1.272 and 1.618.",
      },
      {
        btn: "autotf",
        on: () => true,
        name: () => `⏱ Auto candles · ${state.autoTf}`,
        since: "Dec 19",
        what: "Which candles Auto trades on. Click to switch 30s ⇄ 2m.",
      },
    ],
  },
  {
    group: "📂 Exits",
    items: [
      {
        btn: "myexits",
        on: () => state.myExits,
        name: "🐦 My rules (default)",
        since: "Dec 20",
        what: 'Buy on 1s candles at the 0.786 Fib or Elliott wave 0, code GR only. Hold while the bird is green; close when the bird turns red after the wave-1 top (+3% or more), or when the trailing stop goes red. TPs, SELL signals, long exits and wave exits wait. Rug-watch, the hard stop-loss and 💰 SELL NOW (Shift+S, or say "sell") always close.',
      },
      {
        btn: "longexit",
        on: () => state.longExit,
        name: () => `📉 Long exit · ${state.longRetr}%`,
        since: "Dec 19",
        what: "Closes 100% under the retracement from the high since the buy, or on a pink or dark red candle. Announced on the chart and by the podcast.",
      },
      {
        btn: "shades",
        on: () => state.candleShades,
        name: "🎨 7 shades on the candles (colors only)",
        since: "Dec 29",
        what: "Up candles go from white to dark green and down candles from white to dark red in 7 steps, by how strong the move is. On a straight climb a candle smaller than the ones before it is one or two shades lighter, so you see it slow down. The number on the button is the shade of the candle forming now.",
      },
      {
        btn: "holdgain",
        on: () => state.holdGain,
        name: "💎 Hold the gain (after target 1)",
        since: "Dec 29",
        what: "Once target 1 is reached nothing is sold in parts. The stop keeps 60% of the best gain, then 70%, 80% and 88% as targets 2, 3 and 4 are reached, and a closed red candle of the sell shade (5-second candles) sells everything. The stop loss, the rug alarm and a snipe's time limit stay. A coin rugged in one go falls through any stop, and then the whole trade is lost.",
      },
      {
        btn: "pocgate",
        on: () => state.pocGate,
        name: "🧲 Above the point of control",
        since: "Dec 29",
        what: "Auto buys only when the last closed candle closed above the point of control (POC), the price where most of the coin was traded in the candles Auto reads. A coin needs 12 candles first. It comes on top of the buy shade, EMA 20 and 50, the five checks and 💸 Beat the fees. 📋 Terminal offer setting uses it on one-minute candles. EMA waves and Green Only don't use it.",
      },
      {
        btn: "emagate",
        on: () => state.emaGate,
        name: "📈 Above EMA 20 and 50",
        since: "Dec 29",
        what: "Auto buys only when the last closed candle closed over both EMA 20 and EMA 50, on the candles Auto reads. A coin needs 12 candles first. The buy shade, the five checks and 💸 Beat the fees come on top. 📋 Terminal offer setting uses it on one-minute candles. EMA waves and Green Only don't use it.",
      },
      {
        btn: "buymedium",
        on: () => state.buyMedium,
        name: "🟢 Buy by shade",
        since: "Dec 29",
        what: "Auto buys only after a closed green candle of your buy shade or deeper (the button Buy shade picks it, 1 to 7), also with 🔓 gates off. 📋 Terminal offer setting uses it on one-minute candles. EMA waves and Green Only buy on their own candles.",
      },
      {
        btn: "feeguard",
        on: () => state.feeGuard,
        name: "💸 Beat the fees",
        since: "Dec 29",
        what: "Auto buys only coins that moved at least 9% in the last 5 minutes, three times the usual costs of a trade, plus what the trade itself pushes the price. A coin that hardly moves can't earn its fees back. EMA waves, Green Only and the offer setting don't use it.",
      },
      {
        btn: "longhold",
        on: () => state.longHold,
        name: "⏳ Longer hold",
        since: "Dec 29",
        what: "When a snipe's own time limit is over it stays open, up to 30 minutes, while the coin is credible: the price is not under the buy, people still trade it, buyers aren't outnumbered and the five checks don't warn. Looked at every minute.",
      },
      {
        btn: "redanytime",
        on: () => state.redAnytime,
        name: "🔴 Red sells any time",
        since: "Dec 29",
        what: "On: a closed red candle of your sell shade sells everything from the moment of the buy. Off: only after target 1.",
      },
      {
        btn: "whitered",
        on: () => state.whiteRed,
        name: "⚪→🔴 Exit hold",
        since: "Dec 19",
        what: "SELL signals and trailing exits wait for a white then red candle and a red hummingbird for 5 s. The hard stop still fires.",
      },
      {
        fixed: true,
        name: "🎯 Target + extension",
        since: "Dec 19",
        what: "Gold target line at the next TP; past the last TP it extends by 0.618× the move and says so.",
      },
      {
        fixed: true,
        name: "🛑 Stop-loss and trail",
        since: "first build",
        what: "Stop and trail % from the Trade panel, checked every second on the coin on screen.",
      },
    ],
  },
  {
    group: "📂 Readings (no trades on their own)",
    items: [
      {
        btn: "scalpi",
        on: () => state.scalpi,
        name: "⚡ Scalpi Pro",
        since: "Dec 19",
        what: "VWAP, EMA 34/89 and the opening range: LONG/SHORT arrows where 3 of 4 line up.",
      },
      {
        btn: "emalines",
        on: () => state.emaLines,
        name: "〰 EMA 34/89 lines",
        since: "Dec 19",
        what: "Green while price is over a rising line, red otherwise.",
      },
    ],
  },
];
const folderKey = (it) => it.pick || (it.btn === "begin" ? win.BEGIN : it.btn);
function stratFolderHtml() {
  const best = winnerNow();
  const val = (v) => (typeof v === "function" ? v() : v);
  const row = (it, i, j) => {
    const active = it.pick
      ? state.strategy === it.pick &&
        (!it.mode || state.elliottMode === it.mode)
      : it.fixed || (it.on ? it.on() : false);
    const ctl = it.fixed
      ? `<span class="sf-pill on">always on</span>`
      : it.pick
        ? active
          ? `<span class="sf-pill on">in use</span>`
          : `<button type="button" class="sf-btn" data-sf="${i}:${j}">Use</button>`
        : it.btn === "autotf"
          ? `<button type="button" class="sf-btn" data-sf="${i}:${j}">Switch</button>`
          : `<button type="button" class="sf-btn ${active ? "on" : ""}" data-sf="${i}:${j}" aria-pressed="${active}">${active ? "ON" : "OFF"}</button>`;
    return `<li class="sf-row${active ? " active" : ""}"><div><b>${esc(val(it.name))}</b>${best && folderKey(it) === best.key ? ` ${winFlag()}` : ""} <small class="muted">· ${esc(it.since)}</small><p>${esc(val(it.what))}</p>${it.pick === "primeswing" ? primeSetHtml() : ""}</div>${ctl}</li>`;
  };
  return (
    `<p class="muted small pad">Every strategy you're developing, in one folder. Buttons here are the same as on the chart. Practice wallets only, not advice.</p>` +
    `<div class="sf-set"><label>🚪 How Auto closes <select data-closeby data-dwellpick="Rest on a choice to pick how Auto closes. The rug alarm and the stop-loss stay on">${closeByOptions()}</select></label>${trailSetHtml()}<label>🔢 Trades at once <select id="sf-maxopen">${maxOpenOptions()}</select></label>` +
    `<label>💵 Buy per trade <input id="sf-size" type="number" min="0" step="0.01" value="${esc(tradeSize())}" /> ${(isSim() && simChain() === "solana") || isSol() ? "SOL" : "ETH"}</label></div>` +
    `<details open class="sf-group sf-lines"><summary>👁 Chart lines and bottom bars (show / hide)</summary><div class="sf-linelist">${lineListHtml()}</div></details>` +
    STRAT_FOLDER.map(
      (g, i) =>
        `<details open class="sf-group"><summary>${esc(g.group)}</summary><ul>${g.items.map((it, j) => row(it, i, j)).join("")}</ul></details>`,
    ).join("")
  );
}
function showStratFolder(on) {
  const box = $("strat-folder");
  if (!box) return;
  box.hidden = !on;
  $("feed-list").hidden = on;
  const ff = document.querySelector(".feed-filters");
  if (ff) ff.style.display = on ? "none" : "";
  if (on) box.innerHTML = stratFolderHtml();
}
function bindStratFolder() {
  const box = $("strat-folder");
  if (box) bindPrimeSet(box);
  box?.addEventListener("change", (e) => {
    if (e.target.id === "sf-maxopen") setMaxOpen(e.target.value);
    if (e.target.id === "sf-size") {
      const v = Number(e.target.value);
      if (!(v > 0)) return void (e.target.value = tradeSize());
      const sol = (isSim() && simChain() === "solana") || isSol();
      if (sol) state.sig.sizeSol = v;
      else state.sig.size = String(v);
      store.set("pwe.signals", state.sig);
      refreshSigUi?.();
      toast(
        `💵 Auto buys ${tradeSize()} ${sol ? "SOL" : "ETH"} per practice trade${Number(tradeSize()) < v ? `, so the money covers ${maxPick()} trades` : ""}`,
        "soft",
      );
    }
  });
  box?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sf]");
    if (!b) return;
    const [i, j] = b.dataset.sf.split(":").map(Number);
    const it = STRAT_FOLDER[i]?.items[j];
    if (!it) return;
    if (it.pick) {
      const sel = $("strategy");
      sel.value = it.pick;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      if (it.mode) {
        const em = $("elliott-mode");
        em.value = it.mode;
        em.dispatchEvent(new Event("change", { bubbles: true }));
      }
    } else if (it.btn) {
      const t = document.querySelector(`[data-${it.btn}]`);
      t?.click();
    }
    setTimeout(() => !box.hidden && (box.innerHTML = stratFolderHtml()), 50);
  });
}

// 📈 The EMA close check reads EMA 10/20 or EMA 20/50 (Eugenius, 2026-12-31).
function setEmaPair(pair = state.emaPair === "10/20" ? "20/50" : "10/20") {
  state.emaPair = gain.EMA_PAIRS[pair] ? pair : gain.EMA_PAIR;
  store.set("pwe.emaPair", state.emaPair);
  for (const el of document.querySelectorAll("[data-emapairtext]"))
    el.textContent = state.emaPair;
  for (const b of document.querySelectorAll("[data-emapair]"))
    b.textContent = `⇄ ${state.emaPair === "10/20" ? "20/50" : "10/20"}`;
  toast(
    `📈 Auto's EMA check now waits for a candle to close above EMA ${state.emaPair.replace("/", " and EMA ")}`,
    "soft",
  );
}
function setEmaBuy(on) {
  state.emaBuy = on;
  store.set("pwe.emaBuy", on);
  for (const b of document.querySelectorAll("[data-emabuy]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  toast(
    on
      ? `📈 EMA buy on: with Auto on, the coin on screen gets a practice buy the moment price crosses over the EMA ${EMA_BUY_LEN}. Practice only`
      : "📈 EMA buy off: Auto waits for the strategy (Elliott 0 → 1 etc.)",
    "soft",
  );
}

// 📈 EMA cross buy (Eugenius, 2026-12-19: "activate the buy when pricing is
// gone over the ema and mark buying and activate immediately instead of
// waiting for the elliott wave"). On the coin on screen, with Auto on: the
// live price crossing up through the EMA 34 (the teal Scalpi line) makes a
// practice buy at once and marks "📈 EMA · BUY". Rug gate, research, slots
// and the PWE-coin rule still apply; strategy/color/Fib waits don't.
const EMA_BUY_LEN = 34;
const emaBuySeen = new Set();
const emaBuyLast = new Map(); // pool -> candle time of the last EMA buy
let emaBuyBusy = false;
async function emaBuyTick() {
  if (quietFor("hummingbird")) return;
  const p = state.selected;
  if (!state.emaBuy || !autoLive() || !p || emaBuyBusy) return;
  if (paper.tokenBalance(p.token.address) > 0n || !grReady(p)) return;
  const fromSweep =
    scan.emaPending?.pool === p.pool &&
    Date.now() - scan.emaPending.at < 90_000;
  let rows = lastRows.filter((r) => r.close > 0);
  if (rows.length < 12 && !fromSweep) return;
  if (!rows.length)
    rows = [
      { close: Number(p.priceUsd) || 0, time: Math.floor(Date.now() / 1000) },
    ];
  const n = rows.length - 1;
  const live = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : rows[n].close;
  // Price over the EMAs (34 and 89) right after crossing them, a fresh
  // ⚡ SCALPI LONG over them, or a coin the 📈 EMA sweep just found crossing
  // on its 1m chart (the forming candle counts).
  const last = emaBuyLast.get(p.pool) || 0;
  const x = scalpm.emaCrossUp(
    rows.filter((r) => r.time > last || !last),
    { live },
  );
  const sig = autoScalpi?.signals?.at?.(-1);
  const scalpiLong =
    sig?.side === "buy" &&
    sig.time >= rows[Math.max(0, n - 3)].time &&
    sig.time > last &&
    !!scalpm.emaCrossUp(rows, { live, within: 40, young: 1e9 });
  // 🟢 Green lines (Eugenius, 2026-12-19: "always buy it when the lines are
  // green and the candle to keep its position going long"): price over the
  // EMA 34, EMA 34 over EMA 89 and rising, and the last closed candle green.
  const greenLines = (() => {
    if (rows.length < 20) return false;
    const e = (n) => {
      const k = 2 / (n + 1);
      let v = rows[0].close;
      const out = [];
      for (const r of rows) out.push((v = r.close * k + v * (1 - k)));
      return out;
    };
    const f = e(EMA_BUY_LEN);
    const sl = e(89);
    const sh = shadeRead(rows);
    return (
      live > f.at(-1) &&
      f.at(-1) > sl.at(-1) &&
      f.at(-1) > f.at(-3) &&
      sh?.dir === "green" &&
      rows[n].time > last
    );
  })();
  if (!(fromSweep || x || scalpiLong || greenLines)) return;
  if (fromSweep) scan.emaPending = null;
  const key = `${p.pool}:${rows[n].time}`;
  if (emaBuySeen.has(key)) return;
  emaBuySeen.add(key);
  emaBuyLast.set(p.pool, rows[n].time);
  emaBuyBusy = true;
  try {
    const ml = stratMarks.get(p.pool) || [];
    ml.push({ ts: rows[n].time, text: "📈 EMA · BUY" });
    stratMarks.set(p.pool, ml.slice(-20));
    notify(
      `📈 ${p.token.symbol} is over the EMAs ${EMA_BUY_LEN}/89${fromSweep ? " (found by the EMA sweep)" : scalpiLong ? " (⚡ SCALPI LONG)" : !x && greenLines ? " (🟢 green lines + green candle)" : ""}`,
      "signal",
    );
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on 📈 price over the EMAs ${EMA_BUY_LEN}/89`,
      { early: true },
    );
  } finally {
    emaBuyBusy = false;
  }
}

// 📈 EMA sweep (Eugenius, 2026-12-19: "scan all tokens at new, and trending
// to activate a buy order scanning that price goes across ema's"): with Auto
// and EMA buy on, New and Trending coins get their 1m candles read a few at
// a time (least recently read first); one that just went over its EMAs 34/89
// is where Auto goes next, and it buys there at once (all gates but the
// strategy wait still apply). Practice only.
const emaSwept = new Map(); // pool -> last read time
// Candles on Auto's timeframe for a coin that isn't on screen: 2m from the
// candle feed; 30s from the coin's recent trades (sim: its price path).
async function autoRows(p, tf = state.autoTf) {
  const secs = TRADE_TFS[tf];
  if (!secs || isSim())
    return data()
      .ohlcv(p.pool, tf, p.side, 2)
      .catch(() => null);
  const t = await data()
    .trades(p.pool, p.token.address)
    .catch(() => null);
  return t ? signals.candlesFromTrades(t, secs) : null;
}
let emaSweepBusy = false;
async function emaSweep() {
  // 🏁 🌊 They may not buy what the sweep finds.
  if (state.begin || state.emaWave) return;
  // 🎒 PWE Small Fry picked: the same sweep looks for its dips instead.
  const small = smallHunt();
  const high = highHunt(); // 🏔 or for its floors, on Trending
  const swing = primeHunt(); // 🔱 or for its band breaks
  const own = small || high || swing;
  if (!(state.emaBuy || own) || !autoLive() || emaSweepBusy) return;
  if (own && scan.fireNext) return;
  if (focusStay().why) return; // 🎯 looks again once Auto may move
  if (scan.emaPending && Date.now() - scan.emaPending.at < 90_000) return;
  const open = paper.holdings().filter((h) => h.amount > 0n);
  if (open.length >= autoMaxOpen()) return;
  emaSweepBusy = true;
  try {
    const held = new Set(open.map((h) => h.address));
    const byPool = new Map();
    for (const k of high ? ["trending"] : ["new", "trending"]) {
      const c = feedCache.get(k);
      if (!c || Date.now() - c.at > 60_000) feedPools(k).catch(() => {});
      for (const p of c?.pools || []) byPool.set(p.pool, p);
    }
    const now = Date.now();
    const pick = [...byPool.values()]
      .filter(
        (p) =>
          p?.token &&
          !p.placeholder &&
          !p.pweWatch &&
          !isPweCoin(p.token.address) &&
          !held.has(p.token.address) &&
          !autoJunk(p) &&
          p.pool !== state.selected?.pool &&
          liqOk(p) &&
          (!small || capOf(p) >= smallport.SMALL_PORT.minMc) &&
          (!high || highFit(p).ok) &&
          now - (emaSwept.get(p.pool) || 0) >
            (own && isSim() ? 10_000 : 120_000),
      )
      .sort((a, b) => (emaSwept.get(a.pool) || 0) - (emaSwept.get(b.pool) || 0))
      .slice(0, isSim() ? 8 : 2);
    for (const p of pick) {
      emaSwept.set(p.pool, Date.now());
      if (high) {
        const x = highcap.highCapStrategy({
          rows: await highFetch(p, 1),
          mc: capOf(p),
          liq: p.liquidity,
          createdAt: p.createdAt,
          safety: rugCache.get(p.token.address)?.res || null,
        });
        if (x.phase !== "hover-zone" && x.phase !== "dart") continue;
        if (frozen()) return;
        scan.fireNext = p;
        scan.pausedUntil = 0;
        scan.next = Date.now() + 500;
        toast(
          `🏔 High-Cap Dip: ${p.token.symbol} is holding a floor after a deep pullback, Auto moves to it`,
          "info",
        );
        return;
      }
      if (small) {
        const rows = isSim()
          ? await sim.ohlcv(p.pool, "5s").catch(() => null)
          : await data()
              .trades(p.pool, p.token.address)
              .then((t) => signals.candlesFromTrades(t, 5))
              .catch(() => null);
        const x = smallport.smallPortStrategy({
          rows: rows || [],
          mc: capOf(p),
          safety: rugCache.get(p.token.address)?.res || null,
        });
        if (x.phase !== "hover-zone" && x.phase !== "dart") continue;
        if (frozen()) return;
        scan.fireNext = p;
        scan.pausedUntil = 0;
        scan.next = Date.now() + 500;
        toast(
          `🎒 PWE Small Fry: ${p.token.symbol} spiked and is in its dip, Auto moves to it`,
          "info",
        );
        return;
      }
      if (swing) {
        const x = prime.primeSwingStrategy({
          // The candles its rules will read once the coin is on screen.
          rows: (await autoRows(p, isSlowTf(state.tf) ? "1s" : state.tf)) || [],
          cfg: primeCfg,
        });
        if (x.phase !== "hover-zone" && x.phase !== "dart") continue;
        if (frozen()) return;
        scan.fireNext = p;
        scan.pausedUntil = 0;
        scan.next = Date.now() + 500;
        toast(
          `🔱 Prime Swing Pro: ${p.token.symbol} ${x.buy ? "just broke its band" : "is over its band"}, Auto moves to it`,
          "info",
        );
        return;
      }
      let rows = await autoRows(p);
      if ((rows?.length ?? 0) < 12 && state.autoTf === "2m")
        rows = await data()
          .ohlcv(p.pool, "1m", p.side, 2)
          .catch(() => null);
      const x = scalpm.emaCrossUp(rows, {
        live: Number(p.priceUsd) || undefined,
      });
      if (!x) continue;
      if (frozen()) return;
      scan.emaPending = { pool: p.pool, at: Date.now() };
      scan.fireNext = p;
      scan.pausedUntil = 0;
      scan.next = Date.now() + 1000;
      toast(
        `📈 EMA sweep: ${p.token.symbol} just went over its EMAs 34/89 on the ${state.autoTf} chart, Auto moves to it`,
        "info",
      );
      return;
    }
  } finally {
    emaSweepBusy = false;
  }
}

// 🏁 Begin strategy (Eugenius, 2026-12-21: "how we traded 85 times with
// the strategies we used ... set the same setup and name it Begin
// strategy"): the 2026-12-18/19 setup behind ~85 practice trades a day.
// 🎯 AI Agents mode with the Launch Scout paper-sniping fresh launches, the
// agents playbook exits (take profit, drawdown, stop-loss, max hold), and
// nothing else buys (2026-12-26: "only the begin strategy ... nothing else";
// see agents.mayBuyInBegin). Later layers that hold or block those trades
// are switched off: 🚨 Rug-only, 🐦 My rules, 🧭 GR-only and ✅ Confirmed.
// Safety stays: the guard, 🛡 rug gate, 🚨 rug-watch, 📦 bundle check and
// 👨‍💻 dev-sell exit. Clicking again puts back the settings from before.
const BEGIN_FLAGS = [
  ["original", "pwe.original.v1", "original", true],
  ["rugOnly", "pwe.rugOnly", "rugonly", false],
  ["myExits", "pwe.myExits", "myexits", false],
  ["pakAlways", "pwe.pakAlways.v1", "pakalways", false],
  ["strictBuy", "pwe.strictBuy", "strictbuy", false],
];
function paintFlag(attr, on) {
  for (const b of document.querySelectorAll(`[data-${attr}]`)) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
}
// 🔎 Strategy scan by itself (Eugenius, 2027-01-01: "I don't want to go through
// the same situation"): with 🏁 Begin off and quick practice off, a scan left
// on 🎯 AI Agents snipe, which only buys brand-new launches, goes back to
// Strategy scan. Not when he picked AI Agents himself.
function scanDefault() {
  if (state.begin || sim.isQuick() || state.scanMode !== "agents") return;
  if (store.get("pwe.scanMode.byHand", "") === "agents") return;
  setScanModeTo("strategy");
}
function setScanModeTo(mode) {
  state.scanMode = mode;
  store.set("pwe.scanMode", mode);
  const sel = $("scan-mode");
  if (sel) {
    sel.value = mode;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  scan.next = 0;
  renderAgents();
}
function setBegin(on, { startAuto = true, real = true } = {}) {
  if (on === state.begin) return;
  // 📡 Begin on real launches by default: turned on over made-up coins, Data
  // moves to real coins with practice money (Eugenius, 2026-12-31). 🔥 Start
  // practice buying keeps its simulator; Simulated in Data still works after.
  if (on && real && isSim()) {
    setSource("gecko");
    sourceChanged();
    if (!state.paper) setPractice(true);
    toast(
      "📡 Data is on real coins now, so 🏁 Begin snipes real launches with practice money. Pick Simulated in Data for made-up coins",
      "info",
    );
  }
  // 📋 Real prices mode switches Begin off, so turning Begin on ends it first
  // and stays on real coins: Begin then snipes real launches (2026-12-31).
  if (on && offerSaved()) {
    offerOff({ quiet: true })
      .then(() => {
        if (!state.begin) setBegin(true, { startAuto });
        else if (startAuto && !state.sig.auto) $("auto-btn")?.click();
      })
      .catch((err) => toast(err.message, "error"));
    return;
  }
  if (on) setEmaWave(false, { back: false });
  if (on) {
    store.set("pwe.begin.prev", {
      flags: Object.fromEntries(BEGIN_FLAGS.map(([k]) => [k, state[k]])),
      scanMode: state.scanMode,
      scout: state.agents.scout,
    });
    for (const [k, key, attr, v] of BEGIN_FLAGS) {
      state[k] = v;
      store.set(key, v);
      paintFlag(attr, v);
    }
    state.agents.scout = true;
    store.set("pwe.agents", state.agents);
    setScanModeTo("agents");
    if (startAuto && !state.sig.auto) $("auto-btn")?.click();
  } else {
    const prev = store.get("pwe.begin.prev", null);
    if (prev) {
      for (const [k, key, attr] of BEGIN_FLAGS) {
        if (!(k in prev.flags)) continue;
        state[k] = prev.flags[k];
        store.set(key, state[k]);
        paintFlag(attr, state[k]);
      }
      state.agents.scout = prev.scout;
      store.set("pwe.agents", state.agents);
      setScanModeTo(prev.scanMode || "strategy");
    }
  }
  state.begin = on;
  if (!on) scanDefault();
  store.set("pwe.begin", on);
  paintFlag("begin", on);
  toast(
    on
      ? `🏁 Begin strategy on: 🎯 AI Agents + Launch Scout snipes fresh launches, and nothing else buys. Exits: targets 1 to 4, drawdown, stop-loss, time limit, or a rug alarm. Safety checks stay. Practice only. Click 🏁 Begin again to go back to your other strategies.`
      : "🏁 Begin strategy off: your settings from before are back",
    "soft",
  );
}
// Begin is the paper trading for now, so it is switched on once in every
// browser that used the terminal before, on the data that was open. Auto stays as it was left, and the 🌱 starter set-up keeps
// the strategy its own four questions picked. Switched off later, it stays off.
// First visits keep the normal opening (live data, no preset).
function beginOnce() {
  if (store.get("pwe.beginOnly.v1", false)) return;
  store.set("pwe.beginOnly.v1", true);
  if (starter.book || !RETURNING) return;
  setBegin(true, { startAuto: false, real: false });
  // It no longer switches Data to the simulated PWE coins: on real data Begin
  // snipes real launches with practice money (Eugenius, 2026-12-31).
}
// 🌊 EMA waves (Eugenius, 2026-12-28; the rules are in js/emawave.js): with
// Auto on, buy when a candle closes above the EMA, sell all of it at the end of
// wave 1, buy again at the end of wave 2, sell all of it at the end of wave 3,
// then the next coin. One coin at a time. A preset like 🏁 Begin: while it is
// on nothing else buys, and switching it off puts the settings back.
//
// 🚪 How Auto closes (Eugenius, 2026-12-28: "create options of Elliott wave and
// the rug close options"). The rug alarm and the stop-loss stay on in all.
const CLOSE_BY = {
  wave: {
    name: "🌊 Elliott wave",
    what: "🌊 EMA waves trades close at the end of wave 1 and wave 3. Trades of the other strategies sell at targets 1, 2 and 3",
  },
  targets: {
    name: "🎯 Targets 1, 2, 3",
    what: "Every trade sells 50% at target 1, 25% at target 2 and 25% at target 3. EMA waves then buys at wave 0 only",
  },
  rug: {
    name: "🚨 Rug only",
    what: "Auto holds until a rug alarm. EMA waves then buys at wave 0 only",
  },
  // 📉 (Eugenius, 2026-12-31: "we need to add a trailing stop to that").
  trail: {
    name: "📉 Trailing stop",
    get what() {
      const c = state.trailClose;
      return `Once a trade is up +${c.armPct}%, the stop follows its best price, ${c.trailPct}% under it, and sells the rest when the price falls back to it. Targets 1, 2 and 3 still sell their parts on the way up. EMA waves then buys at wave 0 only`;
    },
  },
};
// The two numbers of 📉 Trailing stop, as menus beside "How Auto closes".
const trailSetHtml = () =>
  `<span class="trail-set" data-trailset${state.closeBy === "trail" ? "" : " hidden"}>` +
  `<label>from <select data-trailarm data-dwellpick="Rest on a choice: the trailing stop starts once the trade is up this much">${trailc.ARM_CHOICES.map((v) => `<option value="${v}"${v === state.trailClose.armPct ? " selected" : ""}>+${v}%</option>`).join("")}</select></label>` +
  `<label>trail <select data-trailpct data-dwellpick="Rest on a choice: how far under the best price the trailing stop follows">${trailc.TRAIL_CHOICES.map((v) => `<option value="${v}"${v === state.trailClose.trailPct ? " selected" : ""}>${v}%</option>`).join("")}</select></label>` +
  `</span>`;
const closeByOptions = () =>
  Object.entries(CLOSE_BY)
    .map(
      ([k, v]) =>
        `<option value="${k}"${k === state.closeBy ? " selected" : ""}>${v.name}</option>`,
    )
    .join("");
function setCloseBy(v) {
  if (!CLOSE_BY[v]) return;
  state.closeBy = v;
  store.set("pwe.closeBy", v);
  state.sellTargets = v !== "rug";
  store.set("pwe.sellTargets", state.sellTargets);
  paintFlag("selltargets", state.sellTargets);
  paintCloseBy();
  drawStopLine();
}
function paintCloseBy() {
  const v = state.closeBy;
  for (const el of document.querySelectorAll("[data-closeby]")) {
    el.value = v;
    el.title = `${CLOSE_BY[v].what}. The rug alarm and the stop-loss stay on`;
  }
  for (const el of document.querySelectorAll("[data-trailset]"))
    el.hidden = v !== "trail";
  for (const el of document.querySelectorAll("[data-trailarm]"))
    el.value = String(state.trailClose.armPct);
  for (const el of document.querySelectorAll("[data-trailpct]"))
    el.value = String(state.trailClose.trailPct);
  refreshPicks();
}
function bindCloseBy() {
  $("close-by").innerHTML = closeByOptions();
  $("close-by").closest("label")?.insertAdjacentHTML("afterend", trailSetHtml());
  document.addEventListener("change", (e) => {
    const arm = e.target.matches?.("[data-trailarm]");
    if (arm || e.target.matches?.("[data-trailpct]")) {
      state.trailClose = trailc.trailCfg({
        ...state.trailClose,
        [arm ? "armPct" : "trailPct"]: Number(e.target.value),
      });
      store.set("pwe.trailClose", state.trailClose);
      paintCloseBy();
      toast(`${CLOSE_BY.trail.name}: ${CLOSE_BY.trail.what}`, "soft");
      return;
    }
    if (!e.target.matches?.("[data-closeby]")) return;
    setCloseBy(e.target.value);
    toast(
      `${CLOSE_BY[state.closeBy].name}: ${CLOSE_BY[state.closeBy].what}. The rug alarm and the stop-loss stay on. Practice only`,
      "soft",
    );
  });
  paintCloseBy();
}
const ewCfg = () => ({
  ...emaw.EMA_WAVE,
  stopPct: state.stopCfg.on ? state.stopCfg.stopPct : 100,
});
function setEmaWave(on, { startAuto = true, back = true } = {}) {
  if (on === state.emaWave) return;
  if (on) {
    const prev = { begin: state.begin, tfLock: state.tfLock };
    setBegin(false);
    prev.scanMode = state.scanMode;
    store.set("pwe.emaWave.prev", prev);
    if (state.scanMode === "agents") setScanModeTo("strategy");
  }
  state.emaWave = on;
  store.set("pwe.emaWave", on);
  paintFlag("emawave", on);
  scan.next = 0;
  if (on) {
    if (!isTradeTf()) pickTf(EW_TF); // the chart shows the candles it reads
    if (startAuto && !state.sig.auto) $("auto-btn")?.click();
  } else {
    if (ew?.run.phase === "w2") ewEnd("switched off");
    const prev = store.get("pwe.emaWave.prev", null);
    if (prev) {
      if (state.tfLock === EW_TF && prev.tfLock) pickTf(prev.tfLock);
      setScanModeTo(prev.scanMode || "strategy");
      if (back && prev.begin) setBegin(true, { startAuto: false, real: false });
    }
  }
  toast(
    on
      ? `🌊 EMA waves on: buys when a ${ewTf()} candle closes above the EMA ${emaw.EMA_WAVE.lens.join(" and ")}, sells at the end of wave 1, buys again at the end of wave 2, sells at the end of wave 3, then the next coin. Nothing else buys. Practice only`
      : "🌊 EMA waves off: your settings from before are back. A trade it still holds closes by its own rules",
    "soft",
  );
}
// On once in a browser that used the terminal before, like beginOnce(). Auto
// stays as it was left, and switched off later it stays off.
function emaWaveOnce() {
  if (store.get("pwe.emaWave.v1", false)) return;
  store.set("pwe.emaWave.v1", true);
  if (starter.book || !RETURNING) return;
  setEmaWave(true, { startAuto: false });
}

// The plan reads the candles on the chart (he watches 2s), so the EMA cross he
// sees is the one it buys. A trade it follows keeps the candles it began on.
const ewTf = () => (isTradeTf() ? state.tf : EW_TF);
// Seconds a cross stays fresh enough to buy.
const ewFresh = (tf) => Math.max(20, 3 * TRADE_TFS[tf]);
// The plan's candles for a coin, the forming one last.
async function ewRows(p, tf) {
  if (p.sim) return sim.ohlcv(p.pool, tf);
  if (state.selected?.pool === p.pool)
    return signals.candlesFromTrades(
      [...state.tradeBuf.values()],
      TRADE_TFS[tf],
    );
  return (await autoRows(p, tf)) || [];
}
// A candle is closed once its time is over, even if no trade came after it.
function ewClosed(rows, tf) {
  const now = Date.now() / 1000;
  return rows.filter((r) => r.close > 0 && r.time + TRADE_TFS[tf] <= now);
}
function ewSave() {
  store.set("pwe.emaWave.run", ew);
  drawEwLines();
}
function ewMark(p, ts, text, sell = false) {
  const ml = stratMarks.get(p.pool) || [];
  ml.push({ ts, text, sell });
  stratMarks.set(p.pool, ml.slice(-20));
}
// Over: the lines stay on that coin's chart, Auto goes to the next coin.
function ewEnd(why) {
  if (!ew) return;
  const { p } = ew;
  ewLast = ew;
  if (ew.run.w2) {
    ewDone = [...ewDone, p.token.address].slice(-200);
    store.set("pwe.emaWave.done", ewDone);
    renderFeed();
    if (state.feed === "pwelaunch") loadFeed({ quiet: true });
  }
  ew = null;
  ewSave();
  autoWhy.push({ t: Date.now(), why: `🌊 ${p.token.symbol} done: ${why}` });
  // Wave 3 over: on to the next coin, also from one you picked yourself. A
  // count that broke earlier leaves your pick on the chart to start again.
  if (
    state.emaWave &&
    state.selected?.pool === p.pool &&
    (ewLast.run.w2 || scan.pick !== p.pool)
  ) {
    focusUnpick();
    scan.next = Date.now();
    setTimeout(scanTick, 0);
  }
}
// One practice buy for the plan, on the coin on screen. -> bought
async function ewBuy(p, n, tf) {
  if (!autoLive() || state.selected?.pool !== p.pool) return false;
  ewBuying = p.pool;
  missedFill = "";
  try {
    await practiceBuyNow(
      await snipeSize(p),
      `${emaw.WHY} ${n}${n ? " end, for wave 3" : `: ${tf} candle closed above the EMA ${emaw.EMA_WAVE.lens.join(" and ")}`}`,
      { skipReview: true, early: true, ownPlan: true },
    );
  } finally {
    ewBuying = "";
  }
  return paper.tokenBalance(p.token.address) > 0n;
}
async function ewSell(s, px, why) {
  if (checkingStops) return false; // tried again in a second
  checkingStops = true;
  try {
    const up = (px / s.entry - 1) * 100;
    const label = `${why.replace("🌊 End", "🌊 EMA waves: end")} (${fmtPct(up)}), closed 100%`;
    if ((await fireStop(s, false, px, { share: 1n, label })) === false)
      return false;
    announceClose(s, label, up);
    drawStopLine();
    return true;
  } finally {
    checkingStops = false;
  }
}

const ewSeen = new Map(); // pool -> time of the last wave 0 candle tried
let ewBusy = false;
async function ewTick() {
  if (ewBusy) return;
  ewBusy = true;
  try {
    if (ew) await ewFollow();
    else if (state.emaWave && autoLive() && state.selected) await ewStart();
  } finally {
    ewBusy = false;
  }
}
async function ewStart() {
  const p = state.selected;
  if (offLimits(p.token.address) || ewDone.includes(p.token.address)) return;
  if (state.feed === "pwelaunch" && !p.pweSim) return;
  if (paper.tokenBalance(p.token.address) > 0n) return;
  const tf = ewTf();
  const all = await ewRows(p, tf);
  const closed = ewClosed(all, tf);
  const run = emaw.catchUp(closed, ewCfg());
  if (!run || ewSeen.get(p.pool) === run.w0.time) return;
  const book = paper.bookKey();
  const px = Number(all.at(-1)?.close);
  const late = Date.now() / 1000 - run.w0.time - TRADE_TFS[tf] > ewFresh(tf);
  if (run.phase === "w1" && !emaw.stillAbove(closed, px, ewCfg())) return;
  // Wave 0 passed before you opened it. Too far up to buy now: on a coin you
  // picked it waits for the end of wave 2, otherwise the next coin's turn.
  if (run.phase !== "w1" || (late && !emaw.nearWave0(run, px, ewCfg()))) {
    if (scan.pick !== p.pool) return;
    ewSeen.set(p.pool, run.w0.time);
    ew = { p, book, run, tf };
    ewLast = null;
    return ewSave();
  }
  const bought = await ewBuy(p, 0, tf);
  if (!bought && missedFill === p.pool) return; // tried again in a second
  ewSeen.set(p.pool, run.w0.time);
  if (!bought) return;
  ewMark(p, run.w0.time, "🌊 WAVE 0 · BUY");
  Object.assign(run, { idle: false, missed: false });
  // The stop-loss counts from the price it paid.
  if (px > 0) run.stop = px * (1 - ewCfg().stopPct / 100);
  const entry = { px, emas: emaw.emasNow(closed, ewCfg()) };
  ew = { p, book, run, tf, entry };
  ewLast = null;
  // 🚪 Closed by targets or a rug alarm: the waves have no more to do.
  if (state.closeBy !== "wave") [ew, ewLast] = [null, ew];
  ewSave();
}
async function ewFollow() {
  const { p, book, tf = EW_TF } = ew;
  const id = stopId(book, p.token.address);
  const s = () => state.stops[id];
  const holds = emaw.holding(ew.run);
  // The stop-loss, a rug alarm or you closed it.
  if (holds && !s()?.ewave) return ewEnd("the trade was closed");
  if (rugged.has(p.token.address) && !holds) return ewEnd("rug alarm");
  if (planDropped(p.token.address) && !holds)
    return ewEnd("you got rid of its plan");
  if (!holds && (state.selected?.pool !== p.pool || paper.bookKey() !== book))
    return ewEnd("you moved to another coin");
  if (!holds && scan.freed === p.pool) return ewEnd("Next coin");
  const all = await ewRows(p, tf);
  const px = Number(all.at(-1)?.close);
  const out =
    emaw.liveExit(ew.run, px) || emaw.timeUp(ew.run, Date.now() / 1000);
  if (out) {
    if (holds) {
      if (!s()) return;
      const at = px > 0 ? px : s().peak;
      if (!(await ewSell(s(), at, out))) return;
      ewMark(p, Math.floor(Date.now() / 1000), "🌊 SELL", true);
    }
    return ewEnd(out);
  }
  const rows = ewClosed(all, tf);
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].time <= ew.run.seen) continue;
    const r = emaw.step(ew.run, rows[i - 1], rows[i], ewCfg());
    if (r.act === "sell" && holds) {
      if (!s()) return;
      if (!(await ewSell(s(), px, r.why))) return; // same candle, next second
      ewMark(
        p,
        rows[i].time,
        `🌊 ${r.run.phase === "w2" ? "WAVE 1 END" : /wave 3/.test(r.why) ? "WAVE 3 END" : ""} · SELL`,
        true,
      );
    }
    if (r.act === "buy") {
      if (!(await ewBuy(p, 2, tf))) {
        // A missed fill is tried again until the next candle closes.
        if (missedFill === p.pool && i === rows.length - 1) return;
        return ewEnd("the wave 2 buy was refused");
      }
      ewMark(p, rows[i].time, "🌊 WAVE 2 END · BUY");
    }
    ew.run = r.run;
    ewSave();
    if (r.act === "buy" && state.closeBy !== "wave")
      return ewEnd("the wave 3 trade closes by your own choice");
    if (r.run.phase === "done") return ewEnd(r.run.why);
  }
}
// Reads the coins Auto isn't on and moves to one
// that has just closed above its EMAs.
const ewSwept = new Map(); // pool -> last read
let ewSweeping = false;
async function ewSweep() {
  if (!state.emaWave || !autoLive() || ew || ewSweeping || ewBusy) return;
  if (scan.fireNext || focusHolds()) return;
  if (Date.now() < scan.pausedUntil) return;
  const open = paper.holdings().filter((h) => h.amount > 0n);
  if (open.length >= autoMaxOpen()) return;
  ewSweeping = true;
  try {
    // The simulator has no request limit, so all its coins are read each time,
    // and of several crosses the one least likely to crash goes first.
    // On live data one coin a turn, the least recently read.
    const own = state.feed === "pwelaunch";
    const pools = isSim()
      ? own
        ? state.feedPools.filter((p) => p.pweSim)
        : await sim.newPools()
      : (scan.lastQueue || []).filter((p) => !forecastAvoid(p));
    const crash = new Map(pools.map((p) => [p.pool, forecastFor(p)?.rug ?? 0]));
    const list = pools
      .filter(
        (p) =>
          !p.placeholder &&
          !autoJunk(p) &&
          p.pool !== state.selected?.pool &&
          !offLimits(p.token.address) &&
          !ewDone.includes(p.token.address) &&
          !isPweCoin(p.token.address) &&
          !paper.tokenBalance(p.token.address) &&
          liqOk(p),
      )
      .sort((a, b) =>
        isSim()
          ? crash.get(a.pool) - crash.get(b.pool)
          : (ewSwept.get(a.pool) || 0) - (ewSwept.get(b.pool) || 0),
      )
      .slice(0, isSim() ? 60 : 1);
    for (const p of list) {
      ewSwept.set(p.pool, Date.now());
      const tf = ewTf();
      const all = await ewRows(p, tf);
      const closed = ewClosed(all, tf);
      const run = emaw.catchUp(closed, ewCfg());
      if (run?.phase !== "w1" || ewSeen.get(p.pool) === run.w0.time) continue;
      const age = Date.now() / 1000 - run.w0.time - TRADE_TFS[tf];
      const px = all.at(-1).close;
      if (age > ewFresh(tf) / 2 && !emaw.nearWave0(run, px, ewCfg())) continue;
      if (!emaw.stillAbove(closed, px, ewCfg())) continue;
      if (ew || frozen() || !state.emaWave) return;
      scan.fireNext = p;
      scan.next = Date.now();
      scanTick();
      return;
    }
  } finally {
    ewSweeping = false;
  }
}

// The wave lines on the chart, and the (0) (1) (2) on their candles.
let ewLines = [];
const ewShown = () => {
  const pool = state.selected?.pool;
  return pool ? [ew, ewLast].find((x) => x?.p.pool === pool)?.run : null;
};
function drawEwLines() {
  if (!candles) return;
  for (const l of ewLines)
    if (l.series === candles) candles.removePriceLine(l.line);
  ewLines = emaw.levels(ewShown()).map((x) => ({
    series: candles,
    line: candles.createPriceLine({
      price: x.price,
      color: ["#60a5fa", "#f5c04a", "#60a5fa", "#22e39a"][x.n],
      lineWidth: 2,
      lineStyle: x.n === 3 ? 2 : 0,
      axisLabelVisible: true,
      title: x.text,
    }),
  }));
}
function ewWaves() {
  const at = (ts) => chartRows.findLast((r) => r.time <= ts)?.time;
  const list = emaw
    .levels(ewShown())
    .map((x) => ({ ...x, time: x.time && at(x.time) }))
    .filter((x) => x.time);
  return list.length ? list : null;
}
window.pweEmaWave = () => ({ on: state.emaWave, on_coin: ew, last: ewLast });

function setOriginal(on) {
  state.original = on;
  store.set("pwe.original.v1", on);
  for (const b of document.querySelectorAll("[data-original]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  toast(
    on
      ? "🕰 Original strategy on: Auto buys the way it did over the last few days (no dev entry, consensus buy, second firing or wave-2 re-buy). Practice only"
      : "🕰 Original off: tonight's extra buy triggers are on (💉 dev entry if its switch is on, 🎯 consensus buy, 🔥 second firing, 🌊 wave-2 re-buy)",
    "soft",
  );
}
function setDevEntry(on) {
  state.devEntry = on;
  store.set("pwe.devEntry", on);
  for (const b of document.querySelectorAll("[data-deventry]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  const c = $("dev-entry");
  if (c) c.checked = on;
  toast(
    on
      ? "💉 Dev injection entry on: Auto buys a new coin right after its dev wallet buys (rug gate still on). Practice only"
      : "💉 Dev injection entry off: Auto waits for the strategy's BUY",
    "soft",
  );
}

// 💉 Dev injection entry (Eugenius, 2026-12-19: "entry of buying should be
// earliest possible injection of buy from the dev"). On the coin on screen,
// a new coin (<24 h) whose dev wallet just bought (last 90 s, no dev sell
// seen) gets an Auto practice buy at once, without waiting for the
// strategy. Rug gate, research, slots, mood pause and the PWE-coin rule stay.
const devEntrySeen = new Set(); // mint:tradeId already acted on
const devEntryDone = new Set(); // mints bought this way this page session
let devEntryBusy = false;
function devEntryProbe() {
  const p = state.selected;
  if (!state.devEntry || !autoLive() || !p)
    return { why: frozen() ? "frozen" : "off" };
  if (!devw.isNewCoin(p)) return { why: "not a new coin" };
  if (devEntryDone.has(p.token.address)) return { why: "already entered" };
  if (paper.tokenBalance(p.token.address) > 0n) return { why: "holding" };
  const addr =
    p.devAddr ||
    pumpDevs.get(p.token.address) ||
    (p.sim ? sim.devOf?.(p.token.address) : null) ||
    (rugLast?.symbol === p.token.symbol ? rugLast.devAddr : null);
  if (!addr) return { why: "dev wallet unknown" };
  const low = String(addr).toLowerCase();
  const mine = [...state.tradeBuf.values()]
    .filter((t) => String(t.wallet || "").toLowerCase() === low)
    .sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  const last = mine[0];
  if (!last) return { why: "no dev trade seen" };
  if (last.kind !== "buy" || mine.some((t) => t.kind === "sell"))
    return { why: "dev sold" };
  const age = Date.now() - Date.parse(last.time);
  if (!(age >= -5000 && age <= 90_000))
    return { why: `last dev buy ${Math.round(age / 1000)} s ago` };
  return { p, last, age: Math.max(0, age) };
}
window.pweDev = () => {
  const r = devEntryProbe();
  return r.why || `ready: dev bought ${Math.round(r.age / 1000)} s ago`;
};
async function devEntryTick() {
  if (devEntryBusy || state.original || quietFor("micro")) return;
  const { p, last, age } = devEntryProbe();
  if (!p) return;
  const key = `${p.token.address}:${last.id}`;
  if (devEntrySeen.has(key)) return;
  devEntrySeen.add(key);
  devEntryBusy = true;
  try {
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on 💉 dev injection: the dev bought ${fmtUsd(last.usd || 0)} ${Math.round(age / 1000)} s ago`,
      { early: true },
    );
    if (paper.tokenBalance(p.token.address) > 0n) {
      devEntryDone.add(p.token.address);
      const ml = stratMarks.get(p.pool) || [];
      ml.push({
        ts: Math.floor(Date.parse(last.time) / 1000),
        text: "💉 DEV · BUY",
      });
      stratMarks.set(p.pool, ml.slice(-20));
    }
  } finally {
    devEntryBusy = false;
  }
}

function setClassic(on) {
  state.classicFire = on;
  store.set("pwe.classicFire", on);
  for (const b of document.querySelectorAll("[data-classic]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  toast(
    on
      ? "🔁 Classic firing on: Pakwone and chart patterns no longer block Auto (non-GR buys half size). Practice only"
      : "🔁 Classic firing off: tonight's stricter gates are back",
    "soft",
  );
}
function setScalpi(on) {
  state.scalpi = on;
  store.set("pwe.scalpi", on);
  const cb = $("scalpi-on");
  if (cb) cb.checked = on;
  for (const b of document.querySelectorAll("[data-scalpi]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  if (chartRows.length) runSignals(chartRows);
}
function drawScalpi(rows) {
  if (!scalpiSeries) return;
  lastScalpi = state.scalpi ? scalpm.scalpi(rows) : null;
  autoScalpi =
    state.scalpi && lastRows !== rows ? scalpm.scalpi(lastRows) : lastScalpi;
  for (const l of scalpiLines) candles?.removePriceLine(l);
  scalpiLines = [];
  const S = lastScalpi;
  const line = (arr) =>
    S ? rows.map((r, i) => ({ time: r.time, value: arr[i] })) : [];
  scalpiSeries.vwap.setData(line(S?.vwap));
  // 〰 EMA 34/89 show on their own (Eugenius, 2026-12-19: "show ema"), even
  // with Scalpi off. Green while price is over a rising line, red otherwise:
  // these are the "green lines" the 🟢 green-line buy reads.
  if (state.emaLines && rows.length >= 2) {
    const closes = rows.map((r) => r.close);
    const paint = (arr, len) =>
      rows.map((r, i) => ({
        time: r.time,
        value: arr[i],
        color:
          i > 0 && r.close > arr[i] && arr[i] >= arr[i - 1]
            ? len === 34
              ? "#22e39a"
              : "#16a34a"
            : len === 34
              ? "#ff5470"
              : "#b91c1c",
      }));
    scalpiSeries.e34.setData(paint(S?.e34 || scalpm.emaSeries(closes, 34), 34));
    scalpiSeries.e89.setData(paint(S?.e89 || scalpm.emaSeries(closes, 89), 89));
  } else {
    scalpiSeries.e34.setData(line(S?.e34));
    scalpiSeries.e89.setData(line(S?.e89));
  }
  // 〰 EMA 10 / 20 on the candles on screen.
  if (lineShown("ema1020") && rows.length >= 2) {
    const closes = rows.map((r) => r.close);
    const on = (arr) => rows.map((r, i) => ({ time: r.time, value: arr[i] }));
    scalpiSeries.e10.setData(on(scalpm.emaSeries(closes, 10)));
    scalpiSeries.e20.setData(on(scalpm.emaSeries(closes, 20)));
  } else {
    scalpiSeries.e10.setData([]);
    scalpiSeries.e20.setData([]);
  }
  if (!S || !candles) return;
  for (const [price, title] of [
    [S.orHigh, "⚡ OR high"],
    [S.orLow, "⚡ OR low"],
  ])
    scalpiLines.push(
      candles.createPriceLine({
        price,
        color: "#16c784",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: false,
        title,
      }),
    );
}
function scalpiMarkers(rows) {
  if (!state.scalpi || !lastScalpi) return [];
  const have = new Set(rows.map((r) => r.time));
  return lastScalpi.signals
    .filter((g) => have.has(g.time))
    .map((g) => ({
      time: g.time,
      position: g.side === "buy" ? "belowBar" : "aboveBar",
      color: g.side === "buy" ? "#16c784" : "#f97316",
      shape: g.side === "buy" ? "arrowUp" : "arrowDown",
      text: g.side === "buy" ? "⚡ SCALPI LONG" : "⚡ SCALPI SHORT",
    }));
}

function setPakFollow(v) {
  state.pakFollow = v || (state.pakFollow === "ggrr" ? "grrg" : "ggrr");
  store.set("pwe.pak.follow", state.pakFollow);
  for (const b of document.querySelectorAll("[data-pakfollow]"))
    b.textContent = `🧭 ${pakLong()}/${pakShort()}`;
  const sel = $("pak-follow");
  if (sel) sel.value = state.pakFollow;
  toast(
    `🧭 Auto now follows ${pakLong()} for longs and ${pakShort()} for shorts`,
    "soft",
  );
}
// 💡 Auto light: dim when Auto is off, a slow glow while it searches, a fast
// green flash while a practice trade is open.
// "Active Auto Trading" / "Off Auto Trading" line in the P&L box and the PWE
// CALL card (Eugenius, 2026-12-19). Repainted every second with the lamp.
// The newest "not bought" reason from the last 3 minutes, short.
function lastAutoWhy() {
  const x = autoWhy[autoWhy.length - 1];
  if (!x || Date.now() - x.t > 180_000) return "";
  return x.why.length > 60 ? x.why.slice(0, 58) + "…" : x.why;
}
// ⏱ How long paper trading has run (Eugenius, 2026-12-19): this book since
// its first practice trade (or since the terminal first saw it), and Auto
// since it was last switched on.
function fmtSpan(ms) {
  if (!(ms >= 0)) return "–";
  const m = Math.floor(ms / 60_000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d) return `${d}d ${h}h ${mm}m`;
  if (h) return `${h}h ${mm}m`;
  return `${mm}m ${Math.floor((ms % 60_000) / 1000)}s`;
}
function bookSince() {
  const key = `pwe.bookSince.${state.book || "original"}`;
  const saved = store.get(key, null);
  if (saved) return saved;
  let first = Date.now();
  const seen = (iso) => {
    const t = Date.parse(iso || "");
    if (Number.isFinite(t) && t < first) first = t;
  };
  try {
    for (const t of paper.closedFrom(journalBooks())) {
      seen(t.openedAt);
      seen(t.closedAt);
      seen(t.time);
    }
    for (const h of paper.holdingsFrom(journalBooks())) seen(h.openedAt);
  } catch {
    /* journal not ready yet */
  }
  store.set(key, first);
  return first;
}
function autoSince() {
  if (!state.sig.auto) return null;
  let t = store.get("pwe.autoSince", null);
  if (!t) {
    t = Date.now();
    store.set("pwe.autoSince", t);
  }
  return t;
}
// 🏆 PWE Auto record (Eugenius, 2026-12-20: "simply show pwe is a winning
// auto platform"): the real practice record, whole trades (TP scale-outs
// count once), vs a 50% coin flip. Past practice only, never a promise.
let recordCache = { at: 0, book: null, n: 0, w: 0, text: "" };
function autoRecord() {
  if (recordCache.book === state.book && Date.now() - recordCache.at < 10_000)
    return recordCache;
  let n = 0;
  let w = 0;
  let pnl = 0;
  try {
    for (const g of paper.positions(paper.closedFrom(journalBooks()))) {
      if (g.open) continue;
      n++;
      if (g.pnlUsd > 0) w++;
      pnl += g.pnlUsd || 0;
    }
  } catch {}
  const text = n
    ? `🏆 PWE Auto practice record: ${n} trade${n === 1 ? "" : "s"} · ${w} win${w === 1 ? "" : "s"} (${Math.round((w / n) * 100)}% vs a 50% coin flip) · ${signedUsd(pnl)} · past practice, not a forecast`
    : "🏆 PWE Auto practice record: no closed trades yet";
  recordCache = { at: Date.now(), book: state.book, n, w, text };
  return recordCache;
}
// The win rate, large, left of the open coins in the P&L box (Eugenius,
// 2026-12-28: "show win rate larger font"). Same numbers as the 🏆 line, or
// those of the area picked in the box.
function cpWinRate(n, w) {
  const pct = n ? Math.round((w / n) * 100) : null;
  const cls = !n || w * 2 === n ? "" : w * 2 > n ? "up" : "down";
  return (
    `<div class="cp-win" title="Closed practice trades that ended in profit. Past practice, not a forecast.">` +
    `<small>Win rate · practice</small>` +
    `<b class="${cls}">${pct === null ? "–" : `${pct}%`}</b>` +
    `<small>${n ? `${w} of ${n} trade${n === 1 ? "" : "s"}` : "no closed trades yet"}</small></div>`
  );
}
function paintPaperTime() {
  const rec = autoRecord().text;
  for (const el of document.querySelectorAll("[data-record]"))
    el.textContent = rec;
  const now = Date.now();
  const a = autoSince();
  for (const el of document.querySelectorAll("[data-paper-time]"))
    el.textContent =
      `⏱ Paper trading ${fmtSpan(now - bookSince())}` +
      (a ? ` · 🤖 Auto on ${fmtSpan(now - a)}` : " · 🤖 Auto off");
}
function paintAutoState() {
  paintPaperTime();
  const on = !!state.sig.auto;
  for (const el of document.querySelectorAll("[data-auto-state]")) {
    el.classList.toggle("on", on);
    el.classList.toggle("off", !on);
    const why = on ? lastAutoWhy() : "";
    el.classList.toggle("frozen", frozen());
    el.textContent = frozen()
      ? `❄️ Frozen${on ? " · no new buys" : " · Auto off"}`
      : on
        ? `● Active Auto Trading${why ? ` · last skip: ${why}` : ""}`
        : "○ Off Auto Trading";
  }
}
// 🐦 Profit beside the bird (Eugenius, 2026-12-20: "show Profit of auto
// trading next to the floating bird after active trade"): the open practice
// trade on the coin on screen, in $ and %, every second.
function birdPnl() {
  const p = state.selected;
  if (!bird || !p) return bird?.setPnl(null);
  const h = paper
    .holdings()
    .find((x) => x.address === p.token.address && x.amount > 0n);
  const px =
    Number(p.priceUsd) > 0 ? Number(p.priceUsd) : lastRows.at(-1)?.close;
  if (!h || !(px > 0) || !(h.costUsd > 0)) return bird.setPnl(null);
  const usd = (Number(h.amount) / 10 ** h.decimals) * px - h.costUsd;
  bird.setPnl({ usd, pct: (usd / h.costUsd) * 100 }, (v) => fmtUsdFull(v));
}
function tradeLampTick() {
  paintAutoState();
  paintWmAuto();
  birdPnl();
  const open = paper.holdings().some((h) => h.amount > 0n);
  const mode = !state.sig.auto ? "off" : open ? "trade" : "search";
  for (const b of document.querySelectorAll("[data-tradelamp]")) {
    b.dataset.mode = mode;
    b.setAttribute(
      "aria-label",
      mode === "off"
        ? "Auto off"
        : mode === "trade"
          ? "Auto in a trade"
          : "Auto searching",
    );
  }
}
function setAutoFit(on) {
  state.autoFit = on;
  store.set("pwe.autoFit.on", on);
  autoFitKey = "";
  if (!on) autoFitFocus = null;
  for (const b of document.querySelectorAll("[data-autofit]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  if (on) autoFitTick();
  else candles?.applyOptions({});
}
// 💰 Market cap: price × supply. Supply comes from the coin's own market cap
// and price (DEX Screener / GeckoTerminal), so it is only as good as theirs.
function mcSupply(p = state.selected) {
  const mc = Number(p?.marketCap);
  const px = Number(p?.priceUsd);
  return mc > 0 && px > 0 ? mc / px : null;
}
const mcOf = (price) => {
  const sup = mcSupply();
  return sup && price > 0 ? price * sup : null;
};
function axisFormat(v) {
  if (v < 0) return "";
  const mc = state.axisMc ? mcOf(v) : null;
  return mc != null
    ? fmtUsd(mc).replace("$", "")
    : fmtPrice(v).replace("$", "");
}
// ☀️ Chart background: dark (default), white or grey.
const CHART_THEME = {
  dark: { bg: "#0b1414", text: "#9fb8b4", grid: "#132322", border: "#1d3331" },
  white: { bg: "#ffffff", text: "#334155", grid: "#eef2f4", border: "#cbd5e1" },
  grey: { bg: "#c3c8ce", text: "#0f172a", grid: "#b3b9c0", border: "#8a929b" },
};
const BG_ORDER = ["dark", "white", "grey"];
// Pale colors made for the dark chart, and the deeper ones used on white and
// grey so every line, label and marker stays readable.
const LIGHT_SWAP = {
  "#e6f2f0": "#1e293b",
  "#f9a8d4": "#be185d",
  "#f472b6": "#9d174d",
  "#ec4899": "#831843",
  "#86a19d": "#334155",
  "#f5c04a": "#92400e",
  "#facc15": "#854d0e",
  "#4ade80": "#15803d",
  "#22e39a": "#047857",
  "#2dd4bf": "#0f766e",
  "#f87171": "#b91c1c",
  "#f2545b": "#b91c1c",
  "#a78bfa": "#6d28d9",
  "#c4b5fd": "#6d28d9",
  "#93c5fd": "#1d4ed8",
  "#60a5fa": "#1d4ed8",
};
function lc(c) {
  if (!state.chartLight || typeof c !== "string") return c;
  return LIGHT_SWAP[c.toLowerCase()] || c;
}
const BG_ICON = { dark: "🌙", white: "☀️", grey: "🌫" };
state.chartBg = BG_ORDER.includes(state.chartBg) ? state.chartBg : "dark";
state.chartLight = state.chartBg !== "dark";
function lightEdge(row, sh) {
  if (!state.chartLight || sh.level >= 3) return sh.borderColor;
  return (row.close >= row.open ? GREEN : RED)[4];
}
function applyChartTheme() {
  const t = CHART_THEME[state.chartBg] || CHART_THEME.dark;
  // Candle outlines only on white/grey, where pale candles need an edge.
  candles?.applyOptions({ borderVisible: state.chartLight });
  chart?.applyOptions({
    layout: { background: { color: t.bg }, textColor: t.text },
    grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
    rightPriceScale: { borderColor: t.border },
    timeScale: { borderColor: t.border },
  });
  $("chart-area")?.classList.toggle("chart-light", state.chartLight);
  $("chart-area")?.classList.toggle("chart-grey", state.chartBg === "grey");
  const next =
    BG_ORDER[(BG_ORDER.indexOf(state.chartBg) + 1) % BG_ORDER.length];
  for (const b of document.querySelectorAll("[data-light]")) {
    b.classList.toggle("active", state.chartLight);
    b.textContent = BG_ICON[state.chartBg];
    b.title = `Chart background: ${state.chartBg} (click for ${next})`;
  }
  chart3d?.setLight(state.chartBg);
}
function cycleChartBg() {
  const bg = BG_ORDER[(BG_ORDER.indexOf(state.chartBg) + 1) % BG_ORDER.length];
  state.chartBg = bg;
  state.chartLight = bg !== "dark";
  store.set("pwe.chartBg", bg);
  applyChartTheme();
  if (state.selected) loadChart();
  drawWatermark();
}
function setAxisMc(on) {
  state.axisMc = on;
  store.set("pwe.axisMc", on);
  candles?.applyOptions({
    priceFormat: { type: "custom", minMove: 1e-12, formatter: axisFormat },
  });
  for (const b of document.querySelectorAll("[data-mc]")) {
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  }
}
// The prices that fit on the chart: candles, open buy and nearby plan lines.
function fitInfo(orig) {
  const o0 = orig();
  // 📌 Auto-fit: the buy (entry) and the live price always stay inside.
  const o =
    o0 && state.autoFit && autoFitFocus
      ? {
          ...o0,
          priceRange: {
            minValue: Math.min(o0.priceRange.minValue, autoFitFocus.lo),
            maxValue: Math.max(o0.priceRange.maxValue, autoFitFocus.hi),
          },
        }
      : o0;
  // A trade's own view is its candles and its buy: they fill the height.
  if (!o || !overlayRange || tradeView) return o;
  // Auto-scale keeps the candles big: plan lines far from price (a
  // distant TP3 or stop) don't squash them; those show when you drag.
  const lo = o.priceRange.minValue;
  const hi = o.priceRange.maxValue;
  const pad = fullPlan ? Infinity : (hi - lo) * 0.6;
  return {
    ...o,
    priceRange: {
      minValue: Math.min(lo, Math.max(overlayRange.min, lo - pad)),
      maxValue: Math.max(hi, Math.min(overlayRange.max, hi + pad)),
    },
  };
}
function ensureChart() {
  if (chart) return;
  const LC = window.LightweightCharts;
  chart = LC.createChart($("chart"), {
    autoSize: true,
    layout: {
      // No logo on the chart: the footer in index.html carries the library's
      // required credit and link instead. Keep one or the other.
      attributionLogo: false,
      background: { color: "#0b1414" },
      textColor: "#9fb8b4",
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 13,
    },
    grid: { vertLines: { color: "#132322" }, horzLines: { color: "#132322" } },
    rightPriceScale: { borderColor: "#1d3331" },
    timeScale: {
      borderColor: "#1d3331",
      timeVisible: true,
      secondsVisible: false,
      // Empty space after the latest bar, so it never hides under the
      // price-line labels or the hummingbird.
      rightOffset: RIGHT_GAP,
    },
    crosshair: { mode: 0 },
  });
  queueMicrotask(applyChartTheme);
  candles = chart.addCandlestickSeries({
    // A dragged (manual) price range when the chart has been moved up or down.
    // Otherwise fit the candles plus the strategy overlay (so TP3 and the
    // stop stay on screen).
    autoscaleInfoProvider: (orig) => {
      if (priceView) return { priceRange: { ...priceView } };
      const info = fitInfo(orig);
      return centered && !tradeView ? centerOnPrice(info, currentPx) : info;
    },
    upColor: "#2dd4bf",
    downColor: "#f2545b",
    borderVisible: false,
    wickUpColor: "#2dd4bf",
    wickDownColor: "#f2545b",
    priceLineWidth: 2,
    priceFormat: {
      type: "custom",
      minMove: 1e-12,
      formatter: axisFormat,
    },
  });
  // On white/grey backgrounds, pale line colors swap for deeper ones.
  const createLine = candles.createPriceLine.bind(candles);
  const removeLine = candles.removePriceLine.bind(candles);
  // 👁 Every price line gets a kind from its title, so each kind can be
  // shown or hidden from the 👁 Lines list.
  candles.createPriceLine = (o) => {
    const cat = lineCat(o.title || "");
    const line = createLine({
      ...o,
      color: lc(o.color),
      ...(lineShown(cat) ? {} : LINE_HIDDEN),
    });
    chartLines.set(line, { cat, o: { ...o, color: lc(o.color) } });
    return line;
  };
  candles.removePriceLine = (line) => {
    chartLines.delete(line);
    return removeLine(line);
  };
  volumes = chart.addHistogramSeries({
    priceScaleId: "vol",
    priceFormat: { type: "volume" },
    visible: lineShown("volume"),
    priceLineVisible: false,
    // Pressure keeps zero in the middle, so green is always the upper half.
    autoscaleInfoProvider: (orig) => {
      const o = orig();
      if (!o?.priceRange || lowShown !== "pressure") return o;
      const top = Math.max(
        Math.abs(o.priceRange.minValue),
        Math.abs(o.priceRange.maxValue),
      );
      return { ...o, priceRange: { minValue: -top, maxValue: top } };
    },
  });
  bindLowBars();
  chart
    .priceScale("vol")
    .applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
  bindChartMouse();
  // 〰 Renko micro-trend: a stepped line over the candles, green up, red down.
  renkoLine = chart.addLineSeries({
    lineWidth: 3,
    lineType: 1,
    priceLineVisible: false,
    lastValueVisible: false,
    crosshairMarkerVisible: false,
    autoscaleInfoProvider: () => null,
    priceFormat: {
      type: "custom",
      minMove: 1e-12,
      formatter: (v) => (v < 0 ? "" : fmtPrice(v).replace("$", "")),
    },
  });
  // ⚡ Scalpi Pro lines: VWAP (gold), EMA 34 (teal), EMA 89 (violet).
  const scLine = (color, lineWidth, lineStyle = 0) =>
    chart.addLineSeries({
      color,
      lineWidth,
      lineStyle,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      autoscaleInfoProvider: () => null,
      priceFormat: {
        type: "custom",
        minMove: 1e-12,
        formatter: (v) => (v < 0 ? "" : fmtPrice(v).replace("$", "")),
      },
    });
  scalpiSeries = {
    vwap: scLine("#f5c04a", 2),
    e34: scLine("#2dd4bf", 2),
    e89: scLine("#a78bfa", 2),
    // 〰 EMA 10 / 20 (Eugenius, 2026-12-31), their own colors
    e10: scLine("#fbbf24", 2),
    e20: scLine("#60a5fa", 2),
  };
  scalpiSeries.e10.applyOptions({ lastValueVisible: true, title: "EMA 10" });
  scalpiSeries.e20.applyOptions({ lastValueVisible: true, title: "EMA 20" });
  if (!lineShown("ema1020"))
    for (const sr of [scalpiSeries.e10, scalpiSeries.e20])
      sr.applyOptions({ visible: false });
  scalpiSeries.e34.applyOptions({ lastValueVisible: true, title: "EMA 34" });
  if (!lineShown("ema"))
    for (const sr of [scalpiSeries.e34, scalpiSeries.e89])
      sr.applyOptions({ visible: false });
  scalpiSeries.e89.applyOptions({ lastValueVisible: true, title: "EMA 89" });
  // JEV Sophonics: XABCD legs drawn over the candles.
  sophoSeries = chart.addLineSeries({
    color: "#a78bfa",
    lineWidth: 2,
    lineStyle: 0,
    priceLineVisible: false,
    lastValueVisible: false,
    crosshairMarkerVisible: false,
    autoscaleInfoProvider: () => null,
    priceFormat: {
      type: "custom",
      minMove: 1e-12,
      formatter: (v) => (v < 0 ? "" : fmtPrice(v).replace("$", "")),
    },
  });
}

// Local clock time with seconds, e.g. 9:41:05 PM.
const clock = (t) =>
  new Date(t).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });

// Big current price on the chart: green when the last tick went up, red when down,
// with the change over the candles on screen.
let lastLivePx = null;
function showLivePrice(rows) {
  const box = $("live-price");
  const last = rows[rows.length - 1];
  box.hidden = !last;
  if (!last) return;
  const px = last.close;
  const first = rows[0].open || rows[0].close;
  const chg = first > 0 ? ((px - first) / first) * 100 : 0;
  $("live-px").textContent = fmtPrice(px);
  $("live-chg").textContent = `${chg >= 0 ? "+" : ""}${chg.toFixed(1)}%`;
  const mc = mcOf(px);
  $("live-mc").textContent = mc != null ? `MC ${fmtUsd(mc)}` : "";
  const dir =
    lastLivePx === null || px === lastLivePx
      ? (box.dataset.dir ?? (chg >= 0 ? "up" : "down"))
      : px > lastLivePx
        ? "up"
        : "down";
  box.dataset.dir = dir;
  box.classList.toggle("up", dir === "up");
  box.classList.toggle("down", dir === "down");
  lastLivePx = px;
  placeLivePrice();
}

// ---------- chart mouse: drag in any direction, double-click to fit ----------
let priceView = null; // { minValue, maxValue } while dragged vertically

function fitPrice() {
  priceView = null;
  chart.priceScale("right").applyOptions({
    autoScale: true,
    scaleMargins: centered ? CENTER_MARGINS : { top: 0.2, bottom: 0.1 },
  });
  candles.applyOptions({});
}
state.autoScale = store.get("pwe.autoScale", true);

function fitChart() {
  fullPlan = true;
  centered = true;
  fitPrice();
  // Every candle in view, with the gap after the latest one kept clear.
  if (shownCount > 0)
    chart
      .timeScale()
      .setVisibleLogicalRange({ from: -1, to: shownCount - 1 + RIGHT_GAP });
  else chart.timeScale().fitContent();
  candles.applyOptions({}); // re-run autoscale with the full range
  // With a trade on the coin: from its buy to now, not every candle.
  fitTrade();
}
// Shows the trade on this coin now, if there is one.
function fitTrade() {
  const was = [lastDragAt, autoFitKey, fullPlan];
  lastDragAt = 0;
  autoFitKey = "";
  fullPlan = false; // far plan lines would squash the candles
  autoFitTick({ trade: true });
  if (!tradeView) [lastDragAt, autoFitKey, fullPlan] = was;
}

// A new coin or timeframe: the current price in the middle and both axes
// scaled, as a double-click does. Once per chart, so it never undoes your own
// zoom or drag afterwards. With a trade on the coin it shows the trade.
function fitNewChart(id) {
  fittedFor = id;
  tradeView = false;
  fitChart();
  fullPlan = false; // far plan lines would squash the candles
  // 📌 Auto-fit picks its candles now, not in a second jump 1.5 s later.
  lastDragAt = 0;
  autoFitKey = "";
  autoFitTick({ once: true });
}

// ◎ Live: back to the newest candle, price scale on auto, right side clear.
function goLive() {
  fitChart();
  fullPlan = false;
  candles.applyOptions({});
  if (!tradeView) chart.timeScale().scrollToRealTime();
  if (state.upnextOn) {
    state.upnextOn = false;
    store.set("pwe.upnext", false);
    renderUpnext();
  }
}
// 🤖 Chart status badge (lower right): Auto on/off, whether this coin is in an
// open practice trade, and whether price is trending or consolidating.
function chartStatusInfo() {
  const p = state.selected;
  const auto = !!state.sig.auto;
  const out = { auto, trade: null, market: null, sym: p?.token?.symbol || "" };
  if (!p) return out;
  const last =
    lastRows[lastRows.length - 1]?.close ?? candles?.data?.()?.at(-1)?.close;
  const px = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : last;
  const h = paper
    .holdings()
    .find((x) => x.address === p.token.address && x.amount > 0n);
  if (h) {
    const qty = Number(h.amount) / 10 ** h.decimals;
    const entry = qty > 0 && h.costUsd > 0 ? h.costUsd / qty : null;
    out.trade = {
      side: "LONG",
      entry,
      pct: entry && px > 0 ? ((px - entry) / entry) * 100 : null,
      since: h.openedAt,
      by: h.tag?.label || "",
    };
  } else {
    const sh = paper.shorts().find((x) => x.token === p.token.address);
    if (sh)
      out.trade = {
        side: "SHORT",
        entry: sh.entryPx,
        pct: px > 0 ? ((sh.entryPx - px) / sh.entryPx) * 100 : null,
        since: sh.openedAt,
        by: "paper short",
      };
  }
  const rows =
    lastRows.length >= 6 ? lastRows : (candles?.data?.() || []).slice(-60);
  const m = birdMomentum(rows.filter((r) => r.close != null));
  if (m)
    out.market =
      Math.abs(m.m) < 0.2
        ? { k: "flat", t: "〰 Consolidation" }
        : m.m > 0
          ? { k: "up", t: "▲ Trending up" }
          : { k: "down", t: "▼ Trending down" };
  return out;
}
function patternBadge() {
  const s = patternSummary();
  if (!s) return "";
  const { p, d, opt } = s;
  const fit = opt
    ? `fits ${esc(opt.textContent.trim())}${state.strategy === opt.value ? " ✓" : ` <button type="button" class="cs-use" data-use-strategy="${esc(opt.value)}" title="Switch the strategy dropdown to this one">Use</button>`}`
    : d.fit?.strategy === "wait"
      ? "wait for the break"
      : "no long setup";
  return (
    `<span class="cs-pat pat-${p.bias}" title="${esc(`${d.fit?.why || ""}. ${d.history}${d.practice ? `. ${d.practice}` : ""}. Past results don't predict future ones; fees and slippage aren't in the replay. Not advice.`)}">🐦 ${esc(p.name)} (${esc(p.state)}) · ${fit}</span>` +
    `<small class="cs-pat-ev">${esc(d.history)}${d.practice ? ` · ${esc(d.practice)}` : ""}</small>`
  );
}
function renderChartStatus() {
  const el = $("chart-badge");
  if (!el) return;
  const i = chartStatusInfo();
  const area = $("chart-area");
  const off = !state.selected || noCards(area);
  el.hidden = off;
  if (off) return;
  const t = i.trade;
  const hhmm = (iso) =>
    iso
      ? new Date(iso).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";
  const pct =
    t?.pct == null ? "" : ` · ${t.pct >= 0 ? "+" : ""}${t.pct.toFixed(1)}%`;
  el.className = `chart-badge draggable-card ${i.auto ? "auto-on" : "auto-off"} ${t ? "in-trade" : ""} ${i.market ? `mk-${i.market.k}` : ""}`;
  const strat =
    $("strategy")?.selectedOptions?.[0]?.textContent?.trim() || state.strategy;
  const mode = (SCAN_SOURCES[state.scanMode] || SCAN_SOURCES.strategy)?.label;
  el.innerHTML =
    `<b class="cs-auto">🤖 AUTO ${i.auto ? "ON" : "OFF"}</b>` +
    `<small class="cs-strat">Strategy: ${esc(strat)}${mode && state.scanMode !== "strategy" ? ` · Auto mode: ${esc(mode)}` : ""}</small>` +
    patternBadge() +
    pakBadge() +
    (t
      ? `<span class="cs-trade ${t.pct != null && t.pct < 0 ? "neg" : "pos"}">● IN TRADE · ${t.side} (practice)${pct}</span>` +
        `<small>entry ${t.entry ? fmtPrice(t.entry) : "?"}${t.since ? ` · since ${hhmm(t.since)}` : ""}${t.by ? ` · ${esc(t.by)}` : ""}</small>`
      : `<span class="cs-trade none">○ No open trade on ${esc(i.sym)}</span>`) +
    (i.market
      ? `<span class="cs-mk">${i.market.t}</span>`
      : `<span class="cs-mk">⏳ Too few candles to read the trend yet</span>`);
  placeChartStatus();
}
// Practice P&L on the chart: the book's total, today's closed trades and
// the open trade on this coin. Practice money only, never a forecast.
// Every closed practice trade's P&L (wins and losses) added up, this book.
function realizedSubtotal() {
  return paper
    .closedFrom(journalBooks())
    .reduce((s, t) => s + (Number.isFinite(t.pnlUsd) ? t.pnlUsd : 0), 0);
}
const subtotalNote = () => ` · subtotal ${signedUsd(realizedSubtotal())}`;

// Last known open P&L per position, so a missed price fetch or a switch to the
// other chain's coins never makes the total jump.
const openPnlMemo = new Map(); // book:token -> usd
function rememberOpenPnl(prices) {
  for (const h of paper.holdingsFrom(journalBooks())) {
    const px = prices?.[h.address];
    if (!(px > 0)) continue;
    const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
    openPnlMemo.set(`${h.book}:${h.address}`, units * px - h.costUsd);
    lastPxMemo.set(h.address, px);
  }
}
const lastPxMemo = new Map(); // token -> last USD price seen

// 🔴 PumpPortal live feed (Solana live mode): new pump.fun launches and the
// live trades of the coin on screen and of open Solana practice positions.
let pumpLive = null;
let pumpOn = store.get("pwe.pumpLive", true);
let pumpState = ""; // "live", "retrying", … as the feed last said
const pumpNew = []; // newest first
const pumpDevs = new Map(); // mint -> dev wallet (the creator, from the launch)
let pumpRenderAt = 0;
let pumpChartAt = 0;
// 🔴 pump.fun fast path (Eugenius, 2026-12-21: "lets do pump.fun for now"):
// the newest launches' trades stream from PumpPortal in real time, so Auto
// sees a buyer burst seconds after it starts, not 1–3 min later.
const PUMP_WATCH_N = 12; // newest launches whose trades are streamed
const PUMP_MAX_AGE = 15 * 60_000;
const pumpStats = new Map(); // mint -> { trades: [{at, side, usd, who}], mcUsd }
function pumpBurst(mint, now = Date.now()) {
  const st = pumpStats.get(mint);
  if (!st) return { buys: 0, sells: 0, buyers: 0, buyUsd: 0, mcUsd: null };
  const last = st.trades.filter((t) => now - t.at <= 60_000);
  const buys = last.filter((t) => t.side === "buy");
  return {
    buys: buys.length,
    sells: last.length - buys.length,
    buyers: new Set(buys.map((t) => t.who)).size,
    buyUsd: buys.reduce((a, t) => a + (t.usd || 0), 0),
    mcUsd: st.mcUsd,
  };
}
function pumpTradeIn(t) {
  const tr = pp.toTerminalTrade(t);
  if (t.priceUsd > 0) lastPxMemo.set(t.mint, t.priceUsd);
  {
    const st = pumpStats.get(t.mint) || { trades: [], mcUsd: null };
    st.trades.push({
      at: t.at,
      side: t.side,
      usd: t.usd,
      who: t.trader,
      tx: t.tx,
    });
    if (st.trades.length > 400) st.trades.splice(0, st.trades.length - 400);
    if (t.mcUsd) st.mcUsd = t.mcUsd;
    pumpStats.set(t.mint, st);
  }
  const sel = state.selected;
  if (!sel || sel.token.address !== t.mint) return;
  state.tradeBuf.set(tr.id, tr);
  if (t.priceUsd > 0) sel.priceUsd = t.priceUsd;
  const now = Date.now();
  if (now - pumpChartAt < 1000) return;
  pumpChartAt = now;
  feedQuantum();
  tradesIn();
}
function renderPumpList(force = false) {
  const el = $("pp-list");
  if (!el || (!force && Date.now() - pumpRenderAt < 800)) return;
  if (frozen() && el.children.length) return;
  pumpRenderAt = Date.now();
  el.innerHTML = pumpNew.length
    ? pumpNew
        .slice(0, 25)
        .map(
          (c, i) =>
            `<li data-mint="${esc(c.mint)}" class="${i === 0 && Date.now() - c.at < 2000 ? "fresh" : ""}" title="${esc(c.name)} · ${esc(c.mint)}"><b>${esc(c.symbol || "?")}</b><span>${c.mcUsd ? `MC ${fmtUsd(c.mcUsd)}` : c.mcSol ? `${c.mcSol.toFixed(1)} SOL` : ""}</span><small>dev ${c.devBuySol != null ? `${c.devBuySol.toFixed(2)} SOL` : "–"}</small><small>${fmtAge(new Date(c.at).toISOString())}</small></li>`,
        )
        .join("")
    : `<li class="muted">${CHAIN.key === "solana" && !isSim() ? "Waiting for the next launch…" : "Switch to Solana (live, not the simulator) to stream pump.fun launches"}</li>`;
}
async function pumpTick() {
  const want = pumpOn && isSol();
  if (!want) {
    if (pumpLive?.want) pumpLive.stop();
    $("pp-state").textContent = pumpOn ? "Solana live only" : "off";
    $("pp-state").className = "muted small";
    renderPumpList(true);
    return;
  }
  if (!pumpLive)
    pumpLive = new pp.PumpLive({
      onNew: (c) => {
        if (c.trader) pumpDevs.set(c.mint, c.trader);
        pumpNew.unshift(c);
        if (pumpNew.length > 60) pumpNew.length = 60;
        renderPumpList();
      },
      onTrade: pumpTradeIn,
      onState: (s) => {
        pumpState = s;
        $("pp-state").textContent =
          s === "live" ? "● live" : s === "retrying" ? "reconnecting…" : s;
        $("pp-state").className = `small ${s === "live" ? "live" : "muted"}`;
      },
      onNoTrades: () => {
        $("pp-trades").textContent =
          "Live trades now need a paid PumpPortal key, so Auto reads new launches' buys and sells from DEX Screener instead: free, but about a minute later.";
      },
    });
  pumpLive.solUsd = (await solUsd().catch(() => null)) || pumpLive.solUsd;
  pumpLive.start();
  pumpLive.watchNew(true);
  pumpLive.watchTokens([
    state.selected?.token?.address,
    ...pumpNew
      .filter((c) => Date.now() - c.at <= PUMP_MAX_AGE)
      .slice(0, PUMP_WATCH_N)
      .map((c) => c.mint),
    ...paper
      .holdings()
      .filter((h) => h.amount > 0n)
      .map((h) => h.address),
  ]);
  renderPumpList(true);
}
function initPumpLive() {
  $("pp-on").checked = pumpOn;
  $("pp-on").addEventListener("change", (e) => {
    pumpOn = e.target.checked;
    store.set("pwe.pumpLive", pumpOn);
    pumpTick();
  });
  $("pp-list").addEventListener("click", (e) => {
    const li = e.target.closest("[data-mint]");
    if (li) runSearch(li.dataset.mint);
  });
  pumpTick();
}

// 🔥 Hype popup: score 1-10 for the coin on screen. "Read" pops it up on each
// new coin (and when the score jumps by 2+); "Pause" only opens it on a click.
let hypeRead = store.get("pwe.hype.read", true);
let hypeShownFor = "";
let hypeLastScore = null;
let hypeHideAt = 0;
function hypeNow() {
  const p = state.selected;
  if (!p) return null;
  const cut = Date.now() - 60_000;
  let buys = 0;
  let sells = 0;
  for (const t of state.tradeBuf.values())
    if (Date.parse(t.time) >= cut) t.kind === "buy" ? buys++ : sells++;
  const facts = researchCache.get(p.token.address)?.res?.facts || null;
  const cat = top.category(p);
  const narr = hype.narrativeLevel({
    cat,
    stats: lastTop?.cats?.find((c) => c.key === cat.key) || null,
    indexH1: lastTop?.index?.tf?.h1?.change ?? null,
    coinH1: Number(p.change?.h1),
    facts,
  });
  const holders = holdersOf(p.token.address);
  if (holders == null) fetchHolders(p.token.address);
  const sentiment =
    buys + sells >= 5
      ? buys / (buys + sells)
      : (() => {
          const b = Number(p.txns?.h1?.buys) || 0;
          const s = Number(p.txns?.h1?.sells) || 0;
          return b + s ? b / (b + s) : null;
        })();
  return {
    p,
    narr,
    holders,
    sentiment,
    ...hype.hypeScore({ pool: p, facts, flow: { buys, sells } }),
  };
}
function showHype(open = false) {
  const h = hypeNow();
  for (const n of document.querySelectorAll("[data-hype] .hype-n"))
    n.textContent = h ? String(h.score) : "–";
  const pop = $("hype-pop");
  if (!h) return;
  const key = h.p.pool;
  const jump =
    hypeLastScore != null &&
    key === hypeShownFor &&
    h.score - hypeLastScore >= 2;
  const auto = hypeRead && (key !== hypeShownFor || jump);
  if (key !== hypeShownFor || jump) hypeLastScore = h.score;
  if (!open && !auto && pop.hidden) return;
  if (open || auto) {
    hypeShownFor = key;
    pop.hidden = false;
    hypeHideAt = open ? Date.now() + 60_000 : Date.now() + 15_000;
  }
  $("hype-title").textContent =
    `🔥 Hype ${h.score}/10 · ${hype.HYPE_WORD(h.score)} · ${h.p.token.symbol}`;
  $("hype-meter").innerHTML = Array.from(
    { length: 10 },
    (_, i) => `<i class="${i < h.score ? "on" : ""}"></i>`,
  ).join("");
  const sent =
    h.sentiment == null
      ? "–"
      : `${Math.round(h.sentiment * 100)}% buyers · ${h.sentiment >= 0.55 ? "😀 bullish" : h.sentiment <= 0.45 ? "😟 bearish" : "😐 mixed"}`;
  $("hype-facts").innerHTML =
    `<div><span>🧭 Narrative</span><b>${h.narr.level}/5</b><em>${esc(h.narr.why.join(" · "))}</em></div>` +
    `<div><span>👥 Holders</span><b>${h.holders == null ? "–" : h.holders.toLocaleString()}</b></div>` +
    `<div><span>💬 Sentiment</span><b>${esc(sent)}</b></div>` +
    xFacts(h.p);
  $("hype-parts").innerHTML = h.parts
    .map(
      (q) =>
        `<li><span>${esc(q.label)}</span><b>${q.pts.toFixed(1)}/${q.max}</b></li>`,
    )
    .join("");
  const sym = encodeURIComponent(`$${h.p.token.symbol}`);
  $("hype-links").innerHTML =
    (h.x
      ? `<a href="https://x.com/${encodeURIComponent(h.x)}" target="_blank" rel="noopener">𝕏 @${esc(h.x)}</a>`
      : `<span class="muted">No X account linked</span>`) +
    `<a href="https://x.com/search?q=${sym}&f=live" target="_blank" rel="noopener">𝕏 Live posts about ${esc(h.p.token.symbol)}</a>`;
}
// 𝕏 X hype flag (Eugenius, 2026-12-24: "for each new coin, search its name and
// ticker on X and flag early social hype"). Shown on the coin list, Up next,
// Top picks, the 🔥 card and the journal. It only informs: no scan
// order and no safety gate reads it, and of the buy checks only 🧠 crowdStop().
const xReadOf = (p) =>
  p.sim ? sim.xRead(p.token.address) : xp.xRead(p.token.address);
function xBadge(p) {
  const read = p.token && xReadOf(p);
  if (!read) return "";
  const f = xp.xFlag(read, p);
  return `<i class="xf xf-${f.key}" title="${esc(`𝕏 ${f.word}${p.sim ? " (simulated)" : ""}: ${f.why.join(" · ")}. A flag to read, not a buy signal`)}">𝕏${f.icon === "·" ? ` ${read.h1}` : f.icon}</i>`;
}
// J7 Tracker's count next to it: accounts that posted the contract address, or
// only the $ticker (other coins can share a ticker, hence the "?").
function j7Badge(p) {
  const r = !p.sim && p.token && j7.j7Read(p.token.address);
  if (!r) return "";
  const text = r.named
    ? `${r.named} account${r.named === 1 ? "" : "s"} J7 watches posted this contract address in the last hour (${r.posts} post${r.posts === 1 ? "" : "s"})`
    : `${r.ticker} account${r.ticker === 1 ? "" : "s"} J7 watches posted $${p.token.symbol} in the last hour, without the contract address, so it may be another coin`;
  return ` <i class="xf j7f" title="${esc(`${text}. A flag to read, not a buy signal`)}">J7 ${r.named || `${r.ticker}?`}</i>`;
}
const xCell = (p) =>
  p.token
    ? `<span class="xf-cell" data-xf="${esc(p.token.address)}">${xBadge(p)}${j7Badge(p)}</span>`
    : "";
function xFacts(p) {
  const read = xReadOf(p);
  if (read) {
    const f = xp.xFlag(read, p);
    return `<div class="xf-facts"><span>𝕏 Posts${p.sim ? " (sim)" : ""}</span><b class="xf-${f.key}">${f.icon === "·" ? "" : `${f.icon} `}${f.word}</b><em>${esc(f.why.join(" · "))}</em></div>`;
  }
  const st = xp.xStatus();
  const why = !st.on
    ? "not connected, see 📡 Signals"
    : st.problem
      ? st.problem
      : xp.isNew(p.createdAt)
        ? "not read yet"
        : "only coins under a day old are read";
  return `<div class="xf-facts"><span>𝕏 Posts</span><b>–</b><em>${esc(why)}</em></div>`;
}
// The flag at the moment of the first buy goes into the journal with the trade.
function xRemember(p) {
  const read = xReadOf(p);
  const held = paper.holdings().find((h) => h.address === p.token.address);
  if (!read || held?.tag?.x) return;
  paper.tagPosition(p.token.address, {
    x: { key: xp.xFlag(read, p).key, h1: read.h1, sim: !!p.sim },
  });
}
function xEntry(x) {
  const f = xp.FLAGS[x?.key];
  if (!f) return "";
  return ` <i class="xf xf-${x.key}" title="${esc(`𝕏 when bought${x.sim ? " (simulated)" : ""}: ${f.word}, ${x.h1} posts in the hour before`)}">𝕏${f.icon === "·" ? ` ${Number(x.h1)}` : f.icon}</i>`;
}
function initX() {
  const paintPanel = initSignals({ isSim, onChange: () => paintCells() });
  const paintCells = () => {
    const by = new Map(
      [...state.feedPools, ...(lastTop?.list || []).map((x) => x.p)]
        .filter((p) => p.token)
        .map((p) => [p.token.address, p]),
    );
    for (const el of document.querySelectorAll(".xf-cell")) {
      const p = by.get(el.dataset.xf);
      if (p) el.innerHTML = xBadge(p) + j7Badge(p);
    }
  };
  every(3000, async () => {
    const coins = isSim() ? [] : [state.selected, ...state.feedPools];
    if (!(await j7.j7Tick(coins))) return;
    paintCells();
    paintPanel();
  });
  every(3000, async () => {
    if (isSim()) return;
    const read = await xp.xTick(state.selected, [
      ...(scan.lastQueue || []),
      ...state.feedPools,
    ]);
    if (!read) return;
    paintCells();
    paintPanel();
  });
}
// 🧠 Five checks before a buy (js/crowdcheck.js): sentiment, funny, narrative,
// social craze and what X says. Read in the background and worked out from
// memory, so an Auto buy never waits for them.
let themes = null; // DEX Screener's trending themes, null until read
let themesAt = 0;
let takenOver = new Set();
const THEMES_OLD_MS = 10 * 60_000;
function crowdFor(p) {
  const token = p.token.address;
  const cut = Date.now() - 60_000;
  const flow = { buys: 0, sells: 0 };
  if (state.selected?.pool === p.pool)
    for (const t of state.tradeBuf.values())
      if (Date.parse(t.time) >= cut)
        t.kind === "buy" ? flow.buys++ : flow.sells++;
  const read = xReadOf(p);
  const st = xp.xStatus();
  const common = {
    pool: p,
    desc:
      researchCache.get(token)?.res?.facts?.project?.description ||
      dexscreener.descOf(token),
    flow,
    x: read ? xp.xFlag(read, p) : null,
  };
  if (p.sim) {
    // Made-up coins have made-up themes: the simulator's own categories.
    const cats = Object.values(top.categoryStats(state.feedPools));
    const own = top.category(p);
    const c = cats.find((q) => q.key === own.key && q.key !== "other");
    return crowdCheck({
      ...common,
      metas: cats,
      theme: c && Number.isFinite(c.h1) ? { name: c.label, h1: c.h1 } : null,
    });
  }
  return crowdCheck({
    ...common,
    metas: Date.now() - themesAt < THEMES_OLD_MS ? themes : null,
    takeover: takenOver.has(token),
    j7: j7.j7Read(token),
    xOff: !st.on
      ? "posts can't be read yet"
      : st.problem ||
        (xp.isNew(p.createdAt) ? "" : "only coins under a day old"),
  });
}
// Why the checks hold this Auto buy back, or "".
// 📋 The offer setting buys calm dips, and "a crowd piling in" is the chase it
// avoids, so there only a warning holds a buy back.
const crowdStop = (p) => {
  if (!state.crowdGate || stratOnly()) return "";
  const c = crowdFor(p);
  if (state.scanMode === "offer") return c.stop;
  return c.ok ? "" : c.why;
};
const CROWD_MARK = { good: "✅", weak: "➖", bad: "⛔", unknown: "❔" };
const CROWD_FROM = {
  trades: "real trades, not posts",
  words: "a guess from its words",
  themes: "DEX Screener themes",
  posts: "X posts",
};
let crowdHtml = "";
function renderCrowd() {
  const p = state.selected;
  const el = $("crowd");
  if (!p?.token || p.placeholder) {
    el.hidden = true;
    return;
  }
  const c = crowdFor(p);
  const from = (q) => (p.sim ? "simulated" : CROWD_FROM[q.from]);
  const word = !state.crowdGate
    ? "shown only"
    : !crowdStop(p)
      ? "Auto may buy"
      : `Auto waits: ${crowdStop(p)}`;
  const html =
    `<div class="crowd-list">${c.list
      .map(
        (q) =>
          `<div class="crowd-${q.state}" title="${esc(`${q.why} (${from(q)})`)}"><span>${q.icon} ${q.name}</span><b>${CROWD_MARK[q.state]} ${esc(q.value)}</b><small>${esc(`${!p.sim && q.from === "words" ? "guess: " : ""}${q.why}`)}</small></div>`,
      )
      .join("")}</div>` +
    `<div class="crowd-foot"><b class="${c.ok ? "up" : ""}">🧠 ${c.good} good of ${c.read} read</b><span>${p.sim ? "simulated · " : ""}${esc(word)}</span></div>`;
  $("crowd-gate").setAttribute("aria-pressed", String(state.crowdGate));
  $("crowd-gate").textContent = `Auto obeys: ${state.crowdGate ? "ON" : "OFF"}`;
  el.hidden = false;
  if (html === crowdHtml) return;
  crowdHtml = html;
  $("crowd-body").innerHTML = html;
}
function initCrowd() {
  $("crowd-gate").addEventListener("click", () => {
    state.crowdGate = !state.crowdGate;
    store.set("pwe.crowdGate", state.crowdGate);
    renderCrowd();
  });
  const read = async () => {
    if (isSim()) return;
    const list = await dexscreener.trendingThemes().catch(() => null);
    if (list?.length) {
      themes = list;
      themesAt = Date.now();
    }
    takenOver = await dexscreener.takeovers().catch(() => takenOver);
  };
  read();
  every(60_000, read);
  every(1_000, renderCrowd);
  every(1_000, renderLegit);
}
// The checks at the moment of the first buy stay with the trade.
function crowdRemember(p) {
  const held = paper.holdings().find((h) => h.address === p.token.address);
  if (!held || held.tag?.crowd) return;
  const { good, read, list } = crowdFor(p);
  paper.tagPosition(p.token.address, {
    crowd: {
      good,
      read,
      is: Object.fromEntries(list.map((q) => [q.key, q.state])),
    },
  });
}
function hypeTick() {
  if (frozen()) return; // no new pop-up, and an open one stays readable
  const pop = $("hype-pop");
  if (!pop.hidden && Date.now() > hypeHideAt && !pop.matches(":hover"))
    pop.hidden = true;
  showHype(false);
}
function initHype() {
  const setMode = () => {
    $("hype-read").checked = hypeRead;
    $("hype-mode").textContent = hypeRead ? "▶ Read" : "⏸ Pause";
  };
  setMode();
  $("hype-read").addEventListener("change", (e) => {
    hypeRead = e.target.checked;
    store.set("pwe.hype.read", hypeRead);
    setMode();
  });
  $("hype-x").addEventListener("click", () => ($("hype-pop").hidden = true));
  $("hype-pop").addEventListener("mousemove", () => {
    hypeHideAt = Math.max(hypeHideAt, Date.now() + 8000);
  });
}

// 📊 Open practice trades table (right-edge tab): P&L, entry, stop, TP1-TP3
// for every open practice position, both chains. Fades when the mouse is away.
let tradesOpen = store.get("pwe.trades.open", false);
let tradesFilter = store.get("pwe.trades.filter", "all");
let tradesFade = store.get("pwe.trades.fade", true);
let tradesIdleAt = Date.now();
let tradesPressAt = 0; // a link is being clicked: hold the redraw
function setTradesOpen(on) {
  tradesOpen = on;
  store.set("pwe.trades.open", on);
  $("trades-panel").hidden = !on;
  $("trades-tab").classList.toggle("open", on);
  $("trades-tab").setAttribute("aria-expanded", String(on));
  tradesIdleAt = Date.now();
  renderTrades();
}
// Why a trade has no targets, in words (Eugenius, 2026-12-29: "tp's are not
// showing ... and what are - (dash)").
function noTargetsWhy(s) {
  if (!s) return "No targets: you close this one";
  if (s.tps?.length) return "";
  if (s.ewave) return "No targets: sells at the end of the wave";
  if (s.green) return "No targets: sells on the first red candle";
  return "No targets: sells at its stop or a rug alarm";
}
function openTradeRows() {
  const sel = state.selected;
  if (sel?.token?.address && sel.priceUsd > 0)
    lastPxMemo.set(sel.token.address, Number(sel.priceUsd));
  const out = [];
  for (const h of paper.holdingsFrom(journalBooks())) {
    const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
    const entry = units > 0 && h.costUsd > 0 ? h.costUsd / units : 0;
    const s = state.stops[stopId(h.book, h.address)];
    const px = lastPxMemo.get(h.address) || 0;
    const pnl = openPnlMemo.get(`${h.book}:${h.address}`);
    const via =
      h.tag?.via === "auto" || h.tag?.preset === "agents" ? "auto" : "manual";
    out.push({
      h,
      symbol: h.symbol || s?.symbol || "?",
      via,
      entry,
      px,
      pnl: Number.isFinite(pnl) ? pnl : px > 0 ? units * px - h.costUsd : null,
      pct: entry > 0 && px > 0 ? (px / entry - 1) * 100 : null,
      stop: s ? shownStop(s) : null,
      tps: s ? [...(s.tps || []), ...(guarded(s) ? [s.tp4] : [])] : [],
      tpHit: s?.tpHit || 0,
      noTps: noTargetsWhy(s),
      fib: !!s?.fib,
      axiom: axiomLink(
        {
          chain: h.book.includes(".solana") ? "solana" : "base",
          pool: s?.pool,
          token: h.address,
          sim: h.book.includes(".sim."),
        },
        h.symbol || s?.symbol || "?",
        "🔺 Axiom",
      ),
      holders: holdersOf(h.address),
      sel: sel?.token?.address === h.address,
    });
  }
  return out;
}
// 👥 Wallets holding a coin: from research, the rug gate or the list check,
// else one token-info read per tick (cached 10 min, background priority).
const holdersMemo = new Map(); // token -> { n, at }
let holdersBusy = false;
function holdersOf(token) {
  const n =
    researchCache.get(token)?.res?.facts?.market?.holders ??
    rugCache.get(token)?.res?.holders ??
    quickRes.get(token)?.holders ??
    holdersMemo.get(token)?.n;
  return Number.isFinite(Number(n)) && n !== null ? Number(n) : null;
}
async function fetchHolders(token) {
  if (holdersBusy) return;
  const m = holdersMemo.get(token);
  if (m && Date.now() - m.at < 600_000) return;
  holdersBusy = true;
  try {
    const info = await cached(`info:${token}`, 600_000, () =>
      data().tokenInfo(token),
    ).catch(() => null);
    const n = info?.holders?.count;
    holdersMemo.set(token, {
      n: Number.isFinite(Number(n)) && n != null ? Number(n) : null,
      at: Date.now(),
    });
  } finally {
    holdersBusy = false;
  }
}

let tradesFollow = store.get("pwe.trades.follow", true);
function renderTrades() {
  const rows = openTradeRows();
  $("trades-count").textContent = String(rows.length);
  if (!tradesOpen) return;
  $("trades-panel").classList.toggle("frozen", !tradesFollow);
  if (!tradesFollow && $("trades-body").children.length) return;
  if (Date.now() - tradesPressAt < 700) return;
  const shown = rows.filter((r) =>
    tradesFilter === "auto"
      ? r.via === "auto"
      : tradesFilter === "manual"
        ? r.via === "manual"
        : tradesFilter === "coin"
          ? r.sel
          : true,
  );
  const need = shown.find((r) => r.holders == null);
  if (need) fetchHolders(need.h.address);
  const pc = (v) =>
    v == null ? "" : `<small class="${pctClass(v)}">${fmtPct(v)}</small>`;
  const vsEntry = (lvl, entry) =>
    lvl > 0 && entry > 0 ? pc((lvl / entry - 1) * 100) : "";
  $("trades-body").innerHTML = shown.length
    ? shown
        .map((r) => {
          const tp = (i) => {
            const v = r.tps[i];
            if (!(v > 0))
              return '<td class="muted" title="This trade has no such target">none</td>';
            const done = r.tpHit > i;
            return `<td class="${done ? "tp-done" : "tp"}">${done ? "✓ " : ""}${esc(fmtPrice(v))}${done ? "" : vsEntry(v, r.entry)}</td>`;
          };
          return (
            `<tr class="${r.sel ? "sel" : ""}">` +
            `<td><b>${esc(r.symbol)}</b><small>${r.via === "auto" ? "🤖 Auto" : "✋ Manual"}${r.fib ? " · 📐" : ""}${r.axiom ? ` · ${r.axiom}` : ""}</small></td>` +
            `<td>${r.holders == null ? (holdersMemo.has(r.h.address) ? "–" : "…") : `👥 ${r.holders.toLocaleString()}`}</td>` +
            `<td class="${pctClass(r.pnl ?? 0)}"><b>${r.pnl == null ? "…" : signedUsd(r.pnl)}</b>${pc(r.pct)}</td>` +
            `<td>${esc(fmtPrice(r.entry))}</td>` +
            `<td>${r.px > 0 ? `${esc(fmtPrice(r.px))}` : "…"}</td>` +
            `<td class="stop">${r.stop ? `${r.stop.trailing ? "〰 " : ""}${esc(fmtPrice(r.stop.level))}${vsEntry(r.stop.level, r.entry)}` : "off"}</td>` +
            (r.noTps
              ? `<td colspan="4" class="muted">${esc(r.noTps)}</td>`
              : tp(0) + tp(1) + tp(2) + tp(3)) +
            "</tr>"
          );
        })
        .join("")
    : `<tr><td colspan="10" class="muted">${rows.length ? "No open trades match this filter" : "No open practice trades"}</td></tr>`;
  const tot = shown.reduce((s, r) => s + (r.pnl || 0), 0);
  $("trades-foot").textContent = shown.length
    ? `Open P&L ${signedUsd(tot)} · ${shown.length} trade${shown.length === 1 ? "" : "s"} · 〰 = trailing stop · ✓ = TP taken · practice only, not advice`
    : "Practice only, not advice";
  $("trades-panel").classList.toggle(
    "faded",
    tradesFade && Date.now() - tradesIdleAt > 5000,
  );
}
// ---------- 🛠 Creator tab ----------
const CREATOR_CHECKS = [
  "Sepolia test",
  "Verified",
  "LP locked/burned",
  "Team vested",
];
const creatorPools = new Map(); // sym -> { p, at }
let creatorOpen = store.get("pwe.creator.open", false);
let creatorTurn = 0;
function creatorSave() {
  store.set("pwe.creator", creatorStore);
}
async function creatorFetch() {
  const live = creatorCoins().filter((c) => isChainAddress(c.address));
  if (!live.length) return;
  const c = live[creatorTurn++ % live.length];
  const old = creatorPools.get(c.symbol);
  if (old && Date.now() - old.at < 60_000) return;
  const pools = await market()
    .tokenPools(normAddr(c.address))
    .catch(() => null);
  creatorPools.set(c.symbol, { p: pools?.[0] || null, at: Date.now() });
  if (pools?.[0] && holdersOf(c.address) == null) fetchHolders(c.address);
}
function renderCreator() {
  const coins = creatorCoins();
  const live = coins.filter((c) => isChainAddress(c.address));
  $("creator-count").textContent = `${live.length}/${coins.length}`;
  if (!creatorOpen) return;
  const pct = (v) =>
    Number.isFinite(Number(v))
      ? `${v > 0 ? "+" : ""}${Number(v).toFixed(1)}%`
      : "–";
  $("creator-body").innerHTML = coins
    .map((c) => {
      const ok = isChainAddress(c.address);
      const p = creatorPools.get(c.symbol)?.p || null;
      const ck = creatorStore[c.symbol]?.ck || [];
      const checks = CREATOR_CHECKS.map(
        (t, i) =>
          `<input type="checkbox" data-ck="${esc(c.symbol)}:${i}" title="${esc(t)}"${ck[i] ? " checked" : ""}/>`,
      ).join("");
      let status = `<span class="wait">not deployed</span>`;
      if (ok)
        status = p
          ? `<span class="live">● live</span>`
          : `<span class="wait">deployed · no pool yet</span>`;
      const h = p ? hype.hypeScore({ pool: p }).score : null;
      const pk = p ? pakFor(p)?.code || "–" : "–";
      let dev = c.dev ? `${esc(c.dev.slice(0, 6))}…` : "–";
      if (c.dev && p && state.selected?.pool === p.pool) {
        const a = devw.devActivity([...state.tradeBuf.values()], c.dev);
        dev = `${a.buys || 0} buys · ${a.sells || 0} sells`;
      }
      const hold = ok ? holdersOf(c.address) : null;
      return (
        `<tr${p ? ` data-pool="${esc(p.pool)}"` : ""}>` +
        `<td><b>$${esc(c.symbol)}</b><br><small class="muted">${esc(c.name)}</small></td>` +
        `<td>${status}</td>` +
        `<td>${p ? `${fmtPrice(p.priceUsd)} · ${pct(p.change?.h1)}` : "–"}</td>` +
        `<td>${p?.liquidity != null ? `$${Math.round(p.liquidity).toLocaleString()}` : "–"}</td>` +
        `<td>${hold == null ? "–" : hold.toLocaleString()}</td>` +
        `<td>${h == null ? "–" : `${h}/10`}</td>` +
        `<td>${esc(pk)}</td>` +
        `<td>${dev}</td>` +
        `<td class="ck">${checks} <small>${ck.filter(Boolean).length}/4</small></td>` +
        `</tr>`
      );
    })
    .join("");
}
function setCreatorOpen(v) {
  creatorOpen = v;
  store.set("pwe.creator.open", v);
  $("creator-panel").hidden = !v;
  $("creator-tab").classList.toggle("open", v);
  $("creator-tab").setAttribute("aria-expanded", String(v));
  renderCreator();
}
function initCreator() {
  const sel = $("creator-coin");
  sel.innerHTML = PWE_COINS.map(
    (c) => `<option value="${esc(c.symbol)}">$${esc(c.symbol)}</option>`,
  ).join("");
  const fill = () => {
    const c = creatorCoins().find((x) => x.symbol === sel.value);
    $("creator-addr").value = c?.address || "";
    $("creator-dev").value = c?.dev || "";
  };
  sel.addEventListener("change", fill);
  fill();
  $("creator-save").addEventListener("click", () => {
    const addr = $("creator-addr").value.trim();
    const dev = $("creator-dev").value.trim();
    if ((addr && !isChainAddress(addr)) || (dev && !isChainAddress(dev))) {
      toast("🛠 That isn't a valid address for this chain", "soft");
      return;
    }
    const e = (creatorStore[sel.value] ||= {});
    e.addr = addr;
    e.dev = dev;
    creatorSave();
    creatorPools.delete(sel.value);
    toast(
      `🛠 Saved $${sel.value}: watch and alert only, never auto-bought`,
      "soft",
    );
    renderCreator();
  });
  $("creator-body").addEventListener("change", (ev) => {
    const k = ev.target.dataset?.ck;
    if (!k) return;
    const [sym, i] = k.split(":");
    const e = (creatorStore[sym] ||= {});
    (e.ck ||= [])[Number(i)] = ev.target.checked;
    creatorSave();
    renderCreator();
  });
  $("creator-body").addEventListener("click", (ev) => {
    if (ev.target.closest("input")) return;
    const tr = ev.target.closest("tr[data-pool]");
    if (!tr) return;
    const sym = [...creatorPools].find(
      ([, v]) => v.p?.pool === tr.dataset.pool,
    );
    if (sym) selectPool(sym[1].p);
  });
  $("creator-tab").addEventListener("click", () =>
    setCreatorOpen(!creatorOpen),
  );
  $("creator-hide").addEventListener("click", () => setCreatorOpen(false));
  setCreatorOpen(creatorOpen);
  every(15_000, async () => {
    if (!isSim()) await creatorFetch();
    renderCreator();
  });
}

function initTrades() {
  $("trades-filter").value = tradesFilter;
  $("trades-fade").checked = tradesFade;
  $("trades-tab").addEventListener("click", () => setTradesOpen(!tradesOpen));
  $("trades-hide").addEventListener("click", () => setTradesOpen(false));
  $("trades-filter").addEventListener("change", (e) => {
    tradesFilter = e.target.value;
    store.set("pwe.trades.filter", tradesFilter);
    renderTrades();
  });
  $("trades-fade").addEventListener("change", (e) => {
    tradesFade = e.target.checked;
    store.set("pwe.trades.fade", tradesFade);
    renderTrades();
  });
  const wake = () => {
    tradesIdleAt = Date.now();
    $("trades-panel").classList.remove("faded");
  };
  $("trades-follow").checked = tradesFollow;
  $("trades-follow").addEventListener("change", (e) => {
    tradesFollow = e.target.checked;
    store.set("pwe.trades.follow", tradesFollow);
    renderTrades();
  });
  // Drag the panel by its title; the spot is remembered. Double-click resets.
  const panel = $("trades-panel");
  const place = (pos) => {
    if (!pos) {
      panel.style.left = panel.style.top = panel.style.right = "";
      return;
    }
    const x = Math.max(0, Math.min(innerWidth - 120, pos.x));
    const y = Math.max(0, Math.min(innerHeight - 60, pos.y));
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    panel.style.right = "auto";
  };
  place(store.get("pwe.trades.pos", null));
  const grip = panel.querySelector(".trades-grip");
  grip.addEventListener("pointerdown", (e) => {
    const r = panel.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    grip.setPointerCapture(e.pointerId);
    const move = (ev) => place({ x: ev.clientX - dx, y: ev.clientY - dy });
    const up = (ev) => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      store.set("pwe.trades.pos", { x: ev.clientX - dx, y: ev.clientY - dy });
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
  });
  grip.addEventListener("dblclick", () => {
    store.set("pwe.trades.pos", null);
    place(null);
  });
  $("trades-body").addEventListener("pointerdown", (e) => {
    if (e.target.closest("a")) tradesPressAt = Date.now();
  });
  $("trades-panel").addEventListener("mousemove", wake);
  $("trades-panel").addEventListener("focusin", wake);
  setTradesOpen(tradesOpen);
}
// One consistent total for this book: every closed trade (both chains) plus
// every open position's last known P&L (both chains) plus open paper shorts.
function bookTotalPnl() {
  let open = 0;
  const live = new Set();
  for (const h of paper.holdingsFrom(journalBooks())) {
    const k = `${h.book}:${h.address}`;
    live.add(k);
    open += openPnlMemo.get(k) ?? 0;
  }
  for (const k of openPnlMemo.keys()) if (!live.has(k)) openPnlMemo.delete(k);
  return { total: realizedSubtotal() + open + shortsOpenPnl(), open };
}

// 📒 Paper trading thumbnail at the right end of the coin list's tabs
// (Eugenius, 2026-12-21): account name, P&L in $ and %, open trades, Auto.
function paintPaperThumb() {
  const el = $("paper-thumb");
  if (!el) return;
  el.hidden = !state.paper;
  if (!state.paper) return;
  const cls = (v) => (v > 0 ? "up" : v < 0 ? "down" : "");
  const { total } = bookTotalPnl();
  const startUsd = BOOKS[state.book]?.usd || null;
  const name = state.book
    ? BOOKS[state.book].label.split(" · ")[0]
    : "📒 Practice";
  const open = paper.holdingsFrom(journalBooks()).filter((x) => x.amount > 0n);
  const pct = startUsd ? (total / startUsd) * 100 : null;
  // Bar: account value vs its start, centred at 0% (full width = ±50%).
  const w = pct === null ? 0 : Math.min(50, Math.abs(pct));
  el.innerHTML =
    `<span class="pt-top"><b class="pt-name">${esc(name)}</b><i class="pt-auto ${state.sig.auto ? "on" : ""}">${frozen() ? "❄️ Frozen" : state.sig.auto ? "● Auto" : "○ Auto"}</i></span>` +
    `<span class="pt-mid"><b class="${cls(total)}">${signedUsd(total)}</b>${pct === null ? "" : ` <small class="${cls(total)}">${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%</small>`}</span>` +
    `<span class="pt-bar"><i class="${cls(total)}" style="width:${w}%;${total < 0 ? "right:50%" : "left:50%"}"></i></span>` +
    `<small class="pt-foot">${startUsd ? `$${(startUsd + total).toLocaleString(undefined, { maximumFractionDigits: 0 })} · ` : ""}${open.length ? `${open.length} open` : "stand-by"}</small>`;
}

// "+$X added" pops on the P&L box when a trade closes.
function flashChartPnl(usd) {
  const el = $("chart-pnl");
  if (!el || el.hidden || !Number.isFinite(usd) || usd === 0) return;
  const f = document.createElement("i");
  f.className = `cp-flash ${usd > 0 ? "up" : "down"}`;
  f.textContent = `${signedUsd(usd)} ${usd > 0 ? "added" : "taken off"}`;
  el.append(f);
  setTimeout(() => f.remove(), 2600);
}

// The token of the active practice trade, large, bottom right of the P&L box
// (Eugenius, 2026-12-20: "add name of the token larger in this area"):
// open trades first (the one on screen leads), else the coin on screen, dim.
function standbyWhy() {
  const b = autoBlock();
  if (!state.sig.auto) return "Auto is off, so nothing is bought";
  return b.stuck ? `Not buying: ${b.text}` : `Auto is ${b.text}`;
}
window.pweStandby = standbyWhy;
// 🤖 The same reason in one line beside the Auto button, every second
// (Eugenius, 2026-12-31). No tooltip: resting on it shows nothing.
function paintAutoWhy() {
  const el = $("auto-why");
  if (!el) return;
  let w;
  try {
    w = whyLine(autoBlock(), !!state.sig.auto);
  } catch {
    return;
  }
  if (el.textContent !== w.text) el.textContent = w.text;
  if (el.dataset.tone !== w.tone) el.dataset.tone = w.tone;
}
setInterval(paintAutoWhy, 1000);
// 📊 Skipped since start, beside it: the top gate first, ▸ all for the rest,
// ↺ to start counting again. Both are rest-to-click; the text shows nothing.
let skipOpen = false;
const skipClock = (ms) =>
  new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
function paintSkipTally() {
  const box = $("skip-tally");
  if (!box) return;
  const all = skipt.rows(skipTally);
  box.hidden = !all.length;
  if (!all.length) return;
  const top = skipt.topGate(skipTally);
  const list = skipOpen ? all : all.slice(0, 3);
  const html =
    `📊 Skipped since ${esc(skipClock(skipTally.since))}: ` +
    list
      .map(
        (r) =>
          `<span class="${r.key === top?.key ? "st-top" : ""}">${esc(r.label)} ${r.n}</span>`,
      )
      .join(" · ") +
    (!skipOpen && all.length > 3 ? ` · +${all.length - 3} more` : "");
  const t = box.querySelector(".st-text");
  if (t.innerHTML !== html) t.innerHTML = html;
  const more = box.querySelector("[data-skipmore]");
  const label = skipOpen ? "▴ fewer" : "▸ all";
  if (more.textContent !== label) more.textContent = label;
}
setInterval(paintSkipTally, 2000);
document.addEventListener("click", (e) => {
  if (e.target.closest?.("[data-skipmore]")) {
    skipOpen = !skipOpen;
    paintSkipTally();
  } else if (e.target.closest?.("[data-skipreset]")) {
    skipTally = skipt.newTally();
    paintSkipTally();
  }
});
function cpTradeName(area) {
  const open = paper
    .holdings()
    .filter(
      (h) =>
        h.amount > 0n && h.symbol && (area === "all" || h.tag?.area === area),
    );
  const here = state.selected?.token.address;
  open.sort((a, b) => (b.address === here) - (a.address === here));
  if (!open.length && area !== "all")
    return `<b class="cp-sym standby">no open trade<small class="cp-wait">${esc(AREAS[area])}</small></b>`;
  if (!open.length)
    // No open trade (Eugenius, 2026-12-20): "stand-by", pink.
    // Under it, what Auto waits for (2026-12-28: "$0.00 and stand by").
    return `<b class="cp-sym standby" title="No open practice trade">stand-by<small class="cp-wait">${esc(standbyWhy())}</small></b>`;
  // Each open trade with its live P&L (his "show p&L on it too").
  const size = [24, 18, 15, 15, 15][open.length - 1] || 13;
  const rows = open.slice(0, maxCap()).map((h) => {
    const px =
      h.address === here && Number(state.selected.priceUsd) > 0
        ? Number(state.selected.priceUsd)
        : lastPxMemo.get(h.address);
    const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
    const usd = px > 0 && h.costUsd > 0 ? units * px - h.costUsd : null;
    const pct = usd === null ? null : (usd / h.costUsd) * 100;
    const cls = usd > 0 ? "up" : usd < 0 ? "down" : "";
    const pnl =
      usd === null
        ? `<small class="muted">P&amp;L –</small>`
        : `<small class="${cls}">${signedUsd(usd)} (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)</small>`;
    return `<span class="cp-symrow" data-opencoin="${esc(h.address)}" role="link" tabindex="0" title="Open ${esc(h.symbol)} on the chart"><span class="cp-link" style="font-size:${size}px">${esc(h.symbol)}</span>${pnl}</span>`;
  });
  return `<b class="cp-sym live" title="Active practice trade${open.length > 1 ? "s" : ""}">${rows.join("")}</b>`;
}
// Opens a held practice coin on the chart: its pool from rug-watch, the coin
// list or a pool lookup, then the usual coin selection.
async function heldPool(token) {
  const w = Object.values(state.rugWatch).find((x) => x.token === token);
  let p =
    state.feedPools.find((x) => x.token?.address === token && x.pool) || null;
  if (!p && w?.pool)
    p = await (w.sim ? sim.getPool(w.pool) : market().getPool(w.pool)).catch(
      () => null,
    );
  if (!p && !isSim())
    p =
      (
        await market()
          .tokenPools(token)
          .catch(() => [])
      )[0] || null;
  return p;
}
async function openHeldCoin(token) {
  if (!token) return;
  if (state.selected?.token.address === token) return;
  const p = await heldPool(token);
  if (!p) {
    $("search").value = token;
    return runSearch(token);
  }
  // Auto would otherwise move straight on: give the coin a normal dwell.
  if (state.sig.auto) scan.next = Date.now() + 20_000;
  return selectPool(p);
}
// 🗂 Area tabs, top right in the P&L box (Eugenius, 2026-12-28: "add the area
// that is paper trading on the top right of Quick P&L as a tab filter").
state.pnlArea = store.get("pwe.pnl.area", "all");
function pnlOf(area) {
  const rows = paper.closedFrom(journalBooks());
  const held = paper.holdingsFrom(journalBooks());
  const s = areaStats(area, {
    rows,
    trades: paper.positions(rows),
    open: held.map((h) => ({
      area: h.tag?.area,
      pnl: openPnlMemo.get(`${h.book}:${h.address}`) ?? 0,
    })),
  });
  // Everything: the account's own total, paper shorts included.
  return area === "all" ? { ...s, total: bookTotalPnl().total } : s;
}
const pnlTabs = (area) =>
  `<span class="cp-areas" role="group" aria-label="Show practice results of">` +
  Object.entries({ all: "All", ...AREAS })
    .filter(([k]) => k !== "fomo" || state.fomoOn)
    .map(
      ([k, name]) =>
        `<button type="button" data-pnlarea="${k}" aria-pressed="${k === area}" title="${k === "all" ? "Every practice trade" : `Practice trades on coins from ${esc(name)}. Trades from before Dec 28, 2026 have no list saved and count under All only`}">${esc(name)}</button>`,
    )
    .join("") +
  `</span>`;
let pnlTabAt = 0; // when a tab was last pressed
function setPnlArea(k) {
  state.pnlArea = k;
  store.set("pwe.pnl.area", k);
  renderChartPnl();
}
function renderChartPnl() {
  const el = $("chart-pnl");
  if (!el) return;
  const box = $("chart-area");
  const off = !state.paper || !state.selected || !lastJournal || noCards(box);
  el.hidden = off;
  if (off) return;
  const cls = (v) => (v > 0 ? "up" : v < 0 ? "down" : "");
  if (Number(state.selected?.priceUsd) > 0)
    rememberOpenPnl({
      [state.selected.token.address]: Number(state.selected.priceUsd),
    });
  const area = AREAS[state.pnlArea] ? state.pnlArea : "all";
  const { total, realized, today, todayN, n, wins } = pnlOf(area);
  const startUsd = BOOKS[state.book]?.usd || null;
  // This coin's open practice trade, in dollars and percent.
  const p = state.selected;
  const last =
    lastRows[lastRows.length - 1]?.close ?? candles?.data?.()?.at(-1)?.close;
  const px = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : last;
  let coin = "";
  const h = paper
    .holdings()
    .find((x) => x.address === p.token.address && x.amount > 0n);
  const sh = h ? null : paper.shorts().find((x) => x.token === p.token.address);
  if (h && px > 0 && h.costUsd > 0) {
    const v = (Number(h.amount) / 10 ** h.decimals) * px - h.costUsd;
    coin = `<span>${esc(p.token.symbol)} open <b class="${cls(v)}">${signedUsd(v)}</b> <small>(${v >= 0 ? "+" : ""}${((v / h.costUsd) * 100).toFixed(1)}%)</small></span>`;
  } else if (sh && px > 0 && sh.entryPx > 0) {
    const pct = ((sh.entryPx - px) / sh.entryPx) * 100;
    coin = `<span>${esc(p.token.symbol)} short <b class="${cls(pct)}">${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%</b></span>`;
  }
  const bookName = state.book ? state.book.toUpperCase() : "Practice";
  const flashes = [...el.querySelectorAll(".cp-flash")];
  const focused = el.contains(document.activeElement)
    ? document.activeElement.dataset.pnlarea
    : null;
  el.innerHTML =
    `<small class="cp-head">📒 ${esc(bookName)} P&amp;L · practice</small>` +
    `<span class="auto-state" data-auto-state></span>` +
    `<small class="paper-time" data-paper-time></small>` +
    // The 🏆 record is the whole account's.
    (area === "all" ? `<small class="paper-time" data-record></small>` : "") +
    `<div class="cp-mid">` +
    (state.selected && paper.tokenBalance(state.selected.token.address) > 0n
      ? `<button type="button" class="cp-sellnow sell-now" data-sellnow-card title="Close the practice trade on this coin now (Shift+S)">💰 SELL NOW</button>`
      : "") +
    pnlTabs(area) +
    `</div>` +
    `<span class="cp-total"><b class="${cls(total)}">${signedUsd(total)}</b>${area !== "all" ? ` <small>${esc(AREAS[area])}</small>` : startUsd ? ` <small>${total >= 0 ? "+" : ""}${((total / startUsd) * 100).toFixed(1)}% of $${startUsd}</small>` : ""}</span>` +
    `<div class="cp-foot-l">` +
    `<span>Subtotal <b class="${cls(realized)}">${signedUsd(realized)}</b> <small>closed trades</small></span>` +
    `<span>Today <b class="${cls(today)}">${signedUsd(today)}</b> <small>${todayN} trade${todayN === 1 ? "" : "s"}</small></span>` +
    `</div><div class="cp-foot">${cpWinRate(n, wins)}${cpTradeName(area)}</div>` +
    `<button type="button" class="cp-proof" data-checks title="🛡 Safety, 🧮 math and 🔬 science of the practice trades">${proof.VERDICT[proofNow().verdict]} · 🔬 Checks</button>` +
    coin;
  el.append(...flashes);
  if (focused)
    el.querySelector(`[data-pnlarea="${focused}"]`)?.focus({
      preventScroll: true,
    });
  paintAutoState();
  // Top right of the chart, left of the price axis and under ⏭ Up next
  // (Eugenius, 2026-12-19); drag it anywhere, double-click to reset.
  if (dragPos("pnl", el)) return;
  const c = $("chart").getBoundingClientRect();
  const a = box.getBoundingClientRect();
  const scale = chart?.priceScale("right").width() || 64;
  // Below ⏭ Up next (its tab, and its list when that is open).
  let top = c.top - a.top + 52;
  for (const id of ["upnext-tab", "upnext"]) {
    const n = $(id);
    const r = n && !n.hidden ? n.getBoundingClientRect() : null;
    if (r && r.height > 0 && r.right > c.right - scale - el.offsetWidth - 20)
      top = Math.max(top, r.bottom - a.top + 8);
  }
  el.style.top = `${Math.max(8, top)}px`;
  el.style.left = `${Math.max(8, c.right - a.left - scale - el.offsetWidth - 12)}px`;
}

// ⇄ Cross rates of the coin on screen, bold, right of the chart under the
// P&L box: vs USD, vs the chain's coin (SOL or ETH), vs the meme index, and
// the USD's own letter (the back of the Pakwone pair code).
let crossNative = { v: null, t: 0 };
async function renderCross() {
  const el = $("chart-cross");
  const p = state.selected;
  const area = $("chart-area");
  const off =
    !p ||
    !(Number(p.priceUsd) > 0) ||
    area.classList.contains("view-quantum") ||
    area.classList.contains("view-erp");
  el.hidden = off;
  if (off) return;
  if (Date.now() - crossNative.t > 60_000) {
    crossNative = { v: await nativeUsdNow().catch(() => null), t: Date.now() };
  }
  const nat = isSim()
    ? simChain() === "solana"
      ? "SOL"
      : "ETH"
    : isSol()
      ? "SOL"
      : "ETH";
  const px = Number(p.priceUsd);
  const h1 = Number(p.change?.m5);
  const ix = lastPak?.index?.tf?.m5?.change;
  const sym = esc(p.token.symbol);
  const pct = (v) =>
    Number.isFinite(v)
      ? `<b class="${v > 0 ? "up" : v < 0 ? "down" : ""}">${v > 0 ? "+" : ""}${v.toFixed(1)}%</b>`
      : "<b>–</b>";
  const fmtN = (v) => (v >= 1 ? v.toFixed(4) : v > 0 ? v.toPrecision(4) : "–");
  const usdL = lastPak ? pak.usdLetter(lastPak.index, "m5") : "–";
  const coinL =
    Number.isFinite(h1) && Number.isFinite(ix)
      ? h1 - ix > 0.5
        ? "G"
        : h1 - ix < -0.5
          ? "R"
          : "–"
      : "–";
  el.innerHTML =
    `<span class="cx-head">⇄ Cross rates · 5m</span>` +
    `<span>${sym}/USD</span><span>${fmtPrice(px)}</span>${pct(h1)}` +
    `<span>${sym}/${nat}</span><span>${crossNative.v > 0 ? fmtN(px / crossNative.v) : "–"}</span><span></span>` +
    `<span>${sym}/INDEX</span><span>${coinL}</span>${pct(Number.isFinite(h1) && Number.isFinite(ix) ? h1 - ix : NaN)}` +
    `<span>USD/INDEX</span><span>${usdL}</span>${pct(Number.isFinite(ix) ? -ix : NaN)}` +
    `<span>Pakwone</span><span>${coinL}${usdL}</span><span></span>`;
  if (dragPos("cross", el)) return;
  const pnl = $("chart-pnl");
  const c = $("chart").getBoundingClientRect();
  const a = area.getBoundingClientRect();
  const scale = chart?.priceScale("right").width() || 64;
  const top =
    pnl && !pnl.hidden && !dragSpots.pnl
      ? pnl.offsetTop + pnl.offsetHeight + 8
      : c.top - a.top + 52;
  el.style.top = `${top}px`;
  el.style.left = `${Math.max(8, c.right - a.left - scale - el.offsetWidth - 12)}px`;
}

// ⠿ Drag a chart card anywhere in the chart area; the spot is kept per card
// (pwe.drag.<key>). A press that moves under 4 px is still a click.
// Double-click puts the card back in its default place.
const dragSpots = store.get("pwe.drag", {});
let dragJustMoved = false;
function dragPos(key, el) {
  const pos = dragSpots[key];
  if (!pos) return false;
  const a = $("chart-area").getBoundingClientRect();
  // The order box stays whole, so BUY and SELL are never cut off.
  const whole = key === "order";
  const w = whole ? el.offsetWidth : 60;
  const h = whole ? el.offsetHeight : 30;
  if (whole) el.style.bottom = "auto";
  el.style.left = `${Math.max(0, Math.min(a.width - w, pos.x))}px`;
  el.style.top = `${Math.max(0, Math.min(a.height - h, pos.y))}px`;
  return true;
}
function makeDraggable(el, key, redraw) {
  el.classList.add("draggable-card");
  el.title = el.title || "Drag to move · double-click to reset";
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button,select,input,a")) return;
    if (el.closest("#chart-rail, #c3-dock")) return; // docked
    const a = $("chart-area").getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let moved = false;
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      moved = true;
      dragSpots[key] = {
        x: ev.clientX - a.left - dx,
        y: ev.clientY - a.top - dy,
      };
      dragPos(key, el);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (moved) {
        store.set("pwe.drag", dragSpots);
        dragJustMoved = true;
        setTimeout(() => (dragJustMoved = false), 0);
        redraw?.();
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  });
  el.addEventListener(
    "click",
    (e) => {
      if (dragJustMoved) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  el.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    // Two quick presses on a button are not a reset.
    if (e.target.closest("button,select,input,a")) return;
    delete dragSpots[key];
    store.set("pwe.drag", dragSpots);
    redraw?.();
  });
}

// 🧭 Strategy + indicators on the chart: which strategy reads this coin (and
// whether Auto-pick chose it), its current step, the checklist, and the
// indicators behind it. Describes the chart now; not advice.
let chartStratFolded = store.get("pwe.chartStrat.folded", false);
function renderChartStrat() {
  const el = $("chart-strat");
  if (!el) return;
  const area = $("chart-area");
  const p = state.selected;
  const off =
    !p ||
    area.classList.contains("view-quantum") ||
    area.classList.contains("view-erp");
  el.hidden = off;
  if (off) return;
  const name =
    $("strategy")?.selectedOptions?.[0]?.textContent?.trim() || state.strategy;
  const st = lastStrat?.pool === p.pool ? lastStrat : null;
  const mark = { done: "✓", wait: "…", todo: "○", fail: "✗" };
  const steps = (st?.steps || [])
    .slice(0, 7)
    .map(
      (s) =>
        `<li class="${esc(s.state)}">${mark[s.state] || "·"} ${esc(String(s.label).split(":")[0])}${s.note ? ` <small>${esc(String(s.note).slice(0, 40))}</small>` : ""}</li>`,
    )
    .join("");
  const ind = [];
  const pk = pakFor(p);
  if (pk)
    ind.push(`🧭 Pakwone <b>${esc(pk.code)}</b> ${pk.trend?.arrow || ""}`);
  const rows =
    lastRows.length >= 6 ? lastRows : (candles?.data?.() || []).slice(-60);
  const m = birdMomentum(rows.filter((r) => r.close != null));
  if (m)
    ind.push(
      `🐦 Momentum <b class="${m.m > 0.2 ? "up" : m.m < -0.2 ? "down" : ""}">${m.m > 0 ? "+" : ""}${m.m.toFixed(2)}</b>`,
    );
  if (lastMtf?.agree)
    ind.push(
      `🪜 Timeframes <b class="${lastMtf.agree === "up" ? "up" : lastMtf.agree === "down" ? "down" : ""}">${esc(lastMtf.agree)}</b>`,
    );
  if (state.fib && lastFib) {
    const px0 = Number(p.priceUsd) || rows.at(-1)?.close;
    ind.push(
      `📐 Fib <b>${fibm.inZone(lastFib, px0) ? "in entry zone" : px0 > lastFib.zone[1] ? "above zone" : "below zone"}</b>`,
    );
  } else if (state.fib)
    ind.push("📐 Fib <b>no swing yet</b> (needs 6+ candles)");
  if (state.scalpi && lastScalpi)
    ind.push(
      `⚡ Scalpi Pro <b>${lastScalpi.now.side === "long" ? `LONG ${lastScalpi.now.long}/4` : lastScalpi.now.side === "short" ? `SHORT ${lastScalpi.now.short}/4` : `wait (${lastScalpi.now.long}/4 long · ${lastScalpi.now.short}/4 short)`}</b> · ${esc(lastScalpi.now.text)}`,
    );
  const sr = shadeRead(rows);
  if (sr)
    ind.push(
      `🎨 Candle <b class="${sr.dir === "green" ? "up" : "down"}">${sr.dir} ${sr.level + 1}/7</b>`,
    );
  const ps = patternSummary();
  if (ps)
    ind.push(
      `📐 ${esc(pat.PATTERNS[ps.p.key]?.name || "pattern")}${ps.p.state ? ` (${esc(ps.p.state)})` : ""}`,
    );
  if (devw.isNewCoin(p) && state.stopCfg.devGate !== false) {
    const d = devw.devActivity(
      [...state.tradeBuf.values()],
      p.sim
        ? sim.devOf?.(p.token.address)
        : p.devAddr || pumpDevs.get(p.token.address) || rugLast?.devAddr,
    );
    const live =
      pumpLive?.state === "live" && pumpLive.tokens.has(p.token.address);
    const sz =
      d.buys || d.sells
        ? ` · ${d.buys} buy${d.buys === 1 ? "" : "s"} ${fmtUsd(d.buyUsd || 0)}${d.sells ? ` · ${d.sells} sell${d.sells === 1 ? "" : "s"} ${fmtUsd(d.sellUsd || 0)}` : ""}${d.lastAt ? ` · ${fmtAge(d.lastAt)}` : ""}`
        : "";
    ind.push(`${devw.DEV_TEXT[d.state]}${sz}${live ? " · 🔴 live" : ""}`);
  }
  const s = state.stops[stopId(paper.bookKey(), p.token.address)];
  if (s) {
    const lv = shownStop(s);
    ind.push(
      `${lv.trailing ? "🔒 Trail stop" : "🛑 Stop"} <b>${fmtPrice(lv.level)}</b>`,
    );
  }
  el.classList.toggle("folded", chartStratFolded);
  el.innerHTML =
    `<span class="cst-name">🧭 ${esc(name)}${state.stratAuto ? ' <small title="Auto-pick reads the market and keeps one strategy for this coin">🧠 Auto-pick</small>' : ""}</span>` +
    (autoPicking()
      ? `<span class="cst-market">${esc(stratLock() ? `Market: ${stratLock().why}` : "Reading the market…")}</span>`
      : "") +
    `<span class="cst-phase">${esc(st?.title || "Reading the chart…")}</span>` +
    (steps ? `<ul>${steps}</ul>` : "") +
    (ind.length
      ? `<div class="cst-ind">${ind.map((x) => `<span>${x}</span>`).join("")}</div>`
      : "");
  // Top left of the chart (the P&L box moved to the top right); draggable.
  if (dragPos("strat", el)) return;
  {
    const c = $("chart").getBoundingClientRect();
    const a = area.getBoundingClientRect();
    const db = $("draw-bar")?.getBoundingClientRect();
    el.style.top = `${Math.max(8, c.top - a.top + 56)}px`;
    el.style.left = `${Math.max(db && db.width > 0 ? db.right - a.left + 10 : 8, c.left - a.left + 10)}px`;
  }
}

function placeChartStatus() {
  const el = $("chart-badge");
  const chartEl = $("chart");
  if (!el || el.hidden || !chart || el.closest("#c3-dock")) return;
  el.style.right = "";
  el.style.bottom = "";
  if (dragPos("badge", el)) return;
  const a = $("chart-area").getBoundingClientRect();
  const c = chartEl.getBoundingClientRect();
  const scale = chart.priceScale("right").width() || 64;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  // Just above the ◎ live button; if the P&L box or another card is there
  // (small charts), the next free spot along the bottom, then the top left.
  const bottom = c.bottom - a.top - chart.timeScale().height() - 52 - h;
  const right = c.right - a.left - scale - 8 - w;
  placeFree(
    el,
    [
      { left: right, top: bottom },
      { left: (c.left + c.right) / 2 - a.left - w / 2, top: bottom },
      { left: c.left - a.left + 10, top: bottom - 40 },
      { left: right, top: c.top - a.top + 52 },
    ],
    // The ⚛ IN TRADE box counts too (2026-12-21: it sat on the AUTO card).
  );
}

// 🧱 Chart cards never pile up: each default place is tried in order and the
// first one that touches no other visible card wins (else the least overlap).
// A card you dragged keeps your spot and the others step around it.
const CARD_SEL = [
  "#chart-pnl",
  "#chart-strat",
  "#chart-cross",
  "#chart-badge",
  "#pulley-box",
  "#quick-order",
  "#pwe-call",
  "#plan-panel",
  "#plan-score",
  "#holders-strip",
];
function placeFree(el, cands, ignore = []) {
  const a = $("chart-area").getBoundingClientRect();
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const others = [];
  for (const sel of CARD_SEL) {
    for (const n of document.querySelectorAll(sel)) {
      if (n === el || n.hidden || ignore.includes(n.id)) continue;
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      others.push({
        l: r.left - a.left - 6,
        t: r.top - a.top - 6,
        r: r.right - a.left + 6,
        b: r.bottom - a.top + 6,
      });
    }
  }
  let best = null;
  let bestO = Infinity;
  for (const cand of cands) {
    const l = Math.max(4, Math.min(a.width - w - 4, cand.left));
    const t = Math.max(4, Math.min(a.height - h - 4, cand.top));
    let o = 0;
    for (const r of others) {
      const x = Math.min(l + w, r.r) - Math.max(l, r.l);
      const y = Math.min(t + h, r.b) - Math.max(t, r.t);
      if (x > 0 && y > 0) o += x * y;
    }
    if (o < bestO) {
      bestO = o;
      best = { l, t };
      if (!o) break;
    }
  }
  if (!best) return;
  el.style.left = `${best.l}px`;
  el.style.top = `${best.t}px`;
}

// 📋 Trade plan tab (full page): price now and under the cursor, open
// practice P&L, stop, entry and TP1-TP3. Draggable, hideable.
const planUi = {
  on: store.get("pwe.planPanel.on", true),
  pos: store.get("pwe.planPanel.pos", null), // {x, y} in the chart area
  cursor: null, // {price, time}
};
function planData() {
  const p = state.selected;
  if (!p) return null;
  const last = candles?.data?.()?.at(-1)?.close;
  const px = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : last;
  const h = paper
    .holdings()
    .find((x) => x.address === p.token.address && x.amount > 0n);
  const s = state.stops[stopId(paper.bookKey(), p.token.address)];
  const plan =
    (!h && moveNow()) ||
    (lastPlan?.pool === p.pool ? lastPlan.plan : guideNow());
  const d = { px, sym: p.token.symbol, pos: null, rows: [] };
  if (h) {
    const qty = Number(h.amount) / 10 ** h.decimals;
    const entry =
      s?.entry || (qty > 0 && h.costUsd > 0 ? h.costUsd / qty : null);
    const value = px > 0 ? qty * px : null;
    d.pos = {
      entry,
      pct: entry && px > 0 ? ((px - entry) / entry) * 100 : null,
      usd: value != null ? value - h.costUsd : null,
      value,
      since: h.openedAt,
      by: h.tag?.label || "",
    };
  }
  const stop = s ? shownStop(s) : null;
  let tps = s?.tps || [];
  const entry = d.pos?.entry ?? plan?.entry ?? null;
  const stopPx = stop?.level ?? (d.pos ? null : plan?.stop) ?? null;
  // No live targets on this position: show guide targets instead (the
  // strategy plan's when they sit above the entry, else 1R/2R/3R from the
  // stop). Guides are not sold automatically.
  if (!tps.length && entry) {
    if (plan && plan.tp1 > entry) tps = [plan.tp1, plan.tp2, plan.tp3];
    else if (stopPx && stopPx < entry) {
      const r = entry - stopPx;
      tps = [entry + r, entry + 2 * r, entry + 3 * r];
      d.guideR = true;
    }
    d.guide = tps.length > 0 && !!s;
  }
  const pctTo = (v) => (px > 0 && v > 0 ? ((v - px) / px) * 100 : null);
  const tp4 = s ? guarded(s) && s.tp4 : planTp4(plan);
  if (tp4) d.rows.push({ k: "TP4 ext", v: tp4, hit: false });
  if (tps[2]) d.rows.push({ k: "TP3", v: tps[2], hit: (s?.tpHit || 0) >= 3 });
  if (tps[1]) d.rows.push({ k: "TP2", v: tps[1], hit: (s?.tpHit || 0) >= 2 });
  if (tps[0]) d.rows.push({ k: "TP1", v: tps[0], hit: (s?.tpHit || 0) >= 1 });
  if (entry) d.rows.push({ k: "Entry", v: entry });
  if (stopPx)
    d.rows.push({
      k: stop?.trailing
        ? stop.looser
          ? "Trail stop, loose"
          : "Trail stop"
        : s?.tpHit
          ? "Stop (BE)"
          : "Stop loss",
      v: stopPx,
    });
  // What the plan was checked for: the open trade's own levels, or the plan's.
  d.check = s
    ? entry && tps.length === 3 && !s.high
      ? finishPlan({
          entry,
          tps,
          chartStop: stopPx,
          fixed: true,
          costPct: planCost(p) * 0.4, // the buy's costs are in the entry
        })
      : null
    : (plan?.check ?? null);
  for (const r of d.rows) r.to = pctTo(r.v);
  d.source = s
    ? "open practice position"
    : plan
      ? plan.guide
        ? "if you buy now · no position"
        : "strategy plan · no position"
      : "";
  return d;
}
function planCrosshair() {
  if (planUi.sub || !chart) return;
  planUi.sub = true;
  const box = $("plan-panel");
  chart.subscribeCrosshairMove((param) => {
    if (box.hidden) return;
    planUi.cursor =
      param?.point && candles
        ? {
            price: candles.coordinateToPrice(param.point.y),
            time: typeof param.time === "number" ? param.time : null,
          }
        : null;
    renderPlanPanel();
  });
}
function renderPlanPanel() {
  planCrosshair();
  const box = $("plan-panel");
  const tab = $("plan-tab");
  if (!box) return;
  const full = $("chart-area").classList.contains("fullpage");
  const view = $("chart-area").className;
  const ok = full && !/view-(quantum|erp)/.test(view);
  box.hidden = !(ok && planUi.on);
  tab.hidden = !(ok && !planUi.on);
  if (box.hidden) return;
  placePlanPanel();
  const d = planData();
  const sign = (v, dp = 1) =>
    v == null ? "–" : `${v >= 0 ? "+" : ""}${v.toFixed(dp)}%`;
  const cls = (v) => (v == null ? "" : v >= 0 ? "pos" : "neg");
  if (!d) {
    $("plan-body").innerHTML = `<p class="muted">Pick a coin.</p>`;
    return;
  }
  $("plan-sub").textContent = d.source || d.sym;
  const cur = planUi.cursor;
  const t = (sec) =>
    new Date(sec * 1000).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  const P = d.pos;
  $("plan-body").innerHTML =
    `<div class="plan-now"><small>${esc(d.sym)} now</small><b>${d.px > 0 ? fmtPrice(d.px) : "–"}</b></div>` +
    (mcOf(d.px) != null
      ? `<div class="plan-cur"><small>Market cap</small><span>${fmtUsd(mcOf(d.px))}</span></div>`
      : "") +
    `<div class="plan-cur"><small>Cursor</small><span>${cur ? `${fmtPrice(cur.price)}${mcOf(cur.price) != null ? ` · MC ${fmtUsd(mcOf(cur.price))}` : ""}${cur.time ? ` · ${t(cur.time)}` : ""}${d.px > 0 ? ` · <i class="${cls(cur.price - d.px)}">${sign(((cur.price - d.px) / d.px) * 100)}</i>` : ""}` : "move over the chart"}</span></div>` +
    (P
      ? `<div class="plan-pnl ${cls(P.pct)}"><small>Profit (practice)</small><b>${sign(P.pct)}</b><span>${P.usd == null ? "" : `${P.usd >= 0 ? "+" : "−"}$${Math.abs(P.usd).toFixed(2)}`}</span></div>` +
        `<small class="muted">${P.since ? `since ${new Date(P.since).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}${P.by ? ` · ${esc(P.by)}` : ""}</small>`
      : `<div class="plan-pnl none"><small>No open trade on ${esc(d.sym)}</small></div>`) +
    (d.rows.length
      ? `<table class="plan-levels">${d.rows
          .map(
            (r) =>
              `<tr class="lv-${r.k.split(" ")[0].toLowerCase()}${r.hit ? " hit" : ""}"><th>${r.hit ? "✓ " : ""}${r.k}</th><td>${fmtPrice(r.v)}${mcOf(r.v) != null ? `<small>MC ${fmtUsd(mcOf(r.v))}</small>` : ""}</td><td class="${cls(r.to)}">${sign(r.to)}</td></tr>`,
          )
          .join("")}</table>` +
        (d.guide
          ? `<small class="muted">TPs are a guide${d.guideR ? " (1R / 2R / 3R from the stop)" : " from the strategy plan"}: not sold automatically on this trade.</small><br>`
          : "") +
        planCheckHtml(d.check)
      : `<p class="muted">No plan yet: pick a strategy, or open a practice trade.</p>`);
}
// 1 entry, 2 targets, 3 profit check, 4 stop loss: how the plan was made.
function planCheckHtml(c) {
  if (!c) return "";
  const pay =
    c.gainPct == null
      ? ""
      : ` ${c.gainPct >= 0 ? "+" : ""}${c.gainPct.toFixed(1)}% if all three targets are reached, after about ${c.costPct.toFixed(1)}% costs at your trade size`;
  return `<ol class="plan-steps"><li>✅ Entry</li><li>✅ Targets 1, 2, 3</li><li>${c.ok ? "✅ Profitable:" : "❌ Not worth it:"}${c.ok ? pay : ` ${esc(c.why)}`}</li><li>${c.ok && c.stop ? `✅ Stop loss set last: risks ${c.riskPct.toFixed(1)}% for ${c.reward.toFixed(1)}x that` : "⏸ No stop loss: this plan shouldn't be traded"}</li></ol>`;
}
function placePlanPanel() {
  const box = $("plan-panel");
  const a = $("chart-area").getBoundingClientRect();
  const w = box.offsetWidth || 230;
  const h = box.offsetHeight || 260;
  let { x, y } = planUi.pos || {};
  if (!(x >= 0)) {
    const c = $("chart").getBoundingClientRect();
    const scale = chart?.priceScale?.("right")?.width?.() || 64;
    // Left of the Up next panel when it is open, else by the price scale.
    const up = $("upnext");
    const upW = up && !up.hidden ? up.offsetWidth + 10 : 0;
    x = c.right - a.left - scale - upW - w - 12;
    y = 46;
  }
  x = Math.max(0, Math.min(x, a.width - w));
  y = Math.max(0, Math.min(y, a.height - Math.min(h, 80)));
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
}
function bindPlanPanel() {
  const box = $("plan-panel");
  if (!box) return;
  const setOn = (on) => {
    planUi.on = on;
    store.set("pwe.planPanel.on", on);
    renderPlanPanel();
  };
  $("plan-hide").addEventListener("click", () => setOn(false));
  $("plan-tab").addEventListener("click", () => setOn(true));
  const head = box.querySelector(".plan-head");
  let drag = null;
  head.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const r = box.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    head.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  head.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const a = $("chart-area").getBoundingClientRect();
    planUi.pos = {
      x: e.clientX - a.left - drag.dx,
      y: e.clientY - a.top - drag.dy,
    };
    placePlanPanel();
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    store.set("pwe.planPanel.pos", planUi.pos);
  };
  head.addEventListener("pointerup", end);
  head.addEventListener("pointercancel", end);
  // Double-click the header to put it back in its default place.
  head.addEventListener("dblclick", () => {
    planUi.pos = null;
    store.set("pwe.planPanel.pos", null);
    placePlanPanel();
  });
  new MutationObserver(renderPlanPanel).observe($("chart-area"), {
    attributes: true,
    attributeFilter: ["class"],
  });
}

let lastDragAt = 0;
// You moved or zoomed the chart: auto-fit waits 10 s, then fits it again.
function handMoved() {
  lastDragAt = Date.now();
  autoFitKey = "";
}
function placeLiveBtn() {
  const btn = $("chart-live");
  const chartEl = $("chart");
  if (!btn || !chart) return;
  const a = $("chart-area").getBoundingClientRect();
  const c = chartEl.getBoundingClientRect();
  btn.hidden = !(c.width > 0);
  const scale = chart.priceScale("right").width() || 64;
  btn.style.right = `${Math.max(6, a.right - c.right + scale + 8)}px`;
  btn.style.top = `${Math.max(0, c.bottom - a.top - chart.timeScale().height() - 44)}px`;
  // Lit up when you have scrolled or dragged away from the live view.
  const away =
    !!priceView ||
    (chart.timeScale().scrollPosition?.() ?? 0) <
      (tradeView ? 0 : RIGHT_GAP - 1);
  btn.classList.toggle("away", away);
  placeChartStatus();
}

function bindChartMouse() {
  const el = $("chart");
  let drag = null;
  $("chart-live").addEventListener("click", goLive);
  if (window.ResizeObserver) new ResizeObserver(placeLiveBtn).observe(el);
  chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
    placeLiveBtn();
    paintHolderMarks();
    paintTradeTags();
  });
  // Auto-scale comes back on its own 10 s after you stop dragging the price.
  setInterval(() => {
    if (priceView && Date.now() - lastDragAt > 10_000 && state.autoScale) {
      fitPrice();
    }
    placeLiveBtn();
  }, 2_000);
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const paneW = chart.timeScale().width();
    const r = el.getBoundingClientRect();
    if (e.clientX - r.left > paneW) {
      // The price axis keeps its own drag-to-scale; auto-fit waits for it.
      lastDragAt = Date.now();
      return;
    }
    const h = el.clientHeight - chart.timeScale().height();
    const top = candles.coordinateToPrice(0);
    const bottom = candles.coordinateToPrice(h);
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || h <= 0) return;
    drag = { x: e.clientX, y: e.clientY, top, bottom, h };
  });
  // Horizontal panning is the chart's own; this adds the vertical part.
  window.addEventListener("pointermove", (e) => {
    if (!drag || !(e.buttons & 1)) return;
    if (Math.abs(e.clientX - drag.x) > 2) handMoved();
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) < 2 && !priceView) return;
    const shift = ((drag.top - drag.bottom) * dy) / drag.h;
    centered = false;
    if (!priceView)
      // The dragged range already includes the margins; don't add them twice.
      chart
        .priceScale("right")
        .applyOptions({ scaleMargins: { top: 0, bottom: 0 } });
    priceView = { minValue: drag.bottom + shift, maxValue: drag.top + shift };
    handMoved();
    fullPlan = false;
    candles.applyOptions({});
  });
  window.addEventListener("pointerup", () => (drag = null));
  el.addEventListener("dblclick", fitChart);
  // Zooming with the wheel pauses auto-fit, as a drag does.
  el.addEventListener("wheel", handMoved, { passive: true });
}

// 1m candles of the coin, for when its live trades are still too few.
let secFallback = { pool: "", at: 0, rows: [] };
async function minuteRows(p) {
  if (secFallback.pool !== p.pool || Date.now() - secFallback.at > 30_000) {
    const got = { pool: p.pool, at: Date.now(), rows: [] };
    secFallback = got;
    got.rows =
      (await data()
        .ohlcv(p.pool, "1m", p.side, api.PRIO.chart, whileOpen(p))
        .catch((e) => {
          // Left the line because another coin opened: read again on return.
          // Refused: read again soon, or the chart stays blank for 30 s.
          got.at = e.status === 0 ? 0 : Date.now() - 27_000;
          return null;
        })) || [];
  }
  return secFallback.pool === p.pool ? secFallback.rows : [];
}
let blankTimer = 0; // reads a blank chart again soon
async function loadChart({ quiet = false } = {}) {
  const p = state.selected;
  if (!p) return;
  const tf = state.tf;
  ensureChart();
  if (!quiet) $("chart-status").textContent = "Loading chart…";
  try {
    // 🌊 The simulator's own candles, so the EMA line has its full history.
    const ewSim = state.emaWave && isSim() && isTradeTf();
    let rows =
      isTradeTf() && !ewSim
        ? signals.candlesFromTrades(
            [...state.tradeBuf.values()],
            tradeTfSeconds(),
          )
        : await data().ohlcv(
            p.pool,
            state.tf,
            p.side,
            api.PRIO.chart,
            whileOpen(p),
          );
    // A seconds chart with almost no live trades yet (a brand-new coin, or
    // trades still loading) would be blank: show the 1m candles until enough
    // trades arrive (Eugenius, 2026-12-19: "i dont see the chart").
    let fellBack = false;
    if (isTradeTf() && rows.length < (state.tfLock ? 1 : 3)) {
      const m1 = await minuteRows(p);
      if (m1.length > rows.length) {
        rows = m1;
        fellBack = true;
      }
    }
    // Another coin or timeframe was picked while these candles loaded.
    if (state.selected?.pool !== p.pool || state.tf !== tf) return;
    tfMinute = fellBack;
    paintTfTag();
    chartFor = `${p.pool}|${tf}`;
    // Renko reads best from every trade price: older history comes from the
    // candles, the recent part from the live trades (1-second steps).
    const renkoSrc = state.ctype === "renko" ? renkoSource(rows) : rows;
    const brick =
      state.ctype === "renko"
        ? ct.brickSize(renkoSrc, Number(state.sig.brickPct) || 3)
        : 0;
    const shown =
      state.ctype === "ha"
        ? ct.heikinAshi(rows)
        : state.ctype === "renko"
          ? ct.renko(renkoSrc, brick)
          : rows;
    shownRenko = state.ctype === "renko" ? shown : null;
    drawRenkoTrend(rows);
    shownCount = shown.length;
    shownTimes = shown.map((r) => r.time);
    const shades = state.candleShades ? shadeColors(shown) : null;
    currentPx = rows.at(-1)?.close ?? null;
    candles.setData(
      shown.map(({ time, open, high, low, close }, i) => ({
        time,
        open,
        high,
        low,
        close,
        ...(shades
          ? {
              color: shades[i].color,
              // On white, pale candles get an outline in a deeper shade.
              borderColor: lightEdge(shown[i], shades[i]),
              wickColor: lightEdge(shown[i], shades[i]),
            }
          : {}),
      })),
    );
    lowRows = state.ctype === "renko" ? [] : shown;
    lowSecs = fellBack ? 60 : sim.TIMEFRAME_SECONDS[tf];
    drawLowBars();
    chart.timeScale().applyOptions({ secondsVisible: isTradeTf() });
    $("chart-status").textContent = fellBack
      ? `1m ${state.ctype === "ha" ? "Heikin Ashi" : state.ctype === "renko" ? `Renko · brick ${fmtPrice(brick)}` : "candles"} for now: only ${state.tradeBuf.size} live trades so far, the ${state.tf} chart takes over once enough arrive`
      : rows.length
        ? `${state.tf} ${state.ctype === "ha" ? "Heikin Ashi" : state.ctype === "renko" ? `Renko · brick ${fmtPrice(brick)}` : "candles"} · USD${isTradeTf() ? ` · built from ${state.tradeBuf.size} live trades, fills in as trades arrive` : ""}`
        : isTradeTf()
          ? `Collecting live trades for ${state.tf} candles. GeckoTerminal has no candles under 1m, so these build up as trades arrive.`
          : `No ${state.tf} candles yet for this pair`;
    showLivePrice(rows);
    runSignals(rows);
    drawStopLine();
    drawEwLines();
    // Also when the first candles come after the chart opened empty, or when
    // the live seconds candles take over from the 1m ones.
    const chartId = `${chartFor}|${fellBack}`;
    if (rows.length && (!quiet || fittedFor !== chartId)) fitNewChart(chartId);
    // Every candle movement scales the chart again, not only the 1.5 s timer
    // (Eugenius, 2026-12-29: "scale it every candle movement").
    else if (rows.length) autoFitTick();
    if (!rows.length) retryBlank();
  } catch (err) {
    if (state.selected?.pool !== p.pool || state.tf !== tf) return;
    $("chart-status").textContent = err.message;
    retryBlank();
  }
}
// ---------- ⚖️ Buy/sell pressure (or volume) under the candles ----------
let lowRows = []; // the candles the bars belong to (none for Renko)
let lowSecs = 0; // their length
let lowShown = ""; // what is drawn: "pressure", "volume" or ""
let lowBars = []; // the pressure bars on screen
let lowAt = null; // the candle under the mouse
let lowZero = null;
const LOW_UP = "#2dd4bf";
const LOW_DOWN = "#f2545b";
function drawLowBars() {
  if (!volumes) return;
  lowBars =
    state.lowBars === "pressure"
      ? pressureBars(
          state.tradeBuf.values(),
          lowRows,
          lowSecs,
          state.tradesSince,
        )
      : [];
  // No candle with a known split (a slow chart of a busy coin): volume, and
  // the label says so.
  lowShown = lowBars.length ? "pressure" : lowRows.length ? "volume" : "";
  if (lowShown === "pressure") {
    lowZero ||= volumes.createPriceLine({
      price: 0,
      color: "#6f8a86",
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: false,
    });
    volumes.setData(
      lowBars.map((b) => ({
        time: b.time,
        value: b.net,
        color: b.net >= 0 ? `${LOW_UP}aa` : `${LOW_DOWN}aa`,
      })),
    );
  } else {
    if (lowZero) volumes.removePriceLine(lowZero);
    lowZero = null;
    volumes.setData(
      lowRows.map((r) => ({
        time: r.time,
        value: r.volume,
        color: r.close >= r.open ? `${LOW_UP}55` : `${LOW_DOWN}55`,
      })),
    );
  }
  // The price scale's own number for the last bar would read as a price.
  volumes.applyOptions({ lastValueVisible: lowShown === "volume" });
  paintLowTag();
  placeLowTag();
}
function paintLowTag() {
  const el = $("low-tag");
  el.hidden = !lowShown || !lineShown("volume");
  if (el.hidden) return;
  const on = (list) => list.find((b) => b.time === lowAt) || list.at(-1);
  if (lowShown === "pressure") {
    const b = on(lowBars);
    const all = b.buy + b.sell;
    el.innerHTML = `<b>⚖️<i> Buy/sell pressure</i></b> <span class="up">bought ${fmtUsd(b.buy)}</span> <span class="down">sold ${fmtUsd(b.sell)}</span>${all > 0 ? ` <span>${Math.round((b.buy / all) * 100)}% buying</span>` : ""}`;
    el.title =
      "⚖️ Each bar is the dollars bought minus the dollars sold in that candle, from the coin's own trades: green over the line = more buying, red under it = more selling. Older candles without a bar have no buy/sell split to read. Information only. Click for volume bars";
  } else {
    const why = state.lowBars === "pressure";
    el.innerHTML = `<b>▮<i> Volume</i></b> <span>${fmtUsd(on(lowRows).volume)}</span>${why ? " <span class='why'>no buy/sell split for these candles yet</span>" : ""}`;
    el.title = why
      ? "▮ Volume: buy/sell pressure shows once every trade of a candle has been read. A slower timeframe reaches back further than the trades feed. Click to keep volume"
      : "▮ Volume: dollars traded in each candle. Click for buy/sell pressure";
  }
}
// At the top left of the bars, or the nearest place no card covers.
function placeLowTag() {
  const el = $("low-tag");
  const c = $("chart").getBoundingClientRect();
  if (el.hidden || !chart || !c.height) return;
  const a = $("chart-area").getBoundingClientRect();
  const pane = c.height - chart.timeScale().height();
  const width = chart.timeScale().width() - 12;
  el.style.maxWidth = `${width}px`;
  // On a phone's small chart only the figure stays.
  el.classList.toggle("small", width < 420 || pane < 280);
  const cands = [];
  for (let up = 0; up < pane * 0.4; up += 28)
    for (let x = 0; x <= Math.max(0, width - el.offsetWidth); x += 20)
      cands.push({
        left: c.left - a.left + 6 + x,
        top: c.top - a.top + pane * 0.8 - 22 - up,
      });
  placeFree(el, cands);
}
function bindLowBars() {
  chart.subscribeCrosshairMove((param) => {
    const at = typeof param?.time === "number" ? param.time : null;
    if (at === lowAt) return;
    lowAt = at;
    paintLowTag();
  });
  $("low-tag").addEventListener("click", () => {
    state.lowBars = state.lowBars === "pressure" ? "volume" : "pressure";
    store.set("pwe.lowBars", state.lowBars);
    drawLowBars();
  });
}
// A blank chart asks again after 5 s instead of waiting for the 30 s refresh.
function retryBlank() {
  clearTimeout(blankTimer);
  if (!isSim())
    blankTimer = setTimeout(() => loadChart({ quiet: true }), 5_000);
}
// New live trades: a seconds chart is built from them, and under a slow chart
// Auto's 1s candles are.
function tradesIn() {
  if (!isTradeTf()) drawLowBars();
  if (isTradeTf()) return void loadChart({ quiet: true });
  const p = state.selected;
  if (!isSlowTf(state.tf) || !p) return;
  if (chartFor === `${p.pool}|${state.tf}`) return runSignals(chartRows);
  // The chart is still loading (or failed): Auto doesn't wait for it.
  readUnder();
  runStrategy();
}

// ▦ Split view (js/splitview.js): up to four coins' charts over the page.
const splitCoins = () => {
  const pools = [
    ...state.feedPools,
    ...[...feedCache.values()].flatMap((c) => c.pools || []),
  ].filter((p) => p?.pool && p.token?.address && !p.placeholder);
  // Open trades, the newest first. One that left the lists is still in the rug
  // watch, which knows its pool.
  const held = paper
    .holdings()
    .filter((h) => h.amount > 0n)
    .sort((a, b) => String(b.openedAt).localeCompare(String(a.openedAt)))
    .map((h) => {
      const w = state.rugWatch[rugId(paper.bookKey(), h.address)];
      return (
        pools.find((p) => p.token.address === h.address) ||
        (w?.pool && {
          pool: w.pool,
          sim: w.sim,
          side: "base",
          token: { address: w.token, symbol: w.symbol },
        })
      );
    });
  const live = (p) =>
    p && !!p.sim === isSim() && (!p.sim || sim.isSimPool(p.pool));
  const seen = new Set();
  const once = (p) => live(p) && !seen.has(p.pool) && seen.add(p.pool);
  // 🏆 The charts show the top coins of the Top picks ranking, best first
  // (Eugenius, 2026-12-31: "these four charts will be the top four"). A coin
  // he picks from a chart's menu stays there. Until the ranking has run, the
  // coin on the main chart and the open trades come first, as before.
  const ranked = (lastTop?.list || []).map((r) => r.p).filter(live);
  if (ranked.length)
    return {
      top: true,
      must: ranked.filter(once),
      rest: [state.selected, ...held, ...autoOrder(pools), ...pools].filter(
        once,
      ),
    };
  return {
    must: [state.selected, ...held].filter(once),
    // In the order Auto would look at them, then the ones it leaves out.
    rest: [...autoOrder(pools), ...pools].filter(once),
  };
};
// 📊 What each split chart draws: the main chart's own switches.
const splitShow = () => ({
  volume: lineShown("volume"),
  ema: (state.emaLines || state.scalpi) && lineShown("ema"),
  vwap: !!state.scalpi,
});
const splitCtx = {
  store,
  isSim,
  coins: splitCoins,
  source: () => (isSim() ? "sim" : CHAIN.key),
  known: (p) => !!p.sim === isSim() && (!p.sim || sim.isSimPool(p.pool)),
  tf: () => state.tf,
  show: splitShow,
  showKey: () => JSON.stringify(splitShow()),
  sigOpts: () => sigOpts(),
  primeCfg: () => primeCfg,
  // Its place in the 🏆 Top picks ranking and its 🧭 Pakwone code.
  pick: (p) => {
    const i = (lastTop?.list || []).findIndex((r) => r.p.pool === p.pool);
    if (i < 0) return null;
    const r = lastTop.list[i];
    return { rank: i + 1, score: Number(r.score) || 0, code: r.code || "" };
  },
  theme: () => CHART_THEME[state.chartBg] || CHART_THEME.dark,
  light: () => state.chartLight,
  colors: (rows) =>
    state.candleShades
      ? shadeColors(rows).map((c, i) => ({
          color: c.color,
          borderColor: lightEdge(rows[i], c),
          wickColor: lightEdge(rows[i], c),
        }))
      : null,
  status: () => {
    const open = paper.holdings().filter((h) => h.amount > 0n).length;
    return `🤖 Auto ${frozen() ? "frozen" : state.sig.auto ? "on" : "off"} · ${open} open practice trade${open === 1 ? "" : "s"}`;
  },
  trade: (p) => {
    const h = paper
      .holdings()
      .find((q) => q.amount > 0n && q.address === p.token.address);
    if (!h) return null;
    const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
    return {
      entry: units > 0 && h.costUsd > 0 ? h.costUsd / units : null,
      since: Date.parse(h.openedAt) / 1000,
    };
  },
  prices: (list) =>
    isSol() ? jupiterPrices(list) : dexscreener.tokenPrices(list),
  openCoin: (p) => {
    scanPause("you opened a coin from the split view");
    selectPool(p);
  },
  // `trades` keeps a coin's trades between reads, so its seconds candles grow.
  async rows(p, tf, { first, keep, trades }) {
    const seconds = splitView.SECONDS[tf];
    if (p.sim) return { rows: await sim.ohlcv(p.pool, tf), seconds };
    const prio = first ? api.PRIO.normal : api.PRIO.background;
    if (!(tf in TRADE_TFS)) {
      if (chartFor === `${p.pool}|${tf}` && chartRows.length)
        return { rows: chartRows, seconds };
      return { rows: await api.ohlcv(p.pool, tf, p.side, prio, keep), seconds };
    }
    // The coin on the main chart has its trades already.
    const mine = state.selected?.pool === p.pool && state.tradeBuf.size;
    const list = mine
      ? [...state.tradeBuf.values()]
      : await api.trades(p.pool, p.token.address, { prio, keep });
    for (const t of [...list].reverse()) trades.set(t.id, t); // oldest first
    for (const id of trades.keys()) {
      if (trades.size <= 2000) break;
      trades.delete(id);
    }
    const rows = signals.candlesFromTrades([...trades.values()], seconds);
    if (rows.length >= 3) return { rows, seconds };
    const m1 = await api.ohlcv(p.pool, "1m", p.side, prio, keep);
    return m1.length > rows.length
      ? { rows: m1, seconds: 60 }
      : { rows, seconds };
  },
};
window.pweSplit = splitView.view;

async function loadTrades() {
  const p = state.selected;
  if (!p) return;
  try {
    const all = await data().trades(p.pool, p.token.address, {
      // The first trades of a coin are its seconds chart and the holder
      // thumbnails on the candles, so they don't wait behind the lists.
      prio:
        readsTrades() && !state.tradeBuf.size
          ? api.PRIO.chart
          : api.PRIO.normal,
      keep: whileOpen(p),
    });
    if (state.selected?.pool !== p.pool) return;
    state.tradesSince = knownSince(
      state.tradesSince,
      all,
      (id) => state.tradeBuf.has(id),
      p.sim ? sim.TRADES_MAX : api.TRADES_MAX,
    );
    for (const t of all) state.tradeBuf.set(t.id, t);
    if (!p.sim) earlyLearn(p, all);
    if (state.tradeBuf.size > 3000) {
      const keep = [...state.tradeBuf.values()]
        .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
        .slice(0, 2000);
      state.tradeBuf = new Map(keep.map((t) => [t.id, t]));
      state.tradesSince = Math.max(
        state.tradesSince,
        Date.parse(keep.at(-1).time) + 1,
      );
    }
    tradesIn();
    feedQuantum();
    const list = all.slice(0, 40);
    hideSimWallets();
    $("trades").innerHTML = list.length
      ? list
          .map(
            (t) => `<li class="${t.kind === "buy" ? "up" : "down"}">
        <span><a href="${CHAIN.explorer}/tx/${esc(t.tx)}" target="_blank" rel="noopener" title="Open this trade">${fmtAge(t.time)}</a></span><span>${t.kind === "buy" ? "Buy" : "Sell"}${t.label ? ` · ${esc(t.label)}` : ""}</span>
        <span>${fmtUsd(t.usd)}</span><span>${fmtAmount(t.amount)}</span>
        <a href="${CHAIN.explorer}/${CHAIN.key === "solana" ? "account" : "address"}/${esc(t.wallet)}" target="_blank" rel="noopener" title="Open this wallet">${esc(shortAddr(t.wallet))}</a></li>`,
          )
          .join("")
      : `<li class="muted small">No trades yet.</li>`;
  } catch {
    /* keep the last list */
  }
}

// Sub-minute time frames are built in the browser from the live trades feed,
// because GeckoTerminal's candles start at 1 minute.
const TRADE_TFS = { "1s": 1, "2s": 2, "3s": 3, "5s": 5, "15s": 15, "30s": 30 };
const isTradeTf = () => state.tf in TRADE_TFS;
// Auto reads candles built from the live trades: on a seconds chart, and
// underneath a slow one.
const readsTrades = () => isTradeTf() || isSlowTf(state.tf);
const tradeTfSeconds = () => TRADE_TFS[state.tf] || 5;

// ---------- pullback signals ----------
let zoneLines = [];
let chartRows = []; // the candles on the chart
let chartFor = ""; // the `pool|timeframe` they belong to
// The candles Auto and its exits read. Same as the chart's on 1s-5m; 1s
// candles while a slower chart is on screen, so the timeframe he looks at
// never slows a trade down.
let lastRows = [];
function readUnder() {
  const p = state.selected;
  if (!p) return;
  lastRows = signals.candlesFromTrades([...state.tradeBuf.values()], 1);
  if (!lastRows.length) {
    if (secFallback.pool === p.pool) lastRows = secFallback.rows;
    if (!lastRows.length || Date.now() - secFallback.at > 30_000) minuteRows(p);
  }
  readFlashes();
  lastSetups = lastRows.length ? signals.detect(lastRows, sigOpts()) : [];
  bird?.setMood(birdMomentum(lastRows));
}
let lastSignal = null;
let lastSetup = null;
let quantum = null;

function feedQuantum() {
  if (!quantum || !state.selected) return;
  const c = state.selected.change;
  quantum.update({
    trades: [...state.tradeBuf.values()],
    momentum: c.m5 ?? c.h1 ?? 0,
    state: lastSetup ? { status: lastSetup.status } : { status: "idle" },
  });
}

// ---------- chart types and Quantum flashes ----------
function renkoSource(rows) {
  if (state.tradeBuf.size < 20) return rows;
  const ticks = signals.candlesFromTrades([...state.tradeBuf.values()], 1);
  if (!ticks.length) return rows;
  const first = ticks[0].time;
  return [...rows.filter((r) => r.time < first), ...ticks];
}
let shownRenko = null; // bricks on screen when the chart type is Renko

// Renko bricks have their own times: move each marker to the brick its candle made.
function mapMarkers(all) {
  const list = fakeLook(all);
  let out = list;
  if (shownRenko) {
    out = [];
    for (const m of list) {
      let t = null;
      for (const b of shownRenko) if (b.src <= m.time) t = b.time;
      if (t !== null) out.push({ ...m, time: t });
    }
  }
  return out
    .map((m) => (state.chartLight ? { ...m, color: lc(m.color) } : m))
    .sort((a, b) => a.time - b.time);
}

// ---------- 🚫 FAKE marks ----------
// The rules are in fakecheck.js. Here: which signals are on the chart, what is
// known about the coin right now, and the drawing.
let fakes = [];
let fakeKey = "";
let fakePrim = null; // { series, prim }
let fakeDrawn = []; // boxes on screen, the trade tags stay off them
let fakeOwn = []; // candles with a buy of the strategy itself
const fakeSeen = new Map(); // verdict of a closed candle: it stays
const fakeCrowd = new Map(); // "pool|candle" -> what the crowd said then
const FAKE_MAX = 40; // newest signals checked
const isBuySignal = (m) =>
  m.position === "belowBar" &&
  !/ENTRY BUY/.test(m.text || "") &&
  /BUY|LONG/.test(m.text || "");
// The arrow of a FAKE signal turns red and gives its place to the mark.
function fakeLook(list) {
  if (!fakes.length) return list;
  const at = new Set(fakes.map((f) => f.time));
  return list.map((m) =>
    at.has(m.time) && isBuySignal(m) ? { ...m, color: "#e11d2e", text: "" } : m,
  );
}
function coinDev(p) {
  return (
    p.devAddr ||
    pumpDevs.get(p.token.address) ||
    (p.sim ? sim.devOf?.(p.token.address) : null) ||
    rugCache.get(p.token.address)?.res?.devAddr ||
    null
  );
}
// ⚖ Legit cause (js/legit.js): what stands behind the coin that is open now.
const LEGIT_REFRESH_MS = 5 * 60_000;
// The full research can wait a minute behind GeckoTerminal's limit. Jupiter and
// DEX Screener answer at once, so they are read first.
const legitEarly = new Map(); // token -> { at, facts } (facts null: on its way)
async function readLegitEarly(p) {
  const token = p.token.address;
  if (p.sim || legitEarly.has(token)) return;
  legitEarly.set(token, { at: Date.now(), facts: null });
  if (legitEarly.size > 200) legitEarly.delete(legitEarly.keys().next().value);
  const [jup, links] = await Promise.all([
    isSol() ? jupToken(token) : null,
    p.links ||
      cached(`links:${p.pool}`, 600_000, async () => {
        const q = await dexscreener.getPool(p.pool);
        return q?.links || null;
      }).catch(() => null),
  ]);
  if (!jup && !links) return;
  legitEarly.set(token, {
    at: Date.now(),
    facts: {
      project: research.projectFacts({ links, jup }),
      rec: legit.jupRecord(jup),
      market: { holders: jup?.holderCount ?? null },
    },
  });
}
function legitFor(p) {
  const full = researchCache.get(p.token.address)?.res?.facts;
  const f = full || legitEarly.get(p.token.address)?.facts;
  const dev = coinDev(p);
  const low = String(dev || "").toLowerCase();
  const n = { buy: new Set(), sell: new Set() };
  if (dev && state.selected?.pool === p.pool)
    for (const t of tradesSeen(p))
      if (String(t.wallet || "").toLowerCase() === low)
        n[t.kind]?.add(t.tx || t.id || `${t.time}:${t.usd}`);
  return legit.legitCheck({
    project: f?.project,
    early: !full,
    rec: f?.rec,
    market: {
      liquidity: p.liquidity,
      holders: f?.market?.holders,
      born: Date.parse(p.createdAt || "") || null,
      buys: p.txns?.h24?.buys,
      sells: p.txns?.h24?.sells,
    },
    dev: dev ? { buys: n.buy.size, sells: n.sell.size } : null,
  });
}
let legitHtml = "";
let legitAsked = 0;
function renderLegit() {
  const p = state.selected;
  if (!p?.token || p.placeholder) return;
  if (!document.hidden && !frozen()) readLegitEarly(p).catch(() => {});
  const early = legitEarly.get(p.token.address);
  const hit =
    researchCache.get(p.token.address) || (early?.facts ? early : null);
  // A coin that stays open is read again, so an old answer doesn't stand.
  if (
    hit &&
    !p.sim &&
    !document.hidden &&
    !frozen() &&
    Date.now() - Math.max(hit.at, legitAsked) > LEGIT_REFRESH_MS
  ) {
    legitAsked = Date.now();
    runResearch(p).catch(() => {});
  }
  const c = legitFor(p);
  const btn = $("legit-btn");
  btn.textContent = `⚖ ${c.title}`;
  btn.dataset.is = c.state;
  const html =
    `<b>⚖ ${esc(p.token.symbol)}: ${esc(c.title)}</b>` +
    c.parts
      .map(
        (q) =>
          `<section class="legit-${q.state}"><h4>${CROWD_MARK[q.state === "mixed" ? "weak" : q.state]} ${q.name}: ${{ good: "good", mixed: "not enough yet", bad: "against it", unknown: "unknown" }[q.state]}</h4><ul>${q.notes.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>`,
      )
      .join("") +
    `<small>${
      p.sim
        ? "Simulated coin: made-up evidence."
        : hit
          ? `Read at ${new Date(hit.at).toLocaleTimeString()} from Jupiter, ${hit === early ? "" : "GeckoTerminal, "}DEX Screener and the trades seen here.`
          : "Still being read."
    } This is evidence of today. It can't prove a developer is honest, and it doesn't say the price will rise. Auto doesn't use it.</small>`;
  if (html === legitHtml) return;
  legitHtml = html;
  $("legit-pop").innerHTML = html;
}
// only: check these signals instead of the ones on the chart.
function readFakes(only = null) {
  const p = state.selected;
  const rows = chartRows;
  if (!state.fakeMarks || !p?.token || p.placeholder || rows.length < 2)
    return [];
  const key = state.emaWave ? "ema" : activeStrategy();
  const step = Math.max(1, rows.at(-1).time - rows.at(-2).time);
  const id = `${p.pool}|${state.tf}|${key}|${state.elliottMode}`;
  const from = rows[0].time;
  const times =
    only ||
    baseMarkers
      .filter((m) => m.time >= from && isBuySignal(m))
      .map((m) => m.time)
      .slice(-FAKE_MAX);
  if (!times.length) return [];
  const trades = tradesSeen(p);
  const ctx = {
    elliottMode: state.elliottMode,
    sigOpts: sigOpts(),
    brickPct: Number(state.sig.brickPct) || 0,
    primeCfg,
    emaCfg: ewCfg(),
    mc: capOf(p),
    createdAt: p.createdAt,
    trades,
    step,
  };
  const fresh = Date.now() / 1000 - Math.max(10, 3 * step);
  const dev = coinDev(p);
  return fake.fakeMarks(rows, {
    times,
    own: fakeOwn,
    verdict: (i) => {
      if (!key) return { ok: null, why: "" }; // 🧠 still reading the market
      const k = `${id}|${rows[i].time}`;
      const old = fakeSeen.get(k);
      if (old) return old;
      const v = fake.meetsStrategy(rows, i, key, ctx);
      if (i < rows.length - 1 && v.ok !== null) {
        fakeSeen.set(k, v);
        if (fakeSeen.size > 1000) fakeSeen.delete(fakeSeen.keys().next().value);
      }
      return v;
    },
    // The crowd is only known now, so an old candle keeps what was read then.
    crowd: (time) => {
      const k = `${p.pool}|${time}`;
      if (time >= fresh) {
        fakeCrowd.set(k, fake.crowdNo(crowdFor(p).list));
        if (fakeCrowd.size > 500)
          fakeCrowd.delete(fakeCrowd.keys().next().value);
      }
      return fakeCrowd.get(k) || "";
    },
    dev: (i) => fake.devBuying(trades, dev, rows, i, step),
  });
}
class FakePrimitive {
  attached({ requestUpdate }) {
    this.req = requestUpdate;
  }
  detached() {
    this.req = null;
  }
  update() {
    this.req?.();
  }
  updateAllViews() {}
  paneViews() {
    return [
      {
        zOrder: () => "top",
        renderer: () => ({
          draw: (target) =>
            target.useMediaCoordinateSpace(({ context, mediaSize }) => {
              fakeDrawn = [];
              if (!candles || !fakes.length) return;
              fakeDrawn = fake.drawFakes(context, fakes, fakeSpot, {
                ...mediaSize,
                keep: buyMarkBox(),
              });
            }),
        }),
      },
    ];
  }
}
// Where the ENTRY BUY mark is, so no FAKE box covers it. -> [box], or none.
function buyMarkBox() {
  const i = tradeView ? shownTimes.findLastIndex((t) => t <= tradeFrom) : -1;
  const x = chart.timeScale().logicalToCoordinate(Math.max(i, 0));
  const y = candles.priceToCoordinate(candles.data()[Math.max(i, 0)]?.low ?? 0);
  if (!tradeView || x === null || y === null) return [];
  return [{ left: x - 40, top: y - 4, w: 80, h: 54 }];
}
function fakeSpot(f) {
  // On Renko the mark sits on the brick its candle made.
  const bar = shownRenko
    ? shownRenko.findLast((b) => b.src <= f.time)
    : chartRows[f.i]?.time === f.time
      ? chartRows[f.i]
      : chartRows.find((r) => r.time === f.time);
  if (!bar) return null;
  const x = chart.timeScale().timeToCoordinate(bar.time);
  const y = candles.priceToCoordinate(bar.low);
  const up = candles.priceToCoordinate(bar.high);
  return x === null || y === null || up === null ? null : { x, y, up };
}
// Out loud: a FAKE buy signal on the coin on screen, once per coin. Only a
// signal that just came (not the old ones of a chart being opened), and only
// after its candle closed, because a forming candle can still change its mind.
function sayFake() {
  const p = state.selected;
  const f = fakes.at(-1);
  if (!f || !p?.token || f.i >= chartRows.length - 1) return;
  const step = Math.max(1, chartRows.at(-1).time - chartRows.at(-2).time);
  if (f.time < Date.now() / 1000 - Math.max(10, 3 * step)) return;
  warnOnce(
    `fake:${p.token.address}`,
    `Fake buy signal on ${p.token.symbol}.${holdsNow(p) ? " Your trade is still open." : ""}`,
  );
}
const holdsNow = (p) => paper.tokenBalance(p.token.address) > 0n;
// redraw: also put the arrows on again when the marks changed.
function paintFakes(redraw = true) {
  if (!candles) return;
  fakes = readFakes();
  if (fakes.length) {
    const c = legitFor(state.selected);
    fakes = fake.withCause(fakes, { ok: c.state === "yes", text: c.short });
  }
  if (fakePrim?.series !== candles) {
    const prim = new FakePrimitive();
    candles.attachPrimitive(prim);
    fakePrim = { series: candles, prim };
  }
  sayFake();
  const key = JSON.stringify(fakes);
  const changed = key !== fakeKey;
  fakeKey = key;
  if (redraw && changed) showMarkers(shownMarkers);
  fakePrim.prim.update();
}
// For the tests: the marks, how many are on screen, and every signal checked.
window.pweFakes = () => ({
  marks: fakes,
  drawn: fakeDrawn.length,
  signals: baseMarkers.filter(isBuySignal).map((m) => m.time),
});

let shownMarkers = [];
function showMarkers(list) {
  shownMarkers = list;
  candles.setMarkers(mapMarkers(list));
}

// 🌊 Elliott wave numbers (0, 1, 2, 3) on the candles they belong to. Only
// when the strategy reads this chart's own candles (not the fixed 5m engine
// behind a different timeframe), so the numbers sit on the right bars.
let baseMarkers = [];
// 🌊 Elliott wave numbers on every strategy and timeframe: counted on the
// chart's own candles (the strategy may read 5m while the chart shows 1s).
function drawWaveNumbers(waves, onChart) {
  if (!candles) return;
  if (state.strategy !== "elliott" || !onChart || !waves)
    waves =
      chartRows.length >= 30
        ? strategies.elliottWave({ rows: chartRows }).plan?.waves || null
        : null;
  waves = ewWaves() || waves;
  const wm = waves?.length
    ? waves.map((w) => ({
        time: w.time,
        position: w.low ? "belowBar" : "aboveBar",
        color: "#60a5fa",
        shape: "circle",
        text: `(${w.n})`,
      }))
    : [];
  showMarkers([...baseMarkers, ...wm]);
}

// Keeps the trade on screen: when a BUY / ENTRY BUY / YOU SELL marker sits left
// of the visible candles, zoom out so entry to now fits in one view. Runs once
// per new marker and not while you are dragging the chart yourself.
let inViewKey = "";
function keepTradeInView(markers) {
  if (!chart || !shownTimes.length || Date.now() - lastDragAt < 15_000) return;
  const pool = state.selected?.pool;
  const trade = markers.filter((m) => /BUY|SELL/.test(m.text || ""));
  if (!trade.length) return;
  // From the open position's first buy if there is one, else the latest marker.
  const held = paper
    .holdings()
    .find((h) => h.amount > 0n && h.address === state.selected?.token?.address);
  const opened = held?.openedAt
    ? Math.floor(Date.parse(held.openedAt) / 1000)
    : null;
  const times = trade.map((m) => m.time).sort((a, b) => a - b);
  const start =
    opened !== null
      ? (times.find((t) => t >= opened - 3600) ?? times.at(-1))
      : times.at(-1);
  const key = `${pool}|${start}|${times.length}`;
  if (key === inViewKey) return;
  const vis = chart.timeScale().getVisibleRange();
  if (vis && start >= vis.from && start <= vis.to) {
    inViewKey = key;
    return;
  }
  let idx = shownTimes.findIndex((t) => t >= start);
  if (idx < 0) idx = shownTimes.length - 1;
  inViewKey = key;
  chart.timeScale().setVisibleLogicalRange({
    from: Math.max(-1, idx - 4),
    to: shownCount - 1 + RIGHT_GAP,
  });
}

// The entry of the plan drawn on a move that is on now, when you hold none of
// the coin. Null when its lines are not on the chart.
function planEntry() {
  const p = state.selected;
  if (!p || paper.tokenBalance(p.token.address) > 0n) return null;
  if (otherEntry() || planDropped(p.token.address)) return null;
  return moveNow();
}
// "Entry Buy" where the plan's entry is (Eugenius, 2026-12-29). It says plan:
// nothing was bought there, and no code reads it as a BUY signal.
function planMarkers(rows) {
  const plan = planEntry();
  if (!plan || !rows.length) return [];
  const at = rows.findLast((r) => r.time <= plan.entryTime);
  return [
    {
      time: (at ?? rows[0]).time,
      position: "belowBar",
      color: "#fde047",
      shape: "square",
      text: `${at ? "" : "◀ "}Entry Buy (plan)`,
    },
  ];
}

// Your own practice buys and sells on this coin, on the candle they filled in.
function tradeMarkers(rows) {
  const p = state.selected;
  if (!p || !rows.length || !state.paper) return [];
  const first = rows[0].time;
  const out = [];
  for (const t of paper.history()) {
    if (t.token !== p.token.address) continue;
    const ts = Math.floor(Date.parse(t.time) / 1000);
    const buy = t.side === "buy";
    // The trade on screen was bought before the first candle there is: its
    // buy mark goes on that candle, so the buy always shows.
    const before = buy && !planShown && ts < first && ts >= tradeFrom;
    if (!(ts >= first) && !before) continue;
    let at = before ? first : null;
    for (const r of rows) if (r.time <= ts) at = r.time;
    if (at === null) continue;
    out.push({
      time: at,
      position: buy ? "belowBar" : "aboveBar",
      color: buy ? "#86efac" : "#fca5a5",
      shape: "square",
      text: before ? "◀ ENTRY BUY" : buy ? "ENTRY BUY" : "YOU SELL",
    });
  }
  return out;
}

// Strategy BUY marks (Eugenius, 2026-12-19: "MOWHALE did not have buy and
// signal"): an Auto buy on a strategy step (dart, breakout...) used to leave
// no BUY arrow, only the ENTRY BUY square. Each strategy buy signal is now
// marked on the candle where it fired, kept for this page session.
const stratMarks = new Map(); // pool -> [{ ts, text }]
function stratBuyMarkers(rows) {
  const p = state.selected;
  const list = p && [...(stratMarks.get(p.pool) || []), ...waveMarks(p)];
  if (!list?.length || !rows.length) return [];
  const out = [];
  for (const m of list) {
    let at = null;
    for (const r of rows) if (r.time <= m.ts) at = r.time;
    if (at === null) continue;
    out.push({
      time: at,
      position: m.sell ? "aboveBar" : "belowBar",
      color: m.sell ? "#ef4444" : "#22c55e",
      shape: m.sell ? "arrowDown" : "arrowUp",
      size: 1.6,
      text: m.text,
    });
  }
  return out;
}

// 🌊 Full wave (Eugenius, 2026-12-25): the Elliott strategy's simulated cycle.
// It sells wave 1, buys the pullback and sells wave 3 with its own made-up
// coins, so your practice balance and Auto are not touched. Simulator only.
const WAVE_SHARE = 5; // % of the supply the made-up holder starts with
const waveModeOf = (mode) => !!SPEEDS[mode];
const waveMode = () =>
  state.strategy === "elliott" && waveModeOf(state.elliottMode);
let waveLast = { pool: "", orders: [] };
const waveMarks = (p) =>
  waveMode() && waveLast.pool === p.pool
    ? waveLast.orders.slice(-30).map((o) => ({
        ts: o.ts,
        text: `${state.simWallets ? `${hold.shortWallet(demoWallet(p.token.symbol))} ` : ""}${o.text}`,
        sell: o.side === "sell",
      }))
    : [];
function waveRun(p) {
  const line = p.sim ? sim.priceLine(p.pool) : null;
  if (!line) {
    waveLast = { pool: "", orders: [] };
    return {
      name: strategies.STRATEGIES.elliott.label,
      phase: "scout",
      title: "🌊 Full wave runs on simulated coins only",
      note: "Pick the simulator as the data source, or open the wave demo below. Nothing is bought or sold here.",
      steps: [],
      plan: null,
      buy: false,
      sell: null,
    };
  }
  const r = waveStrategy({
    price: line.price,
    start: line.start,
    speed: state.elliottMode,
    back: state.waveBack,
    step: state.waveStep,
    pool: poolFor(line.price[0], line.liquidity, WAVE_SHARE),
  });
  // Say it once, and only for an order that has just happened.
  const o = r.orders.at(-1);
  const key = o && `${p.pool}:wave:${state.elliottMode}:${o.ts}`;
  if (o && Date.now() / 1000 - o.ts < 15 && !state.announced.has(key)) {
    state.announced.add(key);
    notify(
      `🌊 Simulated ${o.text.toLowerCase()} on ${p.token.symbol}: ${fmtUsd(o.usd)} at ${fmtPrice(o.px)}`,
      "signal",
    );
  }
  waveLast = { pool: p.pool, orders: r.orders };
  if (r.run)
    r.note += ` Made-up holder: ${fmtUsd(r.run.proceeds)} taken in, ${Math.round((r.run.left / poolFor(line.price[0], line.liquidity, WAVE_SHARE).holding) * 100)}% of the coins left.`;
  return r;
}

let lastFlashes = []; // on the candles Auto reads
let chartFlashes = []; // on the chart
const flashesOf = (rows) =>
  state.sig.flash && rows.length >= 5
    ? ct.quantumFlashes(rows, Number(state.sig.brickPct) || 0)
    : [];
function readFlashes() {
  lastFlashes = flashesOf(lastRows);
  const last = lastFlashes[lastFlashes.length - 1];
  if (last && lastRows.slice(-2).some((r) => r.time === last.time)) {
    announceFlash(last);
    if (last.side !== "buy") setTimeout(() => waveFast(), 0);
  }
}
function quantumFlashMarkers(rows) {
  if (isSlowTf(state.tf)) chartFlashes = flashesOf(rows);
  else {
    readFlashes();
    chartFlashes = lastFlashes;
  }
  // Green LONG arrows under the candle, red SHORT arrows over it.
  return chartFlashes.map((f) => ({
    time: f.time,
    position: f.side === "buy" ? "belowBar" : "aboveBar",
    color: f.side === "buy" ? "#22c55e" : "#ef4444",
    shape: f.side === "buy" ? "arrowUp" : "arrowDown",
    size: 1.6,
    text: f.side === "buy" ? "⚡ LONG · BUY" : "⚡ SHORT · SELL",
  }));
}

// The same buy and sell signals as on the chart, for the Quantum view.
function feedQuantumSignals(setups) {
  if (!quantum) return;
  const list = [
    ...lastFlashes.map((f) => ({
      side: f.side,
      label: f.side === "buy" ? "⚡ LONG" : "⚡ SHORT",
      price: f.price,
      time: f.time,
    })),
    ...setups
      .filter((st) => st.signal)
      .map((st) => ({
        side: "buy",
        label: "BUY",
        price: st.signal.price,
        time: st.signal.time,
      })),
  ].sort((a, b) => a.time - b.time);
  quantum.setSignals(list, fmtPrice);
  $("quantum").dataset.signals = String(list.length);
}

let flashTimer;
function announceFlash(f) {
  const p = state.selected;
  if (!p) return;
  const key = `${p.pool}:q:${f.time}:${f.side}`;
  if (state.announced.has(key)) return;
  state.announced.add(key);
  const label = f.side === "buy" ? "⚡ LONG" : "⚡ SHORT";
  quantum?.flash(f.side, label);
  document.body.classList.remove("flash-buy", "flash-sell");
  void document.body.offsetWidth; // restart the animation
  document.body.classList.add(f.side === "buy" ? "flash-buy" : "flash-sell");
  clearTimeout(flashTimer);
  flashTimer = setTimeout(
    () => document.body.classList.remove("flash-buy", "flash-sell"),
    3000,
  );
  const isFake =
    f.side === "buy" && readFakes([f.time]).find((x) => x.time === f.time);
  notify(
    f.side === "buy"
      ? isFake
        ? `🚫 FAKE ⚡ LONG flash on ${p.token.symbol}: ${isFake.why}`
        : `🟢 ⚡ LONG flash on ${p.token.symbol}`
      : `🔴 ⚡ SHORT flash on ${p.token.symbol}: sell signal`,
    f.side !== "buy" ? "sell" : isFake ? "review" : "signal",
  );
  if (f.side !== "buy") flashExit(p, f);
  else consensusFire(p);
}

// 🎯 Consensus fire (Eugenius, 2026-12-19: "no firing"): on live coins the
// strategies sat at Scouting (they want a 50%+ first push), so Auto never
// bought. Now a ⚡ BUY flash on a coin the survey has ready (Pakwone long
// code + Top picks score 2+, or left in the buy zone) is an Auto practice
// buy; practiceBuyNow still applies every gate (PWE coin, slots, chart
// pattern, mood, Fib, candle color, Pakwone, dev, review).
function consensusFire(p) {
  if (!autoLive() || state.scanMode === "agents" || state.original) return;
  if (quietFor("hummingbird")) return;
  const ready = readyQualifiers().some((x) => x.p.pool === p.pool);
  if (!ready) {
    autoWhy.push({
      t: Date.now(),
      why: "⚡ BUY on a coin the survey hasn't ranked ready",
    });
    return;
  }
  practiceBuyNow(tradeSize(), "Auto practice buy on 🎯 consensus ⚡ BUY");
}

// 🎯 The pattern lens's target reached on a coin we hold: sell all of it.
// A bullish pattern's target is above (take the profit); a bearish one's is
// below (the drop the pattern pointed to happened).
let targetBusy = false;
// 🎨 A sell (take-profit or target) needs the candle color to match: the last
// closed candle must be red. Stops, trailing stop and profit lock don't wait.
// Coins not on screen have no candles here, so their TPs go ahead.
// ⚪→🔴 Exit hold (Eugenius, 2026-12-19): on the coin on screen, signal,
// wave, target and trailing-stop closes wait until a candle has turned white
// and then red. The hard stop-loss is not held. Coins off screen have no
// candles here, so they aren't held.
// …and the 🐦 hummingbird has been red (momentum below 0) for at least
// BIRD_RED_MS ("when the humming bird turns red for at least few more
// seconds"), read every second.
const BIRD_RED_MS = 5_000;
let birdRedSince = null;
let birdRedPool = null;
function birdRedTick() {
  const p = state.selected;
  const m = birdMomentum(lastRows)?.m;
  if (!p || !Number.isFinite(m) || m >= 0 || birdRedPool !== p.pool) {
    birdRedSince = p && Number.isFinite(m) && m < 0 ? Date.now() : null;
    birdRedPool = p?.pool ?? null;
    return;
  }
  birdRedSince ??= Date.now();
}
function exitColorOk(token) {
  if (state.whiteRed === false) return true;
  const p = state.selected;
  if (p?.token.address !== token || lastRows.length < 9) return true;
  return (
    whiteThenRed(lastRows) &&
    birdRedSince !== null &&
    Date.now() - birdRedSince >= BIRD_RED_MS
  );
}
function sellColorOk(token) {
  const p = state.selected;
  if (state.sig.shadeRule === false || p?.token.address !== token) return true;
  const sr = shadeRead(lastRows);
  return !sr || sr.dir === "red";
}

async function targetExitTick() {
  const p = state.selected;
  if (targetBusy || !state.paper || !p) return;
  await sellOnRedTick(p);
  if (state.sig.targetExit === false) return;
  const pt = autoPat().list[0];
  if (!pt || !(pt.target > 0)) return;
  if (!(paper.tokenBalance(p.token.address) > 0n)) return;
  const last = lastRows[lastRows.length - 1]?.close;
  const px = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : last;
  if (!(px > 0)) return;
  const bull = pt.bias !== "bear";
  if (bull ? px < pt.target : px > pt.target) return;
  if (!sellColorOk(p.token.address)) return; // target sells only on a red candle
  if (!exitColorOk(p.token.address)) return; // ⚪→🔴 hold
  const book = paper.bookKey();
  const rec =
    state.stops[stopId(book, p.token.address)] ||
    state.rugWatch[rugId(book, p.token.address)];
  if (!rec || rec.agents) return; // 🎯 a snipe has its own exits
  targetBusy = true;
  try {
    const name = pat.PATTERNS[pt.key]?.name || "pattern";
    if (
      (await fireStop(rec, false, px, {
        share: 1n,
        label: `🎯 ${name} target reached: closed 100%`,
      })) === false
    )
      return;
    delete state.stops[stopId(book, p.token.address)];
    saveStops();
    renderChartPnl();
  } finally {
    targetBusy = false;
  }
}

// ⚡ SELL flash + 🎨 red candle: with the shade rule on, a SELL flash closes
// the trade once a candle closes red (2/7+) within 5 candles of the flash.
async function sellOnRedTick(p) {
  if (state.sig.flashExit === false || state.sig.shadeRule === false) return;
  if (!(paper.tokenBalance(p.token.address) > 0n)) return;
  const lf = lastFlashes[lastFlashes.length - 1];
  if (!lf || lf.side === "buy" || lastRows.length < 8) return;
  const closed = lastRows.slice(0, -1);
  const since = closed.filter((r) => r.time >= lf.time).length;
  if (since < 1 || since > 5) return;
  const sr = shadeRead(lastRows);
  if (!sr || sr.dir !== "red" || sr.level < SHADE_SELL_MIN) return;
  if (!exitColorOk(p.token.address)) return; // ⚪→🔴 hold
  const book = paper.bookKey();
  const rec =
    state.stops[stopId(book, p.token.address)] ||
    state.rugWatch[rugId(book, p.token.address)];
  if (!rec || rec.agents) return; // 🎯 a snipe has its own exits
  const last = lastRows[lastRows.length - 1]?.close;
  const px = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : last;
  targetBusy = true;
  try {
    if (
      (await fireStop(rec, false, px, {
        share: 1n,
        label: `⚡ SELL flash + 🎨 red candle ${sr.level + 1}/7: closed 100%`,
      })) === false
    )
      return;
    delete state.stops[stopId(book, p.token.address)];
    saveStops();
    renderChartPnl();
  } finally {
    targetBusy = false;
  }
}

// ⚡ SELL flash on a coin we hold in practice: sell all of it at once
// (with the shade rule on, sellOnRedTick waits for the red candle instead).
// ⚡ SELL closes the practice trade (Eugenius, 2026-12-19: "auto trading
// should be closing when sell is activated"), but while momentum is still
// strong it holds and closes once momentum fades (checked every second in
// waveFast). After the close Auto watches the wave 2 pullback and buys
// again when momentum turns back up (rebuyTick).
const { momentumStrong } = rail;
async function flashExit(p, f) {
  if (state.sig.flashExit === false || !state.paper) return;
  if (!(paper.tokenBalance(p.token.address) > 0n)) return;
  const book = paper.bookKey();
  const rec =
    state.stops[stopId(book, p.token.address)] ||
    state.rugWatch[rugId(book, p.token.address)];
  if (!rec || rec.agents) return; // 🎯 a snipe has its own exits
  if (elliottW1() && rec.entry > 0) {
    if (!rec.armed) {
      rec.armed = Date.now();
      toast(
        `⚡ SELL on ${p.token.symbol}: exit armed · closes when a red candle crosses the 🌊 trail`,
        "info",
      );
      drawStopLine();
    }
    return;
  }
  const mo = birdMomentum(lastRows);
  if (momentumStrong(mo)) {
    if (!rec.sellHold) {
      rec.sellHold = Date.now();
      toast(
        `⚡ SELL on ${p.token.symbol}, but momentum is strong: holding until it fades`,
        "info",
      );
    }
    return;
  }
  const px = Number(p.priceUsd) > 0 ? Number(p.priceUsd) : f.price;
  await closeOnSell(rec, px, "⚡ SELL flash: closed 100%");
}
async function closeOnSell(rec, px, label) {
  if (!exitColorOk(rec.token)) {
    rec.sellHold = rec.sellHold || Date.now(); // ⚪→🔴: wait, checked every second
    return;
  }
  const book = rec.book || paper.bookKey();
  const top = Math.max(Number(rec.peak) || 0, px);
  if ((await fireStop(rec, false, px, { share: 1n, label })) === false) return;
  delete state.stops[stopId(book, rec.token)];
  saveStops();
  drawStopLine();
  renderChartPnl();
  watchRebuy(rec.token, top);
}
// 🌊 Wave 2 re-buy watch: coin token -> { top, low, until }.
const rebuyWatch = new Map();
const rugged = new Set(); // tokens closed on a rug alarm: Auto never returns
function watchRebuy(token, top) {
  const p = state.selected;
  if (state.original) return;
  if (!state.sig.auto || !p || p.token.address !== token || !(top > 0)) return;
  rebuyWatch.set(token, { top, low: top, until: Date.now() + 20 * 60_000 });
  scan.next = Math.max(scan.next, Date.now() + 90_000);
}
let rebuyBusy = false;
async function rebuyTick() {
  const p = state.selected;
  const w = p && rebuyWatch.get(p.token.address);
  if (!w || rebuyBusy) return;
  if (!state.sig.auto || Date.now() > w.until) {
    rebuyWatch.delete(p.token.address);
    return;
  }
  if (frozen()) return;
  if (paper.tokenBalance(p.token.address) > 0n) return;
  const last = lastRows[lastRows.length - 1];
  const px = Number(last?.close);
  if (!(px > 0)) return;
  w.low = Math.min(w.low, px);
  const pulled = 1 - w.low / w.top; // the wave 2 retracement so far
  const mo = birdMomentum(lastRows);
  const closed = lastRows[lastRows.length - 2];
  const green = closed && closed.close > closed.open;
  // Keep Auto on this coin while the watch is on.
  scan.next = Math.max(scan.next, Date.now() + 20_000);
  if (
    pulled >= 0.03 &&
    px > w.low * 1.01 &&
    mo &&
    mo.m >= 0.2 &&
    mo.delta > 0 &&
    green
  ) {
    rebuyBusy = true;
    rebuyWatch.delete(p.token.address);
    try {
      await practiceBuyNow(
        tradeSize(),
        `Auto practice buy on 🌊 wave 2 turned up (pulled back ${(pulled * 100).toFixed(1)}%)`,
      );
    } finally {
      rebuyBusy = false;
    }
  }
}

// 👁 Chart lines (Eugenius, 2026-12-20: "add select on each of whats on the
// chart ... it looks confusing and put an option of turning off the lower
// volume indicator"). Each kind can be shown or hidden; the cleaner default
// keeps your own trade, the Fibonacci/geometry lines (his 0.786 entry),
// the EMAs and volume, and hides the strategy plan, day/week levels and
// Scalpi opening-range lines.
const LINE_KINDS = [
  ["trade", "🟢 Your trade: buy, stop/trail, TPs, target", true],
  ["fib", "📐 Fibonacci & geometry (0.786, ext, AB=CD, POC)", true],
  ["order", "📋 Trade plan before a buy: entry, TP1-3, stop loss", true],
  ["plan", "🗺 Strategy zones: ceiling, floor, 50%", false],
  ["levels", "📊 Day/week high & low (PDH, PDL, PWH, PWL)", false],
  ["scalpi", "⚡ Scalpi opening-range lines", false],
  ["ema", "〰 EMA 34 / 89", true],
  ["ema1020", "〰 EMA 10 / 20", true],
  ["volume", "⚖️ Buy/sell pressure or volume (bottom)", true],
];
const LINE_HIDDEN = { lineVisible: false, axisLabelVisible: false, title: "" };
const chartLines = new Map(); // line → { cat, o }
let lineCats = store.get("pwe.lineCats.v1", null);
if (!lineCats) {
  lineCats = Object.fromEntries(LINE_KINDS.map(([k, , on]) => [k, on]));
  store.set("pwe.lineCats.v1", lineCats);
}
const lineShown = (cat) => lineCats[cat] !== false;
function lineCat(t) {
  if (/^(🟢 YOUR BUY|🎯 TARGET|🌺 TP|🌊 Wave-1 trail|🎯 Trail|🛑 Stop)/.test(t))
    return "trade";
  // 🌊 The EMA wave plan's own lines: the trade he asked to see drawn.
  if (/^(🌊 Wave \d|🎯 Wave 3)/.test(t)) return "trade";
  if (t.startsWith("📋")) return "order";
  if (t.startsWith("📐")) return "fib";
  if (/^(PDH|PDL|PWH|PWL)$/.test(t)) return "levels";
  if (t.startsWith("⚡")) return "scalpi";
  return "plan";
}
function setLineCat(cat, on) {
  lineCats = { ...lineCats, [cat]: on };
  store.set("pwe.lineCats.v1", lineCats);
  if (cat === "volume") {
    volumes?.applyOptions({ visible: on });
    paintLowTag();
    placeLowTag();
  } else if (cat === "ema1020") {
    for (const sr of [scalpiSeries?.e10, scalpiSeries?.e20])
      try {
        sr?.applyOptions({ visible: on });
      } catch {}
  } else if (cat === "ema") {
    for (const sr of [scalpiSeries?.e34, scalpiSeries?.e89])
      try {
        sr?.applyOptions({ visible: on });
      } catch {}
  } else
    for (const [line, v] of chartLines)
      if (v.cat === cat)
        try {
          line.applyOptions(
            on
              ? {
                  ...v.o,
                  lineVisible: true,
                  axisLabelVisible: v.o.axisLabelVisible !== false,
                }
              : LINE_HIDDEN,
          );
        } catch {
          chartLines.delete(line);
        }
  for (const el of document.querySelectorAll(`[data-linecat="${cat}"]`))
    el.checked = on;
}
function lineListHtml() {
  return LINE_KINDS.map(
    ([k, label]) =>
      `<label class="check"><input type="checkbox" data-linecat="${k}"${lineShown(k) ? " checked" : ""}/> ${esc(label)}</label>`,
  ).join("");
}
document.addEventListener("change", (e) => {
  const c = e.target.closest?.("[data-linecat]");
  if (c) setLineCat(c.dataset.linecat, c.checked);
});
function toggleLinesPop(btn) {
  let pop = $("lines-pop");
  if (pop) return pop.remove();
  pop = document.createElement("div");
  pop.id = "lines-pop";
  pop.className = "lines-pop";
  pop.innerHTML = `<b>👁 Show on the chart</b>${lineListHtml()}<small>Also in the 📁 Strategies tab</small>`;
  $("chart-area").append(pop);
  const r = btn.getBoundingClientRect();
  const a = $("chart-area").getBoundingClientRect();
  pop.style.left = `${Math.max(8, Math.min(r.left - a.left, a.width - 300))}px`;
  pop.style.top = `${r.bottom - a.top + 6}px`;
}

// ---------- PWE Hummingbird Hover strategy ----------
let lastSetups = []; // on the candles Auto reads
let chartSetups = []; // on the chart
let lastLaunch = null; // { pool, ev, score }
let lastPlan = null; // { pool, plan }
let stratLines = [];
let renkoLine = null;

// 🧱 Renko trend on the chart's own (1s) candles: the last brick's colour.
function renkoConfirm(rows) {
  const r = (rows || []).filter((x) => x.close > 0);
  if (r.length < 3) return { up: false, why: "no candles yet" };
  const bricks = ct.renko(r, ct.brickSize(r, Number(state.sig.brickPct) || 3));
  if (!bricks.length)
    return { up: false, why: "no brick yet (price hasn't moved a full brick)" };
  const last = bricks[bricks.length - 1];
  let run = 0;
  for (let i = bricks.length - 1; i >= 0 && bricks[i].up === last.up; i--)
    run++;
  return last.up
    ? {
        up: true,
        run,
        why: `trend up (${run} green brick${run === 1 ? "" : "s"})`,
      }
    : {
        up: false,
        run,
        why: `trend down (${run} red brick${run === 1 ? "" : "s"})`,
      };
}

// 💬 Talking hummingbird (Eugenius, 2026-12-20: "let the bird tell me that
// and give bird the memecoin trading skill and what we are strategizing").
// Every 12 s it says one short line: the open trade and his exit rules, or
// why Auto is waiting on the coin on screen (his entry rules in order), with
// a memecoin tip now and then. Practice only; rules, not a forecast.
const BIRD_TIPS = [
  "Memecoins move in seconds, so I read 1-second candles.",
  "A dev who sells early is the loudest red flag on a new coin.",
  "Thin liquidity rugs easily: small pools move the most and fall the fastest.",
  "Most new memecoins fade. That's why every trade here is practice first.",
  "I only buy GR: green coin, red dollar. RG means wait.",
  "PWE CALL at LONG +3 or higher on a GR coin is a buy qualifier. Minus 3 never buys.",
  "Wave 0 is the fresh low. I like buying near it, not after the run.",
  "A dip to the 0.786 Fibonacci that comes back over EMA 34 is my second entry.",
  "Bricks filter the noise: a green Renko brick confirms the trend, 1s candles time the entry.",
  "Rug watch runs every 4 seconds. A rug alarm closes the trade at once.",
  "Buyers outnumbering sellers in a burst is the volume I want to see.",
];
let birdCoachLast = { text: "", at: 0 };
let birdTipAt = 0;
let birdTipI = 0;
function birdCoachLine() {
  const p = state.selected;
  if (!state.sig.auto)
    return "Auto is off. Turn it on and I'll hunt GR coins on 1-second candles.";
  if (!p) return "Scanning for the next coin.";
  const sym = p.token.symbol;
  const h = paper
    .holdings()
    .find((x) => x.address === p.token.address && x.amount > 0n);
  if (h) {
    const px =
      Number(p.priceUsd) > 0 ? Number(p.priceUsd) : lastRows.at(-1)?.close;
    const pct =
      h.costUsd > 0 && px > 0
        ? (((Number(h.amount) / 10 ** h.decimals) * px) / h.costUsd - 1) * 100
        : null;
    const at =
      pct === null ? "" : ` at ${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
    const red = birdRedSince !== null;
    if (state.strategy === "micro")
      return `In ${sym}${at}. Micro rule: I hold over EMA 34 and sell all if a candle closes under EMA 34 and 89.`;
    return red
      ? `In ${sym}${at}. I'm red: if we're past +${BIRD_EXIT_MIN_PCT}% from entry and I stay red 5 seconds, I close it.`
      : `In ${sym}${at}. I'm green, so I hold. I close when I turn red after the wave-1 top, or the trailing stop goes red.`;
  }
  const open = paper.holdings().filter((x) => x.amount > 0n).length;
  if (open >= autoMaxOpen())
    return `${open} practice trades open, that's the limit. I'm watching them.`;
  const code = pakFor(p)?.code || "";
  if (state.pakAlways && !longOk(code))
    return code && !code.includes("–")
      ? `${sym} is ${code}. I only buy GR, so I wait.`
      : `${sym}'s code isn't readable yet. I wait for GR.`;
  if (state.renkoActive) {
    const rk = renkoConfirm(lastRows);
    if (!rk.up)
      return `${sym} is GR, but Renko says ${rk.why}. I wait for a green brick.`;
  }
  if (state.strategy === "micro" && fireNote.micro)
    return `${sym}, Micro: ${fireNote.micro}.`;
  const w = fireNote.wave0 || "";
  const f = fireNote.fib || "";
  if (/^ready/.test(w) || /^ready/.test(f))
    return `${sym}: entry ready, buying now.`;
  if (state.callBuy && /^LONG \+/.test(fireNote.call))
    return `${sym}: PWE CALL ${fireNote.call} on a GR coin. That's a buy qualifier.`;
  return `${sym} is GR${state.renkoActive ? " with the Renko trend up" : ""}. Wave 0: ${w}. Fibonacci: ${f}.`;
}
function birdCoachTick() {
  if (!bird) return;
  if (!state.birdTalk) return;
  const now = Date.now();
  let text = birdCoachLine();
  // A memecoin tip every ~45 s while nothing changes.
  if (text === birdCoachLast.text && now - birdTipAt > 45_000) {
    birdTipAt = now;
    text = BIRD_TIPS[birdTipI++ % BIRD_TIPS.length];
  } else if (text === birdCoachLast.text) return;
  birdCoachLast = { text, at: now };
  bird.say(text, 10_000);
  if (!announceAll()) return; // the bird's lines are read, not heard
  if (state.podcast || !voiceAvailable()) return; // the podcast does the talking
  if (!speechSynthesis.speaking && !speechSynthesis.pending) say(text);
}
window.pweBird = () => birdCoachLine();

function drawRenkoTrend(rows) {
  if (!renkoLine) return;
  const on = state.renkoTrend && state.ctype !== "renko" && rows.length > 2;
  $("renko-trend")?.classList.toggle("active", state.renkoTrend);
  if (!on) return renkoLine.setData([]);
  const size = ct.brickSize(rows, Number(state.sig.brickPct) || 3);
  renkoLine.setData(
    ct.renkoTrend(rows, size).map((q) => ({
      time: q.time,
      value: q.value,
      color: q.up ? "#22e39a" : "#f2545b",
    })),
  );
}
let overlayRange = null; // { min, max } of the drawn strategy overlay

// 🗺 Strategy overlay: the active strategy's whole plan on the chart, in one
// consistent set: ceiling, floor, 50% line, entry, stop, TP1-TP3. While it's
// on, the separate pullback and launch lines step aside so nothing doubles up.
function drawStrategyOverlay(P, S, V = P) {
  if (!state.stratOverlay || !candles) return [];
  for (const l of zoneLines) candles.removePriceLine(l);
  zoneLines = [];
  clearLaunchLines();
  const pl = (price, color, lineWidth, lineStyle, title) =>
    Number.isFinite(price) && price > 0
      ? candles.createPriceLine({
          price,
          color,
          lineWidth,
          lineStyle,
          axisLabelVisible: true,
          title,
        })
      : null;
  const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 1e-6;
  const tag = S.label.split(" ")[0];
  const tp2IsCeiling = near(P.tp2, P.high);
  overlayRange = {
    min: Math.min(P.low, P.stop ?? P.low),
    max: Math.max(viewTop(V) || 0, P.high),
  };
  return [
    tp2IsCeiling ? null : pl(P.high, "#f2545b", 1, 0, "Ceiling / resistance"),
    near(P.entry, (P.high + P.low) / 2)
      ? null
      : pl((P.high + P.low) / 2, "#e6f2f0", 1, 1, "50% support / resistance"),
    ...planLines(V, tag),
    pl(P.low, "#22e39a", 1, 0, "Floor / support"),
  ].filter(Boolean);
}
// 📋 The trade plan's own lines, in the order it was made: entry, targets 1-3,
// and the stop loss only when the plan pays. While a practice trade is open
// its real lines (YOUR BUY, TP, Stop) show instead.
const planTp4 = (P) =>
  state.guardRail && !OWN_STOP.includes(state.strategy)
    ? rail.extendedTarget(P?.entry, [P?.tp1, P?.tp2, P?.tp3])
    : null;
// A far TP4 is left out of the price scale, or the candles would be flat.
const viewTop = (P) => {
  const tp4 = planTp4(P);
  return tp4 && tp4 <= P.entry * 1.5 ? tp4 : P.tp3;
};
function planLines(P, tag) {
  const p = state.selected;
  if (!candles || !p || paper.tokenBalance(p.token.address) > 0n) return [];
  if (otherEntry() || planDropped(p.token.address)) return [];
  const pct = (v) =>
    `${v >= P.entry ? "+" : "−"}${Math.abs((v / P.entry - 1) * 100).toFixed(1)}%`;
  const now = Number(lastRows.at(-1)?.close);
  // The start of a move that has gone on since: say how far the price is.
  const since =
    P.move && now > 0 && Math.abs(now / P.entry - 1) >= 0.01
      ? ` · start, now ${pct(now)}`
      : "";
  const tp = (n, v) => `TP${n} ${pct(v)}${P.hit >= n ? " ✓" : ""}`;
  const tp4 = planTp4(P);
  const line = (price, color, lineWidth, lineStyle, title) =>
    price > 0
      ? candles.createPriceLine({
          price,
          color,
          lineWidth,
          lineStyle,
          axisLabelVisible: true,
          title: `📋 ${tag} ${title}`.replace("  ", " "),
        })
      : null;
  return [
    line(P.entry, "#2dd4bf", 2, 0, `Entry${since}`),
    P.tp1 ? line(P.tp1, "#f9a8d4", 1, 2, tp(1, P.tp1)) : null,
    P.tp2 ? line(P.tp2, "#f472b6", 1, 2, tp(2, P.tp2)) : null,
    P.tp3 ? line(P.tp3, "#ec4899", 1, 2, tp(3, P.tp3)) : null,
    tp4 ? line(tp4, "#a3e635", 1, 3, `${tp(4, tp4)} extended`) : null,
    P.stop ? line(P.stop, "#f2545b", 2, 2, `Stop loss ${pct(P.stop)}`) : null,
  ].filter(Boolean);
}

// Strategies whose trades carry their own stop rule keep it.
const OWN_STOP = ["highcap", "primeswing", "smallport", "greenonly"];

// What one practice trade of the usual size costs in this coin's pool. Auto
// buys less of small coins, so its cost is lower there.
function planCost(p) {
  const mult =
    autoLive() && state.capSize && !state.begin
      ? smallport.sizeByCap(capOf(p)).mult
      : 1;
  const usd = Number(tradeSize()) * mult * (otUsd || 0);
  if (p.sim) return costOf(usd, p.liquidity);
  const depth = fillDepth(p, solUsdKnown());
  const most =
    autoLive() && state.safety.on
      ? (safety.maxBuyUsd(depth, state.safety.impactPct) ?? Infinity)
      : Infinity;
  return costOf(Math.min(usd, most), depth, { real: true });
}

// 🛑 The plan's stop line at Stop % under its entry, where the trade will
// really sell (stopLevels). Strategies with their own stop rules keep theirs.
function atMyStop(plan) {
  if (!plan || !(plan.entry > 0) || OWN_STOP.includes(state.strategy))
    return plan;
  return { ...plan, stop: plan.entry * (1 - state.stopCfg.stopPct / 100) };
}
// Entry and targets come from the strategy; the profit check and the stop
// loss are done after them, in that order (planorder.js).
function orderPlan(plan, rows) {
  return atMyStop(orderPlanAt(plan, rows));
}
function orderPlanAt(plan, rows) {
  // 🟢 No targets to check: it sells on the first red candle.
  if (state.strategy === "greenonly")
    return {
      ...plan,
      stop: state.stopCfg.on
        ? plan.entry * (1 - state.stopCfg.stopPct / 100)
        : null,
    };
  const own = smartFor(plan.entry, rows);
  if (own) return { ...plan, ...own, low: plan.low, high: plan.high };
  const check = finishPlan({
    entry: plan.entry,
    tps: [plan.tp1, plan.tp2, plan.tp3],
    chartStop: plan.stop,
    capPct: state.stopCfg.stopPct,
    noisePct: noiseOf(rows),
    costPct: planCost(state.selected),
    fixed: OWN_STOP.includes(state.strategy),
  });
  return { ...plan, stop: check.stop, check };
}

// 🎯 The plan of the move that is on now, drawn where that move started and
// left there (moveplan.js). For the chart and the plan panel only: a buy still
// gets its targets and stop from the price it is filled at.
let moved = null; // { pool, plan }
function moveNow() {
  const p = state.selected;
  const rows = lastRows;
  if (!p || waveMode() || OWN_STOP.includes(state.strategy)) return null;
  if (rowsKey(rows) === oldRows) return null; // still the last coin's candles
  if (moved?.pool === p.pool && stillOn(moved.plan, rows)) return moved.plan;
  const opts = { capPct: state.stopCfg.stopPct, costPct: planCost(p) };
  // Seconds candles reach back a few minutes only: a move that began before
  // them is found on the one-minute candles, when those are loaded.
  const before =
    secFallback.pool === p.pool && secFallback.rows[0]?.time < rows[0]?.time
      ? movePlan(secFallback.rows, opts)
      : null;
  const plan = stillOn(before, rows) ? before : movePlan(rows, opts);
  moved = plan && { pool: p.pool, plan };
  return plan;
}
window.pweMove = () => moveNow();
// Another tool's own entry line is on the chart (the EMA wave plan): then the
// plan's lines stay away, so there is one entry at a time.
const otherEntry = () => !!ew && ew.p.pool === state.selected?.pool;

// 🎯 Targets 1-3 from the coin's own one-minute swings (smartplan.js), or null
// when it is off, the strategy has its own rules, or the candles can't say.
function smartFor(entry, rows) {
  if (!state.smartPlan || waveMode() || OWN_STOP.includes(state.strategy))
    return null;
  const minutes = smart.toMinutes(rows);
  return (
    minutes &&
    smart.smartPlan({
      entry,
      minutes,
      capPct: state.stopCfg.stopPct,
      costPct: planCost(state.selected),
    })
  );
}

// 🎯 Why Auto should leave this coin alone now, or "". Real coins only: the
// limits come from real coins, and simulated ones move differently.
async function smartBlock(p) {
  if (!state.smartPlan || isSim() || p.pweSim) return "";
  const closed = (rows) =>
    smart.toMinutes(rows)?.filter((r) => (r.time + 60) * 1000 <= Date.now()) ??
    [];
  let minutes = closed(lastRows);
  // Candles built from live trades reach back a few minutes only.
  const span = minutes.length ? minutes.at(-1).time - minutes[0].time : 0;
  if (minutes.length < smart.LIMITS.minRows || span < 3600)
    minutes = closed(await minuteRows(p));
  const c = smart.entryCheck(minutes, smart.limitsFor(state.stopCfg.stopPct));
  return c.ok ? "" : c.why;
}

// The plan for buying now, for a coin whose strategy has no setup yet. Held
// for a minute, so the levels don't chase every tick.
let guide = null; // { pool, at, plan }
const GUIDE_MS = 60_000;
function guideNow() {
  const p = state.selected;
  if (!p || waveMode() || OWN_STOP.includes(state.strategy)) return null;
  const rows = lastRows;
  const px = Number(rows.at(-1)?.close);
  if (!(px > 0) || rowsKey(rows) === oldRows) return null;
  const g = guide?.pool === p.pool ? guide : null;
  const used =
    g?.plan && (px >= g.plan.tp1 || (g.plan.stop && px <= g.plan.stop));
  if (!g || used || Date.now() - g.at > GUIDE_MS)
    guide = {
      pool: p.pool,
      at: Date.now(),
      plan: guideFrom(p, rows, px),
    };
  return guide.plan;
}
function guideFrom(p, rows, px) {
  const own = smartFor(px, rows);
  if (own) return atMyStop({ ...own, guide: true });
  return atMyStop(
    guidePlan(rows, {
      price: px,
      capPct: state.stopCfg.stopPct,
      costPct: planCost(p),
    }),
  );
}
function drawGuide() {
  if (!state.stratOverlay || planDropped(state.selected?.token?.address))
    return;
  const m = moveNow();
  const g = m || guideNow();
  if (!g || (!m && !g.check.ok)) return;
  overlayRange = { min: g.stop ?? g.low, max: m ? viewTop(g) : g.tp1 };
  stratLines.push(...planLines(g, ""));
}

// ---------- 🏁 Points for the plan: KEEP or GET RID OF ----------
// The rules are in planscore.js. Here: what is known about the coin on screen,
// the large notification, and what his choice does.
//   Keep         the notification makes room; it comes back when the points
//                fall to GET RID OF
//   Get rid of   the plan leaves the chart, and Auto neither buys nor returns
//                to that coin until Undo. A practice trade that is already
//                open is left alone: selling it stays his own click.
// The points themselves never change what Auto buys or sells.
const planDrops = new Map(Object.entries(store.get("pwe.planDrops", {})));
const planDropped = (address) => planDrops.has(address);
// Coins Auto must leave alone: a rug alarm, or he got rid of the plan.
const offLimits = (address) => rugged.has(address) || planDropped(address);
const scoreUi = {
  pool: "", // the coin the card is about
  since: 0, // when it came up, against clicks meant for the coin before
  verdict: "", // shown now
  next: { verdict: "", n: 0 }, // a new verdict has to last
  last: null, // the last scorePlan()
  card: null, // the last one that agrees with the verdict shown
  open: false,
  html: "",
};
const scoreKept = new Map(); // pool -> "keep" (his choice) | "x" (closed)
const SCORE_STEADY = 3; // seconds a new verdict lasts before it is shown
const SCORE_CLICK_MS = 700;
let stratRead = { key: "", at: 0, res: null };
function strategyReads(p) {
  const rows = chartRows;
  const key = state.emaWave ? "ema" : activeStrategy();
  if (!key || rows.length < 2 || rowsKey(lastRows) === oldRows) return null;
  const id = `${p.pool}|${state.tf}|${key}|${rows.at(-1).time}`;
  if (stratRead.key === id && Date.now() - stratRead.at < 3000)
    return stratRead.res;
  const res = fake.meetsStrategy(rows, rows.length - 1, key, {
    elliottMode: state.elliottMode,
    sigOpts: sigOpts(),
    brickPct: Number(state.sig.brickPct) || 0,
    primeCfg,
    emaCfg: ewCfg(),
    mc: capOf(p),
    createdAt: p.createdAt,
    trades: tradesSeen(p),
    step: Math.max(1, rows.at(-1).time - rows.at(-2).time),
  });
  stratRead = { key: id, at: Date.now(), res };
  return res;
}
function planPoints() {
  const p = state.selected;
  if (!state.planScore || !p?.token || p.placeholder) return null;
  const d = planData();
  const row = (re) => d?.rows.find((r) => re.test(r.k))?.v ?? null;
  const entry = row(/^Entry/);
  if (!entry || !row(/^TP1/)) return null;
  const gate = rugCache.get(p.token.address)?.res;
  return scorePlan(
    {
      check: d.check,
      px: d.px,
      entry,
      stop: row(/stop/i),
      tp1: row(/^TP1/),
      held: !!d.pos,
      strategy: d.pos ? null : strategyReads(p),
      crowd: crowdFor(p).list,
      // The simulator has no contract to read, so its gate knows nothing.
      rug: gate && !p.sim ? { known: true, fails: gate.fails || [] } : null,
      crash: forecastFor(p)?.rug,
      rugged: rugged.has(p.token.address),
    },
    scoreUi.pool === p.pool ? scoreUi.verdict : "",
  );
}
const SCORE_WORD = { keep: "KEEP", drop: "GET RID OF" };
function planScoreTick() {
  const p = state.selected;
  const U = scoreUi;
  if (U.pool !== (p?.pool || "")) {
    Object.assign(U, {
      pool: p?.pool || "",
      since: Date.now(),
      verdict: "",
      next: { verdict: "", n: 0 },
      open: false,
      card: null,
    });
  }
  const r = (U.last = planPoints());
  if (r?.verdict && r.verdict !== U.verdict) {
    U.next =
      U.next.verdict === r.verdict
        ? { verdict: r.verdict, n: U.next.n + 1 }
        : { verdict: r.verdict, n: 1 };
    if (U.next.n >= SCORE_STEADY) {
      const first = !U.verdict;
      U.verdict = r.verdict;
      // A plan he kept comes back only to say that it went bad.
      const was = scoreKept.get(p.pool);
      if (was === "keep" ? !first && r.verdict === "drop" : !(first && was))
        U.open = true;
    }
  } else U.next = { verdict: "", n: 0 };
  // Never "KEEP" beside the points of a GET RID OF that may not last.
  if (!r || r.verdict === U.verdict) U.card = r;
  sayPlanDrop(p, r);
  renderPlanScore();
}
// Out loud, once per coin: the plan reads GET RID OF on a coin with an open
// practice trade, or one he picked himself. Coins Auto only passes by stay
// silent. It's advice, so the words never sound like a sale.
function sayPlanDrop(p, r) {
  if (r?.verdict !== "drop" || scoreUi.verdict !== "drop") return;
  if (planDropped(p.token.address)) return;
  const held = holdsNow(p);
  if (!held && focusStay(Date.now()).why !== "pick") return;
  warnOnce(
    `drop:${p.token.address}:${held ? "held" : "plan"}`,
    held
      ? `${p.token.symbol} is not worth continuing: the plan says get rid of it. Your trade is still open.`
      : `${p.token.symbol}: the plan says get rid of it.`,
  );
}
function renderPlanScore() {
  const box = $("plan-score");
  const p = state.selected;
  const { card: r, verdict, open } = scoreUi;
  const gone = !!p?.token && planDropped(p.token.address);
  $("chart-area").classList.toggle("plan-gone", gone);
  const view = $("chart-area").className;
  box.hidden =
    !state.planScore ||
    !p?.token ||
    !(gone || (r && verdict)) ||
    /view-(quantum|erp)/.test(view);
  if (box.hidden) return;
  const big = open && !gone && !notesHidden;
  const sym = esc(p.token.symbol);
  const pts = r?.points ?? "–";
  const held = paper.tokenBalance(p.token.address) > 0n;
  const kept = scoreKept.get(p.pool) === "keep";
  box.className = `plan-score draggable-card ${gone ? "gone" : verdict}${big ? " big" : ""}`;
  const html = gone
    ? `<div class="ps-mini"><span>🗑 You got rid of the plan for <b>${sym}</b>. Auto leaves it alone</span><button type="button" data-ps="undo">Undo</button></div>`
    : !big
      ? `<button type="button" class="ps-mini" data-ps="open" title="Show the points of this plan"><b>${pts}</b><span>${SCORE_WORD[verdict]}${kept ? " · you kept it" : ""}</span></button>`
      : `<div class="ps-head"><div class="ps-points"><b>${pts}</b><small>of 100 points</small></div>` +
        `<div class="ps-word"><small>📋 Plan for ${sym}${held ? " · practice trade open" : ""}</small><strong>${SCORE_WORD[verdict]}</strong></div>` +
        `<button type="button" class="ps-x" data-ps="x" aria-label="Close" title="Close (a small button stays to open it again)">×</button></div>` +
        `<p class="ps-why">${kept && verdict === "drop" ? "You kept this plan and its points fell. " : ""}${esc(r.why)}</p>` +
        `<ul class="ps-parts">${r.parts
          .map(
            (q) =>
              `<li class="${q.points === null ? "none" : ""}" title="${esc(q.why)}"><span>${q.icon} ${q.name}</span><i><em style="width:${q.points === null ? 0 : (q.points / q.max) * 100}%"></em></i><b>${q.points === null ? "not read" : `${q.points}/${q.max}`}</b></li>`,
          )
          .join("")}</ul>` +
        `<div class="ps-pick"><button type="button" class="ps-keep" data-ps="keep">✅ Keep</button><button type="button" class="ps-drop" data-ps="drop">🗑 Get rid of</button></div>` +
        `<small class="ps-foot">${held ? "Get rid of doesn't sell your open trade: use SELL NOW for that. " : ""}Points read the plan now. Not a forecast, not advice</small>`;
  if (html !== scoreUi.html) {
    scoreUi.html = html;
    // The buttons keep the keyboard's place when the points change.
    const at = box.contains(document.activeElement)
      ? document.activeElement.dataset.ps
      : "";
    box.innerHTML = html;
    if (at) box.querySelector(`[data-ps="${at}"]`)?.focus();
  }
  // On a cramped chart the large one floats over the page (css), undragged.
  const tight = big && $("chart-area").matches(".cramped");
  if (tight || !dragPos("planscore", box)) box.style.left = box.style.top = "";
}
function savePlanDrops() {
  // Simulated coins are new in every session, so theirs aren't kept.
  store.set(
    "pwe.planDrops",
    Object.fromEntries([...planDrops].filter(([a]) => !planDropsSim.has(a))),
  );
}
const planDropsSim = new Set();
function dropPlan(p) {
  const a = p.token.address;
  if (p.sim) planDropsSim.add(a);
  const all = addDrop(Object.fromEntries(planDrops), a, Date.now());
  planDrops.clear();
  for (const [k, v] of Object.entries(all)) planDrops.set(k, v);
  savePlanDrops();
  scoreKept.delete(p.pool);
  scoreUi.open = false;
  rebuyWatch.delete(a);
  for (const [k, v] of scan.watch)
    if (v.p?.token?.address === a) scan.watch.delete(k);
  const held = paper.tokenBalance(a) > 0n;
  toast(
    held
      ? `🗑 Plan for ${p.token.symbol} removed. Your open practice trade stays, with its stop loss, until it closes or you press SELL NOW`
      : `🗑 Plan for ${p.token.symbol} removed. Auto won't buy it. Undo is on its chart`,
    "soft",
  );
  runStrategy();
  // Auto goes on to the next coin, unless a trade is open here.
  if (!held && state.selected?.pool === p.pool) {
    focusFree();
    if (state.sig.auto) {
      scan.next = Date.now();
      setTimeout(scanTick, 0);
    }
  }
}
function undoDrop(p) {
  planDrops.delete(p.token.address);
  planDropsSim.delete(p.token.address);
  savePlanDrops();
  scoreUi.open = true;
  toast(
    `↩️ ${p.token.symbol} is back: its plan shows again and Auto may buy it`,
    "soft",
  );
  runStrategy();
}
function initPlanScore() {
  const box = $("plan-score");
  makeDraggable(box, "planscore", renderPlanScore);
  box.addEventListener("click", (e) => {
    const act = e.target.closest("[data-ps]")?.dataset.ps;
    const p = state.selected;
    if (!act || !p || scoreUi.pool !== p.pool) return;
    // Auto may have changed the coin under his finger.
    if (Date.now() - scoreUi.since < SCORE_CLICK_MS) return;
    if (act === "keep" || act === "x") {
      scoreKept.set(p.pool, act);
      scoreUi.open = false;
      if (act === "keep")
        toast(`✅ You kept the plan for ${p.token.symbol}`, "soft");
    } else if (act === "open") {
      // Asked for by hand, so 🔕 doesn't keep it away.
      if (notesHidden) setNotesHidden(false);
      scoreUi.open = true;
    } else if (act === "drop") dropPlan(p);
    else if (act === "undo") undoDrop(p);
    renderPlanScore();
  });
  every(1_000, planScoreTick);
  // The last coin's points never stand on the next coin's chart.
  window.addEventListener("pwe:select", planScoreTick);
}
// For tests and support: the points of the plan on screen.
window.pwePlanScore = () => ({
  ...(scoreUi.card || scoreUi.last),
  shown: scoreUi.verdict,
  open: scoreUi.open,
  dropped: [...planDrops.keys()],
});

// For tests and support: the plan on screen and its lines on the chart.
window.pwePlan = () => ({
  ...planData(),
  lines: [...chartLines.values()]
    .filter((v) => /^(📋|🛑|🌺|🟢 YOUR BUY)/.test(v.o.title || ""))
    .map((v) => ({
      title: v.o.title,
      price: v.o.price,
      shown: lineShown(v.cat),
    })),
});
let refreshSigUi = () => {};
let refreshStopUi = () => {};
let bird = null;

function clearStratLines() {
  if (candles) for (const l of stratLines) candles.removePriceLine(l);
  stratLines = [];
  overlayRange = null;
}

function applyStrategyPreset() {
  Object.assign(state.sig, strategy.PRESET.signals);
  state.stopCfg = { ...state.stopCfg, ...strategy.PRESET.stops };
  store.set("pwe.signals", state.sig);
  store.set("pwe.stopcfg", state.stopCfg);
  refreshSigUi();
  refreshStopUi();
}

// ---------- 🌡 JEV × Hermes: meme market mood for the day ----------
let lastMood = null; // { score, f, n, fresh, t }
async function moodPools() {
  const byPool = new Map();
  for (const p of state.feedPools || []) if (p?.pool) byPool.set(p.pool, p);
  // Lists Auto already fetched, plus DEX Screener's boosted list every 5
  // minutes (not GeckoTerminal, so the chart's data queue stays free).
  for (const c of feedCache.values())
    for (const p of c.pools) byPool.set(p.pool, p);
  if (!isSim()) {
    const extra = await cached(`mood:ds:${CHAIN.key}`, 300_000, () =>
      dexscreener.trendingPools(),
    ).catch(() => []);
    for (const p of extra) byPool.set(p.pool, p);
  }
  return [...byPool.values()];
}

// 🏆 Top picks: every coin in the lists ranked (js/toppicks.js), and an
// alert when a new coin holds the top spot. 5m candles come from coins you
// opened plus a few fetched per tick (all in the simulator, 1 a minute live).
state.topAlert = store.get("pwe.top.alert", true);
const topRows = new Map(); // pool -> { rows, t }
let lastTop = null;
const topSeen = { pool: null, ticks: 0, alerted: null, at: 0 };
async function topTick(pools) {
  if (frozen()) return;
  const verdictOf = (p) => researchVerdict(p.token.address)?.verdict || null;
  const rowsOf = (p) => topRows.get(p.pool)?.rows || null;
  lastTop = top.rank(pools, {
    quote: state.pakQuote,
    minLiq: SCAN_MIN_LIQ,
    verdictOf,
    rowsOf,
    factsOf: (p) => researchCache.get(p.token.address)?.res?.facts || null,
    follow: state.pakFollow,
  });
  renderTop();
  lastSky = sky.freefall(pools, { minLiq: SCAN_MIN_LIQ });
  renderSky();
  // Candles for the leaders and the fallers that have none yet (spares the
  // free APIs): fallers first, their candles move fastest.
  const want = [...lastSky.slice(0, 4), ...lastTop.list.slice(0, 8)]
    .filter((x) => Date.now() - (topRows.get(x.p.pool)?.t || 0) > 600_000)
    .slice(0, isSim() ? 8 : 1);
  for (const x of want) {
    let rows = await data()
      .ohlcv(x.p.pool, "5m", x.p.side, 2)
      .catch(() => null);
    // A young coin has few 5m candles: use 1m ones instead.
    if ((rows?.length ?? 0) < 30 && (isSim() || !rows?.length)) {
      const m1 = await data()
        .ohlcv(x.p.pool, "1m", x.p.side, 2)
        .catch(() => null);
      if ((m1?.length ?? 0) > (rows?.length ?? 0)) rows = m1;
    }
    if (rows?.length) topRows.set(x.p.pool, { rows, t: Date.now() });
  }
  if (frozen()) return;
  if (want.length) {
    renderSky();
    renderTop();
  }
  topAlertCheck();
}
function topAlertCheck() {
  const lead = lastTop?.list?.find((x) => !autoLate(x.p));
  if (!lead) return;
  if (topSeen.pool === lead.p.pool) topSeen.ticks += 1;
  else Object.assign(topSeen, { pool: lead.p.pool, ticks: 1 });
  if (!state.topAlert || lead.score < 3 || topSeen.ticks < 2) return;
  if (topSeen.alerted === lead.p.pool) return;
  if (Date.now() - topSeen.at < 5 * 60_000) return;
  topSeen.alerted = lead.p.pool;
  topSeen.at = Date.now();
  notify(
    `🏆 Top pick now ${lead.p.token.symbol} (${lead.category.label}, score ${lead.score}): ${lead.reasons.slice(0, 2).join(" · ")}. Past moves, not a forecast.`,
    "review",
  );
}
// 🪂 Skydive lanes: a diver falling from the recent top through the floors.
let lastSky = [];
function renderSky() {
  const box = $("sky-lanes");
  if (!box) return;
  const list = lastSky.slice(0, 4);
  $("sky-sum").textContent = lastSky.length
    ? `${lastSky.length} coin${lastSky.length > 1 ? "s" : ""} falling now`
    : "";
  if (!list.length) {
    box.innerHTML = `<p class="muted small">No coin in freefall right now: nothing dropping 5%+ in 5 minutes or sold off hard in the last hour.</p>`;
    return;
  }
  const pct = (v) =>
    Number.isFinite(v) ? `${v > 0 ? "+" : ""}${v.toFixed(1)}%` : "–";
  box.innerHTML = list
    .map((x) => {
      const j = sky.jump(topRows.get(x.p.pool)?.rows);
      const sells =
        x.sellShare != null
          ? `sellers ${Math.round(x.sellShare * 100)}%`
          : "sellers –";
      if (!j)
        return `<div class="sky-lane" data-pool="${esc(x.p.pool)}"><b>${esc(x.p.token.symbol)}</b><div class="sky-air"><span class="sky-diver falling" style="top:40%">🤸</span></div><small>5m ${pct(x.m5)} · 1h ${pct(x.h1)} · ${sells}</small><small class="muted">reading candles…</small></div>`;
      const y = (v) => `${(sky.laneY(v, j) * 100).toFixed(1)}%`;
      const floors = j.floors
        .map(
          (f, i) =>
            `<i class="sky-floor" style="top:${y(f)}"><em>${i ? "" : "next "}floor ${fmtPrice(f)}</em></i>`,
        )
        .join("");
      const chute = j.state === "parachute";
      return `<div class="sky-lane ${j.state}" data-pool="${esc(x.p.pool)}" title="Open ${esc(x.p.token.symbol)}"><b>${esc(x.p.token.symbol)} <span class="down">−${j.drop.toFixed(1)}%</span></b><div class="sky-air"><i class="sky-top"><em>top ${fmtPrice(j.top)}</em></i>${floors}<i class="sky-trail" style="height:${y(j.px)}"></i><span class="sky-diver ${j.state}" style="top:${y(j.px)}">${chute ? "🪂" : "🤸"}</span></div><small>${chute ? `🪂 parachute: +${j.bounce.toFixed(1)}% off the low` : j.state === "falling" ? "still falling" : "gliding"}</small><small>${j.nextFloor ? `next floor −${j.toFloor}%` : "no floor below yet"} · ${sells}</small></div>`;
    })
    .join("");
}
function renderTop() {
  const box = $("top-list");
  if (!box) return;
  const t = lastTop;
  if (!t?.list.length) {
    box.innerHTML = `<li class="muted">Reading the coin lists…</li>`;
    return;
  }
  const max = Math.max(1, ...t.list.map((x) => Math.abs(x.score)));
  const li = (x, i) =>
    `<li data-pool="${esc(x.p.pool)}" title="${esc(x.reasons.join("\n"))}"><span class="top-rank">${i + 1}</span><b>${esc(x.p.token.symbol)}</b> <span class="muted">${esc(x.category.label)} ${xCell(x.p)}</span><span class="top-bar"><i style="width:${Math.max(4, (Math.max(0, x.score) / max) * 100)}%"></i></span><span class="top-score">${x.score.toFixed(1)}</span><small class="top-why">${x.reasons.map(esc).join(" · ")}</small></li>`;
  const ups = t.list.filter((x) => x.score > 0 && !autoLate(x.p)).slice(0, 5);
  box.innerHTML = ups.length
    ? ups.map(li).join("")
    : `<li class="muted">No coin scores above zero right now.</li>`;
  const weak = top.weakest(t.list, { shortCode: pakShort() });
  $("top-weak").innerHTML = weak.length
    ? weak
        .map(
          (x, i) =>
            `<li data-pool="${esc(x.p.pool)}"><span class="top-rank down">${i + 1}</span><b>${esc(x.p.token.symbol)}</b> <span class="muted">${esc(x.category.label)}</span><span></span><span class="top-score down">${x.score.toFixed(1)}</span><small class="top-why">${x.why.map(esc).join(" · ")}</small></li>`,
        )
        .join("")
    : `<li class="muted">No coin with sellers in charge in a red category right now.</li>`;
  const pct = (v) =>
    Number.isFinite(v) ? `${v > 0 ? "+" : ""}${v.toFixed(1)}%` : "–";
  $("top-cats").innerHTML = t.cats
    .filter((c) => c.n >= 2)
    .map(
      (c) =>
        `<span class="top-cat ${c.h1 > 0 ? "up" : c.h1 < 0 ? "down" : ""}">${esc(c.label)} ${pct(c.h1)} <small>(${c.n})</small></span>`,
    )
    .join("");
}
function bindTop() {
  const open = (e) => {
    const li = e.target.closest("li[data-pool]");
    const p = lastTop?.list.find((x) => x.p.pool === li?.dataset.pool)?.p;
    if (p) selectPool(p);
  };
  $("top-list")?.addEventListener("click", open);
  $("top-weak")?.addEventListener("click", open);
  $("sky-lanes")?.addEventListener("click", (e) => {
    const el = e.target.closest("[data-pool]");
    const p = lastSky.find((x) => x.p.pool === el?.dataset.pool)?.p;
    if (p) selectPool(p);
  });
  const cb = $("top-alert");
  if (cb) {
    cb.checked = state.topAlert;
    cb.addEventListener("change", () => {
      state.topAlert = cb.checked;
      store.set("pwe.top.alert", cb.checked);
    });
  }
}
async function moodTick() {
  const pools = await moodPools();
  const r = mood.features(pools);
  if (r) {
    const score = mood.moodScore(r.f, state.hermes.w);
    lastMood = { ...r, score, t: Date.now() };
    const day = mood.hubDay();
    if (state.moodDay.day !== day) state.moodDay = { day, pts: [] };
    const pts = state.moodDay.pts;
    if (!pts.length || Date.now() - pts[pts.length - 1].t >= 55_000)
      pts.push({ t: Date.now(), s: score });
    else pts[pts.length - 1] = { t: pts[pts.length - 1].t, s: score };
    if (pts.length > 1500) pts.splice(0, pts.length - 1500);
    store.set("pwe.mood.day", state.moodDay);
  }
  lastPak = pools.length
    ? pak.scan(pools, { quote: state.pakQuote, mode: state.pakMode })
    : null;
  hermesStudy();
  researchStudy();
  renderMood();
  topTick(pools).catch(() => {});
  renderPak();
}

// 🧭 Pakwone Code × JEV: the meme index and each coin's G/R letters.
let lastPak = null;
const pakNoted = new Map();
// Auto filter (practice only): buy only on GR (higher timeframe green, lower
// red), and only where GR has beaten "any candle" on this coin's own past
// candles in at least 8 cases. Agent snipes (brand-new launches) skip it.
const PAK_MIN_CASES = 8;
// The coin's dev wallet (from the rug facts) and what it did in recent trades.
// 📦 Bundle / sniper check of a coin's launch block (cached once known).
const bundleCache = new Map();
async function bundleFor(p) {
  const had = bundleCache.get(p.pool);
  if (had?.known) return had;
  let trades =
    state.selected?.pool === p.pool ? [...state.tradeBuf.values()] : [];
  let devAddr = p.devAddr || pumpDevs.get(p.token.address) || null;
  if (p.sim) {
    trades = [...(await sim.launchTrades(p.pool).catch(() => [])), ...trades];
    devAddr = devAddr || sim.devOf?.(p.token.address) || null;
  } else
    devAddr = devAddr || rugCache.get(p.token.address)?.res?.devAddr || null;
  const r = devw.launchBundle(trades, { devAddr, createdAt: p.createdAt });
  bundleCache.set(p.pool, r);
  return r;
}
window.pweBundle = async () =>
  state.selected ? bundleFor(state.selected) : null;

// 🐾 Early-wallet watch: token -> { symbol, wallets, seen, since, alerted }.
// Alert only: nothing here buys or sells.
const earlyWallets = new Map();
const TRADES_PAGE = 300; // GeckoTerminal: the last 300 trades of the last 24 h
function earlySet(p, launch) {
  earlyWallets.set(p.token.address, {
    symbol: p.token.symbol,
    wallets: launch.wallets,
    seen: new Map(),
    since: Date.now(),
    alerted: 0,
  });
  if (earlyWallets.size > 200)
    earlyWallets.delete(earlyWallets.keys().next().value);
}
// Live coins: who bought in the launch second, from the full trade list. The
// streamed trades start after the launch, so they can't answer this. A pump.fun
// coin on another pool launched earlier, on its bonding curve.
function earlyLearn(p, all) {
  const token = p.token.address;
  const curve = /^pump-?fun$/i.test(p.dex || "");
  if (earlyWallets.has(token) || /pump-?swap/i.test(p.dex || "")) return;
  if (/pump$/.test(token) && !curve) return;
  const age = Date.now() - Date.parse(p.createdAt || "");
  const launch = devw.launchWallets(all, {
    devAddr:
      p.devAddr ||
      pumpDevs.get(token) ||
      rugCache.get(token)?.res?.devAddr ||
      null,
    createdAt: p.createdAt,
    complete: all.length < TRADES_PAGE && age < 23 * 3_600_000,
  });
  if (launch.known) earlySet(p, launch);
}
function earlyFeed(token, trades) {
  const e = earlyWallets.get(token);
  if (!e) return;
  // The dev wallet can become known after the launch was read; it has its own
  // 👨‍💻 watch, so it doesn't count here.
  const dev = pumpDevs.get(token) || rugCache.get(token)?.res?.devAddr;
  if (dev && e.wallets.delete(String(dev).toLowerCase()))
    for (const [k, x] of e.seen)
      if (x.wallet === String(dev).toLowerCase()) e.seen.delete(k);
  devw.noteEarlySells(trades, e.wallets, e.seen);
}
async function earlyTick() {
  const p = state.selected;
  if (p?.sim && !earlyWallets.has(p.token.address)) {
    const launch = devw.launchWallets(
      await sim.launchTrades(p.pool).catch(() => []),
      { devAddr: sim.devOf?.(p.token.address), complete: true },
    );
    if (launch.known) earlySet(p, launch);
  }
  const held = new Map(Object.values(state.rugWatch).map((w) => [w.token, w]));
  for (const [token, e] of earlyWallets) {
    const w = held.get(token);
    const shown = state.selected?.token.address === token;
    if (!shown && !w) continue;
    if (shown) earlyFeed(token, [...state.tradeBuf.values()]);
    else if (w.sim) earlyFeed(token, await sim.trades(w.pool).catch(() => []));
    const st = pumpStats.get(token);
    if (st)
      earlyFeed(
        token,
        st.trades.map((t) => ({
          time: new Date(t.at).toISOString(),
          kind: t.side,
          usd: t.usd,
          wallet: t.who,
          tx: t.tx,
        })),
      );
    const since = w?.since ? Math.min(w.since, e.since) : e.since;
    const s = devw.earlyStatus(e.seen, e.wallets.size, since, e.alerted);
    if (!s.alert) continue;
    e.alerted = s.stage;
    if (!state.earlyWatch) continue;
    const who =
      s.size === 1
        ? "the 1 launch-second wallet has"
        : `${s.sold} of ${s.size} launch-second wallets ${s.sold === 1 ? "has" : "have"}`;
    notify(
      `🐾 EARLY WALLETS ${e.symbol}: ${who} sold${s.usd > 0 ? ` (${fmtUsd(s.usd)})` : ""}.${w ? " You have an open practice trade on it." : ""} Alert only, nothing was sold for you.`,
      "review",
    );
  }
  renderEarly();
}
function renderEarly() {
  const el = $("who-early");
  if (!el || !state.selected) return;
  const e = earlyWallets.get(state.selected.token.address);
  const s = e && devw.earlyStatus(e.seen, e.wallets.size, e.since, e.alerted);
  el.classList.toggle("sold", !!s?.sold);
  el.textContent = !e
    ? "🐾 Launch-second wallets: the launch trades can't be read for this coin."
    : !s.size
      ? "🐾 Launch-second wallets: none besides the dev."
      : `🐾 Launch-second wallets: ${s.size} · ${s.sold ? `${s.sold} sold (${fmtUsd(s.usd)})` : "no sells seen"}`;
}
window.pweEarly = () => {
  const e = earlyWallets.get(state.selected?.token.address);
  return e
    ? devw.earlyStatus(e.seen, e.wallets.size, e.since, e.alerted)
    : null;
};

// ---------- 🎭 Developer + Trader ----------
let solNow = null; // last SOL price read, for the fee tracker
async function solPrice() {
  const v = isSim()
    ? sim.NATIVE.solana.usd
    : isSol()
      ? await dexscreener.nativeUsd()
      : await solUsd();
  if (v > 0) solNow = v;
  return v;
}
// Buys a proven leader's coin with the practice wallet -> { id, entry }, or
// { refused }. Auto may move the chart on right after the fill, so the trade
// is looked up in the book it was opened in, not on screen.
async function copyPracticeBuy(p, why) {
  if (planDropped(p.token.address))
    return { refused: `🗑 you got rid of the plan for ${p.token.symbol}` };
  // A copy opens its coin on the chart, so it waits like every other move.
  if (focusHolds() && p.pool !== state.selected.pool)
    return {
      refused: `🎯 the chart is staying on ${state.selected.token.symbol}`,
    };
  // Auto would otherwise leave the coin before the buy fills.
  scan.next = Math.max(scan.next || 0, Date.now() + 20_000);
  // Not awaited: its candles can sit in GeckoTerminal's queue for half a
  // minute, and the coin itself is selected at once.
  selectPool(p, { auto: true }).catch(() => {});
  const id = stopId(paper.bookKey(), p.token.address);
  if (paper.tokenBalance(p.token.address) > 0n)
    return { refused: "already in the practice wallet" };
  const t0 = Date.now();
  await practiceBuyNow(tradeSize(), why, { early: true });
  const extra = devTrader.copyStop();
  if (!state.stops[id] && stopId(paper.bookKey(), p.token.address) === id)
    addStop(p, extra); // stops are switched off: a copy still gets its own
  const s = state.stops[id];
  if (!s) {
    const open = paper.holdings().filter((h) => h.amount > 0n).length;
    return {
      refused:
        autoWhy.filter((w) => w.t >= t0 && !w.why.startsWith("🎒")).at(-1)
          ?.why ||
        (open >= autoMaxOpen()
          ? `${open} practice trades already open`
          : "the order didn't fill or a check said no"),
    };
  }
  Object.assign(s, extra);
  saveStops();
  drawStopLine();
  return { id, entry: s.entry };
}
function copySellPrompt({ title, text, token }) {
  document.querySelector(".w1-prompt")?.remove();
  const box = document.createElement("div");
  box.className = "w1-prompt";
  box.setAttribute("role", "alertdialog");
  box.innerHTML =
    `<b>${esc(title)}</b><span>${esc(text)}</span>` +
    `<div><button type="button" class="sell-now" data-copysell>💰 SELL</button>` +
    `<button type="button" data-copyhold>Keep holding</button></div>` +
    `<small>Practice · your call · not advice</small>`;
  $("chart-area").append(box);
  box.querySelector("[data-copysell]").addEventListener("click", async () => {
    box.remove();
    await openHeldCoin(token);
    if (state.selected?.token.address === token) sellNow();
    else toast("That coin couldn't be opened, nothing was sold", "error");
  });
  box
    .querySelector("[data-copyhold]")
    .addEventListener("click", () => box.remove());
  setTimeout(() => box.remove(), 60_000);
}
const walletSlot = () => {
  if (Date.now() < holdNextAt) return false;
  holdNextAt = Date.now() + HOLD_WAIT.gap;
  return true;
};
const walletBusy = () => (holdNextAt = Date.now() + HOLD_WAIT.busy);
function initDevTrader() {
  devTrader.init({
    store,
    every,
    esc,
    toast,
    notify,
    isSim,
    isSol,
    isPweCoin,
    simStart: () => sim.info().start,
    pools: () => sim.trendingPools(),
    pairs: async (list) =>
      isSim()
        ? (await Promise.all(list.map((t) => sim.tokenPools(t))))
            .map((l) => l[0])
            .filter(Boolean)
        : dexscreener.bestPairs(list),
    // Wallet reads share Jupiter's small free limit with 👑 Top holders.
    walletSlot,
    walletBusy,
    walletHoldings: hold.fetchSolanaWallet,
    nativeUsd: solPrice,
    solUsdNow: () => solNow,
    safety: rugGate,
    code: (p) => {
      const code = pakFor(p)?.code || "";
      return { code: code.includes("–") ? "" : code, ok: /^G[RG]$/.test(code) };
    },
    autoOn: () => !!state.sig.auto,
    practiceBuy: copyPracticeBuy,
    isHeld: (id) => !!state.stops[id],
    sellPrompt: copySellPrompt,
    topTraders: async () => (await loadFomo())?.traders || [],
    coins: creatorCoins,
    coinPool: (sym) => creatorPools.get(sym)?.p || null,
    tradingWallets: () => [solWallet.address, wallet.address],
    closeOthers: () => {
      setTradesOpen(false);
      setCreatorOpen(false);
      walletTab.hide();
      radarTab.hide();
    },
  });
  for (const id of ["trades-tab", "creator-tab"])
    $(id).addEventListener("click", devTrader.hide);
}
window.pweDevTrader = devTrader.status;

// ---------- 🏅 Wallet tracker ----------
function initWalletTab() {
  walletTab.init({
    store,
    every,
    esc,
    toast,
    isSim,
    isSol,
    isPweCoin,
    pools: async () => [
      ...(await api.trendingPools(1, "24h", api.PRIO.background)),
      ...(await api.trendingPools(1, "6h", api.PRIO.background)),
      ...(await api.trendingPools(2, "24h", api.PRIO.background)),
    ],
    trades: (p, minUsd) =>
      api.trades(p.pool, p.token.address, {
        minUsd,
        prio: api.PRIO.background,
      }),
    fomo: loadFomo,
    // Their names show on 👑 Top holders too; a known trader keeps its name.
    names: (list) => {
      for (const w of list)
        if (!holdNames.has(w.wallet))
          holdNames.set(w.wallet, { name: w.name, record: null });
    },
    follow: devTrader.follow,
    follows: devTrader.follows,
    setAuto: devTrader.setAuto,
    recordOf: devTrader.recordOf,
    closeOthers: () => {
      setTradesOpen(false);
      setCreatorOpen(false);
      devTrader.hide();
      radarTab.hide();
    },
  });
  for (const id of ["trades-tab", "creator-tab"])
    $(id).addEventListener("click", walletTab.hide);
}
window.pweWallets = walletTab.status;

// ---------- 📡 Wallet Radar ----------
function initRadarTab() {
  radarTab.init({
    store,
    every,
    esc,
    toast,
    isSim,
    isSol,
    isPweCoin,
    selected: () => (state.selected?.sim ? null : state.selected),
    trending: async () =>
      pickCoins(
        [
          ...(await api.trendingPools(1, "24h")),
          ...(await api.trendingPools(1, "6h")),
        ],
        isPweCoin,
      ),
    watchlist: () =>
      state.watch
        .filter((w) => isChainAddress(w.token))
        .map((w) => ({ address: w.token, symbol: w.symbol })),
    pairs: dexscreener.bestPairs,
    holders: hold.fetchAllHolders,
    // He pressed Scan and waits for it. One request at a time, in line with the
    // chart's own: at a lower priority Auto's coin changes hold it up for
    // minutes (seen live on 2026-12-23).
    trades: (p, minUsd, keep) =>
      api.trades(p.pool, p.token.address, {
        minUsd,
        keep,
        prio: api.PRIO.chart,
      }),
    walletSlot,
    walletBusy,
    walletHoldings: hold.fetchSolanaWallet,
    nativeUsd: solPrice,
    nameOf: (w) => holdNames.get(w)?.name || "",
    closeOthers: () => {
      setTradesOpen(false);
      setCreatorOpen(false);
      devTrader.hide();
      walletTab.hide();
    },
  });
  for (const id of ["trades-tab", "creator-tab"])
    $(id).addEventListener("click", radarTab.hide);
}
window.pweRadar = radarTab.status;

// ---------- 🔴 Live mode ----------
// Auto trades the practice wallet as always. With live on, each of its Solana
// buys is offered to his own wallet too (liveengine.js), which then follows the
// practice trade out.
let setAutoFromLive = () => {};
function initLive() {
  if (CHART_WIN) return; // 🖥 Live mode belongs to the main window only
  liveDesk.init({
    store,
    esc,
    toast,
    // "real": live-trade notices show even while notifications are hidden.
    notify: (text, sound) => notify(text, sound, undefined, "soft real"),
    isSim,
    setAuto: (on) => setAutoFromLive(on),
    ctx: () => ({
      onChain: isSol(),
      split: !!SPLIT_BOOK,
      mevGuard: !!state.mevGuard,
      rugGate: !!state.rug.on,
      begin: !!state.begin,
    }),
    bookKey: () => paper.bookKey(),
    twin: (t) => {
      const h = paper.holdingsFrom([t.book]).find((e) => e.address === t.token);
      return h ? { amount: h.amount, openedAt: h.openedAt } : null;
    },
    marks: async (open) => {
      const pools = await (isSim() ? sim : dexscreener).getPools(
        open.map((t) => t.pool),
      );
      return Object.fromEntries(
        pools
          .filter((p) => p?.token)
          .map((p) => [
            p.token.address,
            { px: Number(p.priceUsd), liq: p.liquidity ?? undefined },
          ]),
      );
    },
    // Only a real rug: liquidity pulled or a dump inside a minute.
    alarm: (pos) =>
      rug.rugAlarm(pos, Date.now(), {
        ...state.rug,
        retracePct: Infinity,
        pakDropPct: Infinity,
      }),
    solUsd,
    fee: () => state.mevFee,
    slippageBps: () => state.slippageBps,
    buyBps: (p, sol) =>
      mevFor(p, "buy", sol * (solUsdCache.v || 0)).slippageBps,
  });
  onSolChange(() => liveDesk.refresh());
  // 🔬 What practice has shown so far, before any real SOL goes in.
  $("live-btn")?.addEventListener("click", () => {
    const r = proofNow();
    $("live-proof").textContent = `${proof.VERDICT[r.verdict]}.${
      r.verdict === "passed"
        ? ""
        : " Practice hasn't shown that Auto earns money after costs."
    }`;
  });
}
window.pweLive = liveDesk.status;

// ---------- 🌱 Starter set-up ----------
function initStarter() {
  starter.init({
    isSim,
    notify,
    book: () => state.book,
    symbol: () => state.selected?.token.symbol,
    autoOn: () => !!state.sig.auto,
    setAuto: (on) => setAutoFromLive(on),
    openLive: () => $("live-panel").hidden && $("live-btn").click(),
    record: () => {
      const books = journalBooks();
      // Second buys still waiting count as money at risk.
      const pending = Object.values(state.stops)
        .filter((s) => s.addWei && books.includes(s.book))
        .reduce((sum, s) => {
          const h = paper
            .holdingsFrom([s.book])
            .find((e) => e.address === s.token);
          const spent = h ? Number(h.costUsd) || 0 : 0;
          return sum + spent * (s.prime ? 100 / primeOf(s).firstPct - 1 : 1);
        }, 0);
      return {
        closed: paper.closedFrom(books),
        open: paper.holdingsFrom(books).filter((h) => h.amount > 0n),
        pending,
      };
    },
    // The $1,000 book opens at SOL's live price. False: no price yet.
    prepare: async () => {
      if (!((await nativeUsdNow().catch(() => 0)) > 0)) return false;
      const key = paper.bookKey();
      await setBook(state.book, { quiet: true });
      if (store.get(`pwe.bookStart.${key}`, null) === null) return false;
      if (!paper.history().length) {
        // Opened a moment ago at a rough price: open it again.
        localStorage.removeItem(key);
        paper.useBook("");
        syncBook();
        loadPortfolio();
      }
      return true;
    },
  });
  // start.html looks for this lock: two open terminals share one set of
  // settings and would write over each other.
  navigator.locks
    ?.request("pwe.terminal", { mode: "shared" }, () => new Promise(() => {}))
    .catch(() => {});
}
window.pweForex = forexDesk.view;
window.pweBuyLoop = buyLoop.view;

// ---------- 👑 Top holders ----------
// Who holds the most of the coin on screen, what else those wallets hold, and
// their thumbnails on the buy and sell side of the chart. Information only:
// nothing here buys, sells or blocks.
const HOLD_LIST_MS = 5 * 60_000;
const HOLD_WALLET_MS = 10 * 60_000;
// Jupiter's keyless limit is small and shared with the safety check, so
// wallets are read one by one, and only for a coin you stay on: Auto flips
// through coins faster than this. The holder list (the thumbnails) comes from
// another source, so it never waits for Jupiter.
const HOLD_WAIT = { list: 1_500, wallets: 6_000, gap: 4_000, busy: 15_000 };
const HOLD_TIMEOUT = 25_000;
const holdLists = new Map(); // token -> { at, symbol, list } | { at, error }
const holdWallets = new Map(); // chain:wallet -> { at, ...profile } | { at, error }
let holdSince = { token: "", at: 0 };
let holdNextAt = 0; // next wallet read (Jupiter)
let holdListNextAt = 0; // next holder list read
let holdBusy = false; // a wallet is being read
let holdListBusy = ""; // token whose holder list is being read
let holdOpen = false;
let holdPick = ""; // wallet opened from its thumbnail
let holdNames = new Map(); // wallet -> { name, record } of tracked traders
let holdHtml = "";
const holdKey = (w) => `${CHAIN.key}:${w}`;
const holdTrim = (m, n) => {
  while (m.size > n) m.delete(m.keys().next().value);
};
async function holdPairs(addresses) {
  const pairs = await dexscreener.bestPairs(addresses);
  return { pairs, nativeUsd: await dexscreener.nativeUsd().catch(() => null) };
}
// The holder list of this coin: the thumbnails. A slow wallet read (below)
// must not hold it up.
async function holderListFetch(p) {
  const token = p.token.address;
  const chain = CHAIN.key;
  const now = Date.now();
  const had = holdLists.get(token);
  const on = p.sim ? Infinity : now - holdSince.at;
  if (!had || now - had.at > HOLD_LIST_MS) {
    if (on < HOLD_WAIT.list || now < holdListNextAt || holdListBusy === token)
      return;
    holdListBusy = token;
    let next;
    try {
      const list = p.sim
        ? sim.topHolders(token)
        : await hold.fetchHolderList(token, chain);
      next = list
        ? { at: now, symbol: p.token.symbol, sim: !!p.sim, list }
        : { at: now, error: "no holder list for this coin" };
    } catch (e) {
      const busy = e instanceof hold.BusyError;
      if (busy) holdListNextAt = now + HOLD_WAIT.busy;
      next = had?.list
        ? { ...had, at: now }
        : {
            at: now - HOLD_LIST_MS + 60_000, // try again in a minute
            error: busy
              ? "the source is busy"
              : `it could not be read (${e.message})`,
          };
    }
    if (holdListBusy === token) holdListBusy = "";
    holdLists.delete(token);
    holdLists.set(token, next);
    holdTrim(holdLists, 60);
    renderHolders();
  }
}
// Then one of its wallets at a time.
async function holderWalletFetch(p) {
  const token = p.token.address;
  const chain = CHAIN.key;
  const now = Date.now();
  const had = holdLists.get(token);
  const on = p.sim ? Infinity : now - holdSince.at;
  if (!had?.list || on < HOLD_WAIT.wallets || now < holdNextAt) return;
  const h = had.list.holders.slice(0, hold.TOP_N).find((x) => {
    const w = holdWallets.get(holdKey(x.wallet));
    return !w || now - w.at > HOLD_WALLET_MS;
  });
  if (!h) return;
  const id = `${chain}:${h.wallet}`;
  if (p.sim) {
    const w = sim.walletHoldings(h.wallet, token);
    holdWallets.set(id, { at: now, nativeKnown: true, ...hold.profile(w) });
  } else {
    holdNextAt = now + HOLD_WAIT.gap;
    try {
      const pr = await Promise.race([
        hold.fetchProfile(h.wallet, { chain, token, lookup: holdPairs }),
        new Promise((_, no) =>
          setTimeout(() => no(new Error("no answer in time")), HOLD_TIMEOUT),
        ),
      ]);
      // The coin list is read for the chain on screen: drop it if that changed.
      if (CHAIN.key === chain) holdWallets.set(id, { at: now, ...pr });
    } catch (e) {
      const busy = e instanceof hold.BusyError || /rate limit/i.test(e.message);
      if (busy) holdNextAt = Date.now() + HOLD_WAIT.busy;
      else
        holdWallets.set(id, {
          at: now - HOLD_WALLET_MS + 60_000,
          error: e.message,
        });
    }
  }
  holdTrim(holdWallets, 300);
}
function holdersTick() {
  const p = state.selected;
  if (p && p.token.address !== holdSince.token)
    holdSince = { token: p.token.address, at: Date.now() };
  if ((state.holderPics || state.holderTrades) && p) {
    holderListFetch(p);
    if (!holdBusy) {
      holdBusy = true;
      holderWalletFetch(p).finally(() => (holdBusy = false));
    }
  }
  renderHolders();
}
// The holders of the coin on screen with their side, or null.
function holdersNow() {
  const p = state.selected;
  const list = p && holdLists.get(p.token.address)?.list;
  if (!list) return null;
  return hold.sides(list.holders, tradesSeen(p));
}
// Every trade of the coin on screen we have, from the trades feed and from the
// pump.fun stream (the same trade can be in both).
function tradesSeen(p) {
  const stream = pumpStats.get(p.token.address)?.trades || [];
  return [
    ...state.tradeBuf.values(),
    ...stream.map((t) => ({
      time: t.at,
      kind: t.side,
      usd: t.usd,
      wallet: t.who,
      tx: t.tx,
    })),
  ];
}
const holderName = (h) =>
  holdNames.get(h.wallet)?.name || h.label || hold.shortWallet(h.wallet);
// On the chart a simulated holder has no address while 👛 is off.
const chartHolder = (h, other = "") =>
  state.selected?.sim && !state.simWallets
    ? holdNames.get(h.wallet)?.name || h.label || other
    : holderName(h);
const pctText = (v) => `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}%`;
function holderTip(h) {
  const pr = holdWallets.get(holdKey(h.wallet));
  const did =
    h.state === "holding"
      ? "no trade seen, still holding"
      : `${h.state} (${[h.buyUsd > 0 && `bought ${fmtUsd(h.buyUsd)}`, h.sellUsd > 0 && `sold ${fmtUsd(h.sellUsd)}`].filter(Boolean).join(", ") || "recent trade"})`;
  return `#${h.rank} ${chartHolder(h, "holder")} · holds ${pctText(h.pct)} · ${did}${pr?.held ? ` · ${pr.tier.icon} wallet ${fmtUsd(pr.valueUsd)}` : ""}. Click for the profile`;
}
function holderPic(h, extra = "", lead = "") {
  const pr = holdWallets.get(holdKey(h.wallet));
  return `<button type="button" class="hold-pic ${h.side} ${h.state}" data-holder="${esc(h.wallet)}" title="${esc(lead + holderTip(h))}" aria-label="${esc(lead + holderTip(h))}"${extra}><img src="${hold.thumb(h.wallet)}" alt="" />${h.rank === 1 ? "<i>👑</i>" : pr?.held ? `<i>${pr.tier.icon}</i>` : ""}</button>`;
}
function renderHolders() {
  const p = state.selected;
  const strip = $("holders-strip");
  const pop = $("holders-pop");
  const marks = $("holder-marks");
  const on = (state.holderPics || state.holderTrades) && !!p;
  const rows = on ? holdersNow() : null;
  strip.hidden = !on || !state.holderPics;
  pop.hidden = !on || !holdOpen;
  if (!on) {
    setMarks(marks, "");
    return;
  }
  const got = holdLists.get(p.token.address);
  let html;
  if (rows?.length) {
    const side = (k, label) => {
      const l = rows.filter((h) => h.side === k);
      return `<div class="hold-side ${k}"><b>${label}</b>${l.map((h) => holderPic(h)).join("") || "<span>none</span>"}</div>`;
    };
    html =
      `<button type="button" class="hold-lead" data-holdopen title="Open the holder profiles">👑 ${esc(chartHolder(rows[0], "Top holder"))} holds the most: ${pctText(rows[0].pct)}${got.sim ? " · simulated" : ""}</button>` +
      side("sell", "SELL side") +
      side("buy", "BUY side") +
      `<button type="button" class="hold-sw ${state.holderTrades ? "on" : ""}" data-holdertrades aria-pressed="${state.holderTrades}" title="🏷 Show or hide the holders' buys and sells on the candles">🏷 Trades ${state.holderTrades ? "ON" : "OFF"}</button>`;
  } else
    html = `<span class="hold-lead">👑 ${got?.error ? `Holders: ${esc(got.error)}` : rows ? "No wallets in the top holders, only pools" : "Reading the top holders…"}</span>`;
  // Repaint only on a change, so a hover title or a click isn't cut off.
  if (html !== holdHtml) strip.innerHTML = holdHtml = html;
  paintHolderMarks(rows);
  if (holdOpen) renderHoldersPop(rows, got);
}
function setMarks(el, html) {
  if (el.dataset.html === html) return;
  el.dataset.html = html;
  el.innerHTML = html;
}
// Thumbnails on the candles where those wallets traded: buys under the
// candle, sells over it, with the wallet and the amount where there is room.
function paintHolderMarks(rows = holdersNow()) {
  const el = $("holder-marks");
  const chartEl = $("chart");
  const bars = shownRenko || chartRows;
  if (
    !state.holderTrades ||
    state.tradeTags || // the tags below show them
    !rows ||
    !candles ||
    !bars.length ||
    chartEl.offsetParent === null
  ) {
    setMarks(el, "");
    return;
  }
  const a = $("chart-area").getBoundingClientRect();
  const c = chartEl.getBoundingClientRect();
  const w = chart.timeScale().width();
  const height = c.height - chart.timeScale().height();
  const at = (b) => b.src ?? b.time;
  const byBar = new Map(); // one thumbnail per wallet, side and candle
  for (const h of rows)
    for (const t of h.trades) {
      const sec = t.at / 1000;
      if (sec < at(bars[0])) continue;
      let bar = null;
      for (const b of bars)
        if (at(b) <= sec) bar = b;
        else break;
      const id = `${h.wallet}:${t.kind}:${bar.time}`;
      byBar.set(id, { h, t, bar, usd: (byBar.get(id)?.usd || 0) + t.usd });
    }
  const stack = new Map();
  const spots = []; // placed thumbnails
  for (const { h, t, bar, usd } of [...byBar.values()]
    .sort((x, y) => y.t.at - x.t.at)
    .slice(0, 16)) {
    const buy = t.kind === "buy";
    const x = chart.timeScale().timeToCoordinate(bar.time);
    const y = candles.priceToCoordinate(buy ? bar.low : bar.high);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > w) continue;
    const slot = `${buy}:${Math.round(x / 18)}`;
    const n = stack.get(slot) || 0;
    stack.set(slot, n + 1);
    const top = buy ? y + 8 + n * 20 : y - 28 - n * 20;
    if (top < 0 || top > height - 20) continue;
    const text =
      `${chartHolder(h)} ${buy ? "BUY" : "SELL"}${usd > 0 ? ` ${fmtUsd(usd)}` : ""}`.trim();
    spots.push({ h, buy, text, left: x - 10, top });
  }
  const labels = hold.placeLabels(spots, w);
  const px = (v) => `${v.toFixed(0)}px`;
  const html = spots
    .map(({ h, buy, text, left, top }, i) => {
      const at = (dx) =>
        `left:${px(c.left - a.left + left + dx)};top:${px(c.top - a.top + top)}`;
      const l = labels[i];
      return (
        holderPic(
          { ...h, side: buy ? "buy" : "sell" },
          ` style="${at(0)}"`,
          `${text} · `,
        ) +
        (l
          ? `<span class="hold-tag ${buy ? "buy" : "sell"}" style="${at(l.dx)};width:${px(l.width)}">${esc(text)}</span>`
          : "")
      );
    })
    .join("");
  setMarks(el, html);
}
// ---------- 👥 Trade tags ----------
// Every buyer and seller on the candles, not only the top holders.
let tagLayer = null;
let tagFrame = 0;
// What both charts need to tag the coin on screen; trades is null when off.
function tagData() {
  const p = state.selected;
  if (!state.tradeTags || !p) return { trades: null };
  const byWallet = new Map(
    (state.holderTrades ? holdersNow() || [] : []).map((h) => [
      h.wallet.toLowerCase(),
      h,
    ]),
  );
  const coin = coinPic(p.token);
  return {
    trades: tradesSeen(p),
    nameOf: (w) => holdNames.get(w)?.name,
    wallets: !p.sim || state.simWallets,
    // Every tag carries the coin's picture. A top holder's also has the
    // wallet's thumbnail and opens its profile.
    tagOf: (t) =>
      byWallet.has((t.wallet || "").toLowerCase())
        ? { ...t, coin, thumb: hold.thumb(t.wallet) }
        : { ...t, coin },
    tagLink: (t) =>
      p.sim
        ? ""
        : t.tx
          ? `${CHAIN.explorer}/tx/${encodeURIComponent(t.tx)}`
          : t.wallet
            ? `${CHAIN.explorer}/${CHAIN.key === "solana" ? "account" : "address"}/${encodeURIComponent(t.wallet)}`
            : "",
  };
}
function paintTradeTags() {
  if (tagLayer && !tagFrame) tagFrame = requestAnimationFrame(drawTradeTags);
}
function drawTradeTags() {
  tagFrame = 0;
  const chartEl = $("chart");
  const bars = shownRenko || chartRows;
  const d = tagData();
  if (!d.trades || !candles || !bars.length || chartEl.offsetParent === null)
    return tagLayer.clear();
  const a = $("chart-area").getBoundingClientRect();
  const c = chartEl.getBoundingClientRect();
  // The layer covers the candles only, not the price and time scales.
  const width = chart.timeScale().width();
  const height = c.height - chart.timeScale().height();
  Object.assign(tagLayer.el.style, {
    inset: "auto",
    left: `${c.left - a.left}px`,
    top: `${c.top - a.top}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  tagLayer.set(chartTrades(d.trades, bars, d).map(d.tagOf), d.tagLink);
  // Stay off the FAKE marks and the cards that float over the chart.
  const keep = [...fakeDrawn];
  for (const el of $("chart-area").children) {
    if (el === chartEl || el === tagLayer.el || el.offsetParent === null)
      continue;
    const r = el.getBoundingClientRect();
    if (!r.width || r.width * r.height > c.width * c.height * 0.4) continue;
    keep.push({
      left: r.left - c.left,
      top: r.top - c.top,
      width: r.width,
      height: r.height,
    });
  }
  const at = (t) => {
    const b = bars[t.bar];
    const x = chart.timeScale().timeToCoordinate(b.time);
    const y = candles.priceToCoordinate(t.buy ? b.low : b.high);
    return Number.isFinite(x) && Number.isFinite(y) && x !== null && y !== null
      ? { x, y }
      : null;
  };
  tagLayer.place(at, { width, height, keep });
}
function tradeTagsChanged() {
  document
    .querySelector("#chart3d [data-c3='tags']")
    .setAttribute("aria-pressed", String(state.tradeTags));
  paintTradeTags();
  paintHolderMarks();
  render3d();
}
const hideSimWallets = () =>
  $("trades").classList.toggle(
    "no-wallets",
    !!state.selected?.sim && !state.simWallets,
  );
function simWalletsChanged() {
  hideSimWallets();
  paintTradeTags();
  renderHolders();
  render3d();
  if (waveMode()) runSignals(chartRows);
  sellDemo?.refresh();
}
function initTradeTags() {
  store.set("pwe.holderTrades", state.holderTrades);
  store.set("pwe.tagsOff.v1", true);
  tagLayer = new TagLayer($("trade-tags"));
  for (const el of document.querySelectorAll(".trade-tags"))
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-holder]");
      if (!b) return;
      e.preventDefault();
      openHolders(b.dataset.holder);
    });
  document
    .querySelector("#chart3d [data-c3='tags']")
    .addEventListener("click", () =>
      document.querySelector("#tf-float [data-tradetags]").click(),
    );
  tradeTagsChanged();
  every(1_000, paintTradeTags);
}
function holderCard(h, token) {
  const pr = holdWallets.get(holdKey(h.wallet));
  const who = holdNames.get(h.wallet);
  const link = state.selected.sim
    ? `<b>${esc(holderName(h))}</b>`
    : `<a href="${CHAIN.explorer}/${CHAIN.key === "solana" ? "account" : "address"}/${encodeURIComponent(h.wallet)}" target="_blank" rel="noopener">${esc(holderName(h))}</a>`;
  const px = Number(state.selected.priceUsd);
  const native = isSim()
    ? CHAINS[simChain()]?.nativeSymbol || "native coin"
    : CHAIN.nativeSymbol;
  const tags = [
    h.creator && "👨‍💻 creator",
    h.insider && "⚠️ insider (RugCheck)",
    who && "⭐ tracked trader",
  ].filter(Boolean);
  let body;
  if (h.rank > hold.TOP_N)
    body = `<p class="muted">Profiles are read for the top ${hold.TOP_N} wallets only.</p>`;
  else if (!pr)
    body = `<p class="muted">${holdNextAt - Date.now() > HOLD_WAIT.gap ? "The wallet source is busy, trying again shortly…" : "Reading this wallet…"}</p>`;
  else if (pr.error)
    body = `<p class="muted">This wallet's holdings can't be read right now (${esc(pr.error)}).</p>`;
  else
    body =
      `<dl><dt>Wallet value</dt><dd>${pr.tier.icon} <b>${fmtUsd(pr.valueUsd)}</b> ${pr.tier.name} · ${pr.nativeKnown ? `${fmtUsd(pr.cashUsd)} of it in ${esc(native)} and dollars` : `${esc(native)} not counted, its price is missing`}</dd>` +
      `<dt>Narrative</dt><dd>${esc(hold.narrativeLine(pr, token))}</dd>` +
      `<dt>Usual size</dt><dd>${pr.medianMc ? `middle market cap of its coins ${fmtUsd(pr.medianMc)}` : "market caps not known"}</dd></dl>` +
      `<ul>${pr.held
        .slice(0, 5)
        .map(
          (c) =>
            `<li>${/^https:/.test(c.image) ? `<img src="${esc(c.image)}" alt="" loading="lazy" />` : "<i></i>"}<b>${esc(c.symbol)}</b><span>${fmtUsd(c.usd)}</span><span>MC ${c.marketCap ? fmtUsd(c.marketCap) : "–"}</span><em>${esc(c.catLabel)}</em></li>`,
        )
        .join("")}</ul>` +
      `<p class="muted">${pr.held.length} of ${pr.coinCount} coin${pr.coinCount === 1 ? "" : "s"} priced${pr.asked < pr.coinCount ? ` (looked up ${pr.asked})` : ""}.${pr.held.length < pr.coinCount ? ` The rest have no live pool or under ${fmtUsd(hold.MIN_LIQ_USD)} liquidity.` : ""}</p>`;
  return (
    `<li class="hold-card ${h.side}${h.wallet === holdPick ? " picked" : ""}" data-card="${esc(h.wallet)}">` +
    `<div class="hold-top"><img src="${hold.thumb(h.wallet)}" alt="" /><div>#${h.rank} ${link}${tags.length ? ` <small>${esc(tags.join(" · "))}</small>` : ""}<br /><b>${pctText(h.pct)}</b>${px > 0 && h.amount > 0 ? ` · ${fmtUsd(h.amount * px)}` : ""} of ${esc(state.selected.token.symbol)}</div>` +
    `<span class="hold-state ${h.side}">${h.state === "sold" ? `SOLD ${fmtUsd(h.sellUsd)}` : h.state === "bought" ? `BOUGHT ${fmtUsd(h.buyUsd)}` : "HOLDING"}</span></div>` +
    (who?.record ? `<p class="muted">${esc(who.record)}</p>` : "") +
    body +
    "</li>"
  );
}
// Coins opened so far, by what their top holders own besides that coin.
function holdRanking() {
  const out = [];
  for (const [token, g] of holdLists) {
    if (!g.list || g.sim !== !!state.selected?.sim) continue;
    const profiles = new Map();
    for (const h of g.list.holders) {
      const w = holdWallets.get(holdKey(h.wallet));
      if (w?.held) profiles.set(h.wallet, w);
    }
    const c = hold.crowd(g.list, profiles, token);
    if (c.loaded) out.push({ token, symbol: g.symbol, ...c });
  }
  return out.sort((a, b) => b.outsideUsd - a.outsideUsd);
}
function renderHoldersPop(rows, got) {
  const token = state.selected.token.address;
  $("holders-title").textContent =
    `👑 Top holders · ${state.selected.token.symbol}${got?.sim ? " · simulated" : ""}`;
  const rank = holdRanking();
  const c = rank.find((r) => r.token === token);
  const left = got?.list?.left;
  const sum = !rows
    ? got?.error
      ? `The holders can't be shown: ${got.error}.`
      : "Reading the top holders…"
    : [
        c
          ? `${c.loaded} of the top ${c.of} wallets read: ${fmtUsd(c.valueUsd)} together, ${fmtUsd(c.outsideUsd)} of it outside this coin. ${c.big} of ${c.loaded} hold $10K or more.${c.theme ? ` Favorite theme: ${c.theme}.` : ""}`
          : "Reading the wallets, one every few seconds…",
        `The ${rows.length} wallets listed hold ${pctText(rows.reduce((s, h) => s + h.pct, 0))} of the coin.`,
        left?.n
          ? `Left out: ${left.n} pool, locker or program account${left.n === 1 ? "" : "s"} (${pctText(left.pct)}).`
          : "",
      ].join(" ");
  $("holders-sum").textContent = sum;
  const show = (rows || []).filter(
    (h) => h.rank <= hold.TOP_N || h.wallet === holdPick,
  );
  const html = show.map((h) => holderCard(h, token)).join("");
  const list = $("holders-list");
  if (list.dataset.html !== html) {
    list.dataset.html = html;
    list.innerHTML = html;
  }
  $("holders-rank").innerHTML =
    rank.length > 1
      ? `<h4>💎 Coins you opened, by what their top holders own elsewhere</h4><ol>${rank
          .slice(0, 8)
          .map(
            (r) =>
              `<li${r.token === token ? ' class="sel"' : ""}><b>${esc(r.symbol)}</b><span>${fmtUsd(r.outsideUsd)}</span><span>${r.loaded}/${r.of} wallets</span><em>${esc(r.theme || "no clear theme")}</em></li>`,
          )
          .join("")}</ol>`
      : "";
}
function openHolders(wallet = "") {
  holdOpen = true;
  holdPick = wallet;
  renderHolders();
  if (wallet)
    document
      .querySelector(`#holders-list [data-card="${CSS.escape(wallet)}"]`)
      ?.scrollIntoView({ block: "nearest" });
}
function initHolders() {
  const names = (list) => {
    for (const x of list)
      for (const w of x.wallets)
        holdNames.set(w, { name: x.name, record: x.record || null });
  };
  loadFomo()
    .then((f) => names(fomoPros(f)))
    .catch(() => {})
    .finally(() => names(allPros()));
  for (const id of ["holders-strip", "holder-marks"])
    $(id).addEventListener("click", (e) => {
      const b = e.target.closest("[data-holder]");
      if (b) openHolders(b.dataset.holder);
      else if (e.target.closest("[data-holdertrades]"))
        document.querySelector("#tf-float [data-holdertrades]").click();
      else if (e.target.closest("[data-holdopen]")) openHolders();
    });
  const setOn = (on) => {
    state.holderPics = on;
    store.set("pwe.holderPics", on);
    for (const b of document.querySelectorAll("#tf-float [data-holderpics]")) {
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    }
  };
  $("holders-open").addEventListener("click", () => {
    setOn(true);
    openHolders();
  });
  $("holders-off").addEventListener("click", () => {
    setOn(false);
    holdOpen = false;
    renderHolders();
  });
  $("holders-x").addEventListener("click", () => {
    holdOpen = false;
    renderHolders();
  });
  every(1_000, holdersTick);
}
window.pweHolders = () => ({ rows: holdersNow(), ranking: holdRanking() });

async function devFor(p) {
  let addr = p.devAddr || pumpDevs.get(p.token.address) || null;
  if (!addr && p.sim) addr = sim.devOf?.(p.token.address) || null;
  if (!addr && !p.sim) {
    const g = await rugGate(p).catch(() => null);
    addr = g?.devAddr || null;
  }
  const trades = [...state.tradeBuf.values()];
  return { addr, ...devw.devActivity(trades, addr) };
}

const pakLong = () => (state.pakFollow === "ggrr" ? "GG" : "GR");
// 🟢 GG too (decision card, 2026-12-20): the runners he saw (PILLAMA,
// ZEPUP, PIPUP, TITACO +195%) read GG because the dollar side was green as
// well, so GR-only skipped them. With this on, a green coin side (GR or GG)
// counts as long; RG/RR still never buy.
const longOk = (code) =>
  code === pakLong() || (state.ggOk && pakLong() === "GR" && code === "GG");
const pakShort = () => (state.pakFollow === "ggrr" ? "RR" : "RG");
function pakGate(p) {
  const r = pakFor(p);
  // Agent snipes too (Eugenius: GR and RG only, never GG or RR): they need
  // GR; the candle-replay proof is skipped for them (too few candles).
  // A brand-new pool often has no 5m reading yet ("–"): before 2026-12-19
  // those snipes went ahead, and blocking them stopped Auto firing. Only a
  // clear non-long code (GG, RR, RG in GR mode) blocks a snipe now.
  if (state.scanMode === "agents" && state.classicFire) return { pass: true };
  if (state.scanMode === "agents")
    return !r?.code || r.code.includes("–") || r.code === pakLong()
      ? { pass: true }
      : {
          pass: false,
          code: r?.code || "–",
          why: `code ${r?.code || "none yet"}: only ${pakLong()} follows the trend for a long (🧭 ${pakLong()}/${pakShort()} mode)`,
        };
  if (!r) return { pass: false, why: "no Pakwone reading yet" };
  if (r.code === "GG" && longOk("GG")) return { pass: true };
  if (r.code !== pakLong())
    return {
      pass: false,
      code: r.code,
      why: `code ${r.code}: only ${pakLong()} follows the trend for a long (🧭 ${pakLong()}/${pakShort()} mode)`,
    };
  // The candle replay proves the timeframe GR code only.
  if (state.pakMode !== "tf" || pakLong() !== "GR") return { pass: true };
  const rp = pak.replay(lastRows);
  if (rp.GR.n < PAK_MIN_CASES)
    return {
      pass: false,
      code: pakLong(),
      why: `only ${rp.GR.n} past GR cases on this chart (needs ${PAK_MIN_CASES})`,
    };
  if (!(rp.GR.rate > rp.all.rate))
    return {
      pass: false,
      code: pakLong(),
      why: `past GR ${rp.GR.rate.toFixed(0)}% did not beat any candle ${rp.all.rate.toFixed(0)}%`,
    };
  return { pass: true };
}
const pakLetters = (L) =>
  pak.TFS.map(
    (k) =>
      `<span class="pk ${L[k] === "G" ? "g" : L[k] === "R" ? "r" : ""}" title="${pak.TF_LABEL[k]}">${L[k]}</span>`,
  ).join("");
// 5-minute move of the coin on screen from its own live candles. The coin
// list's m5 can lag a fresh launch by a minute or more (RATTLE read RG while
// running +245%, 2026-12-21), so the coin on screen uses its chart.
function liveM5(p) {
  if (!p || state.selected?.pool !== p.pool) return null;
  const rows = lastRows.filter((r) => r.close > 0 && Number.isFinite(r.time));
  if (rows.length < 3) return null;
  const last = rows[rows.length - 1];
  if (Date.now() / 1000 - last.time > 300) return null; // stale chart
  const from = last.time - 300;
  const ref = rows.find((r) => r.time >= from) || rows[0];
  const base = ref.time <= from + 60 ? ref.close : ref.open || ref.close;
  return base > 0 ? (last.close / base - 1) * 100 : null;
}
function pakFor(p) {
  if (!p || !lastPak) return null;
  const m5 = liveM5(p);
  if (m5 !== null && p.change) {
    const q = { ...p, change: { ...p.change, m5 } };
    const L = pak.letters(q, lastPak.index, state.pakQuote);
    return {
      p,
      letters: L,
      trend: pak.trend(L),
      code: pak.code(q, lastPak.index, state.pakMode, state.pakQuote),
      live: true,
    };
  }
  const row = lastPak.rows.find((r) => r.p.pool === p.pool);
  if (row) return row;
  if (!p.change) return null;
  const L = pak.letters(p, lastPak.index, state.pakQuote);
  return {
    p,
    letters: L,
    trend: pak.trend(L),
    code: pak.code(p, lastPak.index, state.pakMode, state.pakQuote),
  };
}
function pakBadge() {
  const r = pakFor(state.selected);
  if (!r) return "";
  const txt = pak.CODE_TEXT[state.pakMode]?.[r.code] || "";
  // Replay on this chart's candles: 12-candle move = higher, last candle =
  // lower; what happened 6 candles later, against all candles and a coin flip.
  const rp = state.pakMode === "tf" ? pak.replay(lastRows) : null;
  const rate = (b) =>
    b.n ? `${b.up}/${b.n} rose (${b.rate.toFixed(0)}%)` : "no cases yet";
  const past =
    rp && rp.all.n >= 20
      ? `<small class="cs-pak muted">Past on this chart, ${rp.ahead} candles later: GR ${rate(rp.GR)} · RG ${rate(rp.RG)} · any candle ${rp.all.rate.toFixed(0)}% · coin flip 50%</small>`
      : "";
  return `<small class="cs-pak">🧭 ${pakLetters(r.letters)} ${r.trend.arrow} · <b>${esc(r.code)}</b>${txt ? ` ${esc(txt)}` : ""}</small>${past}`;
}
function renderPak() {
  const box = $("pak");
  if (!box) return;
  const s = lastPak;
  $("pak-quote").value = state.pakQuote;
  if (!s || !s.rows.length) {
    $("pak-index").textContent = "Reading the coin lists…";
    $("pak-list").innerHTML = "";
    return;
  }
  const ix = s.index.tf;
  const pct = (v) =>
    Number.isFinite(v) ? `${v > 0 ? "+" : ""}${v.toFixed(1)}%` : "–";
  $("pak-index").innerHTML =
    `Meme index ${s.indexTrend.arrow} ${pakLetters(s.indexLetters)} · ` +
    pak.TFS.map((k) => `${pak.TF_LABEL[k]} ${pct(ix[k].change)}`).join(" · ") +
    ` · codes: ${Object.entries(s.counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([c, n]) => `${esc(c)} ${n}`)
      .join(", ")}`;
  const top = s.rows.slice(0, 4);
  const low = s.rows.slice(-3).reverse();
  const li = (r) =>
    `<li data-pak-pool="${esc(r.p.pool)}"><span>${esc(r.p.token?.symbol || "?")}</span> ${pakLetters(r.letters)} <b>${r.trend.arrow}</b> <small>${esc(r.code)}</small></li>`;
  $("pak-list").innerHTML =
    `<li class="pak-sub">Strongest</li>${top.map(li).join("")}` +
    (s.rows.length > 4
      ? `<li class="pak-sub">Weakest</li>${low.map(li).join("")}`
      : "");
  $("pak-note").textContent =
    `${s.index.n} coins · letters 24h 6h 1h 5m, G = rose, R = fell ${state.pakQuote === "index" ? "against the meme index" : "in USD"} · code = ${state.pakMode === "pair" ? "front coin vs basket, back USD vs basket (5m)" : state.pakMode === "tf" ? "1h then 5m" : "USD then index (1h)"} · past moves, not a forecast or advice.`;
}
function bindPak() {
  const cb = $("pak-auto");
  if (cb) {
    cb.checked = state.pakAuto;
    cb.addEventListener("change", () => {
      state.pakAuto = cb.checked;
      store.set("pwe.pak.strict", state.pakAuto);
      renderPak();
    });
  }
  $("pak-quote")?.addEventListener("change", (e) => {
    state.pakQuote = e.target.value;
    store.set("pwe.pak.quote", state.pakQuote);
    moodTick();
  });
  const pf = $("pak-follow");
  if (pf) {
    pf.value = state.pakFollow;
    pf.addEventListener("change", () => setPakFollow(pf.value));
  }
  const pm = $("pak-mode");
  if (pm) {
    pm.value = state.pakMode;
    pm.addEventListener("change", () => {
      state.pakMode = pm.value;
      store.set("pwe.pak.mode", state.pakMode);
      moodTick();
    });
  }
  $("pak-list")?.addEventListener("click", (e) => {
    const li = e.target.closest("[data-pak-pool]");
    const row =
      li && lastPak?.rows.find((r) => r.p.pool === li.dataset.pakPool);
    if (row) selectPool(row.p);
  });
}

// Remember the mood features when a practice position opens.
function moodRemember(token) {
  if (!lastMood?.f || state.moodAtEntry[token]) return;
  state.moodAtEntry[token] = { f: lastMood.f, t: Date.now() };
  store.set("pwe.mood.entries", state.moodAtEntry);
}

// Hermes learns from each closed practice trade once.
function hermesStudy() {
  const H = state.hermes;
  const seen = new Set(H.learned);
  let changed = false;
  for (const c of paper.closed()) {
    const id = `${c.token}|${c.closedAt}`;
    if (seen.has(id)) continue;
    seen.add(id);
    H.learned.push(id);
    const at = state.moodAtEntry[c.token];
    if (!at || !Number.isFinite(c.pnlPct)) continue;
    H.w = mood.hermesLearn(H.w, at.f, c.pnlPct);
    H.n++;
    changed = true;
    if (!c.partial) delete state.moodAtEntry[c.token];
  }
  if (H.learned.length > 600) H.learned.splice(0, H.learned.length - 600);
  if (changed) store.set("pwe.mood.entries", state.moodAtEntry);
  store.set("pwe.hermes", H);
}

function renderMood() {
  const m = lastMood;
  const r = mood.regime(m?.score ?? null);
  $("mood").className = `panel mood ${r.key}`;
  $("mood-score").textContent =
    m?.score == null ? "–" : `${m.score > 0 ? "+" : ""}${m.score}`;
  $("mood-regime").textContent = `${r.emoji} ${r.label}`;
  $("mood-day").textContent = `${state.moodDay.day || mood.hubDay()} · LA day`;
  const w = state.hermes.w;
  $("mood-feats").innerHTML = mood.FEATURES.map(([k, label]) => {
    const v = m?.f?.[k];
    const left = v == null ? 50 : v >= 0 ? 50 : 50 + v * 50;
    const width = v == null ? 0 : Math.abs(v) * 50;
    return `<li><span>${esc(label)}</span><span class="bar"><i style="left:${left}%;width:${width}%;background:${v >= 0 ? "#22e39a" : "#f2545b"}"></i></span><span class="muted">${v == null ? "–" : (v >= 0 ? "+" : "") + v.toFixed(2)} ×${(w[k] ?? 1).toFixed(2)}</span></li>`;
  }).join("");
  mood.drawMoodDay($("mood-canvas"), state.moodDay.pts);
  const adv = mood.moodAdvice(m?.score ?? null, state.moodMode);
  $("mood-note").textContent = !m
    ? "Reading the screener…"
    : `${m.n} coins read (${m.fresh} launched in the last 6 h) · Hermes has learned from ${state.hermes.n} closed practice trade${state.hermes.n === 1 ? "" : "s"} (×weights) · ${
        state.moodMode === "off"
          ? "Auto ignores the mood"
          : adv.pause
            ? "Auto is paused: cold market"
            : adv.factor < 1
              ? `Auto buys at ${Math.round(adv.factor * 100)}% of your size`
              : "Auto buys at your normal size"
      } · describes the market now, not a forecast.`;
  emit("mood", { ...m, regime: r.key, weights: w });
}

function bindMood() {
  $("mood-mode").value = state.moodMode;
  $("mood-mode").addEventListener("change", () => {
    state.moodMode = $("mood-mode").value;
    store.set("pwe.mood.mode", state.moodMode);
    renderMood();
  });
  renderMood();
  setTimeout(moodTick, isSim() ? 1500 : 20_000);
  setInterval(moodTick, isSim() ? 15_000 : 60_000);
}

// ---------- 🔎 Research: are the buyers and the project real? ----------
const researchCache = new Map();
let researchLast = null;
const BLOCKSCOUT_BASE = "https://base.blockscout.com";
const walletTxs = new Map(); // wallet -> transaction count (Base, Blockscout)

// 👥 Who's buying: coin logo, live pulse meters and the top buyer wallets.
function renderWho() {
  const p = state.selected;
  if (!p || !$("who")) return;
  const img = safeImageUrl(p.token.image);
  $("who-head").innerHTML =
    `${img ? `<img src="${esc(img)}" alt="" />` : `<i class="ph">${esc(p.token.symbol.slice(0, 2))}</i>`}<span><b>${esc(p.token.symbol)}</b><small class="muted">${esc(p.token.name || "")}</small></span>`;
  const pu = research.pulse({
    pool: p,
    rows: lastRows,
    flow: flowLastMinute(),
    atrFn: signals.atr,
  });
  $("who-pulse").innerHTML = research.PULSE.map(([k, label]) => {
    const m = pu[k];
    const v = m?.v;
    const left = v == null ? 50 : v >= 0 ? 50 : 50 + v * 50;
    const width = v == null ? 0 : Math.abs(v) * 50;
    return `<li><span>${label}</span><span class="bar"><i style="left:${left}%;width:${width}%;background:${v >= 0 ? "#22e39a" : "#f2545b"}"></i></span><small class="muted">${esc(m?.label || "waiting for data")}</small></li>`;
  }).join("");
  const bf = research.buyerFacts([...state.tradeBuf.values()]);
  const chain = p.sim ? null : CHAIN;
  $("who-list").innerHTML = bf.topList.length
    ? bf.topList
        .map((b) => {
          const txs = walletTxs.get(b.wallet);
          const tag =
            txs == null
              ? ""
              : txs <= 5
                ? `<i class="who-tag fresh" title="${txs} transactions in total">fresh wallet</i>`
                : `<i class="who-tag" title="${txs} transactions in total">${txs} txs</i>`;
          const addr = esc(shortAddr(b.wallet));
          const link = chain
            ? `<a href="${chain.explorer}/${chain.key === "solana" ? "account" : "address"}/${esc(b.wallet)}" target="_blank" rel="noopener noreferrer">${addr}</a>`
            : addr;
          return `<li><span>${link} ${tag}${b.sold ? ' <i class="who-tag sold">sold some</i>' : ""}</span><span>${b.buys}×</span><b>${fmtUsd(b.usd)}</b></li>`;
        })
        .join("")
    : `<li class="muted">No buys in the recent trades yet.</li>`;
  $("who-note").textContent = bf.buys
    ? `${bf.uniqueBuyers} wallets made ${bf.buys} buys in the last ${state.tradeBuf.size} trades. Wallet links open the explorer.`
    : "";
}

async function jupToken(token) {
  return cached(`jup:${token}`, 300_000, async () => {
    const r = await fetch(
      `${API.jupiter}/tokens/v2/search?query=${encodeURIComponent(token)}`,
    );
    if (!r.ok) return null;
    const j = await r.json();
    return (Array.isArray(j) ? j : []).find((x) => x?.id === token) || null;
  }).catch(() => null);
}

async function runResearch(p, { force = false } = {}) {
  const token = p.token.address;
  const hit = researchCache.get(token);
  if (!force && hit && Date.now() - hit.at < 120_000) {
    // Coming back to a coin: show its saved score, or the card stays on
    // "Researching…".
    if (state.selected?.pool === p.pool && researchLast !== hit.res) {
      researchLast = hit.res;
      renderResearch();
    }
    return hit.res;
  }
  const t0 = Date.now();
  if (state.selected?.pool === p.pool) {
    $("research-verdict").textContent = "Researching…";
  }
  const info = await cached(`info:${token}`, 600_000, () =>
    data().tokenInfo(token),
  ).catch(() => null);
  let links = p.links || null;
  if (!links && !p.sim)
    links = await cached(`links:${p.pool}`, 600_000, async () => {
      const q = await dexscreener.getPool(p.pool);
      return q?.links || null;
    }).catch(() => null);
  const trades =
    state.selected?.pool === p.pool ? [...state.tradeBuf.values()] : [];
  const buyers = research.buyerFacts(trades);
  let fresh = null;
  let jup = null;
  if (!p.sim) {
    if (isSol()) jup = await jupToken(token);
    else if (buyers.topBuyers.length) {
      const counts = await research.walletTxCounts(buyers.topBuyers, {
        base: BLOCKSCOUT_BASE,
        n: state.research.walletSample,
      });
      counts.forEach((c, i) => {
        if (Number.isFinite(c)) walletTxs.set(buyers.topBuyers[i], c);
      });
      fresh = research.freshFacts(counts);
    }
  }
  const facts = {
    buyers,
    fresh,
    jupBuyers: research.jupBuyerFacts(jup),
    project: research.projectFacts({ info, links, jup }),
    rec: legit.jupRecord(jup),
    market: {
      liquidity: p.liquidity,
      holders: info?.holders?.count ?? jup?.holderCount ?? null,
      sells: p.txns?.h24?.sells ?? buyers.sells,
    },
  };
  const res = {
    ...research.researchScore(facts),
    facts,
    ms: Date.now() - t0,
    symbol: p.token.symbol,
    token,
  };
  res.lean = research.hermesLean(state.hermesR.w, res.features);
  researchCache.set(token, { at: Date.now(), res });
  if (state.selected?.pool === p.pool) {
    researchLast = res;
    renderResearch();
  }
  updateBadge(token);
  emit("research", { pool: p, ...res });
  return res;
}

const safeUrl = (u) => {
  if (!u) return null;
  const url = /^https?:\/\//i.test(u) ? u : `https://${u}`;
  try {
    const x = new URL(url);
    return x.protocol === "https:" || x.protocol === "http:" ? x.href : null;
  } catch {
    return null;
  }
};
const xUrl = (x) =>
  !x || x === "x"
    ? null
    : /^https?:/i.test(x)
      ? safeUrl(x)
      : `https://x.com/${encodeURIComponent(x.replace(/^@/, ""))}`;

function renderResearch() {
  const r = researchLast;
  const p = state.selected;
  const box = $("research");
  if (!box) return;
  box.className = `panel research ${r ? r.verdict : ""}`;
  $("research-score").textContent = r ? `${r.total}/100` : "–";
  $("research-verdict").textContent = r
    ? research.VERDICT_TEXT[r.verdict]
    : p
      ? "Researching…"
      : "";
  $("research-parts").innerHTML = r
    ? r.parts
        .map(
          (
            part,
          ) => `<li><div class="lp-head"><span>${esc(part.name)}</span><b>${part.score}/${part.max}</b></div>
      <div class="bar"><i style="width:${(part.score / part.max) * 100}%"></i></div>
      <small class="muted">${esc(part.notes.join(" · "))}</small></li>`,
        )
        .join("")
    : "";
  const pr = r?.facts?.project;
  const links = [];
  const site = safeUrl(pr?.ownSite || pr?.websites?.[0]);
  if (site)
    links.push(
      `<a href="${esc(site)}" target="_blank" rel="noopener noreferrer">🌐 ${esc(research.hostOf(site))}</a>`,
    );
  const xl = xUrl(pr?.x);
  if (xl)
    links.push(
      `<a href="${esc(xl)}" target="_blank" rel="noopener noreferrer">𝕏 X account</a>`,
    );
  $("research-links").innerHTML = links.length
    ? `Open and read: ${links.join(" · ")}`
    : r
      ? "No website or X link published."
      : "";
  $("research-note").textContent = r
    ? `${r.unknown.length ? `Not available: ${r.unknown.join("; ")}. ` : ""}Hermes lean ${r.lean > 0 ? "+" : ""}${r.lean} (learned from ${state.hermesR.n} closed practice trade${state.hermesR.n === 1 ? "" : "s"}) · ${r.ms} ms · reads on-chain and listing data; it can't prove a team is honest.`
    : "";
  $("research-done").checked =
    !!p && state.researched.includes(p.token.address);
}

// ✅ / ⚠️ / ⛔ badge for the coin list. Full research (opened coin) wins over the
// quick list check (website, socials, market; no buyer wallets), marked "~".
const quickRes = new Map(); // token -> quick research result + at
function researchVerdict(token) {
  const full = researchCache.get(token)?.res;
  if (full) return full;
  return quickRes.get(token) || null;
}
function researchBadge(token) {
  const r = researchVerdict(token);
  if (!r) return `<i class="rb muted" title="Research not run yet">…</i>`;
  const kind = r.quick
    ? "quick check: website, socials, market (open the coin for the full check incl. buyer wallets)"
    : "full research incl. buyer wallets";
  return `<i class="rb ${r.verdict}" title="${esc(`${research.VERDICT_TEXT[r.verdict]} · ${r.total}/100 · ${kind}`)}">${research.VERDICT_ICON[r.verdict]} ${r.quick ? "~" : ""}${r.total}</i>`;
}
function updateBadge(token) {
  const html = researchBadge(token);
  for (const el of document.querySelectorAll(".rb-cell"))
    if (el.dataset.rb === token) el.innerHTML = html;
}
let quickBusy = false;
async function quickResearchTick() {
  if (quickBusy) return;
  const p = state.feedPools.find(
    (x) =>
      !x.placeholder &&
      x.token &&
      !researchCache.has(x.token.address) &&
      !(Date.now() - (quickRes.get(x.token.address)?.at || 0) < 600_000),
  );
  if (!p) return;
  quickBusy = true;
  const tok = p.token.address;
  try {
    // Simulated coins carry their own info; for live coins only DEX Screener is
    // asked, so the list check never queues behind GeckoTerminal's rate limit.
    const info = p.sim
      ? await cached(`info:${tok}`, 600_000, () => data().tokenInfo(tok)).catch(
          () => null,
        )
      : null;
    let links = p.links || null;
    if (!links && !p.sim)
      links = await cached(`links:${p.pool}`, 600_000, async () => {
        const q = await dexscreener.getPool(p.pool);
        return q?.links || null;
      }).catch(() => null);
    const r = research.researchScore(
      {
        project: research.projectFacts({ info, links }),
        market: {
          liquidity: p.liquidity,
          holders: info?.holders?.count ?? null,
          sells: p.txns?.h24?.sells,
        },
      },
      { quick: true },
    );
    quickRes.set(tok, {
      ...r,
      holders: info?.holders?.count ?? null,
      at: Date.now(),
    });
    updateBadge(tok);
  } finally {
    quickBusy = false;
  }
}

// Remember the research features when a practice position opens.
function researchRemember(token) {
  const r = researchCache.get(token)?.res;
  if (!r || state.researchAtEntry[token]) return;
  state.researchAtEntry[token] = { f: r.features, t: Date.now() };
  store.set("pwe.research.entries", state.researchAtEntry);
}

// Hermes learns which research features went with winning practice trades.
function researchStudy() {
  const H = state.hermesR;
  const seen = new Set(H.learned);
  let changed = false;
  for (const c of paper.closed()) {
    const id = `${c.token}|${c.closedAt}`;
    if (seen.has(id)) continue;
    seen.add(id);
    H.learned.push(id);
    const at = state.researchAtEntry[c.token];
    if (!at || !Number.isFinite(c.pnlPct)) continue;
    H.w = research.hermesLearnResearch(H.w, at.f, c.pnlPct);
    H.n++;
    changed = true;
    if (!c.partial) delete state.researchAtEntry[c.token];
  }
  if (H.learned.length > 600) H.learned.splice(0, H.learned.length - 600);
  if (changed) store.set("pwe.research.entries", state.researchAtEntry);
  store.set("pwe.hermes.research", H);
}

function bindResearch() {
  $("research-live").checked = state.research.liveGate;
  $("research-auto").checked = state.research.autoGate;
  const save = () => store.set("pwe.research", state.research);
  $("research-live").addEventListener("change", () => {
    state.research.liveGate = $("research-live").checked;
    save();
  });
  $("research-auto").addEventListener("change", () => {
    state.research.autoGate = $("research-auto").checked;
    save();
  });
  $("research-run").addEventListener("click", () => {
    if (state.selected)
      runResearch(state.selected, { force: true }).catch((e) =>
        toast(e.message, "error"),
      );
  });
  $("research-done").addEventListener("change", () => {
    const tok = state.selected?.token.address;
    if (!tok) return;
    state.researched = state.researched.filter((t) => t !== tok);
    if ($("research-done").checked) state.researched.push(tok);
    store.set("pwe.researched", state.researched);
  });
  researchStudy();
  renderResearch();
  setInterval(renderWho, 3_000);
  setInterval(() => quickResearchTick().catch(() => {}), isSim() ? 500 : 2_500);
}

// 🧭 RG = going short (practice): with Auto and 🧭 Pakwone always on, the
// coin on screen gets a paper short when its code turns RG, covered when it
// turns GR. Real PWE coins are never auto-traded.
let pakShortBusy = false;
async function pakShortTick() {
  const p = state.selected;
  // Buys only (Eugenius, 2026-12-20): no automatic shorts. Kept so an old
  // practice short is still covered when GR comes back.
  if (!state.pakAlways || !state.sig.auto || !p || pakShortBusy) return;
  if (!paper.shorts().some((x) => x.token === p.token.address)) return;
  if (isPweCoin(p.token.address)) return;
  const code = pakFor(p)?.code;
  if (!code) return;
  const mine = paper.shorts().filter((x) => x.token === p.token.address);
  pakShortBusy = true;
  try {
    if (code === pakLong() && mine.length) {
      for (const sh of mine)
        await coverPaperShort(sh.id, `🧭 Pakwone ${pakLong()}: covered`);
    } else if (
      code === pakShort() &&
      !mine.length &&
      paper.tokenBalance(p.token.address) === 0n
    ) {
      const ml = stratMarks.get(p.pool) || [];
      const ts = lastRows.at(-1)?.time;
      if (ts) ml.push({ ts, text: `🧭 ${pakShort()} · SHORT` });
      stratMarks.set(p.pool, ml.slice(-20));
      await openPaperShort();
    }
  } finally {
    pakShortBusy = false;
  }
}

// ---------- 📉 paper shorts (practice only) ----------
const shortPx = new Map(); // short id -> latest price
async function nativeUsdNow() {
  if (isSim())
    return (
      sim.NATIVE[simChain()]?.usd || (simChain() === "solana" ? 150 : 3000)
    );
  return isSol() ? solUsd() : baseEthUsd();
}
async function openPaperShort() {
  const p = state.selected;
  if (!p) return;
  try {
    if (!state.paper) setPractice(true);
    const size = $("short-size").value.trim() || tradeSize();
    const s = paper.openShort({
      token: p.token.address,
      symbol: p.token.symbol,
      pool: p.pool,
      sim: !!p.sim,
      chain: p.sim ? "sim" : CHAIN.key,
      entryPx: lastLivePx || p.priceUsd,
      collateral: parseUnits(size, 18).toString(),
      nativeUsd: await nativeUsdNow(),
    });
    shortPx.set(s.id, s.entryPx);
    notify(
      `📉 Paper short ${s.symbol} at ${fmtPrice(s.entryPx)} (${fmtUsd(s.usd)})`,
      "sell",
    );
  } catch (err) {
    toast(err.message, "error");
  }
  syncBook();
  renderShorts();
  loadPortfolio();
}
async function coverPaperShort(id, why = "covered") {
  const s = paper.shorts().find((x) => x.id === id);
  if (!s) return;
  const px =
    shortPx.get(id) ?? (state.selected?.pool === s.pool ? lastLivePx : null);
  try {
    const r = paper.coverShort(id, px, why);
    shortPx.delete(id);
    notify(
      `📈 ${why === "covered" ? "Covered" : why} short ${r.symbol}: ${signedUsd(r.pnlUsd)} (${r.pnlPct >= 0 ? "+" : ""}${r.pnlPct.toFixed(1)}%)${subtotalNote()}`,
      r.pnlUsd > 0 ? "profit" : "loss",
    );
  } catch (err) {
    toast(err.message, "error");
  }
  syncBook();
  renderShorts();
  loadPortfolio();
}
let shortsBusy = false;
async function shortsTick() {
  const list = paper.shorts();
  if (shortsBusy || !list.length) return renderShorts();
  shortsBusy = true;
  try {
    for (const s of list) {
      if (!s.sim && s.chain !== CHAIN.key) continue;
      const pool =
        state.selected?.pool === s.pool && lastLivePx
          ? { priceUsd: lastLivePx }
          : await (
              s.sim ? sim.getPool(s.pool) : dexscreener.getPool(s.pool)
            ).catch(() => null);
      const px = pool?.priceUsd;
      if (!(px > 0)) continue;
      shortPx.set(s.id, px);
      // Stop for shorts: price up stopPct% from entry; liquidation at 2× entry.
      if (px >= s.entryPx * 2) await coverPaperShort(s.id, "🛑 Liquidated");
      else if (
        state.stopCfg.on &&
        px >= s.entryPx * (1 + state.stopCfg.stopPct / 100)
      )
        await coverPaperShort(s.id, "🛑 Stop-loss");
    }
  } finally {
    shortsBusy = false;
  }
  renderShorts();
}
function shortsOpenPnl() {
  let t = 0;
  for (const s of paper.shorts()) {
    const r = paper.shortPnl(s, shortPx.get(s.id));
    if (Number.isFinite(r.pnlUsd)) t += r.pnlUsd;
  }
  return t;
}
function renderShorts() {
  const box = $("short-box");
  box.hidden = !state.paper || !state.selected;
  if (box.hidden) return;
  $("short-btn").textContent = `📉 Paper short ${state.selected.token.symbol}`;
  if (!$("short-size").value) $("short-size").placeholder = tradeSize();
  $("short-unit").textContent = nativeSym();
  const list = paper.shorts();
  $("short-list").innerHTML = list.length
    ? list
        .map((s) => {
          const px = shortPx.get(s.id);
          const r = paper.shortPnl(s, px);
          return `<li><span><b>${esc(s.symbol)}</b> short @ ${fmtPrice(s.entryPx)}<small> · now ${px ? fmtPrice(px) : "–"} · ${clock(s.openedAt)}</small></span><span class="${pctClass(r.pnlUsd)}">${signedUsd(r.pnlUsd)}${r.pnlPct === null ? "" : ` (${r.pnlPct >= 0 ? "+" : ""}${r.pnlPct.toFixed(1)}%)`}</span><button class="btn small-btn" data-cover="${esc(s.id)}" type="button">Cover</button></li>`;
        })
        .join("")
    : `<li class="muted">No open paper shorts.</li>`;
}
function bindShorts() {
  $("short-btn").addEventListener("click", openPaperShort);
  $("short-list").addEventListener("click", (e) => {
    const id = e.target.closest("[data-cover]")?.dataset.cover;
    if (id) coverPaperShort(id);
  });
  setInterval(shortsTick, 4000);
  renderShorts();
}

// ---------- 🧊 3D chart ----------
let chart3d = null;
let lastStrat = null; // { pool, title, steps, phase } of the active strategy
function render3d() {
  if (!chart3d || !$("chart-area").classList.contains("view-3d")) return;
  const p = state.selected;
  const rows = chartRows;
  let plan = p && lastPlan?.pool === p.pool ? lastPlan.plan : null;
  let planFrom = plan ? "strategy" : "";
  if (!plan) {
    // No strategy setup yet: show the open practice trade's levels instead.
    const d = planData();
    const g = (re) => d?.rows.find((r) => re.test(r.k))?.v;
    if (g(/^Entry/)) {
      plan = {
        entry: g(/^Entry/),
        stop: g(/Stop/),
        tp1: g(/^TP1/),
        tp2: g(/^TP2/),
        tp3: g(/^TP3/),
        tp4: g(/^TP4/),
      };
      planFrom = d.guideR ? "trade (guide 1R/2R/3R)" : "trade";
    }
  }
  chart3d.update({
    rows,
    colors: state.candleShades ? shadeColors(rows) : [],
    plan: plan && { tp4: planTp4(plan), ...plan },
    planFrom,
    markers: fakeLook(baseMarkers).map((m) =>
      m.color === "#e11d2e" && !m.text ? { ...m, text: "🚫 FAKE" } : m,
    ),
    ...tagData(),
    buyOnly: state.buyOnly,
    buys: p ? tradesSeen(p).filter((t) => t.kind === "buy") : [],
    symbol: p?.token?.symbol || "",
    tf: state.tf,
    price: rows.at(-1)?.close,
    momentum: birdMomentum(rows)?.m ?? 0,
    stratInfo: p && lastStrat?.pool === p.pool ? lastStrat : null,
    strategy:
      $("strategy")?.selectedOptions?.[0]?.textContent?.trim() ||
      state.strategy,
  });
}

// ---------- 📈 ERP · Entry Response Profile ----------
let lastErp = null;
function renderErp() {
  const on = state.erp.on;
  const inView =
    $("chart-area").classList.contains("view-erp") &&
    !$("chart-area").classList.contains("view-3d");
  $("erp").hidden = !on;
  $("erp-toggle").setAttribute("aria-pressed", String(on));
  $("erp-toggle").classList.toggle("off", !on);
  $("erp-window").textContent = state.erp.window;
  const p = state.selected;
  if ((!on && !inView) || !p) return;
  const rows = chartRows;
  const entries = erp.erpEntries(rows, {
    setups: chartSetups,
    flashes: chartFlashes,
    mode: state.erp.entries,
  });
  const r = erp.entryResponse(rows, entries, state.erp);
  lastErp = r;
  $("erp-coin").textContent =
    `${p.token.symbol} · ${state.tf}${p.sim ? " · simulated" : ""}`;
  if (on)
    erp.drawErp($("erp-canvas"), r, {
      tfLabel: state.tf,
      window: state.erp.window,
    });
  if (inView) {
    erp.drawErp($("erp-view-canvas"), r, {
      tfLabel: state.tf,
      window: state.erp.window,
    });
    $("erp-view-note").textContent =
      `📈 ERP · ${p.token.symbol} · ${state.tf} · ${r.n} entries (${state.erp.entries === "signals" ? "PWE signals" : "every candle"}) · window ${state.erp.window} candles · past moves, not a forecast. Settings are in the 📈 ERP panel.`;
  }
  $("erp-note").textContent = !rows.length
    ? "Waiting for candles."
    : r.n < 5 && state.erp.entries === "signals"
      ? `Only ${r.n} signal entr${r.n === 1 ? "y" : "ies"} on this chart so far. Try “every candle” for a baseline, or a shorter timeframe.`
      : `${r.n} entries replayed on ${rows.length} ${p.sim ? "simulated" : "real"} ${state.tf} candles · green = winners, yellow = all, red = losers · ${state.erp.flip ? "read as shorts" : "read as longs (⚡ SHORT flashes as shorts)"} · past moves, not a forecast.`;
  emit("erp", { pool: p, ...r, paths: undefined });
}
// 🖥 Chart window for a second screen (Eugenius, 2026-12-31). The main window
// tells it which coin is on screen; it draws that coin full page with the
// same plan lines, entry, targets and stop, and never trades (chartwin.js).
const chartChan =
  typeof BroadcastChannel === "function" ? new BroadcastChannel(CHANNEL) : null;
function chartPost(p) {
  if (CHART_WIN || !chartChan) return;
  const m = coinMessage(p, CHAIN.key);
  if (m) chartChan.postMessage(m);
}
let chartWin = null;
function openChartWindow() {
  const url = `${location.pathname}?chartwin=1${isSim() ? "&sim=1" : ""}&chain=${CHAIN.key}`;
  if (chartWin && !chartWin.closed) {
    chartWin.focus();
    return chartPost(state.selected);
  }
  chartWin = window.open(url, "pwe-chart", windowFeatures());
  if (!chartWin)
    return toast(
      "🖥 Chrome stopped the chart window from opening. Click the blocked pop-up sign at the right end of the address bar, pick Always allow, then rest on 🖥 Chart window again",
      "info",
    );
  toast(
    `🖥 Chart window open: drag it to your second screen. It follows the coin you pick here${isSim() ? ". On simulated data it shows its own made-up coins" : ""}`,
    "soft",
  );
}
function bindChartWindow() {
  $("chart-window")?.addEventListener("click", openChartWindow);
  if (!chartChan) return;
  chartChan.addEventListener("message", (e) => {
    const m = e.data || {};
    if (!CHART_WIN) {
      if (m.type === "hello" && state.selected) chartPost(state.selected);
      return;
    }
    if (m.type !== "coin" || m.chain !== CHAIN.key || !m.pool?.pool) return;
    if (state.selected?.pool !== m.pool.pool)
      selectPool(m.pool).catch((err) => console.warn("chart window:", err));
  });
  if (!CHART_WIN) return;
  document.body.classList.add("chartwin");
  document.title = "PWE Chart";
  setFullpage("chart-area", true);
  // The main window's trades show here as they happen.
  window.addEventListener("storage", (e) => {
    if (!e.key) return;
    if (e.key === "pwe.stops") state.stops = store.get("pwe.stops", {});
    if (e.key.startsWith("pwe.paper")) paper.forget();
  });
  chartChan.postMessage({ type: "hello" });
}
// ⛶ Full page: the chart area or the ERP panel fills the window; Esc exits.
function setFullpage(id, on) {
  for (const el of document.querySelectorAll(".fullpage"))
    if (el.id !== id || !on) el.classList.remove("fullpage");
  if (on) $(id).classList.add("fullpage");
  document.body.classList.toggle("has-fullpage", on);
  $("chart-full").setAttribute(
    "aria-pressed",
    String(on && id === "chart-area"),
  );
  // Let the layout settle, then redraw what depends on size.
  requestAnimationFrame(() => {
    chart?.timeScale().scrollToRealTime();
    if (id === "erp" || !on) renderErp();
  });
}
function bindFullpage() {
  $("chart-full").addEventListener("click", () =>
    setFullpage("chart-area", !$("chart-area").classList.contains("fullpage")),
  );
  $("chart-full-exit").addEventListener("click", () =>
    setFullpage("chart-area", false),
  );
  $("erp-full").addEventListener("click", () =>
    setFullpage("erp", !$("erp").classList.contains("fullpage")),
  );
  // ⛶ Pop-out marker (Eugenius, 2026-12-19: "put a pop up marker to full
  // page of the middle"): when the chart is too small for its cards (Split
  // view, small windows) the cards hide and one marker in the middle opens
  // the chart full page, where they all fit.
  $("chart-popout").addEventListener("click", () =>
    setFullpage("chart-area", true),
  );
  every(1000, () => {
    const area = $("chart-area");
    const c = $("chart").getBoundingClientRect();
    const cramped =
      store.get("pwe.popout", true) !== false &&
      !area.classList.contains("fullpage") &&
      !area.classList.contains("view-erp") &&
      !!state.selected &&
      c.width > 0 &&
      (c.height < 380 || c.width < 520);
    if (area.classList.contains("cramped") !== cramped) {
      area.classList.toggle("cramped", cramped);
    }
    // Every time: a change of view drops the class but not the marker.
    $("chart-popout").hidden = !cramped;
    if (cramped) {
      const a = area.getBoundingClientRect();
      const b = $("chart-popout");
      b.style.left = `${c.left - a.left + c.width / 2 - b.offsetWidth / 2}px`;
      b.style.top = `${c.top - a.top + c.height / 2 - b.offsetHeight / 2}px`;
    }
  });
  bindChartWindow();
  $("top-chart-full").addEventListener("click", () =>
    setFullpage("chart-area", !$("chart-area").classList.contains("fullpage")),
  );
  document.addEventListener("keydown", (e) => {
    if (CHART_WIN) return; // 🖥 no trade keys, and it stays full page
    if (e.key === "Escape" && document.querySelector(".fullpage"))
      setFullpage("", false);
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "");
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    // 💰 Shift+S = SELL NOW (his command closes the practice trade).
    if (e.shiftKey && (e.key === "S" || e.key === "s")) {
      e.preventDefault();
      return void sellNow();
    }
    // ⛔ Shift+K = the live kill switch.
    if (e.shiftKey && (e.key === "K" || e.key === "k")) {
      e.preventDefault();
      return liveDesk.kill();
    }
    // ❄️ Shift+F = freeze / unfreeze.
    if (e.shiftKey && (e.key === "F" || e.key === "f")) {
      e.preventDefault();
      if (isFreezeKey(e)) setFreeze(!frozen());
      return;
    }
    // 🔕 Shift+N = hide / show notifications.
    if (isNotesKey(e)) {
      e.preventDefault();
      if (!e.repeat) setNotesHidden(!notesHidden);
      return;
    }
    typedKey(e);
  });
}

// ---------- 🎙 Voice control (Skydive-style: talk, the terminal does it) ----------
// Browser speech recognition (Chrome/Edge; Safari partly), nothing sent to us.
// Trades by voice are practice only: refused while a real wallet is in use.
const talk = { rec: null, on: false };
function talkSay(text, kind = "soft") {
  toast(`🎙 ${text}`, kind);
  say(text);
}
async function talkDo(text) {
  const r = vcmd.parse(text, {
    tfs: [...document.querySelectorAll("#tf [data-tf]")].map(
      (b) => b.dataset.tf,
    ),
    coins: state.feedPools
      .filter((p) => !p.placeholder && p.token)
      .map((p) => ({
        pool: p.pool,
        symbol: p.token.symbol,
        name: p.token.name,
        liquidity: p.liquidity,
      })),
  });
  const practiceOnly = () => {
    if (state.paper) return true;
    talkSay(
      "Voice trades are practice only. Switch to the practice wallet first.",
      "error",
    );
    return false;
  };
  const coin = () => {
    if (state.selected) return true;
    talkSay("Open a coin first.", "error");
    return false;
  };
  switch (r.kind) {
    case "help":
      return talkSay(vcmd.HELP);
    case "auto":
      if (!!state.sig.auto !== r.on) $("auto-btn").click();
      return talkSay(`Auto ${r.on ? "on, practice wallet only" : "off"}`);
    case "toppick": {
      const x = lastTop?.list?.find((y) => y.score > 0);
      if (!x) return talkSay("No top pick yet.");
      scanPause("you opened a coin by voice");
      selectPool(x.p);
      return talkSay(
        `Opening ${x.p.token.symbol}, top pick, score ${x.score.toFixed(1)}. Past moves, not a forecast.`,
      );
    }
    case "coin": {
      const p = state.feedPools.find((x) => x.pool === r.pool);
      if (!p) break;
      scanPause("you opened a coin by voice");
      selectPool(p);
      return talkSay(`Opening ${r.symbol}`);
    }
    case "tf":
      $("tf").querySelector(`[data-tf="${r.tf}"]`)?.click();
      return talkSay(`${r.tf} chart`);
    case "skydive":
      $("skydive")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return talkSay(
        lastSky.length
          ? `${lastSky.length} coins in freefall. Deepest: ${lastSky[0].p.token.symbol}.`
          : "No coin in freefall right now.",
      );
    case "full":
      if ($("chart-area").classList.contains("fullpage") !== r.on)
        setFullpage("chart-area", r.on);
      return talkSay(r.on ? "Full page chart" : "Back to the full terminal");
    case "view": {
      const v = r.view === "3d" ? "3d" : store.get("pwe.view2d", "split");
      $("view").querySelector(`[data-view="${v}"]`)?.click();
      return talkSay(r.view === "3d" ? "3D chart" : "2D chart");
    }
    case "bg":
      for (let i = 0; i < 3 && state.chartBg !== r.bg; i++) cycleChartBg();
      return talkSay(`${r.bg} background`);
    case "strategy": {
      const src = $("strategy");
      if (state.stratAuto) setStratAuto(false);
      src.value = r.key;
      src.dispatchEvent(new Event("change"));
      return talkSay(
        `Strategy ${src.selectedOptions[0]?.textContent?.trim() || r.key}. Auto-pick is off.`,
      );
    }
    case "buy":
      if (!coin() || !practiceOnly()) return;
      await practiceBuyNow(tradeSize(), "Voice practice buy", {
        skipReview: false,
      });
      return say(`Practice buy ${state.selected.token.symbol}`);
    case "sell":
      if (!coin() || !practiceOnly()) return;
      await quickOrder("sell", 100);
      if (!quick.side) return;
      for (let i = 0; i < 20 && !state.quote; i++)
        await new Promise((res) => setTimeout(res, 150));
      if (!state.quote)
        return talkSay("No price quote yet, try again", "error");
      quickReset();
      await onTradeClick();
      return say(`Practice sell ${state.selected.token.symbol}`);
    case "short":
      if (!coin() || !practiceOnly()) return;
      await openPaperShort();
      return say(`Practice short ${state.selected.token.symbol}`);
    case "cover": {
      const b = document.querySelector("[data-cover]");
      if (!b) return talkSay("No open practice short.");
      b.click();
      return talkSay("Covering the practice short");
    }
  }
  talkSay(
    `Didn't catch a command in "${text}". ${r.why ? `${r.why}. ` : ""}Say "help".`,
  );
}
function talkStart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR)
    return talkSay(
      "This browser has no speech recognition. Use Chrome or Edge.",
      "error",
    );
  if (talk.on) return talk.rec?.stop();
  const rec = new SR();
  rec.lang = "en-US";
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  talk.rec = rec;
  talk.on = true;
  $("talk").classList.add("active");
  typedHint("🎙 Listening…", "tf");
  rec.onresult = (e) => {
    const res = e.results[e.results.length - 1];
    const text = res[0].transcript;
    typedHint(`🎙 ${text}`, "tf");
    if (res.isFinal) talkDo(text).catch((err) => toast(err.message, "error"));
  };
  rec.onerror = (e) => {
    if (e.error !== "no-speech" && e.error !== "aborted")
      toast(`🎙 Microphone: ${e.error}`, "error");
  };
  rec.onend = () => {
    talk.on = false;
    $("talk").classList.remove("active");
    setTimeout(() => typedHint(""), 1500);
  };
  rec.start();
}
function bindTalk() {
  $("talk")?.addEventListener("click", talkStart);
  // Ctrl+Space (or ⌘+Space where free) also starts listening.
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && e.ctrlKey) {
      e.preventDefault();
      talkStart();
    }
  });
  window.pweTalk = (text) => talkDo(text); // console and tests
  $("cmd-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    cmdBoxOpen();
  });
  // "/" opens a command box: type what you'd say ("top pick", "5 minute
  // chart"), Enter runs it like a voice command. Eugenius (PWE's desktop voice
  // agent) uses it too: "PWE top pick" presses /, types, presses Enter.
  // Ctrl+/ opens it from anywhere, even from a text box (Eugenius uses it).
  window.addEventListener(
    "keydown",
    (e) => {
      const slash = e.key === "/" || e.code === "Slash";
      if (!slash || e.metaKey || e.altKey || e.target?.id === "cmd-box") return;
      const typing =
        /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "") ||
        e.target?.isContentEditable;
      if (!e.ctrlKey && (typing || e.shiftKey)) return;
      e.preventDefault();
      e.stopPropagation();
      cmdBoxOpen();
    },
    { capture: true },
  );
}
function cmdBoxOpen() {
  let box = $("cmd-box");
  if (!box) {
    box = document.createElement("input");
    box.id = "cmd-box";
    box.className = "cmd-box";
    box.type = "text";
    box.maxLength = 120;
    box.autocomplete = "off";
    box.spellcheck = false;
    box.placeholder = 'Command, e.g. "top pick" · Enter runs · Esc closes';
    box.setAttribute("aria-label", "PWE command");
    box.addEventListener("keydown", (e) => {
      e.stopPropagation(); // keep type-to-jump and Esc (full page) out of it
      if (e.key === "Enter") {
        e.preventDefault();
        const text = box.value.trim();
        box.remove();
        if (text) talkDo(text).catch((err) => toast(err.message, "error"));
      } else if (e.key === "Escape") {
        e.preventDefault();
        box.remove();
      }
    });
    box.addEventListener("blur", () =>
      setTimeout(() => box.isConnected && box.remove(), 300),
    );
    document.body.append(box);
  }
  box.value = "";
  box.focus();
}

// ---------- ⌨️ Type-to-jump: "1m", "15s", "4h" or a coin's first letters ----------
const typed = { buf: "", timer: null, hide: null, fullFlip: false };
function typedHint(text, kind = "") {
  const el = $("typed-hint");
  el.hidden = !text;
  el.className = `typed-hint ${kind}`;
  el.textContent = text;
}
function typedApply(final) {
  const r = hotkeys.resolveTyped(typed.buf, {
    tfs: [...document.querySelectorAll("#tf [data-tf]")].map(
      (b) => b.dataset.tf,
    ),
    coins: state.feedPools
      .filter((p) => !p.placeholder && p.token)
      .map((p) => ({
        pool: p.pool,
        symbol: p.token.symbol,
        name: p.token.name,
        liquidity: p.liquidity,
      })),
  });
  if (r.kind === "coin" && typed.fullFlip) {
    // "F" opened the full page, but the user is typing a coin: undo it.
    setFullpage("chart-area", !$("chart-area").classList.contains("fullpage"));
    typed.fullFlip = false;
  }
  if (!final) {
    const show =
      r.kind === "tf"
        ? `⌨ ${typed.buf} → ${r.tf} chart`
        : r.kind === "coin"
          ? `⌨ ${typed.buf.toUpperCase()} → ${r.symbol}${r.more ? ` (+${r.more} more, keep typing)` : ""}`
          : r.kind === "full"
            ? ""
            : r.kind === "partial"
              ? `⌨ ${typed.buf}…`
              : `⌨ ${typed.buf.toUpperCase()}: ${r.why || "no match"}`;
    typedHint(show, r.kind);
    return;
  }
  if (r.kind === "tf") $("tf").querySelector(`[data-tf="${r.tf}"]`)?.click();
  else if (r.kind === "coin") {
    const p = state.feedPools.find((x) => x.pool === r.pool);
    if (p) {
      scanPause("you opened a coin by typing");
      selectPool(p);
    }
  }
  typed.buf = "";
  typed.fullFlip = false;
  typed.hide = setTimeout(() => typedHint(""), r.kind === "none" ? 1200 : 400);
}
function typedKey(e) {
  clearTimeout(typed.hide);
  if (e.key === "Escape") {
    typed.buf = "";
    clearTimeout(typed.timer);
    return typedHint("");
  }
  if (e.key === "Enter" && typed.buf) {
    clearTimeout(typed.timer);
    e.preventDefault();
    return typedApply(true);
  }
  if (e.key === "Backspace" && typed.buf) {
    typed.buf = typed.buf.slice(0, -1);
    e.preventDefault();
  } else if (/^[a-z0-9]$/i.test(e.key)) {
    if (typed.buf.length >= 12) return;
    typed.buf += e.key.toLowerCase();
    // "F" on its own keeps working as the full-page key, right away.
    if (typed.buf === "f") {
      setFullpage(
        "chart-area",
        !$("chart-area").classList.contains("fullpage"),
      );
      typed.fullFlip = true;
    }
  } else return;
  clearTimeout(typed.timer);
  if (!typed.buf) return typedHint("");
  typedApply(false);
  typed.timer = setTimeout(() => typedApply(true), 1000);
}

function bindErp() {
  const save = () => {
    store.set("pwe.erp", state.erp);
    renderErp();
  };
  $("erp-toggle").addEventListener("click", () => {
    state.erp.on = !state.erp.on;
    save();
  });
  $("erp-entries").value = state.erp.entries;
  $("erp-entries").addEventListener("change", () => {
    state.erp.entries = $("erp-entries").value;
    save();
  });
  $("erp-flip").checked = state.erp.flip;
  $("erp-flip").addEventListener("change", () => {
    state.erp.flip = $("erp-flip").checked;
    save();
  });
  $("erp-minus").addEventListener("click", () => {
    state.erp.window = Math.max(
      3,
      state.erp.window - (state.erp.window > 20 ? 5 : 1),
    );
    save();
  });
  $("erp-plus").addEventListener("click", () => {
    state.erp.window = Math.min(
      120,
      state.erp.window + (state.erp.window >= 20 ? 5 : 1),
    );
    save();
  });
  window.addEventListener("resize", () => lastErp && renderErp());
  renderErp();
}

// 🔬 Micro Strategy inputs: live trades, coin age, the dev wallet's trades
// and the rug gate (asked in the background, cached 2 min).
let microGateAt = 0;
function microDev(p) {
  const addr =
    p.devAddr ||
    pumpDevs.get(p.token.address) ||
    (p.sim ? sim.devOf?.(p.token.address) : null) ||
    (rugLast?.symbol === p.token.symbol ? rugLast.devAddr : null);
  if (!addr) return "unknown";
  const low = String(addr).toLowerCase();
  const mine = [...state.tradeBuf.values()].filter(
    (t) => String(t.wallet || "").toLowerCase() === low,
  );
  if (mine.some((t) => t.kind === "sell")) return "sold";
  return mine.some((t) => t.kind === "buy") ? "bought" : "unknown";
}
let microLaunchAt = 0;
function microRun(p, common) {
  // The Check row needs the launch scorecard: start it if it hasn't run.
  if (common.score === null && Date.now() - microLaunchAt > 15_000) {
    microLaunchAt = Date.now();
    runLaunch().catch(() => {});
  }
  const hit = rugCache.get(p.token.address);
  if (!hit && Date.now() - microGateAt > 10_000) {
    microGateAt = Date.now();
    rugGate(p)
      .then(() => queueMicrotask(runStrategy))
      .catch(() => {});
  }
  const created = Date.parse(p.createdAt);
  const trades = [...state.tradeBuf.values()];
  // Live trade lists arrive 20-60 s late: read the burst on the newest
  // trades we have (up to 4 min behind), not on an empty last 30 s
  // (ADA, 2026-12-21: "0 buyers" during a +238% run).
  let newest = 0;
  for (const t of trades) {
    const ms = Date.parse(t.time);
    if (ms > newest) newest = ms;
  }
  const now =
    newest && Date.now() - newest <= 240_000
      ? Math.min(Date.now(), newest + 1000)
      : Date.now();
  return strategies.microStrategy({
    trades,
    now,
    ageMin: Number.isFinite(created) ? (Date.now() - created) / 60_000 : null,
    dev: microDev(p),
    safety: hit?.res || null,
    score: common.score,
    reviewScore: common.reviewScore,
    reviewed: common.reviewed,
  });
}

// 🎒 PWE Small Fry: the pure rules plus this coin's market cap and safety check.
const capOf = (p) => p.marketCap || p.fdv || null;
function smallPortRun(p, rows) {
  const hit = rugCache.get(p.token.address);
  if (!hit || Date.now() - hit.at > 120_000) {
    // One request at a time per coin; a failed one is retried after 10 s.
    if (Date.now() - (smallAsked.get(p.pool) || 0) > 10_000) {
      smallAsked.set(p.pool, Date.now());
      rugGate(p)
        .then(() => queueMicrotask(runStrategy))
        .catch(() => {});
    }
  }
  return smallport.smallPortStrategy({
    rows: smallRows(p, rows),
    mc: capOf(p),
    safety: hit?.res || null,
  });
}
// 🎒 PWE Small Fry, 🏔 High-Cap Dip or 🔱 Prime Swing Pro picked: Auto's other buy triggers stay
// quiet. Gives the name its own buys carry, or "".
const OWN_ONLY = {
  smallport: "PWE Small Fry",
  highcap: "High-Cap Dip",
  primeswing: "Prime Swing Pro",
  greenonly: "Green Only",
};
const soloStrat = () =>
  state.scanMode !== "agents" ? OWN_ONLY[state.strategy] || "" : "";
const smallOnly = () => soloStrat() === OWN_ONLY.smallport;
const highOnly = () => soloStrat() === OWN_ONLY.highcap;
const primeOnly = () => soloStrat() === OWN_ONLY.primeswing;
const greenOnly = () => soloStrat() === OWN_ONLY.greenonly;
// Which coins Auto looks for follows such a strategy only when you picked it.
// 🧠 Auto-pick chooses for the coin on screen, never for the hunt.
const highHunt = () => !state.stratAuto && highOnly();
const smallHunt = () => !state.stratAuto && smallOnly();
const primeHunt = () => !state.stratAuto && primeOnly();

// 🟢 Green Only: the pure rules on the strategy's candles. One hit, one trade.
const greenBought = new Map(); // pool -> time of the hit that was bought
const greenRun = (p, rows) =>
  greenOnlyStrategy({ rows, boughtAt: greenBought.get(p.pool) ?? null });
window.pweGreen = () => {
  const p = state.selected;
  if (!p) return null;
  const rows = engine().rows;
  return { pool: p.pool, rows, bought: [...greenBought], ...greenRun(p, rows) };
};
// Sells a green trade when a candle closes red, on the candles it was bought
// on. Read every second for the coin on screen, every 5 s for another.
const greenRead = new Map(); // token -> last read off screen
let greenBuying = null; // { pool, green } while its order fills
let greenBusy = false;
async function greenTick() {
  if (greenBusy) return;
  greenBusy = true;
  try {
    for (const s of Object.values(state.stops)) {
      if (!s.green) continue;
      const { tf, since } = s.green;
      const eng = engine();
      const here = state.selected?.pool === s.pool && eng.tf === tf;
      if (!here) {
        if (Date.now() - (greenRead.get(s.token) || 0) < 5000) continue;
        greenRead.set(s.token, Date.now());
      }
      const all = here
        ? eng.rows
        : await autoRows(
            { pool: s.pool, side: "base", token: { address: s.token } },
            tf,
          );
      if (!all?.length) continue;
      const closed = TRADE_TFS[tf] ? ewClosed(all, tf) : all.slice(0, -1);
      const red = firstRed(closed, since);
      if (!red || checkingStops) continue;
      // 🧯 Its first seconds: a red candle doesn't sell yet (the stop-loss
      // and rug alarm still do, in checkStops).
      if (lossg.inGrace(s.at, Date.now(), state.lossGuard)) continue;
      checkingStops = true;
      try {
        const px = Number(all.at(-1).close);
        const up = (px / s.entry - 1) * 100;
        const label = `🔴 Red candle closed (${fmtPct(up)}): sold 100%`;
        if ((await fireStop(s, false, px, { share: 1n, label })) === false)
          continue;
        ewMark({ pool: s.pool }, red.time, "🔴 RED · SELL", true);
        announceClose(s, label, up);
        drawStopLine();
      } finally {
        checkingStops = false;
      }
    }
  } finally {
    greenBusy = false;
  }
}
// It is only ever picked by hand, so what would keep it from buying goes off.
function greenPicked() {
  setEmaWave(false, { back: false });
  setBegin(false);
  if (state.scanMode === "agents") setScanModeTo("strategy");
  if (state.stratAuto) setStratAuto(false);
}

// 🔱 Prime Swing Pro: the pure rules on the chart's own candles, plus the open
// trade. Targets and overheating sell a slice; the opposite signal asks (his
// rule: a signal never sells the whole trade by itself) and his exits decide.
// The last BUY is kept: on 1s candles it can be over before the order fills.
let primeSignal = null; // { pool, at, plan }
// ⚙️ His own numbers; an open trade keeps the ones it was bought with.
let primeCfg = prime.primeConfig(store.get("pwe.prime.cfg", null));
const primeOf = (s) => s.cfg || prime.PRIME;
function setPrimeCfg(cfg) {
  primeCfg = prime.primeConfig(cfg);
  store.set("pwe.prime.cfg", prime.primeEdits(primeCfg));
  primeSignal = null;
  if (state.strategy === "primeswing") runStrategy();
}
// ⚙️ The settings panel under Prime Swing Pro in the Strategies tab.
let primeSetOpen = false;
const primeNote = () => {
  const n = Object.keys(prime.primeEdits(primeCfg)).length;
  return (
    (n ? `${n} setting${n === 1 ? "" : "s"} changed` : "All on default") +
    (primeCfg.firstPct < 100 && primeCfg.addMinPct >= primeCfg.stopMaxPct
      ? ". ⚠️ The second buy sits under the stop, so it can never fill"
      : "")
  );
};
function primeSetHtml() {
  const box = (f, v, i) =>
    `<input type="number" data-prime="${f.key}"${i === undefined ? "" : ` data-i="${i}"`} min="${f.min}" max="${f.max}" step="${f.step}" value="${v}" aria-label="${esc(f.label)}${i === undefined ? "" : ` ${i + 1}`}" />`;
  return (
    `<details class="prime-set"${primeSetOpen ? " open" : ""}><summary>⚙️ Edit settings <small class="prime-note">${esc(primeNote())}</small></summary>` +
    prime.PRIME_FIELDS.map(
      (g) =>
        `<fieldset><legend>${esc(g.group)}</legend>${g.fields
          .map(
            (f) =>
              `<label title="${esc(f.tip)}"><span>${esc(f.label)}</span><span class="prime-in">${
                f.list
                  ? primeCfg[f.key].map((v, i) => box(f, v, i)).join("")
                  : box(f, primeCfg[f.key])
              } <small>${esc(f.unit)}</small></span></label>`,
          )
          .join("")}</fieldset>`,
    ).join("") +
    `<p>Saved on this computer. Changes count from the next buy; an open trade keeps its own numbers. A "candle move" is how much this coin usually moves in one candle. Your seconds exits, max loss and rug alarm still apply.</p>` +
    `<button type="button" class="sf-btn" data-prime-reset>↺ Reset to defaults</button></details>`
  );
}
// Shows the saved numbers without redrawing, so the typing place isn't lost.
function primeSetSync(root) {
  for (const el of root.querySelectorAll("[data-prime]")) {
    const v = primeCfg[el.dataset.prime];
    el.value = Array.isArray(v) ? v[Number(el.dataset.i)] : v;
  }
  root.querySelector(".prime-note").textContent = primeNote();
}
function bindPrimeSet(box) {
  box.addEventListener(
    "toggle",
    (e) => {
      if (e.target.matches?.(".prime-set")) primeSetOpen = e.target.open;
    },
    true, // toggle doesn't bubble
  );
  box.addEventListener("change", (e) => {
    const root = e.target.closest?.(".prime-set");
    if (!root || !e.target.dataset.prime) return;
    const key = e.target.dataset.prime;
    const next = { ...primeCfg };
    if (e.target.dataset.i === undefined) next[key] = e.target.value;
    else {
      next[key] = [...primeCfg[key]];
      next[key][Number(e.target.dataset.i)] = e.target.value;
    }
    setPrimeCfg(next);
    primeSetSync(root);
  });
  box.addEventListener("click", (e) => {
    if (!e.target.closest("[data-prime-reset]")) return;
    setPrimeCfg(null);
    primeSetSync(e.target.closest(".prime-set"));
    toast("🔱 Prime Swing Pro is back on its default settings", "soft");
  });
}
function primeRun(p, rows) {
  const r = prime.primeSwingStrategy({ rows, cfg: primeCfg });
  if (r.buy) primeSignal = { pool: p.pool, at: Date.now(), plan: r.plan };
  const s = state.stops[stopId(paper.bookKey(), p.token.address)];
  if (!s?.prime || paper.tokenBalance(p.token.address) === 0n)
    return { ...r, sell: null };
  const px = Number(rows.at(-1)?.close);
  const sells = (s.tpHit || 0) + (s.heats || 0);
  r.steps.unshift({
    label: `HOLD ${prime.holdPct(sells, primeOf(s))}% of the trade`,
    state: "done",
    note: sells ? `${sells} slice${sells === 1 ? "" : "s"} sold` : "",
  });
  if (r.sell && r.sell.time * 1000 <= (s.at || 0)) r.sell = null;
  if (r.sell && s.primeAsked !== r.sell.time) {
    s.primeAsked = r.sell.time;
    saveStops();
    w1Prompt(
      s,
      px,
      (s.peak / s.entry - 1) * 100,
      "gave the opposite signal",
      "🔱 Prime Swing Pro",
    );
  }
  if (r.heat && s.tpHit >= 3) primeHeat(s, r.heat, px);
  return r;
}
// After the third target: another slice each time the move overheats.
async function primeHeat(s, heat, px) {
  if (checkingStops || !(px > s.entry)) return;
  if (heat.time * 1000 <= (s.at || 0) || heat.time <= (s.heatAt || 0)) return;
  checkingStops = true;
  const before = s.heatAt || 0;
  s.heatAt = heat.time;
  try {
    const done = await fireStop(s, false, px, {
      bps: prime.primeBps(primeOf(s)),
      label: `🪜 Overheated (${heat.why}): took ${primeOf(s).tpShare}% of the rest off`,
    });
    if (done === false) s.heatAt = before;
    else s.heats = (s.heats || 0) + 1;
    if (state.stops[stopId(s.book, s.token)]) saveStops();
  } finally {
    checkingStops = false;
  }
}

// 🏔 High-Cap Dip reads 5-minute candles whatever the chart shows, with the
// live price written into the last one. Coins that are too small, too thin or
// too new never cost a request.
const highFit = (p) =>
  highcap.coinCheck({
    mc: capOf(p),
    liq: p.liquidity,
    createdAt: p.createdAt,
  });
const highTried = new Map(); // pool -> last buy try
const highBars = new Map(); // pool -> { at, rows, busy }
function highFetch(p, prio) {
  const hit = highBars.get(p.pool) || { at: 0, rows: [], busy: null };
  if (hit.busy) return hit.busy;
  if (Date.now() - hit.at < (isSim() ? 2000 : 60_000))
    return Promise.resolve(hit.rows);
  hit.busy = data()
    .ohlcv(p.pool, highcap.HIGH_CAP.tf, p.side, prio)
    .then((rows) => {
      hit.rows = rows || [];
      hit.at = Date.now();
    })
    // A refused request is tried again after 15 s.
    .catch(() => (hit.at = Date.now() - 45_000))
    .then(() => {
      hit.busy = null;
      return hit.rows;
    });
  highBars.set(p.pool, hit);
  if (highBars.size > 200) highBars.delete(highBars.keys().next().value);
  return hit.busy;
}
function highCapRun(p) {
  let safety = null;
  let rows = [];
  if (!highFit(p).bad) {
    const safe = rugCache.get(p.token.address);
    safety = safe?.res || null;
    if (
      (!safe || Date.now() - safe.at > 120_000) &&
      Date.now() - (smallAsked.get(p.pool) || 0) > 10_000
    ) {
      smallAsked.set(p.pool, Date.now());
      rugGate(p)
        .then(() => queueMicrotask(runStrategy))
        .catch(() => {});
    }
    const had = highBars.get(p.pool)?.at || 0;
    highFetch(p, 0).then(() => {
      if (
        state.selected?.pool === p.pool &&
        (highBars.get(p.pool)?.at || 0) !== had
      )
        queueMicrotask(runStrategy);
    });
    rows = highcap.withLive(
      highBars.get(p.pool)?.rows || [],
      Number(lastRows.at(-1)?.close) || Number(p.priceUsd),
      Date.now() / 1000,
    );
  }
  return highcap.highCapStrategy({
    rows,
    mc: capOf(p),
    liq: p.liquidity,
    createdAt: p.createdAt,
    safety,
  });
}
const smallAsked = new Map(); // pool -> last safety request
// A spike and its dip take minutes, longer than a 1s chart shows, so on the
// 1s-2s charts PWE Small Fry reads 5s candles: from the coin's live trades, or in
// the simulator from its price path.
const small5s = new Map(); // simulated pool -> { at, rows }
function smallRows(p, rows) {
  if (["5s", "15s", "30s", "1m", "2m", "5m"].includes(state.tf)) return rows;
  if (!p.sim) return signals.candlesFromTrades([...state.tradeBuf.values()], 5);
  const hit = small5s.get(p.pool);
  if (!hit || Date.now() - hit.at > 2000) {
    small5s.set(p.pool, { at: Date.now(), rows: hit?.rows || [] });
    sim
      .ohlcv(p.pool, "5s")
      .then((rs) => {
        small5s.set(p.pool, { at: Date.now(), rows: rs });
        if (state.selected?.pool === p.pool) queueMicrotask(runStrategy);
      })
      .catch(() => {});
  }
  return hit?.rows || [];
}

// 📐 0.786 entry (Eugenius, 2026-12-20: "on the auto trading can you enter
// the trade upon a fibonacci of .785"): with Auto on, the coin on screen
// gets a practice buy when price dips to the 0.786 retracement of the last
// climb (not under 0.886) and a green candle closes back at 0.786. Opt-in.
const fib786Seen = new Set();
let fib786Busy = false;
async function fib786Tick() {
  if (soloStrat() || quietFor("elliott")) return; // no announcements it would refuse
  const p = state.selected;
  if (!state.fib786 || !autoLive() || !p || fib786Busy) return;
  if (paper.tokenBalance(p.token.address) > 0n)
    return (fireNote.fib = "already holding");
  if (!grReady(p)) return (fireNote.fib = "code not GR");
  // Read on 1s candles from the live trades (his "use the 1s timing"),
  // whatever the chart shows; the chart's candles if trades are thin.
  const sec = signals.candlesFromTrades([...state.tradeBuf.values()], 1);
  const rows = (sec.length >= 8 ? sec : lastRows).filter((r) => r.close > 0);
  if (rows.length < 8) return (fireNote.fib = `only ${rows.length} 1s candles`);
  const plan = fibm.fibPlan(rows, 300);
  const t = fibm.touch786(rows, plan);
  if (!t?.touched)
    return (fireNote.fib = plan ? "no dip to 0.786 yet" : "no swing yet");
  // 📐 + 📈 together (Eugenius, 2026-12-20: "keep the .786% and EMA buy work
  // together"): after the dip to 0.786, buy when price is back over the
  // EMA 34 on the same 1s candles (the EMA buy signal), not on the bounce alone.
  const k34 = 2 / 35;
  let e34 = rows[0].close;
  for (const r of rows) e34 = r.close * k34 + e34 * (1 - k34);
  const lastPx = rows[rows.length - 1].close;
  if (!(t.ready && lastPx > e34))
    return (fireNote.fib = t.ready
      ? "at 0.786, waiting for price over EMA 34"
      : "at 0.786, waiting for a green candle");
  fireNote.fib = "ready: buying";
  const key = `${p.pool}:${plan.highTime}`;
  if (fib786Seen.has(key)) return;
  fib786Seen.add(key);
  const ml = stratMarks.get(p.pool) || [];
  ml.push({ ts: rows[rows.length - 1].time, text: "📐📈 0.786 + EMA · BUY" });
  stratMarks.set(p.pool, ml.slice(-20));
  notify(
    `📐📈 ${p.token.symbol} dipped to the 0.786 Fibonacci (${fmtPrice(t.level)}) and is back over the EMA 34. Stop under 0.886 (${fmtPrice(t.stop)}). Practice only`,
    "signal",
  );
  fib786Busy = true;
  try {
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on 📐 Fibonacci 0.786 (${fmtPrice(t.level)}, 1s candles)`,
      { early: true },
    );
    if (paper.tokenBalance(p.token.address) > 0n) tfHoldStart(p, "2s", 60_000);
  } finally {
    fib786Busy = false;
  }
}

// 🌊 Wave-0 fast buy (Eugenius, 2026-12-20: "when auto trader activates make
// sure it is on a buy side with elliott wave 0 ... buy it as soon as possible
// no matter what because i recognize the pattern with a volume strength").
// Elliott wave-1 mode + Auto on: once point 0 is placed (fresh swing low),
// price is still within the buy area above it, the last candle is green and
// volume is strong (last 3 candles ≥ 1.3× the 10 before, or buyers ≥ 55% of
// the last minute's trades), Auto makes a practice buy at once. It skips the
// scorecard, the longer timeframes, Pakwone, the color rule and the patterns.
// It keeps the safety (rug) check, the open-trade slots and the PWE-coin
// rule. The reasons are shown, spoken and told by the podcast.
const WAVE0_NEAR_PCT = 10; // buy area: up to 10% above point 0
const wave0Seen = new Set();
let wave0Busy = false;
let wave0Last = null; // last explanation, for window.pweWave0()
// 🔥 Why each buy trigger is waiting on the coin on screen (window.pweFire()).
const fireNote = {
  wave0: "not checked yet",
  fib: "not checked yet",
  micro: "Micro strategy not picked",
  call: "no PWE CALL yet",
};
window.pweFire = () => ({
  chart: { tf: state.tf, lock: state.tfLock, rows: chartRows.length },
  reads:
    lastRows.length > 1
      ? Math.min(...lastRows.slice(1).map((r, i) => r.time - lastRows[i].time))
      : null, // seconds per candle
  coin: state.selected?.token.symbol,
  code: state.selected ? pakFor(state.selected)?.code || "–" : "–",
  tf: state.tf,
  rows: lastRows.length,
  open: paper.holdings().filter((h) => h.amount > 0n).length,
  max: autoMaxOpen(),
  review: needsReview(),
  step: lastStrat?.title || "",
  ...fireNote,
  why: window.pweWhy(),
  flow: fireNote.flow,
});
window.pweWave0 = () => wave0Last;
// 🧭 GR first: triggers stay quiet on coins the GR rule would refuse.
const grReady = (p) => !state.pakAlways || longOk(pakFor(p)?.code);
function wave0Volume(rows) {
  const v = rows.map((r) => r.volume || 0);
  const n = v.length;
  if (n < 6) return { x: null };
  const now = (v[n - 1] + v[n - 2] + v[n - 3]) / 3;
  const prior = v.slice(Math.max(0, n - 13), n - 3);
  const avg = prior.length
    ? prior.reduce((a, b) => a + b, 0) / prior.length
    : 0;
  return { x: avg > 0 ? now / avg : null };
}
function wave0BuyShare() {
  const since = Date.now() - 60_000;
  let b = 0;
  let s = 0;
  for (const t of state.tradeBuf.values()) {
    if (Date.parse(t.time) < since) continue;
    if (t.kind === "buy") b += t.usd || 0;
    else if (t.kind === "sell") s += t.usd || 0;
  }
  return b + s > 0 ? b / (b + s) : null;
}
// 🔬 Micro pullback (Eugenius, 2026-12-20: "on micro strategy the candle may
// retrace down to the 34 ema and bounce and that is considered pull back and
// reinitiate to go long ... when it goes lower than both 34 and 84 then close
// it fully 100% sell"). Lines are the chart's EMA 34 and EMA 89.
const MICRO_TOUCH = 0.003; // a low within 0.3% of EMA 34 counts as a touch
function microEmas(rows) {
  const closed = rows.slice(0, -1).filter((r) => r.close > 0);
  if (closed.length < 20) return null;
  const c = closed.map((r) => r.close);
  const e34 = scalpm.emaSeries(c, 34);
  const e89 = scalpm.emaSeries(c, 89);
  return { closed, e34, e89 };
}
// Pullback re-entry: one of the last 3 closed candles dipped to EMA 34,
// the last closed candle is green and closed back over EMA 34, and EMA 34
// is still over EMA 89 (the trend is up).
function microPullRead(rows) {
  const m = microEmas(rows);
  if (!m) return null;
  const { closed, e34, e89 } = m;
  const n = closed.length;
  const last = closed[n - 1];
  let touched = false;
  for (let i = Math.max(0, n - 3); i < n; i++)
    if (closed[i].low <= e34[i] * (1 + MICRO_TOUCH)) touched = true;
  const green = last.close > last.open || last.close > closed[n - 2].close;
  return {
    ok: touched && green && last.close > e34[n - 1] && e34[n - 1] > e89[n - 1],
    touched,
    green,
    over: last.close > e34[n - 1],
    up: e34[n - 1] > e89[n - 1],
    time: last.time,
    e34: e34[n - 1],
  };
}
// Full exit: the last closed candle closed under both EMA 34 and EMA 89.
function microUnderBoth(rows) {
  const m = microEmas(rows);
  if (!m) return null;
  const n = m.closed.length;
  const c = m.closed[n - 1].close;
  return c < m.e34[n - 1] && c < m.e89[n - 1]
    ? { close: c, e34: m.e34[n - 1], e89: m.e89[n - 1] }
    : null;
}
const microPullSeen = new Set();
let microPullBusy = false;
async function microPullTick(p, rows) {
  if (state.strategy !== "micro" || !autoLive() || microPullBusy) return;
  if (paper.tokenBalance(p.token.address) > 0n) return;
  const r = microPullRead(rows);
  if (!r) return (fireNote.micro = "not enough candles for EMA 34/89");
  if (!r.ok)
    return (fireNote.micro = !r.up
      ? "EMA 34 under EMA 89 (no uptrend)"
      : !r.touched
        ? "waiting for a pullback to EMA 34"
        : !r.over
          ? "at EMA 34, waiting to close back over it"
          : "at EMA 34, waiting for a green candle");
  if (!grReady(p)) return (fireNote.micro = "pullback ready, code not GR");
  const key = `${p.pool}:${r.time}`;
  if (microPullSeen.has(key)) return;
  microPullSeen.add(key);
  fireNote.micro = "ready: buying";
  const ml = stratMarks.get(p.pool) || [];
  ml.push({ ts: r.time, text: "🔬 PULLBACK · BUY" });
  stratMarks.set(p.pool, ml.slice(-20));
  notify(
    `🔬 Micro pullback on ${p.token.symbol}: dipped to EMA 34 (${fmtPrice(r.e34)}) and bounced green. Practice only`,
    "signal",
  );
  microPullBusy = true;
  try {
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on 🔬 Micro pullback to EMA 34`,
      { early: true },
    );
  } finally {
    microPullBusy = false;
  }
}

async function wave0Tick(p, r, rows) {
  if (soloStrat() || quietFor("elliott")) return; // no announcements it would refuse
  if (!state.wave0 || !autoLive() || wave0Busy) return;
  if (
    !state.myExits &&
    (state.strategy !== "elliott" || state.elliottMode !== "w1")
  )
    return;
  if (r?.sell) return (fireNote.wave0 = "strategy says SELL");
  if (rows.length < 4) return (fireNote.wave0 = `only ${rows.length} candles`);
  if (paper.tokenBalance(p.token.address) > 0n)
    return (fireNote.wave0 = "already holding");
  if (!grReady(p)) return (fireNote.wave0 = "code not GR");
  // Point 0: the lowest low of the last 30 candles, with at least one
  // candle after it (the Elliott card needs two; this buys a candle sooner).
  const win = rows.slice(-30);
  let lo = 0;
  for (let i = 1; i < win.length; i++) if (win[i].low <= win[lo].low) lo = i;
  if (lo > win.length - 2 || !(win[lo].low > 0))
    return (fireNote.wave0 = "point 0 not placed (new low on the last candle)");
  const z = { time: win[lo].time, price: win[lo].low };
  const last = rows[rows.length - 1];
  const rise = (last.close / z.price - 1) * 100;
  if (!(rise >= 0 && rise <= WAVE0_NEAR_PCT))
    return (fireNote.wave0 = `price +${rise.toFixed(1)}% over point 0 (buy area ≤${WAVE0_NEAR_PCT}%)`);
  if (!(last.close >= last.open)) return (fireNote.wave0 = "last candle red");
  const vol = wave0Volume(rows);
  const share = wave0BuyShare();
  const volOk =
    (vol.x !== null && vol.x >= 1.3) || (share !== null && share >= 0.55);
  if (!volOk)
    return (fireNote.wave0 = `volume weak (${vol.x === null ? "–" : vol.x.toFixed(1) + "×"}, buyers ${share === null ? "–" : Math.round(share * 100) + "%"})`);
  fireNote.wave0 = "ready: buying";
  const key = `${p.pool}:${z.time}`;
  if (wave0Seen.has(key)) return;
  wave0Seen.add(key);
  const bird = birdMomentum(rows);
  const why = [
    `point 0 placed at ${fmtPrice(z.price)}`,
    `price +${rise.toFixed(1)}% above 0 on a green candle`,
    vol.x !== null ? `volume ${vol.x.toFixed(1)}× the candles before` : null,
    share !== null
      ? `buyers ${Math.round(share * 100)}% of the last minute`
      : null,
    bird?.m > 0 ? "hummingbird green" : null,
  ].filter(Boolean);
  wave0Last = { symbol: p.token.symbol, at: new Date().toISOString(), why };
  const ml = stratMarks.get(p.pool) || [];
  ml.push({ ts: last.time, text: "🌊 WAVE 0 · BUY" });
  stratMarks.set(p.pool, ml.slice(-20));
  notify(
    `🌊 Wave 0 buy on ${p.token.symbol}: ${why.join(", ")}. Skipped the scorecard and slow checks; the safety check still ran. ${autoRecord().text}.`,
    "signal",
  );
  podcastEvent(
    `${p.token.symbol} wave 0 buy: ${why.slice(0, 3).join(", ")}`,
    "buy",
  );
  wave0Busy = true;
  try {
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on 🌊 wave 0: ${why.join(", ")}`,
      {
        early: true,
      },
    );
  } finally {
    wave0Busy = false;
  }
}

function runStrategy() {
  renderErp();
  const p = state.selected;
  const S = strategies.STRATEGIES[state.strategy] || null;
  const on = !!S;
  $("strat").hidden = !on;
  if (S) $("strat-title").textContent = S.label;
  clearStratLines();
  lastPlan = null;
  const eng = engine();
  const sopho = runSophonics(eng);
  $("wave-demo-open").hidden = state.strategy !== "elliott";
  if (!on || !p) {
    emit("strategy", { pool: p, result: null, fixed: !!eng.fixed });
    showCall("scout", sopho, eng);
    // Custom strategy in Multi-level mode: auto buys on 5m pullback signals,
    // only while the longer timeframes trend up.
    const last = eng.setups[eng.setups.length - 1];
    // Memecoins fire in seconds (Eugenius, 2026-12-19): the slow 15m-1h
    // ladder no longer blocks Auto; it is shown for reading only.
    if (p && eng.fixed && last?.signal) maybeAutoBuy(last, eng.rows);
    if (p) drawGuide();
    return;
  }
  const rows = eng.rows;
  const L = lastLaunch?.pool === p.pool ? lastLaunch : null;
  const mtfArg = mtfOn()
    ? lastMtf
      ? { ...lastMtf, doubles: lastMtf.doubles.length, info: true }
      : { agree: "none", up: 0, total: 0, doubles: 0, info: true }
    : null;
  const common = {
    rows,
    score: L ? L.score : null,
    reviewScore: state.launch.reviewScore,
    reviewed: state.reviewed.includes(p.token.address),
    mtf: mtfArg,
  };
  const r =
    state.strategy === "elliott"
      ? waveMode()
        ? waveRun(p)
        : strategies.elliottWave({ ...common, mode: state.elliottMode })
      : state.strategy === "breakout"
        ? strategies.atrBreakout(common)
        : state.strategy === "micro"
          ? microRun(p, common)
          : state.strategy === "pattern"
            ? strategies.patternStrategy({
                ...common,
                hist: autoPat().histKey.startsWith(`${p.pool}|`)
                  ? autoPat().hist
                  : {},
              })
            : state.strategy === "smallport"
              ? smallPortRun(p, rows)
              : state.strategy === "highcap"
                ? highCapRun(p)
                : state.strategy === "primeswing"
                  ? primeRun(p, rows)
                  : state.strategy === "greenonly"
                    ? greenRun(p, rows)
                    : strategy.hummingbird({
                        rows,
                        setups: eng.setups,
                        launch: L?.ev || null,
                        flashes: eng.flashes,
                        ha: rows.length ? ct.heikinAshi(rows.slice(-3)) : [],
                        score: L ? L.score : null,
                        reviewScore: state.launch.reviewScore,
                        reviewed: state.reviewed.includes(p.token.address),
                        sopho,
                        mtf: mtfArg,
                      });
  emit("strategy", { pool: p, result: r, fixed: !!eng.fixed });
  wave0Tick(p, r, rows);
  microPullTick(p, rows);
  lastStrat = {
    pool: p.pool,
    title: r.title,
    steps: r.steps,
    phase: r.phase,
    sell: r.sell || null,
  };
  const BL = r.buyLabel || S.buyLabel;
  showCall(r.phase, sopho, eng);
  $("strat-phase").textContent = eng.onChart
    ? r.title
    : `${r.title} · ${eng.tf}`;
  $("strat-phase").className = `strat-phase ${r.phase}`;
  $("strat-note").textContent = r.note;
  const icon = { done: "✅", wait: "⏳", fail: "❌", todo: "○" };
  $("strat-steps").innerHTML = r.steps
    .map(
      (st) =>
        `<li class="${st.state}"><span>${icon[st.state]}</span><span>${esc(st.label)}${st.note ? ` <small>· ${esc(st.note)}</small>` : ""}</span></li>`,
    )
    .join("");
  $("strat-plan").hidden = !r.plan;
  $("strat-buy").hidden = !r.buy;
  $("strat-buy").textContent =
    `${S.label.split(" ")[0]} Practice buy ${tradeSize()} ${nativeSym()} (${BL})`;
  if (waveMode()) drawFullWave(r);
  else drawWaveNumbers(r.plan?.waves, eng.onChart);
  // 🌊 End of wave 1: SELL mark on the chart, once per signal; an open
  // practice trade on this coin closes through the first-wave exit.
  if (r.sell) {
    const key = `${p.pool}:sell:${r.sell.time}`;
    if (!state.announced.has(key)) {
      state.announced.add(key);
      const ml = stratMarks.get(p.pool) || [];
      ml.push({ ts: r.sell.time, text: r.sell.label, sell: true });
      stratMarks.set(p.pool, ml.slice(-20));
      notify(`${r.sell.label} on ${p.token.symbol}`, "signal");
      quantum?.flash("sell", r.sell.label);
      setTimeout(() => waveFast(), 0);
    }
  }
  if (!r.plan) {
    drawGuide();
    return;
  }
  const P = orderPlan(r.plan, rows);
  lastPlan = { pool: p.pool, plan: P };
  const V = moveNow() || P; // what the chart shows
  const green = state.strategy === "greenonly";
  $("strat-plan").innerHTML = [
    ["Entry", V.entry],
    ...(green
      ? []
      : [
          ["TP1", V.tp1],
          ["TP2", V.tp2],
          ["TP3", V.tp3],
          ...(planTp4(V) ? [["TP4 extended", planTp4(V)]] : []),
        ]),
    ["Stop loss", V.stop],
  ]
    .map(
      ([k, v]) =>
        `<div><small>${k}</small><b>${v ? fmtPrice(v) : green ? "off" : "none: doesn't pay"}</b></div>`,
    )
    .join("")
    .concat(
      `<div class="entry-time"><small>Entry time</small><b>${
        V.entryTime ? clock(V.entryTime * 1000) : "waiting"
      }</b></div>`,
    );
  if (candles) stratLines = drawStrategyOverlay(P, S, V);
  if (r.buy) {
    // 🟢 Its entry moves with the forming candle: one signal per candle.
    const key = `${p.pool}:${state.strategy}:${green ? P.entryTime : P.entry}`;
    if (!state.announced.has(key)) {
      state.announced.add(key);
      const icon = S.label.split(" ")[0];
      const ts = lastRows.at(-1)?.time ?? Math.floor(Date.now() / 1000);
      const ml = stratMarks.get(p.pool) || [];
      ml.push({ ts, text: `${icon} ${BL.toUpperCase()} · BUY` });
      stratMarks.set(p.pool, ml.slice(-20));
      notify(
        `${icon} ${S.label.replace(/^\S+ /, "")} ${BL.toUpperCase()} on ${p.token.symbol}: buy signal`,
        "signal",
      );
      quantum?.flash("buy", `${icon} ${BL.toUpperCase()}`);
      const y = candles?.priceToCoordinate(P.entry);
      if (Number.isFinite(y) && state.strategy === "hummingbird")
        bird?.dart(y - 20);
      // 🔓 Gates released: the scorecard is advice for 🎒 PWE Small Fry too.
      const advice = soloStrat() && state.gatesOff;
      if (autoLive() && needsReview() && !advice)
        autoWhy.push({
          t: Date.now(),
          why: `⏸ ${p.token.symbol} scorecard ${state.gate?.total ?? "?"}/100: review before a strategy buy`,
        });
      else if (autoLive())
        practiceBuyNow(
          tradeSize(),
          `Auto practice buy on ${S.label.replace(/^\S+ /, "")} ${BL}`,
        );
    } else if (
      // 🏔 A floor lasts for many minutes, so a buy that was held back (sell
      // mode, no free slot) gets another try while the setup is still there.
      // 🔱 A band break lasts three candles: the retry is faster.
      // 🟢 So does a green hit.
      (highOnly() || primeOnly() || greenOnly()) &&
      autoLive() &&
      Date.now() - (highTried.get(p.pool) || 0) >
        (highOnly() ? 10_000 : 1000) &&
      paper.tokenBalance(p.token.address) === 0n
    ) {
      highTried.set(p.pool, Date.now());
      practiceBuyNow(
        tradeSize(),
        `Auto practice buy on ${S.label.replace(/^\S+ /, "")} ${BL}`,
      );
    }
  }
}

// The full wave's numbers and levels on the chart.
function drawFullWave(r) {
  if (!candles || !chartRows.length) return;
  const snap = (t) => chartRows.findLast((b) => b.time <= t)?.time;
  const wm = (r.waves || [])
    .map((w) => ({
      time: snap(w.time),
      position: w.low ? "belowBar" : "aboveBar",
      color: "#60a5fa",
      shape: "circle",
      text: `(${w.n})`,
    }))
    .filter((w) => w.time !== undefined);
  showMarkers([...baseMarkers, ...wm]);
  if (!state.stratOverlay) return;
  const look = {
    buy: ["#22c55e", `🌊 Buy ${state.waveBack}%`],
    target: ["#f472b6", "🌊 Wave 3 target"],
    stop: ["#f5c04a", "🌊 Trailing stop"],
  };
  stratLines = (r.lines || []).map((l) =>
    candles.createPriceLine({
      price: l.price,
      color: look[l.kind][0],
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: look[l.kind][1],
    }),
  );
}

let sellDemo = null;
function bindWave() {
  const back = $("wave-back");
  const step = $("wave-step");
  back.value = String(state.waveBack);
  step.value = String(state.waveStep);
  back.addEventListener("change", () => {
    state.waveBack = Number(back.value);
    store.set("pwe.wave.back", state.waveBack);
    runSignals(chartRows);
  });
  step.addEventListener("change", () => {
    state.waveStep = Number(step.value);
    store.set("pwe.wave.step", state.waveStep);
    runSignals(chartRows);
  });
  const show = () => {
    back.hidden = !waveMode();
    step.hidden = !waveMode() || state.elliottMode !== "quick";
  };
  $("elliott-mode").addEventListener("change", () => {
    show();
    runSignals(chartRows);
  });
  $("strategy").addEventListener("change", show);
  show();
  sellDemo = initSellDemo($("wave-demo"), {
    store,
    wallet: {
      on: () => state.simWallets,
      toggle: () => {
        const b = document.querySelector("#tf-float [data-simwallets]");
        if (b) return b.click();
        state.simWallets = !state.simWallets;
        store.set("pwe.simWallets", state.simWallets);
        simWalletsChanged();
      },
    },
  });
  $("wave-demo-open").addEventListener("click", () =>
    sellDemo.open({
      plan: "wave",
      ...(waveMode()
        ? {
            speed: state.elliottMode,
            back: state.waveBack,
            step: state.waveStep,
          }
        : {}),
    }),
  );
  $("sell-demo-open").addEventListener("click", () => sellDemo.open());
}

// 🧪 The 12 creator, developer and trader practices. ?practices opens them.
function bindPractices() {
  const lab = initPracticeLab($("practice-lab"), {
    store,
    button: $("practices-btn"),
  });
  if (/[?&#]practices\b/.test(location.search + location.hash)) lab.open();
}

// ⚡ The launch racer. ?launch-racer opens it.
function bindLaunchRace() {
  const desk = initLaunchDesk($("launch-race"), {
    store,
    button: $("launch-race-btn"),
    frozen,
  });
  if (/[?&#]launch-racer\b/.test(location.search + location.hash)) desk.open();
}

function bindStrategy() {
  $("renko-trend").addEventListener("click", () => {
    state.renkoTrend = !state.renkoTrend;
    store.set("pwe.renkoTrend", state.renkoTrend);
    drawRenkoTrend(chartRows);
  });
  $("strat-overlay").checked = state.stratOverlay;
  $("strat-overlay").addEventListener("change", () => {
    state.stratOverlay = $("strat-overlay").checked;
    store.set("pwe.stratOverlay", state.stratOverlay);
    runSignals(chartRows);
    runLaunch();
  });
  if (store.get("pwe.strategy", null) === null) applyStrategyPreset();
  const em = $("elliott-mode");
  em.value = state.elliottMode;
  em.hidden = state.strategy !== "elliott";
  em.addEventListener("change", () => {
    state.elliottMode = em.value;
    store.set("pwe.elliott.mode", em.value);
    runStrategy();
  });
  $("strategy").value = state.strategy;
  setTimeout(bindWave, 0); // after the handler below has set the strategy
  $("strategy").addEventListener("change", () => {
    state.strategy = $("strategy").value;
    store.set("pwe.strategy", state.strategy);
    if (state.strategy === "greenonly") greenPicked();
    $("elliott-mode").hidden = state.strategy !== "elliott";
    if (state.strategy === "hummingbird") {
      applyStrategyPreset();
      toast("🐦 PWE Hummingbird Hover preset applied", "soft");
    } else if (strategies.STRATEGIES[state.strategy]?.stops) {
      state.stopCfg = {
        ...state.stopCfg,
        ...strategies.STRATEGIES[state.strategy].stops,
      };
      store.set("pwe.stopcfg", state.stopCfg);
      refreshStopUi();
      toast(`${strategies.STRATEGIES[state.strategy].label} selected`, "soft");
    }
    runSignals(chartRows);
    drawStopLine();
  });
  $("strat-buy").addEventListener("click", () =>
    practiceBuyNow(
      tradeSize(),
      `Practice buy on ${strategies.STRATEGIES[state.strategy]?.label || "strategy"} signal`,
    ),
  );
  // The hummingbird hovers by the latest price.
  bird = new Bird($("chart-area"), () => {
    const last = chartRows[chartRows.length - 1];
    const chartEl = $("chart");
    if (!last || !candles || chartEl.offsetParent === null) return null;
    const y = candles.priceToCoordinate(last.close);
    // Just right of the latest candle, in the empty gap, never over it.
    const lx = chart.timeScale().logicalToCoordinate(shownCount - 1);
    const paneW = chart.timeScale().width();
    const x = Number.isFinite(lx)
      ? Math.min(paneW - 60, Math.max(lx + 26, 40))
      : chartEl.clientWidth - 140;
    return { x, y };
  });
  // Analysis laps: the closes of the last 24 candles, in chart pixels.
  bird.getPath = () => {
    const chartEl = $("chart");
    if (!candles || chartEl.offsetParent === null || !chartRows.length)
      return null;
    const shownRows = shownRenko || chartRows;
    const pts = [];
    for (const r of shownRows.slice(-24)) {
      const x = chart.timeScale().timeToCoordinate(r.time);
      const y = candles.priceToCoordinate(r.close);
      if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
    }
    return pts;
  };
  const showBird = () => {
    bird.setEnabled(state.birdOn);
    $("bird-toggle").setAttribute("aria-pressed", String(state.birdOn));
    $("bird-toggle").classList.toggle("off", !state.birdOn);
  };
  showBird();
  $("bird-toggle").addEventListener("click", () => {
    state.birdOn = !state.birdOn;
    store.set("pwe.bird", state.birdOn);
    showBird();
  });
}

// 📣 PWE CALL +3 or higher on a GR coin is its own Auto buy trigger (timed
// on the same 1s candles); the 🧱 Renko trend check, slots and safety check
// still apply. −3 or lower never buys; closing stays with his exit rules
// (red bird, trailing stop, rug watch, 💰 SELL NOW).
const CALL_BUY_MIN = 3;
function strictLabel() {
  return `✅ Confirmed ${state.strictAll ? "3/3" : "2/3"}`;
}
let lastCallPts = null; // { pool, call, points } of the PWE CALL on screen
const callBuySeen = new Set();
let callBuyBusy = false;
async function callBuyTick(p, r) {
  if (soloStrat() || quietFor("hummingbird")) return; // no announcements it would refuse
  fireNote.call =
    r.call === "long" && r.points >= CALL_BUY_MIN
      ? `LONG +${r.points}`
      : `${r.call.toUpperCase()} ${r.points >= 0 ? "+" : ""}${r.points} (needs LONG +${CALL_BUY_MIN})`;
  if (!state.callBuy || !autoLive() || callBuyBusy) return;
  // With ✅ all 3 required, +3 is a check, not a trigger. With 2 of 3 it
  // fires and practiceBuyNow then needs the Renko trend green too.
  if (state.strictBuy && state.strictAll) return;
  if (!(r.call === "long" && r.points >= CALL_BUY_MIN)) return;
  if (paper.tokenBalance(p.token.address) > 0n || !grReady(p)) return;
  const t = lastRows.at(-1)?.time ?? 0;
  const key = `${p.pool}:${Math.floor(t / 5)}`; // once per 5 s window
  if (callBuySeen.has(key)) return;
  callBuySeen.add(key);
  const ml = stratMarks.get(p.pool) || [];
  ml.push({ ts: t, text: `📣 CALL +${r.points} · BUY` });
  stratMarks.set(p.pool, ml.slice(-20));
  notify(
    `📣 PWE CALL LONG +${r.points} on ${p.token.symbol} (GR): ${r.reasons
      .filter((x) => x.n > 0)
      .slice(0, 2)
      .map((x) => x.why)
      .join(", ")}. Practice only`,
    "signal",
  );
  callBuyBusy = true;
  try {
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on 📣 PWE CALL LONG +${r.points}`,
      { early: true },
    );
  } finally {
    callBuyBusy = false;
  }
}

// ⚡ Flow buy (Eugenius, 2026-12-21: "why is it taking so long to come up
// with a trade"): GeckoTerminal candles often don't arrive within Auto's look,
// so decide from the live order flow instead: DEX Screener's 5-minute buys vs
// sells and move (refreshed every 10 s), or PumpPortal's live trades on
// pump.fun coins. Sell mode, slots and the safety check still apply.
const FLOW = { minBuys: 15, ratio: 1.5, minM5: 3, maxM5: 150 };
const flowSeen = new Map(); // pool -> last try
let flowBusy = false;
function flowRead(p) {
  const pb = pumpStats.has(p.token.address) ? pumpBurst(p.token.address) : null;
  if (pb && pb.buys >= 4)
    return pb.buyers >= 3 && pb.buys >= pb.sells * FLOW.ratio
      ? {
          ok: true,
          why: `${pb.buys} buys / ${pb.sells} sells from ${pb.buyers} wallets in 60 s (PumpPortal live)`,
        }
      : { ok: false, why: `live flow ${pb.buys} buys / ${pb.sells} sells` };
  const t = p.txns?.m5 || {};
  const buys = Number(t.buys) || 0;
  const sells = Number(t.sells) || 0;
  const m5 = Number(p.change?.m5);
  if (buys < FLOW.minBuys)
    return { ok: false, why: `only ${buys} buys in 5 min` };
  if (buys < sells * FLOW.ratio)
    return { ok: false, why: `${buys} buys vs ${sells} sells in 5 min` };
  if (!(m5 >= FLOW.minM5)) return { ok: false, why: `5m move ${fmtPct(m5)}` };
  if (m5 > FLOW.maxM5)
    return { ok: false, why: `already +${m5.toFixed(0)}% in 5 min` };
  return {
    ok: true,
    why: `${buys} buys / ${sells} sells in 5 min, ${fmtPct(m5)}`,
  };
}
async function flowBuyTick() {
  if (soloStrat() || quietFor("micro")) return; // no announcements it would refuse
  const p = state.selected;
  if (!p || !state.flowBuy || !autoLive() || flowBusy) return;
  if (paper.tokenBalance(p.token.address) > 0n) return;
  const now = Date.now();
  if (now - (flowSeen.get(p.pool) || 0) < 30_000) return;
  const r = flowRead(p);
  fireNote.flow = r.why;
  if (!r.ok) return;
  flowSeen.set(p.pool, now);
  flowBusy = true;
  try {
    const ml = stratMarks.get(p.pool) || [];
    ml.push({
      ts: lastRows.at(-1)?.time ?? Math.floor(now / 1000),
      text: "⚡ FLOW · BUY",
    });
    stratMarks.set(p.pool, ml.slice(-20));
    await practiceBuyNow(
      tradeSize(),
      `Auto practice buy on ⚡ Flow: ${p.token.symbol} ${r.why}`,
      { early: true },
    );
  } finally {
    flowBusy = false;
  }
}

// ---------- PWE Call: one overall call from every signal ----------
let lastCall = null;
function showCall(phase, sopho, eng = engine()) {
  const p = state.selected;
  const box = $("pwe-call");
  const rows = eng.rows;
  box.hidden = !p || rows.length < 5;
  if (box.hidden) return drawWatermark("neutral");
  const c = p.change || {};
  const r = strategy.overallCall({
    phase,
    flashes: eng.flashes,
    rows,
    ha: ct.heikinAshi(rows.slice(-4)).slice(-2),
    momentum: Number(c.m5 ?? c.h1 ?? 0),
    sophoScore: sopho ? sopho.score : null,
    volumeRising: !!lastSopho?.volume?.rising,
    mtf: mtfOn()
      ? lastMtf
        ? {
            ...lastMtf,
            nearDoubles: lastMtf.doubles.filter((d) => d.near).length,
            info: true,
          }
        : { agree: "none", up: 0, down: 0, total: 0, info: true }
      : null,
  });
  const text = {
    long: "🟢 LONG",
    sell: "🔴 SELL",
    wait: "⏳ WAIT",
    review: "⏸ REVIEW",
  }[r.call];
  box.className = `pwe-call ${r.call}`;
  $("pwe-call-v").textContent =
    `${text} ${r.points >= 0 ? "+" : ""}${r.points}`;
  $("pwe-call-why").innerHTML = r.reasons.length
    ? r.reasons
        .slice(0, 4)
        .map(
          (x) =>
            `<li class="${x.n > 0 ? "plus" : "minus"}">${x.n > 0 ? "+" : ""}${x.n} ${esc(x.why)}</li>`,
        )
        .join("")
    : `<li>No strong signals yet</li>`;
  // Announce a change to LONG or SELL once per candle.
  const key = `${p.pool}:${r.call}`;
  if (lastCall && lastCall !== key && (r.call === "long" || r.call === "sell"))
    notify(
      `${text} call on ${p.token.symbol}: ${r.reasons
        .slice(0, 2)
        .map((x) => x.why)
        .join(", ")}`,
      r.call === "long" ? "signal" : "sell",
    );
  lastCall = key;
  lastCallPts = { pool: p.pool, call: r.call, points: r.points };
  callBuyTick(p, r);
  const holding = paper
    .holdings()
    .some((h) => h.amount > 0n && h.address === p.token.address);
  drawWatermark(
    r.call === "long"
      ? "long"
      : r.call === "sell"
        ? "short"
        : holding
          ? "long"
          : "neutral",
  );
}

// The coin's name, large, behind the candles: green when the call (or an open
// practice position) is long, red when it says sell/short, grey otherwise.
let wmSide = "neutral";
const WM_RGB = {
  long: "16, 150, 96",
  short: "190, 40, 48",
  neutral: "120, 140, 140",
};
// 7 shades like the candles: white → green going long, white → red going
// short, by the momentum of the candles on screen. The call (▲/▼) picks the
// colour family when there is one; otherwise momentum does.
function wmColor(side, a) {
  const rows = (candles?.data?.() || []).filter((r) => r.close != null);
  if (!state.candleShades || rows.length < 6)
    return `rgba(${WM_RGB[side]}, ${side === "neutral" ? a * 0.6 : a})`;
  const m = momentumSeries(rows.slice(-40)).at(-1) || 0;
  const long = side === "long" || (side === "neutral" && m >= 0);
  const lvl = shadeLevel(long, m);
  const hex = (long ? GREEN : RED)[state.chartLight ? Math.max(3, lvl) : lvl];
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
function paintWmAuto() {
  const t = document.querySelector("#chart-wm .wm-auto");
  if (!t) return;
  const on = !!state.sig.auto;
  t.classList.toggle("on", on);
  t.textContent = frozen()
    ? "❄️ Frozen"
    : on
      ? "● Active Auto Trading"
      : "○ Off Auto Trading";
}
function drawWatermark(side = wmSide) {
  wmSide = side;
  if (!chart) return;
  const p = state.selected;
  const a = Math.min(100, Math.max(0, Number(state.wmOpacity))) / 100;
  // Drawn as its own layer so it can be dragged; 75% of the old size.
  chart.applyOptions({ watermark: { visible: false } });
  $("chart").dataset.watermark = side;
  const el = $("chart-wm");
  if (!el) return;
  const area = $("chart-area");
  const off =
    !p ||
    a <= 0 ||
    ["view-quantum", "view-erp", "view-3d"].some((c) =>
      area.classList.contains(c),
    );
  el.hidden = off;
  if (off) return;
  if (!el.dataset.drag) {
    el.dataset.drag = "1";
    makeDraggable(el, "wm", () => drawWatermark());
    el.title = "Drag the coin name to move it · double-click to reset";
  }
  el.textContent = `${p.token.symbol}${side === "long" ? " ▲" : side === "short" ? " ▼" : ""}`;
  // 🤖 Auto on/off badge beside the coin name (Eugenius, 2026-12-20).
  const tag = document.createElement("span");
  tag.className = "wm-auto";
  el.append(tag);
  paintWmAuto();
  el.style.color = wmColor(side, a);
  // 65% of the earlier size (Eugenius, 2026-12-20: "resize watermark to 65%").
  el.style.fontSize = `${Math.round(
    0.75 * 0.65 * Math.min(160, Math.max(48, $("chart").clientWidth / 7)),
  )}px`;
  if (!dragPos("wm", el)) {
    const ar = area.getBoundingClientRect();
    const c = $("chart").getBoundingClientRect();
    el.style.left = `${Math.round(c.left - ar.left + (c.width - el.offsetWidth) / 2)}px`;
    el.style.top = `${Math.round(c.top - ar.top + (c.height - el.offsetHeight) / 2)}px`;
  }
}
function bindPatterns() {
  const sc = $("scalpi-on");
  if (sc) {
    sc.checked = !!state.scalpi;
    sc.addEventListener("change", () => setScalpi(sc.checked));
  }
  const el = $("pat-on");
  if (el) {
    el.checked = !!state.patterns;
    el.addEventListener("change", () => {
      state.patterns = el.checked;
      store.set("pwe.patterns", el.checked);
      updatePatterns();
      drawRender();
      renderChartStatus();
    });
  }
  // "Use" on the badge switches the strategy dropdown (nothing is bought).
  $("chart-badge").addEventListener("click", (e) => {
    const b = e.target.closest("[data-use-strategy]");
    if (!b) return;
    $("strategy").value = b.dataset.useStrategy;
    $("strategy").dispatchEvent(new Event("change"));
    renderChartStatus();
  });
  every(2000, () => {
    updatePatterns();
    drawRender();
    drawWatermark();
  });
}
// ⚛ Quantum position gauge: on the Quantum pane when it shows, else on the
// chart. (Replaced the rope-and-bucket figure on 2026-12-15.)
// While a practice trade is open it always shows (the IN TRADE card), even
// with the Settings switch off; × hides it for that one trade only.
let pulley = null;
let pulleyTrade = null; // key of the open trade on screen, or null
let pulleyHidFor = store.get("pwe.pulley.hidFor", null);
function placePulley() {
  const box = $("pulley-box");
  const area = $("chart-area");
  const inTrade = pulleyTrade && pulleyTrade !== pulleyHidFor;
  const off =
    !(state.pulley || inTrade) ||
    !state.selected ||
    area.classList.contains("view-erp") ||
    (pulleyTrade && pulleyTrade === pulleyHidFor);
  box.hidden = off;
  if (off) return pulley?.stop();
  pulley?.start();
  if (dragPos("pulley", box)) return;
  const a = area.getBoundingClientRect();
  const q = $("quantum").getBoundingClientRect();
  if (q.width > 160 && q.height > 160) {
    box.style.left = `${q.left - a.left + 10}px`;
    box.style.top = `${q.bottom - a.top - box.offsetHeight - 26}px`;
    return;
  }
  // Chart only: lower right, else left of the 🤖 AUTO card, else the next
  // free spot along the bottom or the middle (never on the P&L box).
  const c = $("chart").getBoundingClientRect();
  const ps = chart?.priceScale("right").width() || 70;
  const w = box.offsetWidth;
  const h = box.offsetHeight;
  const bottom =
    c.bottom - a.top - h - (chart?.timeScale().height() || 28) - 48;
  const right = c.right - a.left - ps - w - 12;
  const cands = [{ left: right, top: bottom }];
  const bd = $("chart-badge");
  if (bd && !bd.hidden) {
    const r = bd.getBoundingClientRect();
    cands.push({ left: r.left - a.left - w - 10, top: r.bottom - a.top - h });
    cands.push({ left: r.left - a.left - w - 10, top: bottom });
  }
  const mid = (c.left + c.right) / 2 - a.left - w / 2;
  cands.push(
    { left: mid, top: bottom },
    { left: c.left - a.left + 10, top: bottom - 60 },
    { left: mid, top: c.top - a.top + 56 },
    { left: right, top: (c.top + c.bottom) / 2 - a.top - h / 2 },
  );
  placeFree(box, cands);
}
function gaugeData(rows) {
  const d = planData();
  if (!d || !(d.px > 0)) return null;
  const recent = rows.slice(-60);
  const mom = birdMomentum(recent)?.m ?? 0;
  const r14 = recent.slice(-14);
  const spread = r14.length
    ? r14.reduce((a, r) => a + (r.high - r.low) / (r.close || 1), 0) /
      r14.length
    : 0.02;
  let levels = d.rows.map((r) => ({ k: r.k, v: r.v, hit: !!r.hit }));
  if (!levels.length && recent.length)
    levels = [
      { k: "High", v: Math.max(...recent.map((r) => r.high)) },
      { k: "Low", v: Math.min(...recent.map((r) => r.low)) },
    ];
  const get = (k) => d.rows.find((r) => r.k === k)?.v;
  const stop = d.rows.find((r) => /Stop/.test(r.k))?.v;
  const pr = qProgress({
    px: d.px,
    entry: get("Entry"),
    stop,
    targets: [get("TP1"), get("TP2"), get("TP3")].filter(Boolean),
  });
  const pct = d.pos?.pct ?? null;
  return {
    px: d.px,
    levels,
    pct,
    mom,
    spread,
    title: d.pos
      ? `⚛ IN TRADE · ${pct == null ? "" : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`}`
      : d.rows.length
        ? "⚛ Plan · no position"
        : "⚛ Range · no plan",
    foot: pr
      ? pr.to === "stop"
        ? `${Math.round(-pr.f * 100)}% of the way to the stop`
        : pr.to === "beyond targets"
          ? "Above all targets"
          : `${Math.round(pr.f * 100)}% of the way to ${pr.to}`
      : mom >= 0.2
        ? "Momentum ▲"
        : mom <= -0.2
          ? "Momentum ▼"
          : "〰 Consolidating",
  };
}
function bindPulley() {
  pulley = new QuantumGauge($("pulley"));
  const on = $("pulley-on");
  const set = (v) => {
    state.pulley = v;
    store.set("pwe.pulley", v);
    on.checked = v;
    placePulley();
  };
  on.checked = state.pulley;
  on.addEventListener("change", () => set(on.checked));
  $("pulley-x").addEventListener("click", () => {
    if (pulleyTrade) {
      pulleyHidFor = pulleyTrade;
      store.set("pwe.pulley.hidFor", pulleyHidFor);
      placePulley();
      toast(
        "⚛ IN TRADE card hidden for this trade: it comes back on your next one",
        "soft",
      );
      return;
    }
    set(false);
    toast(
      "⚛ Quantum position hidden: it still shows while you're in a practice trade",
      "soft",
    );
  });
  every(1000, () => {
    const rows = (candles?.data?.() || []).filter((r) => r.close != null);
    const pd = planData();
    pulleyTrade =
      pd?.pos && state.selected
        ? `${state.selected.token.address}:${pd.pos.since || ""}`
        : null;
    pulley.set(gaugeData(rows));
    placePulley();
  });
  placePulley();
}

// 🧭 Strategy picker on the chart (top, next to the timeframes), kept in
// step with the main strategy dropdown.
// 🧠 Auto-pick (practice Auto only): js/autostrat.js reads the market and the
// answer is locked to the coin, also when Auto comes back to it later.
const stratLocks = new Map(store.get("pwe.stratLocks", [])); // pool -> { key, why, at }
const STRAT_READ_MS = 20_000; // then it goes with what it has
const STRAT_LOCK_MS = 2 * 3_600_000; // a coin not seen this long is read again
// The last coin's candles stay in memory until the new coin's arrive: they
// must not be read as the new coin's market.
let oldRows = "";
const rowsKey = (rows) =>
  rows.length ? `${rows[0].time}:${rows[0].open}:${rows[0].close}` : "";
const stratName = (key) =>
  strategies.STRATEGIES[key]?.label || "Custom settings";
const stratLock = () => {
  const p = state.selected;
  return (p && stratLocks.get(p.pool)) || null;
};
const autoPicking = () =>
  state.stratAuto &&
  autoLive() &&
  state.scanMode !== "agents" &&
  !state.begin &&
  !state.emaWave;
function useStrategy(key) {
  // The full-wave modes only draw a made-up wallet's orders: Auto needs the
  // Elliott mode that can buy.
  const mode = $("elliott-mode");
  if (key === "elliott" && waveModeOf(state.elliottMode)) {
    mode.value = "w1";
    mode.dispatchEvent(new Event("change"));
  }
  if (key === state.strategy) return;
  $("strategy").value = key;
  $("strategy").dispatchEvent(new Event("change"));
}
function stratAutoTick() {
  const p = state.selected;
  if (autoPicking() && p) {
    const now = Date.now();
    let lock = stratLocks.get(p.pool);
    const held = paper.tokenBalance(p.token.address) > 0n;
    if (lock && !held && now - lock.at > STRAT_LOCK_MS) lock = null;
    if (!lock) {
      const born = Date.parse(p.createdAt || "");
      const ageMin = Number.isFinite(born) ? (now - born) / 60_000 : null;
      const bull = autoPat().histKey.startsWith(`${p.pool}|`)
        ? patternSummary()?.p
        : null;
      const read = readMarket({
        rows: rowsKey(engine().rows) === oldRows ? [] : engine().rows,
        ageMin,
        mc: capOf(p),
        big: !isSim() && highFit(p).ok,
        h24: p.change?.h24,
        pattern:
          pat.PATTERNS[bull?.key]?.bias === "bull"
            ? pat.PATTERNS[bull.key].name
            : "",
      });
      if (read || now - scan.since > STRAT_READ_MS) {
        lock = choose(read, {
          stats: paper.presetStats(paper.closedFrom(journalBooks())),
          skip: isSim() ? ["highcap"] : [], // simulated coins are too young
          ageMin,
        });
        notify(
          `🧠 ${p.token.symbol}: ${stratName(lock.key)} is the active strategy (${lock.why}). It stays for this coin. Practice only, not a forecast.`,
          "review",
        );
      }
    }
    if (lock) {
      lock.at = now;
      stratLocks.delete(p.pool); // newest last
      stratLocks.set(p.pool, lock);
      while (stratLocks.size > 40)
        stratLocks.delete(stratLocks.keys().next().value);
      store.set("pwe.stratLocks", [...stratLocks]);
      useStrategy(lock.key);
    }
  }
  paintStratAuto();
}
// The strategy that may buy the coin on screen: "" while the market is read.
function activeStrategy() {
  if (!autoPicking()) return state.strategy;
  const lock = stratLock();
  return lock?.key === state.strategy ? lock.key : "";
}
// 🧭 A trigger of another strategy stays quiet, its marks and messages too.
// 🏁 Begin or 🌊 EMA waves on: every one of them stays quiet, only the
// preset's own buys go through.
const quietFor = (key) =>
  state.begin ||
  state.emaWave ||
  (state.oneStrat && state.scanMode !== "agents" && activeStrategy() !== key);
function paintStratAuto() {
  const b = $("strat-auto");
  if (!b) return;
  const lock = autoPicking() ? stratLock() : null;
  const text = !state.stratAuto
    ? `🧭 Your pick: ${stratName(state.strategy)}`
    : lock
      ? `🧠 Active: ${stratName(lock.key)} · ${lock.why}`
      : autoPicking() && state.selected
        ? "🧠 Reading the market…"
        : "🧠 Auto-pick";
  if (b.textContent !== text) b.textContent = text;
  // The row is narrow: a long reading is cut there and whole here.
  b.title = `${text}\n${
    state.stratAuto
      ? "🧠 Auto-pick on: Auto reads the market and picks one strategy for each coin. Only that one may buy, and it stays for that coin. The fit comes from the strategy's own rules, not a forecast. Click to choose the strategy yourself"
      : "🧠 Auto-pick off: you choose the strategy. Click to let Auto read the market and choose"
  }`;
}
window.pweStrategy = () => ({
  auto: autoPicking(),
  active: activeStrategy(),
  lock: stratLock(),
});
let stratReady = false;
function setStratAuto(on) {
  state.stratAuto = on;
  store.set("pwe.stratAuto", on);
  store.set("pwe.stratAuto.v2", true);
  // Switched on again: the coin on screen gets a fresh reading.
  if (on && state.selected && stratReady)
    stratLocks.delete(state.selected.pool);
  stratReady = true;
  const b = $("strat-auto");
  if (!b) return;
  b.classList.toggle("active", on);
  b.setAttribute("aria-pressed", String(on));
  stratAutoTick();
}
function bindStratFloat() {
  $("strat-auto")?.addEventListener("click", (e) => {
    e.preventDefault();
    setStratAuto(!state.stratAuto);
  });
  setStratAuto(state.stratAuto);
  const src = $("strategy");
  const pick = $("strat-float-pick");
  pick.innerHTML = src.innerHTML;
  pick.value = src.value;
  // A strategy you choose by hand stays: Auto-pick turns off (it used to
  // switch Elliott away again).
  const manual = () => state.stratAuto && setStratAuto(false);
  src.addEventListener("change", (e) => e.isTrusted && manual());
  pick.addEventListener("change", () => {
    manual();
    src.value = pick.value;
    src.dispatchEvent(new Event("change"));
  });
  src.addEventListener("change", () => (pick.value = src.value));
  // The same picker inside the 🧊 3D view.
  const pick3 = document.querySelector("#chart3d [data-c3='strategy']");
  if (pick3) {
    pick3.innerHTML = src.innerHTML;
    pick3.value = src.value;
    pick3.addEventListener("change", () => {
      manual();
      src.value = pick3.value;
      src.dispatchEvent(new Event("change"));
    });
    src.addEventListener("change", () => {
      pick3.value = src.value;
      setTimeout(render3d, 400);
    });
  }
  const place = () => {
    const a = $("chart-area").getBoundingClientRect();
    const tf = $("tf-float").getBoundingClientRect();
    const box = $("strat-float");
    box.hidden = !(tf.width > 0);
    box.style.left = `${tf.right - a.left + 8}px`;
    box.style.top = `${tf.top - a.top}px`;
  };
  if (window.ResizeObserver) new ResizeObserver(place).observe($("tf-float"));
  every(1000, place);
  place();
}

// The big live price rides the current price line just right of the price
// scale (over the Quantum pane in split view); with no room there it sits
// just left of the scale.
function placeLivePrice() {
  const box = $("live-price");
  if (!box || box.hidden || !candles || !chart) return;
  const last = candles.data?.()?.at(-1)?.close;
  const y = last != null ? candles.priceToCoordinate(last) : null;
  const a = $("chart-area").getBoundingClientRect();
  const c = $("chart").getBoundingClientRect();
  if (y === null || !(c.width > 0)) return;
  const w = box.offsetWidth;
  const h = box.offsetHeight;
  // ▥ Side panel on the right: that space is the panel's, so the label stays
  // on the chart, just left of the price scale.
  const roomRight = $("chart-area").classList.contains("has-rail")
    ? 0
    : a.right - c.right;
  const scale = chart.priceScale("right").width() || 64;
  const left =
    roomRight >= w + 12
      ? c.right - a.left + 8
      : c.right - a.left - scale - w - 8;
  // A trade fills the chart up to its right side, so there the label sits over
  // the price line after a climb and under it after a fall, off the candles.
  const beside = roomRight >= w + 12 || !tradeView;
  const near = chartRows.slice(-12, -1);
  const climbed = near.filter((r) => r.close <= last).length >= near.length / 2;
  const off = beside ? -h / 2 : climbed ? -h - 34 : 34;
  const top = Math.max(
    c.top - a.top + 34,
    Math.min(c.top - a.top + y + off, c.bottom - a.top - h - 40),
  );
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
  box.classList.add("rides");
}
function bindShades() {
  const el = $("candle-shades");
  if (!el) return;
  el.checked = !!state.candleShades;
  el.addEventListener("change", () => setShades(el.checked));
}
// 🎨 The checkbox in the settings and the button over the chart are one switch.
function setShades(on) {
  state.candleShades = !!on;
  store.set("pwe.candleShades", state.candleShades);
  if ($("candle-shades")) $("candle-shades").checked = state.candleShades;
  for (const b of document.querySelectorAll("[data-shades]")) {
    b.classList.toggle("active", state.candleShades);
    b.setAttribute("aria-pressed", String(state.candleShades));
  }
  paintShadeNow();
  if (state.selected) loadChart({ quiet: true });
}
// The shade of the candle that is forming, on the button: "5/7" on its color.
function paintShadeNow() {
  const last = state.candleShades && shadeColors(chartRows.slice(-40)).at(-1);
  for (const el of document.querySelectorAll("[data-shades] .shade-now")) {
    el.hidden = !last;
    if (!last) continue;
    el.textContent = `${last.level + 1}/7`;
    el.style.background = last.color;
    el.style.color = last.level >= 5 ? "#fff" : "#10201e";
  }
}
function bindWatermark() {
  const el = $("wm-opacity");
  el.value = state.wmOpacity;
  el.addEventListener("change", () => {
    const v = Number(el.value);
    if (!(v >= 0 && v <= 100)) return (el.value = state.wmOpacity);
    state.wmOpacity = v;
    store.set("pwe.wmOpacity", v);
    drawWatermark();
  });
}

const sigOpts = () => ({
  impulsePct: Number(state.sig.impulsePct),
  impulseWindow: Number(state.sig.impulseWindow),
  atrPeriod: Number(state.sig.atrPeriod),
  retraceMin: Number(state.sig.retraceMin),
  retraceMax: Number(state.sig.retraceMax),
});

// What the strategy and auto trading read. In Multi-level mode that is always
// the 5m candles (with 15m, 30m and 1h as the gate), so panning, zooming or
// switching the chart's timeframe or type changes nothing. In Single mode it
// is the chart's own timeframe.
function engine() {
  const p = state.selected;
  // Seconds and 1m charts (Eugenius, 2026-12-19: "1s, 2s, 3s are working
  // well but not firing at wave 0 to 1"): the strategy reads the chart's own
  // candles there, so a wave starting on a 1s chart is seen at once.
  // A slow chart is only for looking: 1s candles are read underneath.
  const under = isSlowTf(state.tf);
  const fast = readsTrades() || state.tf === "1m";
  const f5 =
    !fast && mtfOn() && p && mtfFrames?.pool === p.pool
      ? mtfFrames.frames[0].rows
      : null;
  if (!f5 || f5.length < 6)
    return {
      rows: lastRows,
      setups: lastSetups,
      flashes: lastFlashes,
      fixed: false,
      onChart: !under,
      tf: under ? "1s" : state.tf,
    };
  return {
    rows: f5,
    setups: signals.detect(f5, sigOpts()),
    flashes: state.sig.flash
      ? ct.quantumFlashes(f5, Number(state.sig.brickPct) || 0)
      : [],
    fixed: true,
    onChart: state.tf === "5m",
    tf: "5m",
  };
}

// ---------- Multi-level: 5m, 15m, 30m and 1h candles ----------
let mtfFrames = null; // { pool, frames: [{ tf, w, rows }] }
let lastMtf = null;
const mtfOn = () => state.mtf === "multi";

let mtfAfter = 0; // no multi-level requests before this time (just after a coin opens)
async function loadMtf() {
  const p = state.selected;
  if (!p || !mtfOn() || Date.now() < mtfAfter) return;
  // Two requests at most: 5m (or the chart's own candles) and 15m; 30m and 1h
  // are built from the 15m candles, to stay well inside the data rate limit.
  const ttl = isSim() ? 15_000 : 120_000;
  const get = (tf) =>
    tf === state.tf && chartFor === `${p.pool}|${tf}` && chartRows.length
      ? Promise.resolve(chartRows)
      : cached(`mtf:${p.pool}:${tf}`, ttl, () =>
          data().ohlcv(p.pool, tf, p.side, 1, whileOpen(p)),
        );
  let m5 = [];
  let m15 = [];
  try {
    m5 = await get("5m");
    m15 = await get("15m");
  } catch {
    /* keep what loaded; the next run retries */
  }
  if (state.selected?.pool !== p.pool) return;
  const rows = {
    "5m": m5,
    "15m": m15,
    "30m": api.mergeCandles(m15, 1800),
    "1h": api.mergeCandles(m15, 3600),
  };
  mtfFrames = {
    pool: p.pool,
    frames: sophonics.MTF_LADDER.map((f) => ({ ...f, rows: rows[f.tf] || [] })),
  };
  runStrategy();
}

// ---------- JEV Sophonics: geometry of price, time and volume ----------
let sophoLines = [];
let sophoSeries = null;
let lastSopho = null;

function clearSophonics() {
  if (candles) for (const l of sophoLines) candles.removePriceLine(l);
  sophoLines = [];
  sophoSeries?.setData([]);
}

// Analyse the candles, draw the overlay and fill the panel. Returns
// { score, hits, require } for the strategy, or null when off.
function runSophonics(eng = engine()) {
  clearSophonics();
  const p = state.selected;
  $("sopho").hidden = !state.sophoOn;
  lastSopho = null;
  lastMtf =
    mtfOn() && p && mtfFrames?.pool === p.pool && eng.rows.length
      ? sophonics.multiLevel(
          mtfFrames.frames,
          eng.rows[eng.rows.length - 1].close,
        )
      : null;
  if (!state.sophoOn || !p || eng.rows.length < 10) {
    $("sopho-score").textContent = "";
    $("sopho-bar").style.width = "0";
    $("sopho-hits").textContent = state.sophoOn
      ? "Waiting for enough candles."
      : "";
    $("sopho-list").innerHTML = "";
    return null;
  }
  const rows = eng.rows;
  const a = sophonics.analyze(rows);
  lastSopho = a;
  // Score at the pullback entry when there is one, else at the last price.
  const sig = eng.setups[eng.setups.length - 1]?.signal;
  const at = sig?.price ?? rows[rows.length - 1].close;
  const c = a.confluence(at);
  $("sopho-score").textContent =
    `${c.score}/100${eng.onChart ? "" : ` · ${eng.tf}`}`;
  $("sopho-score").classList.toggle("hot", c.score >= strategy.SOPHO_MIN);
  $("sopho-bar").style.width = `${c.score}%`;
  $("sopho-hits").textContent = c.hits.length
    ? `Confluence at ${fmtPrice(at)}: ${c.hits.join(", ")}`
    : `No geometric levels cluster near ${fmtPrice(at)} yet.`;
  const pat = a.patterns[0];
  const v = a.volume;
  const fmtVol = (x) =>
    x >= 1000 ? `${(x / 1000).toFixed(1)}K` : x.toFixed(0);
  const rowsHtml = [
    [
      "Pattern",
      pat
        ? `${pat.bullish ? "Bullish" : "Bearish"} ${pat.name} ${pat.complete ? "complete" : "forming"}`
        : "none",
    ],
    pat && ["PRZ", fmtPrice(pat.prz)],
    pat && [
      "Ratios",
      `AB ${pat.ratios.ab.toFixed(3)} · BC ${pat.ratios.bc.toFixed(3)}${pat.ratios.ad ? ` · AD ${pat.ratios.ad.toFixed(3)}` : ""}`,
    ],
    a.abcd && [
      "AB=CD",
      `${fmtPrice(a.abcd.target)}${a.abcd.inBars ? ` in ~${a.abcd.inBars} bars` : ""}`,
    ],
    a.fib && [
      "Fib 161.8%",
      fmtPrice(a.fib.ext.find((f) => f.r === 1.618).price),
    ],
    a.timeZones && [
      "Time zone",
      a.timeZones.onZone
        ? "on a Fibonacci bar now"
        : a.timeZones.next
          ? `next in ${a.timeZones.inBars} bars`
          : "past 55 bars",
    ],
    a.gann && ["Gann 1x1", a.gann.above ? "price above" : "price below"],
    a.profile && ["Volume POC", fmtPrice(a.profile.poc)],
    a.profile && [
      "Value area",
      `${fmtPrice(a.profile.vaLow)} to ${fmtPrice(a.profile.vaHigh)}`,
    ],
    v && [
      "Next candle vol",
      `~${fmtVol(v.expected)} (${fmtVol(v.low)} to ${fmtVol(v.high)})${v.rising ? " ↑ rising" : v.falling ? " ↓ falling" : ""}`,
    ],
  ]
    .filter(Boolean)
    .map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val)}</dd>`)
    .join("");
  $("sopho-list").innerHTML = rowsHtml;
  // Multi-level.
  lastMtf =
    mtfOn() && mtfFrames?.pool === p.pool
      ? sophonics.multiLevel(mtfFrames.frames, at)
      : null;
  $("mtf-box").hidden = !mtfOn();
  if (mtfOn()) {
    const M = lastMtf;
    $("mtf-score").textContent = M
      ? `${M.up}/${M.total} up · score ${M.score}`
      : "loading…";
    $("mtf-frames").innerHTML = (M ? M.frames : sophonics.MTF_LADDER)
      .map(
        (f) =>
          `<li class="${f.trend || ""}"><b>${esc(f.tf)}</b> ×${f.w}<small>${
            f.trend === "up"
              ? "▲ up"
              : f.trend === "down"
                ? "▼ down"
                : f.trend === "flat"
                  ? "– flat"
                  : M
                    ? "few candles"
                    : "…"
          }</small></li>`,
      )
      .join("");
    $("mtf-doubles").textContent = M?.doubles.length
      ? `Double solutions: ${M.doubles
          .slice(0, 3)
          .map((d) => `${fmtPrice(d.price)} (${d.tfs.join("+")})`)
          .join(", ")}`
      : M
        ? "No double solutions yet."
        : "";
  }
  // Overlay.
  if (candles) {
    const pl = (price, color, title, lineStyle = 2) =>
      Number.isFinite(price) &&
      price > 0 &&
      sophoLines.push(
        candles.createPriceLine({
          price,
          color,
          lineWidth: 1,
          lineStyle,
          axisLabelVisible: true,
          title,
        }),
      );
    if (pat)
      pl(pat.prz, "#a78bfa", `📐 ${pat.name} ${pat.complete ? "D" : "PRZ"}`, 0);
    if (a.abcd) pl(a.abcd.target, "#818cf8", "📐 AB=CD");
    if (a.profile) pl(a.profile.poc, "#94a3b8", "📐 POC", 1);
    if (a.fib)
      pl(a.fib.ext.find((f) => f.r === 1.618).price, "#c4b5fd", "📐 161.8%", 3);
    for (const d of lastMtf?.doubles.slice(0, 2) || [])
      pl(d.price, "#facc15", `📐×${d.tfs.length} ${d.tfs.join("+")}`, 0);
    // The XABCD legs, or the last swings, as a polyline (not on Renko,
    // whose bricks have their own times).
    if (sophoSeries && !shownRenko && eng.onChart) {
      const pts = pat ? pat.points : a.pivots.slice(-5);
      sophoSeries.setData(pts.map((q) => ({ time: q.time, value: q.price })));
    }
  }
  return {
    score: c.score,
    hits: c.hits,
    require: state.sophoRequire,
  };
}

// ---------- Low / Mid / Advanced profiles ----------
state.profile = store.get("pwe.profile", null);
function showProfile() {
  const key = state.profile;
  for (const b of $("profile").querySelectorAll("[data-profile]"))
    b.classList.toggle("active", b.dataset.profile === key);
  $("profile-note").textContent = key
    ? `${strategy.PROFILES[key].label}: ${strategy.PROFILES[key].note}`
    : "Custom settings. Pick Low, Mid or Advanced for a ready set.";
}
function applyProfile(key) {
  const P = strategy.PROFILES[key];
  if (!P) return;
  Object.assign(state.sig, P.signals);
  state.stopCfg = { ...state.stopCfg, ...P.stops };
  state.mtf = P.mtf;
  state.sophoRequire = P.sophoRequire;
  state.profile = key;
  store.set("pwe.signals", state.sig);
  store.set("pwe.stopcfg", state.stopCfg);
  store.set("pwe.mtf", state.mtf);
  store.set("pwe.sophoRequire", state.sophoRequire);
  store.set("pwe.profile", key);
  $("mtf").value = state.mtf;
  $("sopho-flip-run").addEventListener("click", () => {
    const eng = engine();
    const sig = eng.setups[eng.setups.length - 1]?.signal;
    const r = flipTest(eng.rows || [], { price: sig?.price });
    const v = $("sopho-flip-verdict");
    v.classList.toggle("ok", r.ok === true);
    v.classList.toggle("bad", r.ok === false);
    v.textContent =
      r.ok === null
        ? r.reason
        : `${r.passed}/${r.total} checks passed${r.ok ? "" : " · fragile here"}${eng.onChart ? "" : ` · ${eng.tf}`}`;
    $("sopho-flip").hidden = !r.checks.length;
    $("sopho-flip").innerHTML = r.checks
      .map(
        (c) =>
          `<li class="${c.pass === true ? "ok" : c.pass === false ? "bad" : ""}"><b>${
            c.pass === true ? "✓" : c.pass === false ? "✗" : "ℹ"
          } ${esc(c.name)}</b> ${esc(c.detail)}</li>`,
      )
      .join("");
  });
  $("sopho-require").checked = state.sophoRequire;
  paintMaxOpen();
  refreshSigUi();
  refreshStopUi();
  showProfile();
  toast(`⚙️ ${P.label} profile applied`, "soft");
  if (state.mtf === "multi") loadMtf();
  runSignals(chartRows);
}
function bindProfile() {
  $("profile").addEventListener("click", (e) => {
    const b = e.target.closest("[data-profile]");
    if (b) applyProfile(b.dataset.profile);
  });
  // Changing any setting by hand makes the profile "custom".
  for (const id of [
    "sig-settings",
    "mtf",
    "sopho-require",
    "stop-pct",
    "trail-pct",
  ])
    $(id).addEventListener("change", (e) => {
      if (e.target.id === "sig-auto") return; // Auto on/off isn't a setting change
      state.profile = null;
      store.set("pwe.profile", null);
      showProfile();
    });
  showProfile();
}

function bindMtf() {
  $("mtf").value = state.mtf;
  $("mtf").addEventListener("change", () => {
    state.mtf = $("mtf").value;
    store.set("pwe.mtf", state.mtf);
    if (mtfOn()) {
      toast("🪜 Multi-level: confirming on 5m, 15m, 30m and 1h", "soft");
      // Longer view: leave the seconds charts for 5m.
      if (isTradeTf() && !state.tfLock) showTf("2m");
      loadMtf();
    } else runStrategy();
  });
}

function bindSophonics() {
  const show = () => {
    $("sopho-toggle").setAttribute("aria-pressed", String(state.sophoOn));
    $("sopho-toggle").classList.toggle("off", !state.sophoOn);
  };
  show();
  $("sopho-toggle").addEventListener("click", () => {
    state.sophoOn = !state.sophoOn;
    store.set("pwe.sopho", state.sophoOn);
    show();
    if (state.sophoOn) toast("📐 JEV Sophonics on", "soft");
    runStrategy();
  });
  $("sopho-require").checked = state.sophoRequire;
  $("sopho-require").addEventListener("change", () => {
    state.sophoRequire = $("sopho-require").checked;
    store.set("pwe.sophoRequire", state.sophoRequire);
    runStrategy();
  });
}

// ---------- practice stop-loss with trailing stop ----------
let stopLine = null;
const stopId = (book, token) => `${book}|${token}`;
const saveStops = () => mergeSave("pwe.stops", state.stops);

// Hard stop below the entry; once price is up by the trail %, the stop
// follows the highest price at the trail % below it.
const ELLIOTT_TRAIL = 0.04;
const ELLIOTT_TRAIL_LOOSE = 0.1;
const LOOSE_TRAIL_PCT = 20;
// 🌊 Elliott wave-1 exit (Eugenius, 2026-12-19): while wave 1 climbs the
// green trail follows it; a SELL only arms the exit; the trade closes when a
// candle turns red and price crosses down through the trail (line turns red).
const elliottW1 = () =>
  state.strategy === "elliott" && state.elliottMode === "w1";
function lastCandleRed() {
  const n = lastRows.length;
  return n >= 2 && !candleUp(lastRows, n - 1);
}
// 🛤 The guard rail (js/guardrail.js). Only trades on targets 1-3 have a TP4;
// strategies with their own exits keep them.
const guarded = (s) => state.guardRail && s.tp4 > 0;
const lockedIn = (s) =>
  state.stopCfg.lock === false
    ? 0
    : lockFloor(s.entry, s.peak, state.myExits ? LOOSE_LOCK_STEPS : undefined);
const nextTarget = (s) =>
  s.tps?.[s.tpHit || 0] ??
  (guarded(s) && state.sellTargets && s.tpHit === 3 ? s.tp4 : null);
// The coin on screen only: the others have no candles here, so their trailing
// stop keeps its normal distance.
const runningWell = (s) =>
  guarded(s) &&
  state.selected?.pool === s.pool &&
  rail.risingWell(lastRows.slice(0, -1));
// 💎 Trades that are held after TP1. Strategies with their own targets and
// exits keep those, and so does "How Auto closes" on Rug only.
const holdsGain = (s) =>
  !!(
    state.holdGain &&
    state.sellTargets &&
    s.tps?.length &&
    s.entry > 0 &&
    !(s.hold || s.high || s.prime || s.ladder || s.ewave || s.green || s.short)
  );
const holdingOn = (s) => holdsGain(s) && gain.reached(s.peak, s.tps, s.tp4) > 0;
const targetLock = (s) =>
  guarded(s) ? rail.targetLock({ ...s, hit: s.tpHit || 0 }) : 0;
function stopLevels(s) {
  if (holdingOn(s))
    return { level: gain.holdStop(s), trailing: true, holding: true };
  // 🌊 EMA waves: the plain stop-loss; the waves themselves close the trade.
  // 🟢 Green Only: the same, a red candle closes it.
  if (s.ewave || s.green) {
    const pct = state.stopCfg.on ? state.stopCfg.stopPct : 100;
    return { level: s.entry * (1 - pct / 100), trailing: false };
  }
  if (s.agents)
    return {
      level: Math.max(
        s.entry * (1 - s.agents.cfg.stopLossPct / 100),
        s.tpHit >= 1 ? s.entry : 0,
        targetLock(s),
      ),
      trailing: false,
    };
  // 🏔 High-Cap Dip keeps its own, wider stop on its own trades.
  // 🎭 So does a copy of a leader.
  const stopPct = ownStopPct(s);
  if (s.hold)
    return {
      level: s.tpHit > 0 ? s.entry : s.entry * (1 - stopPct / 100),
      trailing: false,
    };
  // 🐦 His rules: a looser trail (20%+ under the top, looser profit lock,
  // Elliott 10% instead of 4%) so 1s noise doesn't close the trade.
  const loose = !!state.myExits;
  const trailPct = loose
    ? Math.max(state.stopCfg.trailPct, LOOSE_TRAIL_PCT)
    : state.stopCfg.trailPct;
  let hard = s.entry * (1 - stopPct / 100);
  // The stop sits at Stop % under the entry (40% by default). A closer plan
  // stop is kept only where the strategy has its own stop rules (🔱 Prime
  // Swing Pro, 📋 Real prices buys); a coin's swing no longer pulls it to 6%.
  if (s.planStop > 0 && (s.prime || s.offer)) hard = Math.max(hard, s.planStop);
  // Break even after TP1; 🔱 Prime Swing Pro only after its third target.
  if (s.tpHit >= (s.prime ? 3 : 1))
    hard = Math.max(hard, s.entry * (s.evenUp || 1));
  hard = Math.max(hard, targetLock(s));
  const trailOn = trailPct > 0 && s.peak >= s.entry * (1 + trailPct / 100);
  let trail = trailOn ? s.peak * (1 - trailPct / 100) : 0;
  if (state.stopCfg.lock !== false)
    trail = Math.max(
      trail,
      lockLevel(s.entry, s.peak, loose ? LOOSE_LOCK_STEPS : undefined),
    );
  // 🌊 Elliott wave 1 (Eugenius: "the trade should have closed quicker"):
  // once wave 1 is +5% up, the trail rides 4% under its top, so crossing it
  // ends wave 1 and keeps most of the push.
  if (elliottW1() && s.peak >= s.entry * 1.05)
    trail = Math.max(
      trail,
      s.peak * (1 - (loose ? ELLIOTT_TRAIL_LOOSE : ELLIOTT_TRAIL)),
    );
  const looser = trail > hard && runningWell(s);
  if (looser)
    trail = rail.looserTrail({
      level: trail,
      peak: s.peak,
      floor: Math.max(hard, lockedIn(s)),
    });
  return { level: Math.max(hard, trail), trailing: trail > hard, looser };
}

// Records which strategy bought a practice position and its planned risk, so
// the journal can score each strategy in R (P&L ÷ money at risk).
function tagBuy(p, extra) {
  const h = paper.holdings().find((x) => x.address === p.token.address);
  if (!h || h.amount === 0n || h.tag?.preset) return;
  if (AREAS[p.area]) paper.tagPosition(p.token.address, { area: p.area });
  const qty = Number(h.amount) / 10 ** h.decimals;
  const entry = qty > 0 && h.costUsd > 0 ? h.costUsd / qty : p.priceUsd;
  let riskPct = null;
  let preset = state.strategy;
  let label =
    $("strategy")?.selectedOptions?.[0]?.textContent?.trim() || preset;
  if (extra?.agents) {
    preset = "agents";
    label = "🎯 AI Agents snipe";
    riskPct = extra.agents.cfg?.stopLossPct ?? null;
  } else if (extra?.offer) {
    preset = "offer";
    label = `📋 ${OFFER.name}`;
    riskPct = offerBuying.plan.check.riskPct ?? null;
  } else if (extra?.ewave) {
    preset = "emawave";
    label = "🌊 EMA waves";
    if (state.stopCfg.on) riskPct = state.stopCfg.stopPct;
  } else if (
    state.strategy !== "custom" &&
    lastPlan?.pool === p.pool &&
    lastPlan.plan.stop > 0 &&
    lastPlan.plan.stop < entry &&
    lastPlan.plan.tp1 > entry
  )
    riskPct = ((entry - lastPlan.plan.stop) / entry) * 100;
  else if (state.stopCfg.on) riskPct = state.stopCfg.stopPct;
  paper.tagPosition(p.token.address, {
    preset,
    label,
    riskPct,
    pattern: autoPat().list[0]?.key || null,
  });
}

const ownStopPct = (s) =>
  s.high
    ? highcap.HIGH_CAP.stopPct
    : s.copy
      ? COPY.stopPct
      : s.prime
        ? primeOf(s).stopMaxPct
        : state.stopCfg.stopPct;

// 🎯 A trade on measured targets remembers it, and the price that still pays
// for the sale (the buy's costs are in the entry already).
const smartTrade = (plan) =>
  plan.smart ? { smart: true, evenUp: 1 + plan.check.costPct * 0.004 } : {};

function addStop(p, extra = null) {
  if (!extra && ewBuying === p.pool && state.closeBy === "wave")
    extra = { ewave: true };
  if (!extra && greenBuying?.pool === p.pool)
    extra = { green: greenBuying.green };
  const own = !extra && offerBuying?.pool === p.pool;
  tagBuy(p, own ? { offer: true } : extra);
  if (!state.stopCfg.on && !extra && !own) return;
  const book = paper.bookKey();
  const h = paper.holdings().find((x) => x.address === p.token.address);
  if (!h || h.amount === 0n) return;
  const qty = Number(h.amount) / 10 ** h.decimals;
  const entry = qty > 0 && h.costUsd > 0 ? h.costUsd / qty : p.priceUsd;
  if (!(entry > 0)) return;
  if (own) extra = offerStop(entry);
  const id = stopId(book, p.token.address);
  state.stops[id] = {
    book,
    start: paper.startAmount(),
    token: p.token.address,
    pool: p.pool,
    symbol: p.token.symbol,
    sim: !!p.sim,
    chain: p.sim ? "sim" : CHAIN.key,
    // What its sells are priced against.
    liq: p.sim ? p.liquidity || 0 : fillDepth(p, solUsdKnown()),
    entry,
    peak: Math.max(state.stops[id]?.peak || 0, entry),
    at: state.stops[id]?.at || Date.now(), // when the trade opened
    // ⏱ Point 0 of the wave (lowest low of the last 30 candles on screen),
    // for the vertical measurement of wave 1.
    low0: (() => {
      if (state.selected?.pool !== p.pool || !lastRows.length) return entry;
      const lo = Math.min(...lastRows.slice(-30).map((r) => r.low));
      return lo > 0 && lo < entry ? lo : entry;
    })(),
    // Strategy targets: TP1 25%, TP2 25%, TP3 half the rest. Only when they fit
    // the actual fill: targets above it and the plan's stop below it (a fill
    // above TP1 would otherwise "hit" TP1 at a loss).
    ...(!extra &&
    state.fib &&
    (() => {
      const f = fibm.fibPlan(lastRows);
      return f && f.tps[0] > entry && f.stop < entry;
    })()
      ? (() => {
          const f = fibm.fibPlan(lastRows);
          return {
            tps: f.tps,
            planStop: f.stop,
            tpHit: state.stops[id]?.tpHit || 0,
            fib: true,
          };
        })()
      : {}),
    ...(!extra &&
    !state.fib &&
    state.strategy !== "custom" &&
    lastPlan?.pool === p.pool &&
    lastPlan.plan.tp1 > entry &&
    lastPlan.plan.stop > 0 &&
    lastPlan.plan.stop < entry
      ? {
          tps: [lastPlan.plan.tp1, lastPlan.plan.tp2, lastPlan.plan.tp3],
          planStop: lastPlan.plan.stop,
          ...smartTrade(lastPlan.plan),
          tpHit: state.stops[id]?.tpHit || 0,
        }
      : !extra && entry > 0
        ? // No strategy plan that fits: TP1-TP3 at 1R / 2R / 3R from the
          // hard stop, so every practice trade scales out 25 / 25 / 50%.
          // When the plan on the chart for buying now pays, the trade uses it.
          (() => {
            const g =
              state.selected?.pool === p.pool && !state.fib ? guideNow() : null;
            if (g?.check.ok && g.tp1 > entry && g.stop < entry)
              return {
                tps: [g.tp1, g.tp2, g.tp3],
                planStop: g.stop,
                ...smartTrade(g),
                tpHit: state.stops[id]?.tpHit || 0,
              };
            const r = entry * (state.stopCfg.stopPct / 100);
            return {
              tps: [entry + r, entry + 2 * r, entry + 3 * r],
              tpHit: state.stops[id]?.tpHit || 0,
            };
          })()
        : {}),
    // 🎒 PWE Small Fry: small sells on the way up in place of TP1-TP3.
    ...(!extra && state.strategy === "smallport"
      ? {
          tps: smallport.ladderPrices(entry),
          tpHit: state.stops[id]?.tpHit || 0,
          ladder: true,
          fib: false,
        }
      : {}),
    // 🔱 Prime Swing Pro: targets from the real fill, a slice of the rest at each.
    ...(!extra &&
    state.strategy === "primeswing" &&
    primeSignal?.pool === p.pool &&
    Date.now() - primeSignal.at < 60_000
      ? {
          tps: prime.primeTargets(entry, primeSignal.plan.atr, primeCfg),
          tpHit: state.stops[id]?.tpHit || 0,
          planStop: primeSignal.plan.stop < entry ? primeSignal.plan.stop : 0,
          atr: primeSignal.plan.atr,
          // From the market price: the entry has the fees in it, and a line
          // under that would already be touched when the order fills.
          addAt: prime.primeAddPrice(
            Math.min(entry, Number(p.priceUsd) || entry),
            primeSignal.plan.atr,
            primeCfg,
          ),
          cfg: primeCfg,
          ladder: true,
          prime: true,
          fib: false,
        }
      : {}),
    // 🏔 High-Cap Dip: one target, half the position; the rest is held.
    ...(!extra && state.strategy === "highcap"
      ? {
          tps: [highcap.targetPrice(entry)],
          tpHit: state.stops[id]?.tpHit || 0,
          ladder: true,
          high: true,
          hold: !!state.highHold,
          planStop: 0,
          fib: false,
        }
      : {}),
    ...(extra || {}),
  };
  const made = state.stops[id];
  if (state.guardRail && !extra && !made.ladder)
    made.tp4 = rail.extendedTarget(entry, made.tps);
  snipeTps(made);
  saveStops();
  drawStopLine();
}

// 🎯 Targets of a snipe (Eugenius, 2026-12-29). Its coin is too new to measure
// swings on, so they split the snipe's own take profit: a third, two thirds
// and all of it.
function snipeTps(s) {
  if (!s.agents || s.tps) return;
  const tps = agents.snipeTargets(s.entry, s.agents.cfg);
  if (!tps) return;
  s.tps = tps;
  s.tpHit = 0;
  if (state.guardRail) s.tp4 = rail.extendedTarget(s.entry, tps);
}
// Snipes that were open before this get theirs too.
Object.values(state.stops).forEach(snipeTps);

function dropStopIfFlat(token) {
  if (paper.tokenBalance(token) === 0n) {
    delete state.stops[stopId(paper.bookKey(), token)];
    saveStops();
  }
  drawStopLine();
}

// 🟢 Your buy: a solid line at the open practice position's entry price, so
// the buy is always on the chart (auto-fit keeps it on the price scale).
let buyLine = null;
function drawBuyLine() {
  if (!candles) return;
  {
    const sp = state.selected;
    drawTargetLine(
      sp
        ? state.stops[stopId(paper.bookKey(), sp.token.address)] || null
        : null,
    );
  }
  if (buyLine) candles.removePriceLine(buyLine);
  buyLine = null;
  const p = state.selected;
  if (!p || !state.paper) return;
  const h = paper
    .holdings()
    .find((x) => x.amount > 0n && x.address === p.token.address);
  if (!h) return;
  const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
  const entry = units > 0 && h.costUsd > 0 ? h.costUsd / units : null;
  if (!(entry > 0)) return;
  const last = candles.data?.()?.at(-1)?.close;
  const pct = last > 0 ? ((last - entry) / entry) * 100 : null;
  buyLine = candles.createPriceLine({
    price: entry,
    color: "#22e39a",
    lineWidth: 3,
    lineStyle: 0,
    axisLabelVisible: true,
    title: `🟢 YOUR BUY ${fmtUsd(h.costUsd)}${pct === null ? "" : ` ${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`}`,
  });
}
// TP1-TP3 of the open practice trade as solid lines, with what each sells.
let tpLines = [];
const TP_LINE_TEXT = ["sell 25%", "sell 25%", "sell ½ rest · 25% rides"];
const SELL_LINE_TEXT = ["sell 50%", "sell 25%", "sell the rest"];
function drawTpLines(s) {
  for (const l of tpLines) candles.removePriceLine(l);
  tpLines = [];
  if (!s?.tps) return;
  s.tps.forEach((v, i) => {
    if (!(v > 0)) return;
    const hit = (s.tpHit || 0) > i;
    tpLines.push(
      candles.createPriceLine({
        price: v,
        color: hit ? "#64748b" : ["#34d399", "#22c55e", "#16a34a"][i],
        lineWidth: 2,
        lineStyle: hit ? 2 : 0,
        axisLabelVisible: true,
        title: `🌺 TP${i + 1} ${holdsGain(s) ? (hit ? "✓ reached, holding" : i ? "stop tightens" : "hold starts") : hit ? "✓ taken" : s.high ? `sell ${highcap.HIGH_CAP.targetShare}%` : s.prime ? `sell ${primeOf(s).tpShare}% of the rest` : (state.sellTargets ? SELL_LINE_TEXT : TP_LINE_TEXT)[i]}`,
      }),
    );
  });
  if (guarded(s))
    tpLines.push(
      candles.createPriceLine({
        price: s.tp4,
        color: "#a3e635",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: `🛤 TP4 extended${holdsGain(s) ? " · stop at its tightest" : s.tpHit >= 3 && state.sellTargets ? " · sell the rest" : ""}`,
      }),
    );
}

// The YOUR BUY line flashes for 20 s after a practice buy.
let buyFlashUntil = 0;
let buyFlashOn = false;
function buyFlashTick() {
  if (!buyLine) return;
  if (Date.now() > buyFlashUntil) {
    if (buyFlashOn) {
      buyFlashOn = false;
      buyLine.applyOptions({ color: "#22e39a", lineWidth: 3 });
    }
    return;
  }
  buyFlashOn = !buyFlashOn;
  buyLine.applyOptions({
    color: buyFlashOn ? "#ffffff" : "#22e39a",
    lineWidth: buyFlashOn ? 4 : 2,
  });
}

function drawStopLine() {
  if (!candles) return;
  drawBuyLine();
  if (stopLine) candles.removePriceLine(stopLine);
  stopLine = null;
  const p = state.selected;
  if (!p || !state.paper) {
    drawTpLines(null);
    return;
  }
  const s = state.stops[stopId(paper.bookKey(), p.token.address)];
  drawTpLines(s);
  if (!s) return;
  // The trade's own lines take over from the plan made before the buy.
  const planned = (l) => chartLines.get(l)?.o.title?.startsWith("📋");
  for (const l of stratLines.filter(planned)) candles.removePriceLine(l);
  stratLines = stratLines.filter((l) => chartLines.has(l));
  const { level, trailing, looser } = shownStop(s);
  // The trail line turns red as price comes within 1% of it (about to cross).
  const px = Number(lastRows[lastRows.length - 1]?.close);
  const w1 = elliottW1();
  const near =
    trailing && px > 0 && px <= level * 1.01 && (!w1 || lastCandleRed());
  stopLine = candles.createPriceLine({
    price: level,
    color: !trailing || near ? "#f2545b" : w1 ? "#22c55e" : "#f5c04a",
    lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: trailing
      ? state.strategy === "elliott" && state.elliottMode === "w1"
        ? `🌊 Wave-1 trail${near ? " · crossing" : s.armed ? " · SELL armed" : ""}`
        : `🎯 Trail stop −${((1 - level / s.peak) * 100).toFixed(1)}%${looser ? " · looser, momentum strong" : ""}`
      : s.hold && s.tpHit > 0
        ? "🏔 Rest out at entry"
        : `🛑 Stop loss ${level > s.entry * 1.001 ? `+${((level / s.entry - 1) * 100).toFixed(1)}% locked in` : level >= s.entry ? "at entry" : `−${((1 - level / s.entry) * 100).toFixed(1)}%`}`,
  });
}

// 💎 One look at a trade that is held for its gain, for every price seen.
// "sold", "held" (after TP1: nothing else takes its profit) or null.
const gainRows = new Map(); // stop id -> its own 5-second candles
const gainSeen = new Map(); // stop id -> the last candle already read
async function holdTick(s, px) {
  if (!holdsGain(s)) return null;
  const id = stopId(s.book, s.token);
  const nowS = Date.now() / 1000;
  if (!gainRows.has(id)) gainRows.set(id, []);
  const rows = gain.addPrice(gainRows.get(id), nowS, px);
  const hit = gain.reached(s.peak, s.tps, s.tp4);
  const up = `${px >= s.entry ? "+" : "−"}${Math.abs((px / s.entry - 1) * 100).toFixed(1)}%`;
  let label = null;
  // A candle is closed once its five seconds are over, new price or not.
  const closed = rows.filter((r) => r.time + gain.BAR_S <= nowS);
  const last = closed.at(-1)?.time ?? 0;
  if (last > (gainSeen.get(id) ?? 0)) {
    gainSeen.set(id, last);
    if ((hit || state.redAnytime) && gain.redAt(closed, state.sellShade))
      label = `💎 Red candle ${state.sellShade}/7${hit ? ` after TP${hit}` : ""}: sold everything at ${up}`;
  }
  if (!label && hit && px <= gain.holdStop(s))
    label = `💎 Tightened stop after TP${hit}, top +${((s.peak / s.entry - 1) * 100).toFixed(0)}%: sold everything at ${up}`;
  if (label && (await fireStop(s, false, px, { share: 1n, label })) !== false) {
    if (state.stops[id]) return "held"; // the sale failed, tried again
    gainRows.delete(id);
    gainSeen.delete(id);
    announceClose(s, label, (px / s.entry - 1) * 100);
    if (s.agents) agentsLog("exit", `${label} · ${s.symbol}`);
    saveStops();
    return "sold";
  }
  if (hit > (s.tpHit || 0)) {
    s.tpHit = hit;
    const keeps = (gain.holdStop(s) / s.entry - 1) * 100;
    notify(
      `💎 ${s.symbol} reached TP${hit}: nothing sold, the stop moved up to ${keeps >= 0 ? "+" : "−"}${Math.abs(keeps).toFixed(1)}%`,
      "soft",
    );
    saveStops();
  }
  return hit ? "held" : null;
}

// ⏳ Does a snipe stay open past its own time limit? Looked at once a minute.
// 🏁 Begin's snipes never do (2026-12-31): replayed on recorded real coins, the
// 30-minute hold kept trades open until their liquidity was pulled, and Begin
// lost 2.40 SOL with it against 1.40 SOL without it (tools/begin-replay.py).
const coinFlow = new Map(); // token -> { at, flow, warning }, by rugWatchTick
function staysOn(s, px) {
  if (!state.longHold || state.begin || !holdsGain(s)) return false;
  const age = Date.now() / 1000 - s.agents.openedAt;
  if (!(s.agents.cfg.maxHoldSec > 0) || age < s.agents.cfg.maxHoldSec)
    return false;
  if (Date.now() - (s.credAt || 0) < 60_000) return true;
  const seen = coinFlow.get(s.token);
  const c = gain.credible({
    entry: s.entry,
    px,
    ...(seen && Date.now() - seen.at < 60_000 ? seen : {}),
  });
  if (!c.ok) {
    agentsLog("exit", `⏳ ${s.symbol} not held longer: ${c.why}`);
    return false;
  }
  if (!s.credAt)
    notify(
      `⏳ ${s.symbol} still looks credible after ${Math.round(s.agents.cfg.maxHoldSec / 60)} minutes: held longer, 30 at most`,
      "soft",
    );
  s.credAt = Date.now();
  return true;
}

let checkingStops = false;
async function checkStops({ simOnly = false } = {}) {
  if (CHART_WIN) return; // 🖥 the main window closes the trades
  const list = Object.values(state.stops).filter(
    (s) => s.sim || (!simOnly && (s.chain || "base") === CHAIN.key),
  );
  if (!list.length || checkingStops) return;
  checkingStops = true;
  try {
    const simT = list.filter((s) => s.sim).map((s) => s.token);
    const live = list.filter((s) => !s.sim);
    const prices = {
      ...(simT.length ? await sim.tokenPrices(simT) : {}),
      ...(live.length
        ? await heldPrices(
            [...new Set(live.map((s) => s.token))],
            Object.fromEntries(live.map((s) => [s.token, s.pool])),
          )
        : {}),
    };
    for (const s of list) {
      const px = prices[s.token];
      if (!(px > 0)) continue;
      if (px > s.peak) s.peak = px;
      // 📉 "How Auto closes" on Trailing stop: once the trade is up, the stop
      // follows its best price and sells the rest when the price falls back.
      if (state.closeBy === "trail") {
        const why = trailc.trailExit(
          { entry: s.entry, peak: s.peak, px },
          state.trailClose,
        );
        if (why) {
          if ((await fireStop(s, false, px, { share: 1n, label: why })) !== false) {
            delete state.stops[stopId(s.book, s.token)];
            saveStops();
            if (s.agents) agentsLog("exit", `📉 ${s.symbol}: ${why}`);
          }
          continue;
        }
      }
      const held = await holdTick(s, px);
      if (held === "sold" || (held && !s.agents)) continue;
      if (
        !held &&
        (await secExit(s, px, state.selected?.token.address === s.token))
      )
        continue;
      if (s.agents) {
        const byTargets = state.sellTargets && s.tps;
        const longer = byTargets && staysOn(s, px);
        if (byTargets && !holdsGain(s)) {
          // All targets the price has passed, at once: a launch can fall back
          // before the next check.
          for (let k = 0; k < 4 && px >= nextTarget(s); k++) {
            if (nextTarget(s) === null) break;
            const hit = s.tpHit;
            await fireTarget(s, px);
            if (s.tpHit === hit || !state.stops[stopId(s.book, s.token)]) break;
          }
          if (!state.stops[stopId(s.book, s.token)]) {
            agentsLog("exit", `🎯 ${s.symbol}: last target reached`);
            continue;
          }
          if (s.tpHit && px <= stopLevels(s).level) {
            if ((await fireStop(s, false, px)) !== false)
              agentsLog("exit", `🎯 ${s.symbol}: fell back to its locked stop`);
            continue;
          }
        }
        const d = agents.decideExit(
          {
            costEth: s.entry,
            peakPct: s.agents.peakPct,
            openedAt: s.agents.openedAt,
          },
          px,
          Date.now() / 1000,
          // The targets take the profit instead.
          byTargets
            ? {
                ...s.agents.cfg,
                maxHoldSec: longer ? gain.LONG_S : s.agents.cfg.maxHoldSec,
                takeProfitPct: Infinity,
                // 💎 The tightening stop does this job after TP1.
                ...(held ? { drawdownArmPct: 0 } : {}),
              }
            : s.agents.cfg,
        );
        s.agents.peakPct = d.peakPct;
        if (d.exit) {
          if (
            (await fireStop(s, false, px, {
              share: 1n,
              label: `🎯 Agents ${d.reason}`,
            })) === false
          )
            continue;
          agentsLog("exit", `🎯 ${s.symbol}: ${d.reason}`);
        }
        continue;
      }
      const wave = waveExitWhy(s, px);
      if (wave && exitColorOk(s.token)) {
        if (
          (await fireStop(s, false, px, {
            share: 1n,
            label: `🌊 First wave topped +${((s.peak / s.entry - 1) * 100).toFixed(1)}% · ${wave}: closed 100%`,
          })) === false
        )
          continue;
        delete state.stops[stopId(s.book, s.token)];
        watchRebuy(s.token, s.peak);
        continue;
      }
      if (s.ewave || s.green) {
        if (px <= stopLevels(s).level) await fireStop(s, false, px);
        continue;
      }
      if (highAddDue(s, px)) {
        await highAdd(s, px);
        continue;
      }
      const { level, trailing } = stopLevels(s);
      const onScreen = state.selected?.token.address === s.token;
      if (
        px <= level &&
        trailing &&
        elliottW1() &&
        onScreen &&
        !lastCandleRed()
      ) {
        // Green candle under the trail: leave it alone until it turns red.
      } else if (
        px <= level &&
        trailing &&
        !state.myExits &&
        !exitColorOk(s.token)
      ) {
        // ⚪→🔴: the trail waits for a white then red candle.
      } else if (px <= level) await fireStop(s, trailing, px);
      else if (
        s.tps &&
        nextTarget(s) &&
        px >= nextTarget(s) &&
        // 🪜 and 🎯 sell into the push
        (s.ladder || state.sellTargets || sellColorOk(s.token))
      )
        await fireTarget(s, px);
    }
    saveStops();
    drawStopLine();
  } finally {
    checkingStops = false;
  }
}

// ⌛ Practice coins whose simulator time is over (Eugenius, 2026-12-23: "NO
// FIRING IN 2 HR DATA"). A session lasts 2 hours and so does each coin; after
// that nothing moves the price, no exit can close the trade, and five of them
// filled every Auto slot for good. They are closed at the last price seen. If
// none was ever seen, the cost goes back and no win or loss is recorded.
const simLast = store.get("pwe.sim.last", {}); // token -> last price seen
async function settleEndedSims() {
  if (!isSim() || checkingStops) return;
  checkingStops = true;
  try {
    const held = paper.holdingsFrom(
      allBookKeys().filter(
        (k) => k.startsWith("pwe.paper.sim.") && ownEntry({ book: k }),
      ),
    );
    const prices = await sim.tokenPrices(held.map((h) => h.address));
    const over = [];
    for (const h of held) {
      if (prices[h.address] > 0) simLast[h.address] = prices[h.address];
      if (sim.coinState(h.address) !== "live") over.push(h);
    }
    for (const h of over) {
      const id = stopId(h.book, h.address);
      const usd = sim.NATIVE[h.book.split(".")[3]]?.usd;
      if (!usd) continue;
      const px = simLast[h.address];
      const why = "⌛ Simulator coin ended";
      paper.useBook(h.book, state.stops[id]?.start ?? paper.startAmount());
      if (px > 0) {
        const q = sim.estimateQuote({
          side: "sell",
          priceUsd: px,
          liquidity:
            state.stops[id]?.liq ||
            (simWallets.isWalletKey(h.book) ? 4 * usd : 10_000), // 2 SOL pool
          nativeUsd: usd,
          amountIn: h.amount,
        });
        paper.applyTrade({
          side: "sell",
          token: h.address,
          symbol: h.symbol,
          decimals: h.decimals,
          amountIn: h.amount,
          amountOut: q.amountOut,
          usdIn: q.amountInUsd,
          usdOut: q.amountOutUsd,
          why,
        });
      } else
        paper.refund(
          h.address,
          BigInt(Math.round(((h.costUsd || 0) / usd) * 1e9)) * 10n ** 9n,
          why,
        );
      delete state.stops[id];
      delete state.rugWatch[rugId(h.book, h.address)];
      delete simLast[h.address];
    }
    if (held.length) {
      const now = new Set(held.map((h) => h.address));
      for (const a of Object.keys(simLast)) if (!now.has(a)) delete simLast[a];
      store.set("pwe.sim.last", simLast);
    }
    if (!over.length) return;
    saveStops();
    mergeSave("pwe.rugwatch", state.rugWatch);
    notify(
      `⌛ Closed ${over.length} practice coin${over.length === 1 ? "" : "s"} whose 2-hour simulation is over: ${over
        .slice(0, 5)
        .map((h) => h.symbol)
        .join(", ")}${over.length > 5 ? "…" : ""}. The slots are free for Auto`,
      "review",
    );
  } finally {
    checkingStops = false;
    syncBook();
  }
  refreshTokenBalance();
  loadPortfolio();
  drawStopLine();
}

// 🏔 The second half of a High-Cap Dip buy: once per trade, 15% under the
// first buy (🔱 Prime Swing Pro: one usual candle move under it), only with Auto on and before any profit was taken. The stop and
// the target then count from the average price.
function highAddDue(s, px) {
  return !!(
    (s.high || s.prime) &&
    s.addWei &&
    !(s.tpHit > 0) &&
    autoLive() &&
    (s.sim || !dayStopped()) &&
    !offLimits(s.token) &&
    px <= (s.prime ? s.addAt : highcap.addPrice(s.entry)) &&
    px > stopLevels(s).level
  );
}
async function highAdd(s, px) {
  const amountIn = BigInt(s.addWei);
  delete s.addWei;
  paper.useBook(s.book, s.start);
  try {
    const nativeUsd = s.sim
      ? 0
      : s.chain === "solana"
        ? await solUsd()
        : await baseEthUsd();
    const q = s.sim
      ? sim.fill({ side: "buy", pool: s.pool, amountIn })
      : s.chain === "solana" && phantomBook(s.book)
        ? await phantomKeep(async () =>
            phantom.fill(
              await phantomQuote({
                side: "buy",
                token: s.token,
                amount18: amountIn,
                priceUsd: px,
                slippageBps: state.slippageBps,
              }),
            ),
          )
        : sim.estimateQuote({
            side: "buy",
            priceUsd: px,
            liquidity: s.liqNow ?? s.liq,
            nativeUsd,
            amountIn,
            real: true,
          });
    const h = paper.holdings().find((x) => x.address === s.token);
    if (!h || h.amount === 0n) return;
    // The estimate counts in 18 decimals; the position may not.
    const amountOut = s.sim
      ? q.amountOut
      : (q.amountOut * 10n ** BigInt(h.decimals)) / 10n ** 18n;
    paper.applyTrade({
      side: "buy",
      token: s.token,
      symbol: s.symbol,
      decimals: h.decimals,
      amountIn,
      amountOut,
      usdIn: q.amountInUsd,
      usdOut: q.amountOutUsd,
    });
    devCopy.followBuy(s.token, "Auto's second buy");
    const n = paper.holdings().find((x) => x.address === s.token);
    s.entry = n.costUsd / (Number(n.amount) / 10 ** n.decimals);
    s.peak = Math.max(s.entry, px);
    s.tps = s.prime
      ? prime.primeTargets(s.entry, s.atr, primeOf(s))
      : [highcap.targetPrice(s.entry)];
    notify(
      `${s.prime ? "🔱" : "🏔"} ${s.prime ? "Second buy" : "Second half bought"}: ${s.symbol} dipped ${s.prime ? "to its line" : `${highcap.HIGH_CAP.addPct}% more`}, average now ${fmtPrice(s.entry)}. Practice only`,
      "buy",
    );
  } catch (err) {
    toast(
      `${s.prime ? "🔱" : "🏔"} Second buy on ${s.symbol} missed: ${err.message}`,
      "error",
    );
  } finally {
    phantomRestore();
    saveStops();
    syncBook();
    refreshTokenBalance();
    loadPortfolio();
  }
}

// 🌊 First-wave exit (Eugenius, 2026-12-18): once the first wave has carried
// price 5%+ above the entry, the first sell sign closes the whole trade at
// once instead of waiting for TP2/TP3. On the coin on screen a sell sign is a
// ⚡ SELL flash within 5 closed candles, or a red candle (2/7+) or momentum
// turning down after a 2% pullback from the top. On seconds charts the flash
// counts on the forming candle, 1% pullback, checked every second. Coins off screen have no
// candles here, so a 5% pullback from the top counts as the sign.
const WAVE_MIN = 1.05;
function waveExitWhy(s, px) {
  if (state.sig.waveExit === false || s.agents || s.ewave || s.green)
    return null;
  const p = state.selected;
  // 🌊 Elliott wave-1 mode: signals only arm the exit; the red candle
  // crossing the trail closes it (waveFast / checkStops).
  if (s.hold) return null;
  if (elliottW1()) {
    if (
      p?.token.address === s.token &&
      lastStrat?.pool === p.pool &&
      lastStrat.sell &&
      !s.armed
    )
      s.armed = Date.now();
    return null;
  }
  if (!(s.entry > 0) || !(s.peak >= s.entry * WAVE_MIN) || !(px > 0))
    return null;
  const off = 1 - px / s.peak;
  if (p?.token.address === s.token && lastRows.length >= 8) {
    // Seconds charts (Eugenius: "make it more responsive"): a SELL flash on
    // the forming candle counts at once, and a 1% pullback is enough.
    const fast = readsTrades();
    const lf = lastFlashes[lastFlashes.length - 1];
    if (lf && lf.side !== "buy") {
      const since = lastRows
        .slice(0, -1)
        .filter((r) => r.time >= lf.time).length;
      if (since >= (fast ? 0 : 1) && since <= 5) return "⚡ SELL flash";
    }
    if (off < (fast ? 0.01 : 0.02)) return null;
    const sr = shadeRead(lastRows);
    if (sr && sr.dir === "red" && sr.level >= SHADE_SELL_MIN)
      return `🎨 red candle ${sr.level + 1}/7`;
    if ((birdMomentum(lastRows)?.m ?? 0) < -0.2) return "momentum turned down";
    return null;
  }
  return off >= 0.05 ? "5% off the wave top" : null;
}

// 📉 Long exits (Eugenius, 2026-12-19): "close it when its lower then
// retracement of 32.8% from previous high" (built as 38.2%, the Fibonacci
// level, adjustable) and "close the trade when candle turns medium level of
// color (pink) and if dark red shows close the trade as well". These close at
// once, without the ⚪→🔴 exit hold. Coin on screen, practice trades only.
const LONG_RETR = [23.6, 32.8, 38.2, 50];
function longExitWhy(s, px) {
  if (!state.longExit) return null;
  const peakUp = s.peak / s.entry - 1;
  if (peakUp >= 0.02) {
    const r = state.longRetr / 100;
    const level = s.peak - r * (s.peak - s.entry);
    if (px < level)
      return `📉 Fell under the ${state.longRetr}% retracement from the high`;
  }
  const rows = lastRows.filter((x) => x.close > 0);
  const sh = shadeRead(rows);
  if (sh?.dir === "red" && sh.level >= 2)
    return sh.level >= 5 ? "🟥 Dark red candle" : "🩷 Pink (medium red) candle";
  // The forming candle counts once it is already dark red.
  if (rows.length >= 8) {
    const m = momentumSeries(rows);
    const i = rows.length - 1;
    const up = candleUp(rows, i);
    if (!up && shadeLevel(up, m[i]) >= 5) return "🟥 Dark red candle (forming)";
  }
  return null;
}
// 🎯 Target: the next take-profit, and once price runs past the last one
// the target is extended by 61.8% of the move so far (announced on the chart).
function targetOf(s) {
  if (s.target > 0) return s.target;
  return nextTarget(s) || s.tps?.at?.(-1) || null;
}
function targetTick(s, px) {
  const t = targetOf(s);
  if (!(t > 0)) return;
  const allTps = !s.tps || (s.tpHit || 0) >= s.tps.length;
  if (px >= t && (allTps || s.target > 0)) {
    const next = px + 0.618 * (px - s.entry);
    s.target = next;
    s.targetExt = (s.targetExt || 0) + 1;
    saveStops();
    const msg = `🎯 ${s.symbol} target extended to ${fmtPrice(next)} (+${((next / s.entry - 1) * 100).toFixed(0)}% from the buy)`;
    toast(msg, "info");
    podcastEvent(msg, "extend");
    if (announceAll()) say(`${s.symbol} target extended`);
    const ml = stratMarks.get(s.pool) || [];
    const ts = lastRows.at(-1)?.time;
    if (ts) ml.push({ ts, text: "🎯 TARGET EXTENDED" });
    stratMarks.set(s.pool, ml.slice(-20));
  }
  drawTargetLine(s);
}
let targetLine = null;
function drawTargetLine(s) {
  if (!candles) return;
  const t = s ? targetOf(s) : null;
  const key = t ? `${t}` : "";
  if (targetLine && targetLine.key === key && targetLine.series === candles)
    return;
  if (targetLine?.series === candles)
    try {
      candles.removePriceLine(targetLine.line);
    } catch {}
  targetLine = null;
  if (!(t > 0)) return;
  targetLine = {
    key,
    series: candles,
    line: candles.createPriceLine({
      price: t,
      color: "#ffd23f",
      lineWidth: 2,
      lineStyle: 1,
      axisLabelVisible: true,
      title: `🎯 TARGET${s.targetExt ? ` (extended ×${s.targetExt})` : ""} +${((t / s.entry - 1) * 100).toFixed(0)}%`,
    }),
  };
}
// Closes are handed to the 🎙 podcast and marked on the chart. The sale itself
// (fireStop) already says it out loud.
function announceClose(s, label, up) {
  podcastEvent(
    `${s.symbol} ${up >= 0 ? "+" : "−"}${Math.abs(up).toFixed(1)}%`,
    up >= 0 ? "profit" : "loss",
  );
  const ml = stratMarks.get(s.pool) || [];
  const ts = lastRows.at(-1)?.time;
  if (ts)
    ml.push({ ts, text: `🔔 CLOSED ${up >= 0 ? "+" : ""}${up.toFixed(1)}%` });
  stratMarks.set(s.pool, ml.slice(-20));
}

// ⚡ Fast first-wave check for the coin on screen, every second, from the
// live candle price (no price fetch), so a SELL on a seconds chart closes
// the trade within about a second instead of at the next stop check.
// ⏱ Seconds exits for every strategy (Eugenius, 2026-12-21, "go for it"):
// 1. a SELL signal on the chart after the buy closes the trade;
// 2. rug zone: from +150% the trade closes if it gives back 8% from its top,
//    and at +300% it closes (rugs tend to come in that zone);
// 3. vertical measure of wave 1: H = top − point 0 (the lowest low before
//    the buy). Once the trade is up 5%+, a drop of 23.6% of H from the top
//    means wave 1 has ended: this works as the trailing stop;
// 4. a red candle alone never closes (see exitHeld).
const SEC_X = { zone: 1.5, zoneGive: 0.08, top: 3, retr: 0.236, arm: 0.05 };
// Rule 3 above, as a price.
function waveTrail(s) {
  const low0 = s.low0 > 0 && s.low0 <= s.entry ? s.low0 : s.entry;
  const H = s.peak - low0;
  const level = s.peak - SEC_X.retr * H;
  // 🛤 Further back while momentum is strong, inside the guard rail.
  const looser = H > 0 && runningWell(s);
  return {
    H,
    looser,
    level: looser
      ? rail.looserTrail({
          level,
          peak: s.peak,
          floor: Math.max(targetLock(s), lockedIn(s)),
        })
      : level,
  };
}
// The stop as it is shown: the wave's own trailing stop when that one is
// closer than the plain stop and really closes the trade.
function shownStop(s) {
  const plain = stopLevels(s);
  if (plain.holding) return plain;
  const waveCloses =
    guarded(s) &&
    state.secExits &&
    state.closeBy === "wave" &&
    s.peak >= s.entry * (1 + SEC_X.arm);
  const wave = waveCloses ? waveTrail(s) : null;
  return wave?.level > plain.level ? { ...wave, trailing: true } : plain;
}
async function secExit(s, px, onScreen) {
  // 🎯 A snipe closes on the agents playbook only (checkStops) or a rug alarm.
  if (
    !state.secExits ||
    s.agents ||
    s.ewave ||
    s.green ||
    s.hold ||
    s.short ||
    !(s.entry > 0)
  )
    return false;
  const up = px / s.entry - 1;
  const peakUp = s.peak / s.entry - 1;
  let label = null;
  if (onScreen) {
    const lf = lastFlashes[lastFlashes.length - 1];
    const opened = (s.at || 0) / 1000;
    if (s.at && lf && lf.side !== "buy" && (lf.time ?? 0) > opened)
      label = `⏱ SELL signal: closed 100% at ${fmtPct(up * 100)}`;
  }
  if (!label && up >= SEC_X.top)
    label = `⏱ Rug zone: +${(up * 100).toFixed(0)}% (≥ +300%), closed 100%`;
  if (!label && peakUp >= SEC_X.zone && px <= s.peak * (1 - SEC_X.zoneGive))
    label = `⏱ Rug zone: gave back 8% from the +${(peakUp * 100).toFixed(0)}% top, closed 100%`;
  if (!label && peakUp >= SEC_X.arm) {
    const { level, H } = waveTrail(s);
    if (H > 0 && px <= level)
      label = `⏱ Wave 1 end: fell ${(((s.peak - level) / H) * 100).toFixed(1)}% of the wave's height from the +${(peakUp * 100).toFixed(0)}% top, closed 100% at ${fmtPct(up * 100)}`;
  }
  if (!label) return false;
  if ((await fireStop(s, false, px, { share: 1n, label })) === false)
    return false;
  announceClose(s, label, up * 100);
  delete state.stops[stopId(s.book, s.token)];
  saveStops();
  return true;
}

async function waveFast() {
  const p = state.selected;
  const px = Number(lastRows[lastRows.length - 1]?.close);
  if (!p || !(px > 0) || checkingStops) return;
  const list = Object.values(state.stops).filter(
    // The same coin can have a second pool at quite another price.
    (s) =>
      s.pool === p.pool && (!s.agents || holdsGain(s)) && !s.ewave && !s.green,
  );
  if (!list.length) return;
  checkingStops = true;
  try {
    for (const s of list) {
      if (px > s.peak) s.peak = px;
      if (s.hold) continue; // 🏔 held: checkStops has its stop and target
      if ((await holdTick(s, px)) || s.agents) continue;
      if (await secExit(s, px, true)) continue;
      targetTick(s, px);
      // 🔬 Micro: closed under both EMA 34 and EMA 89 → sell 100%.
      if (state.strategy === "micro") {
        const u = microUnderBoth(lastRows);
        if (u) {
          const up = (px / s.entry - 1) * 100;
          const label = `🔬 Micro: candle closed under EMA 34 and EMA 89, sold 100% at ${up >= 0 ? "+" : ""}${up.toFixed(1)}%`;
          if ((await fireStop(s, false, px, { share: 1n, label })) === false)
            continue;
          announceClose(s, label, up);
          delete state.stops[stopId(s.book, s.token)];
          saveStops();
          drawStopLine();
          continue;
        }
      }
      // 🎯 His wave 0→1 runs: about +100% to +180% (Eugenius, 2026-12-20).
      // Rug-only exits ask once at +100% and once at +180%.
      if (state.rugOnly) {
        const up = (px / s.entry - 1) * 100;
        for (const z of [180, 100])
          if (up >= z && !(s.zoneAsked >= z)) {
            s.zoneAsked = z;
            w1Prompt(
              s,
              px,
              (s.peak / s.entry - 1) * 100,
              z === 100
                ? "in the +100–180% zone"
                : "at +180%, the top of the zone",
            );
            break;
          }
      }
      // 🐦 His exit (2026-12-20): "close the trade upon when elliott reaches
      // maximum wave 1 and only close when the bird is red and if bird is
      // green do not close and keep it going long".
      if (state.myExits) {
        const topUp = (s.peak / s.entry - 1) * 100;
        if (
          topUp >= BIRD_EXIT_MIN_PCT &&
          px < s.peak &&
          birdRedSince !== null &&
          Date.now() - birdRedSince >= BIRD_RED_MS
        ) {
          if (state.rugOnly) {
            w1Prompt(s, px, topUp);
            continue;
          }
          const up = (px / s.entry - 1) * 100;
          const label = `🐦 Bird red after the wave-1 top (+${topUp.toFixed(1)}%): closed 100% at ${up >= 0 ? "+" : ""}${up.toFixed(1)}%`;
          if ((await fireStop(s, false, px, { share: 1n, label })) === false)
            continue;
          announceClose(s, label, up);
          delete state.stops[stopId(s.book, s.token)];
          saveStops();
          drawStopLine();
          continue;
        }
      }
      const lx = state.myExits ? null : longExitWhy(s, px);
      if (lx) {
        const up = (px / s.entry - 1) * 100;
        const label = `${lx} (${up >= 0 ? "+" : ""}${up.toFixed(1)}%): closed 100%`;
        if ((await fireStop(s, false, px, { share: 1n, label })) === false)
          continue;
        announceClose(s, label, up);
        delete state.stops[stopId(s.book, s.token)];
        saveStops();
        drawStopLine();
        continue;
      }
      // 🔴 Trailing stop crossed = end of wave 1 (Eugenius, 2026-12-19):
      // on the coin on screen the stop / trail is read every second from the
      // live candle, and crossing it closes the whole trade at once (it used
      // to wait for the 5 s / portfolio stop check).
      const lv = stopLevels(s);
      if (
        lv.trailing &&
        px <= lv.level &&
        (!(elliottW1() || state.myExits) || lastCandleRed()) &&
        (state.myExits || exitColorOk(s.token))
      ) {
        const up = (px / s.entry - 1) * 100;
        if (
          (await fireStop(s, lv.trailing, px, {
            share: 1n,
            label: `🔴 Red candle crossed the trailing stop · end of wave 1 (${up >= 0 ? "+" : ""}${up.toFixed(1)}%): closed 100%`,
          })) === false
        )
          continue;
        delete state.stops[stopId(s.book, s.token)];
        watchRebuy(s.token, s.peak);
        saveStops();
        drawStopLine();
        continue;
      }
      if (s.sellHold) {
        const mo = birdMomentum(lastRows);
        if (
          (!momentumStrong(mo) || Date.now() - s.sellHold > 5 * 60_000) &&
          exitColorOk(s.token)
        ) {
          delete s.sellHold;
          await closeOnSell(s, px, "⚡ SELL, momentum faded: closed 100%");
          continue;
        }
      }
      const wave = waveExitWhy(s, px);
      if (!wave || !exitColorOk(s.token)) continue;
      if (
        (await fireStop(s, false, px, {
          share: 1n,
          label: `🌊 First wave topped +${((s.peak / s.entry - 1) * 100).toFixed(1)}% · ${wave}: closed 100%`,
        })) === false
      )
        continue;
      delete state.stops[stopId(s.book, s.token)];
      watchRebuy(s.token, s.peak);
      saveStops();
      drawStopLine();
    }
    // Keep the trail line's colour live (green → red as a red candle nears it).
    if (elliottW1()) drawStopLine();
  } finally {
    checkingStops = false;
  }
}

// Sells the whole practice position at the current quote.
// 🎯 Sell at targets (his choice, 2026-12-28): 50%, 25%, 25% (planorder.js).
// With that off, take profit is as he set it on 2026-12-16: TP1 sells 25% of the position, TP2
// another 25% (a third of what's left), TP3 half of what's left; the last
// 25% rides long until the trailing stop / profit lock takes it out.
const TP_SHARE = [4n, 3n, 2n];
const TP_TEXT = ["25%", "25%", "50% of the rest · 25% rides on the trail"];
async function fireTarget(s, px) {
  const n = s.tpHit;
  // 🛤 Target 3 with strong momentum: half of what is left runs on to TP4.
  const runOn = n === 2 && !s.ladder && state.sellTargets && runningWell(s);
  s.tpHit = n + 1;
  const done = await fireStop(
    s,
    false,
    px,
    s.high
      ? {
          bps: highcap.targetBps(),
          label: `🪜 Half out at +${highcap.HIGH_CAP.targetPct}%: took ${highcap.HIGH_CAP.targetShare}% off, the rest is ${s.hold ? "held, out at entry" : "on your exits"}`,
        }
      : s.prime
        ? {
            bps: prime.primeBps(primeOf(s)),
            label: `🪜 TP${n + 1}: took ${primeOf(s).tpShare}% of the rest off, hold ${prime.holdPct(n + 1 + (s.heats || 0), primeOf(s))}%`,
          }
        : s.ladder
          ? {
              bps: smallport.ladderBps(n),
              label: `🪜 Step ${n + 1} of ${s.tps.length} (+${smallport.SMALL_PORT.rungs[n]}%): took ${smallport.SMALL_PORT.rungPct}% off`,
            }
          : n === 3
            ? { share: 1n, label: "🌺 TP4 extended target hit (sold the rest)" }
            : runOn
              ? {
                  share: 2n,
                  label:
                    "🌺 TP3 hit, momentum strong (sold half of the rest, TP4 is next)",
                }
              : {
                  share: (state.sellTargets ? smart.SELL_PARTS : TP_SHARE)[n],
                  label: `🌺 TP${n + 1} hit (sold ${state.sellTargets ? `${SHARES[n] * 100}%` : TP_TEXT[n]})`,
                },
  );
  if (done === false) s.tpHit = n; // 🎮 held for his command
  if (
    (s.ladder || s.tpHit < 3 || runOn) &&
    state.stops[stopId(s.book, s.token)]
  )
    saveStops();
}

// 🎮 My exits (Eugenius, 2026-12-20: "i just care about buy signal only until
// it reaches maximum before the rug pull which i want you to control through
// my command"): Auto's own exits wait for his command (💰 SELL NOW button,
// Shift+S, or saying "sell"). Rug-watch and the hard stop-loss still close.
const heldNoted = new Map();
const BIRD_EXIT_MIN_PCT = 3; // wave 1 has to have climbed 3%+ first
function exitHeld(s, trailing, take) {
  if (take?.manual) return false;
  const label = take?.label || "";
  // 📉 The close method he picked: no other layer holds it back.
  if (state.closeBy === "trail" && label.startsWith(trailc.TRAIL_LABEL))
    return false;
  if (label.startsWith("💎")) return false;
  // 💎 After TP1 only the hold's own rules, the stop loss, a snipe's time
  // limit and a rug alarm close the trade.
  if (holdingOn(s) && take && !/^(🚨|⌛|🛑|🎯 Agents)|\brug\b/iu.test(label))
    return true;
  // 🟢 Green Only sells on a red candle, the stop-loss or a rug alarm.
  if (s.green)
    return (
      trailing ||
      (!!take && !/^(🔴 Red|🚨|⌛)/u.test(label) && !/\brug\b/i.test(label))
    );
  // The stop-loss of a snipe counts as one, like that of any other trade.
  if (s.agents && state.maxLoss && label.startsWith("🎯 Agents stop loss"))
    return false;
  // 🚨 "How Auto closes" on Rug only: a rug alarm or the stop-loss, nothing
  // else. 🏁 Begin keeps the playbook its snipes are made of.
  if (state.closeBy === "rug" && !(s.agents && state.begin))
    return trailing || (!!take && !/🚨|⌛|\brug\b/iu.test(label));
  // 🎯 Targets: a SELL signal or a red candle doesn't close the trade early.
  if (
    state.closeBy === "targets" &&
    !(s.agents && state.begin) &&
    take &&
    !/^(🌺|🪜|🚨|⌛|🛑)|\brug\b/iu.test(label)
  )
    return true;
  // 🌊 EMA waves closes on its own waves, the stop-loss or a rug alarm.
  if (s.ewave)
    return !!take && !/^(🌊 E|🚨|⌛)/u.test(label) && !/\brug\b/i.test(label);
  if (state.sellTargets && label.startsWith("🌺")) return false;
  // 🪜 PWE Small Fry sells a slice on the way up, never the whole trade.
  if (label.startsWith("🪜")) return false;
  // 🏔 A held High-Cap Dip trade closes on the rug alarm or its own stop.
  if (s.hold) {
    if (label.startsWith("🚨") || /\brug\b/i.test(label)) return false;
    return !!take || trailing || (state.rugOnly && !state.maxLoss);
  }
  if (state.secExits) {
    // ⏱ His seconds rules (2026-12-21): SELL signal, rug zone and the
    // trailing stop close; a red candle alone never does.
    if (label.startsWith("⏱") || (trailing && !take)) return false;
    if (/🩷|[Pp]ink|dark red|red candle|candle red/.test(label)) {
      const k = `${s.token}:redhold`;
      if (Date.now() - (heldNoted.get(k) || 0) > 60_000) {
        heldNoted.set(k, Date.now());
        autoWhy.push({
          t: Date.now(),
          why: `⏱ held ${s.symbol}: red candle alone doesn't close (trailing stop does)`,
        });
      }
      return true;
    }
  }
  if (state.rugOnly) {
    if (label.startsWith("🚨") || /\brug\b/i.test(label)) return false;
    // 🛑 Max loss (2026-12-21, from his 3-day report): the planned stop-loss
    // still fires under rug-only, so a slow bleed can't run to −45%.
    if (state.maxLoss && !take && !trailing) return false;
    const k = `${s.token}:rugonly`;
    if (Date.now() - (heldNoted.get(k) || 0) > 60_000) {
      heldNoted.set(k, Date.now());
      autoWhy.push({
        t: Date.now(),
        why: `🚨 held ${s.symbol}: rug-only exits (${(label || (trailing ? "trailing stop" : "stop")).slice(0, 36)})`,
      });
    }
    return true;
  }
  if (!state.myExits) return false;
  if (label.startsWith("🚨")) return false; // rug-watch
  if (!take && !trailing) return false; // hard stop-loss
  if (/stop.?loss|\bSL\b|rug/i.test(label)) return false;
  // His exit rules (2026-12-20): the bird turning red after the wave-1 top,
  // and the trailing stop going red.
  if (label.startsWith("🐦") || trailing || /trailing stop/i.test(label))
    return false;
  if (label.startsWith("🔬")) return false; // his Micro EMA 34/89 exit
  const k = `${s.token}:${label.slice(0, 24)}`;
  if (Date.now() - (heldNoted.get(k) || 0) > 60_000) {
    heldNoted.set(k, Date.now());
    autoWhy.push({
      t: Date.now(),
      why: `🐦 held ${s.symbol}: ${label.slice(0, 40)} (bird still green or no trail cross)`,
    });
  }
  return true;
}
// 🌊 Wave-1 top: ask, don't sell (rug-only exits). Once per top; asks again
// only after a new peak 3% higher.
function w1Prompt(s, px, topUp, why = "bird red", own = "") {
  if (why === "bird red") {
    if (s.w1Asked && s.peak < s.w1Asked * 1.03) return;
    s.w1Asked = s.peak;
  }
  const up = (px / s.entry - 1) * 100;
  const sym = s.symbol || state.selected?.token.symbol || "";
  notify(
    `${own || "🌊 Wave 1"} ${why === "bird red" ? "topped" : why} on ${sym} (top +${topUp.toFixed(1)}%, now ${up >= 0 ? "+" : ""}${up.toFixed(1)}%). Sell? Your call: 💰 SELL or keep holding`,
    "queue",
  );
  document.querySelector(".w1-prompt")?.remove();
  const box = document.createElement("div");
  box.className = "w1-prompt";
  box.setAttribute("role", "alertdialog");
  box.innerHTML =
    `<b>${own || "🌊 Wave 1 top"} · ${esc(sym)}</b>` +
    `<span>Top +${topUp.toFixed(1)}% · now ${up >= 0 ? "+" : ""}${up.toFixed(1)}% · ${esc(why)}</span>` +
    `<div><button type="button" class="sell-now" data-w1sell>💰 SELL</button>` +
    `<button type="button" data-w1hold>Keep holding</button></div>` +
    `<small>Practice · your call · not advice</small>`;
  $("chart-area").append(box);
  box.querySelector("[data-w1sell]").addEventListener("click", () => {
    box.remove();
    sellNow();
  });
  box
    .querySelector("[data-w1hold]")
    .addEventListener("click", () => box.remove());
  setTimeout(() => box.remove(), 60_000);
}
// Debug/preview: show the wave-1 prompt for the coin on screen.
window.pweW1 = () => {
  const p = state.selected;
  if (!p) return "no coin";
  const px = Number(p.priceUsd) || lastRows.at(-1)?.close || 1;
  w1Prompt(
    { symbol: p.token.symbol, entry: px / 1.05, peak: px * 1.03 },
    px,
    8.2,
  );
  return "shown";
};
async function sellNow() {
  const p = state.selected;
  if (!p) return toast("Open a coin first", "error");
  const recs = Object.values(state.stops).filter(
    (x) => x.token === p.token.address,
  );
  const px =
    Number(lastLivePx) > 0
      ? Number(lastLivePx)
      : Number(lastRows.at(-1)?.close) || Number(p.priceUsd);
  if (!recs.length) {
    if (paper.tokenBalance(p.token.address) > 0n)
      return $("tf") && quickOrder("sell", 100);
    return toast(`No practice position on ${p.token.symbol}`, "soft");
  }
  for (const r of recs) {
    const up = (px / r.entry - 1) * 100;
    const label = `💰 SELL NOW (your command, ${up >= 0 ? "+" : ""}${up.toFixed(1)}%): closed 100%`;
    if (
      (await fireStop(r, false, px, { share: 1n, label, manual: true })) ===
      false
    )
      continue;
    announceClose(r, label, up);
    delete state.stops[stopId(r.book, r.token)];
  }
  saveStops();
  drawStopLine();
  renderChartPnl();
}
window.pweSellNow = sellNow;
// Debug/tests: the open trade on this coin and what the guard rail does with it.
window.pweGuard = () => {
  const p = state.selected;
  const s = p && state.stops[stopId(paper.bookKey(), p.token.address)];
  return s
    ? {
        trade: s,
        ...shownStop(s),
        strong: runningWell(s),
        left: String(paper.tokenBalance(s.token)),
      }
    : null;
};
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-sellnow-card]")) sellNow();
});
// A failed sell (3 in 100 fail in the realistic simulator) returns false, so
// the caller keeps the stop, and is tried again 5 s later. The stop used to be
// deleted, and the coin then held its slot with nothing left to close it.
const sellRetry = new Map(); // token -> not before
async function fireStop(s, trailing, px, take = null) {
  if (exitHeld(s, trailing, take)) return false;
  const now = take?.manual || (take?.label || "").startsWith("🚨");
  if (!now && Date.now() < (sellRetry.get(s.token) || 0)) return false;
  let sold = true;
  paper.useBook(s.book, s.start);
  try {
    const held = paper.tokenBalance(s.token);
    const amountIn = take?.bps
      ? (held * take.bps) / 10_000n
      : take
        ? held / take.share
        : held;
    if (amountIn > 0n) {
      let q;
      let decimals = 18;
      if (s.sim) q = sim.fill({ side: "sell", pool: s.pool, amountIn });
      else if (s.chain === "solana" && phantomBook(s.book))
        q = await phantomKeep(() => phantomSell(s, amountIn, px));
      else if (s.chain === "solana")
        q = sim.estimateQuote({
          side: "sell",
          priceUsd: px,
          liquidity: s.liq,
          nativeUsd: await solUsd(),
          amountIn,
          real: true,
        });
      else {
        decimals = await tokenDecimals(s.token).catch(() => 18);
        q = await quote({ tokenIn: s.token, tokenOut: NATIVE, amountIn }).catch(
          async (err) => {
            // No aggregator route (brand-new pool): estimate the practice fill.
            const ethUsd = await baseEthUsd();
            if (!(px > 0 && ethUsd > 0)) throw err;
            return sim.estimateQuote({
              side: "sell",
              priceUsd: px,
              liquidity: s.liqNow ?? s.liq,
              nativeUsd: ethUsd,
              amountIn,
              real: true,
            });
          },
        );
      }
      const res = paper.applyTrade({
        side: "sell",
        token: s.token,
        symbol: s.symbol,
        decimals,
        amountIn,
        amountOut: q.amountOut,
        usdIn: q.amountInUsd,
        usdOut: q.amountOutUsd,
        why: take?.manual
          ? "manual"
          : take?.label || (trailing ? "🎯 Trailing stop" : "🛑 Stop-loss"),
      });
      const pnl = res?.pnlUsd;
      notify(
        `${take ? take.label + ":" : trailing ? "🎯 Trailing stop" : "🛑 Stop-loss"} sold ${take && take.share > 1n ? `1/${take.share} of ` : ""}${s.symbol}${
          Number.isFinite(pnl)
            ? ` ${pnl >= 0 ? "+" : "−"}${fmtUsdFull(Math.abs(pnl))}`
            : ""
        }`,
        pnl > 0 ? "profit" : "loss",
      );
      if (paper.tokenBalance(s.token) === 0n)
        quantumPop(
          s.symbol,
          s.token,
          take?.label || (trailing ? "🎯 Trailing stop" : "🛑 Stop-loss"),
        );
    }
    if (!take || paper.tokenBalance(s.token) === 0n)
      delete state.stops[stopId(s.book, s.token)];
  } catch (err) {
    sold = false;
    sellRetry.set(s.token, Date.now() + 5_000);
    toast(`Stop on ${s.symbol} could not sell yet: ${err.message}`, "error");
  } finally {
    phantomRestore();
    syncBook();
    refreshTokenBalance();
    loadPortfolio();
  }
  return sold;
}

function bindLossGuard() {
  for (const [id, key] of [
    ["lg-pool", "minPoolUsd"],
    ["lg-grace", "graceS"],
    ["lg-trip", "maxRoundTripPct"],
  ]) {
    const el = $(id);
    if (!el) continue;
    el.value = String(state.lossGuard[key]);
    el.addEventListener("change", () => {
      state.lossGuard = lossg.guardCfg({
        ...state.lossGuard,
        [key]: Number(el.value),
      });
      store.set("pwe.lossGuard", state.lossGuard);
      el.value = String(state.lossGuard[key]);
      refreshPicks();
    });
  }
}
function bindStops() {
  bindLossGuard();
  const show = (refreshStopUi = () => {
    $("stop-on").checked = state.stopCfg.on;
    $("stop-pct").value = state.stopCfg.stopPct;
    $("trail-pct").value = state.stopCfg.trailPct;
    $("stop-lock").checked = state.stopCfg.lock !== false;
    $("dev-gate").checked = state.stopCfg.devGate !== false;
  });
  show();
  for (const [id, key] of [
    ["stop-lock", "lock"],
    ["dev-gate", "devGate"],
  ])
    $(id).addEventListener("change", () => {
      state.stopCfg[key] = $(id).checked;
      store.set("pwe.stopcfg", state.stopCfg);
      drawStopLine();
    });
  const save = () => {
    store.set("pwe.stopcfg", state.stopCfg);
    drawStopLine();
  };
  $("stop-on").addEventListener("change", () => {
    state.stopCfg.on = $("stop-on").checked;
    save();
  });
  for (const [id, key] of [
    ["stop-pct", "stopPct"],
    ["trail-pct", "trailPct"],
  ])
    $(id).addEventListener("change", () => {
      const v = Number($(id).value);
      if (!(v >= 0 && v < 100) || (key === "stopPct" && v < 1)) return show();
      state.stopCfg[key] = v;
      save();
    });
}

function runSignals(rows) {
  chartRows = rows;
  const under = isSlowTf(state.tf);
  if (under) {
    readUnder();
    // Same rule as at the end of this function, on Auto's own candles.
    const st = lastSetups[lastSetups.length - 1];
    if (state.sig.on && !mtfOn() && st?.status === "signal")
      maybeAutoBuy(st, lastRows);
  } else {
    lastRows = rows;
    bird?.setMood(birdMomentum(rows));
  }
  if (state.tf === "5m" && state.selected && rows.length >= 30)
    topRows.set(state.selected.pool, { rows, t: Date.now() });
  if (!candles) return;
  for (const l of zoneLines) candles.removePriceLine(l);
  zoneLines = [];
  lastSignal = null;
  lastSetup = null;
  $("sig-buy").hidden = true;
  drawScalpi(rows);
  const strat = stratBuyMarkers(rows);
  fakeOwn = strat.filter(isBuySignal).map((m) => m.time);
  const flashMarkers = [
    ...scalpiMarkers(rows),
    ...quantumFlashMarkers(rows),
    ...strat,
    ...tradeMarkers(rows),
    ...planMarkers(rows),
  ];
  if (!state.sig.on || !rows.length) {
    baseMarkers = flashMarkers;
    paintFakes(false);
    showMarkers(flashMarkers);
    keepTradeInView(flashMarkers);
    feedQuantumSignals([]);
    $("sig-status").textContent = state.sig.on
      ? ""
      : "Pullback marks hidden (strategies still read pullbacks)";
    // Hidden, not off: the strategies still need the pullback setups.
    chartSetups = rows.length ? signals.detect(rows, sigOpts()) : [];
    if (!under) lastSetups = chartSetups;
    runStrategy();
    return;
  }
  const opts = sigOpts();
  const setups = signals.detect(rows, opts);
  chartSetups = setups;
  if (!under) lastSetups = setups;
  queueMicrotask(runStrategy);
  const markers = [];
  for (const st of setups) {
    markers.push({
      time: st.lowTime,
      position: "belowBar",
      color: "#86a19d",
      shape: "circle",
      text: "",
    });
    markers.push({
      time: st.highTime,
      position: "aboveBar",
      color: "#f5c04a",
      shape: "arrowDown",
      text: `+${st.movePct.toFixed(0)}%`,
    });
    if (st.signal)
      markers.push({
        time: st.signal.time,
        position: "belowBar",
        color: "#2dd4bf",
        shape: "arrowUp",
        text: "BUY",
      });
  }
  baseMarkers = [...markers, ...flashMarkers];
  paintFakes(false);
  showMarkers(baseMarkers);
  keepTradeInView(baseMarkers);
  feedQuantumSignals(setups);
  const last = setups[setups.length - 1];
  lastSetup = last || null;
  feedQuantum();
  if (!last) {
    $("sig-status").textContent =
      `Watching for a ${opts.impulsePct}% impulse in ${opts.impulseWindow} candles`;
    return;
  }
  if (last.status !== "cancelled") {
    const line = (price, title) =>
      candles.createPriceLine({
        price,
        color: "#f5c04a",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title,
      });
    zoneLines = [
      line(last.zoneTop, `${opts.retraceMin}%`),
      line(last.zoneBottom, `${opts.retraceMax}%`),
    ];
    const range = last.high - last.low;
    const pl = (price, color, lineWidth, lineStyle, title) =>
      candles.createPriceLine({
        price,
        color,
        lineWidth,
        lineStyle,
        axisLabelVisible: true,
        title,
      });
    zoneLines.push(
      pl(last.high - range * 0.5, "#e6f2f0", 1, 1, "50% resistance"),
    );
    if (last.signal)
      zoneLines.push(
        pl(last.signal.price, "#2dd4bf", 2, 0, "▲ ENTRY"),
        pl(last.high - range * 0.786, "#f2545b", 1, 3, "Stop 78.6%"),
        ...(state.strategy === "hummingbird"
          ? [] // TP2 marks the top in the Hummingbird strategy
          : [pl(last.high, "#f5c04a", 1, 3, "Target: top")]),
      );
  }
  const zone = `zone ${fmtPrice(last.zoneBottom)} to ${fmtPrice(last.zoneTop)}`;
  const text = {
    building: `Impulse +${last.movePct.toFixed(0)}% building, ATR still rising`,
    waiting: `Impulse +${last.movePct.toFixed(0)}% topped at ${fmtPrice(last.high)}; waiting for pullback into ${zone}`,
    cancelled: `Last setup cancelled: price closed below the ${opts.retraceMax}% level`,
    signal: last.signal
      ? `<b>BUY signal</b> · entry ${fmtPrice(last.signal.price)} · 50% ${fmtPrice(last.high - (last.high - last.low) / 2)} · stop ${fmtPrice(
          last.high - (last.high - last.low) * 0.786,
        )} · top ${fmtPrice(last.high)}`
      : "",
  }[last.status];
  $("sig-status").innerHTML = text;
  if (last.status === "signal") {
    lastSignal = last;
    $("sig-buy").hidden = false;
    $("sig-buy").textContent = `Practice buy ${tradeSize()} ${nativeSym()}`;
    const key = `${state.selected?.pool}:${last.signal.time}`;
    const fresh = rows.slice(-2).some((r) => r.time === last.signal.time);
    if (fresh && !state.announced.has(key)) {
      state.announced.add(key);
      notify(
        `📈 Pullback BUY signal on ${state.selected.token.symbol}`,
        "signal",
      );
    }
    // In Multi-level mode auto buys come from the fixed 5m engine, never from
    // whatever timeframe the chart happens to show.
    if (!mtfOn() && !under) maybeAutoBuy(last, rows);
  }
}

// Paper only: buys once per new signal, and only if it is on one of the latest two candles.
function maybeAutoBuy(setup, rows) {
  const key = `${state.selected?.pool}:${setup.signal.time}`;
  if (!autoLive() || state.sigSeen.has(key)) return;
  state.sigSeen.add(key);
  const recent = rows.slice(-2).some((r) => r.time === setup.signal.time);
  if (recent) practiceBuyNow(tradeSize(), "Auto practice buy on signal");
}

// One-time: 5 trades at once (Eugenius, 2026-12-20: "max for 5").
// Then (same day): "lets trade 2 different trades for now".
if (!store.get("pwe.maxOpen.v2", false)) {
  state.sig.maxOpen = 2;
  store.set("pwe.signals", state.sig);
  store.set("pwe.maxOpen.v2", true);
  store.set("pwe.maxOpen.v5", true);
}
// One-time: 3 trades (Eugenius, 2026-12-20: "i see a 3rd trade forming so
// add it ... thats your job to add").
if (!store.get("pwe.maxOpen.v3", false)) {
  state.sig.maxOpen = Math.max(3, Number(state.sig.maxOpen) || 0);
  store.set("pwe.signals", state.sig);
  store.set("pwe.maxOpen.v3", true);
}
// One-time: 10 trades (Eugenius, 2026-12-29: "increase to 10 coin offering and
// monitoring"). 🌱 The starter book keeps the number from its own answers.
if (!store.get("pwe.maxOpen.v10", false)) {
  if (state.book !== "starter") {
    state.sig.maxOpen = 10;
    store.set("pwe.signals", state.sig);
  }
  store.set("pwe.maxOpen.v10", true);
}
// 🔢 Trades at once (Eugenius, 2026-12-20: "activate multiple trading and
// create qty of trades to buy"): how many practice positions may be open at the
// same time, each bought with the practice size per trade. One number for all
// practice books, so it stays as picked when the book changes ("I thought i
// selected 9 trades", 2026-12-29).
const ownMax = () => BOOKS[state.book]?.max || 0;
function maxCap() {
  return state.book === "starter" ? 5 : 10;
}
function maxPick() {
  return Math.max(1, Math.min(maxCap(), Number(state.sig.maxOpen) || maxCap()));
}
// The simulator buys on both chains at once: both count.
const heldElsewhere = () =>
  isSim()
    ? paper.holdingsFrom(journalBooks().filter((k) => k !== paper.bookKey()))
        .length
    : 0;
// Auto buys stop at this many open positions in the open book.
const autoMaxOpen = () => Math.max(0, maxPick() - heldElsewhere());
// Its limit is for buys by hand too: another coin when all places are taken.
const overOwnMax = (token) =>
  ownMax() > 0 &&
  !(paper.tokenBalance(token) > 0n) &&
  paper.holdings().filter((h) => h.amount > 0n).length + heldElsewhere() >=
    ownMax();
const maxOpenOptions = () =>
  Array.from(
    { length: maxCap() },
    (_, i) =>
      `<option value="${i + 1}"${i + 1 === maxPick() ? " selected" : ""}>${i + 1}</option>`,
  ).join("");
function paintMaxOpen() {
  const n = maxPick();
  for (const b of document.querySelectorAll("[data-maxopen]"))
    b.textContent = `🔢 ${n} trade${n === 1 ? "" : "s"}`;
  for (const id of ["sf-maxopen", "qo-maxopen"])
    if ($(id)) $(id).innerHTML = maxOpenOptions();
}
function setMaxOpen(n) {
  n = Math.max(1, Math.min(maxCap(), Math.round(Number(n) || 3)));
  state.sig.maxOpen = n;
  store.set("pwe.signals", state.sig);
  paintMaxOpen();
  toast(
    `🔢 Auto may hold ${n} practice trade${n === 1 ? "" : "s"} at once (different coins), up to ${tradeSize()} ${nativeSym()} each. Click to add, right-click to lower${n > 1 && state.focus ? ". 🎯 One coin is on, so the chart's own buys still go one at a time" : ""}`,
    "soft",
  );
}

// After losses the last places have less than a full trade left: Auto then buys
// with what is there, down to a quarter of the size.
function affordable(size) {
  const left = Math.floor((Number(paper.ethBalance()) / 1e18) * 1e4) / 1e4;
  return left < size && left >= size / 4 ? left : size;
}

const shadeWait = new Set(); // agents snipes held back by 🟩, retried later
let shadeOkWhy = "";
// Two Auto triggers on the same coin in the same second (for example 🌊
// wave 0 and 📣 CALL +3) make one buy, not two.
const autoBuying = new Set();
async function practiceBuyNow(sizeEth, why = "Practice buy on signal", opts) {
  if (CHART_WIN) return; // 🖥 the main window does the trading
  const pool = state.selected?.pool;
  const auto = String(why).startsWith("Auto");
  if (auto && frozen()) return;
  // 🧪 A simulation wallet is traded by its own engine (simWalletsTick).
  if (auto && simWallets.isWallet(state.book)) {
    autoWhy.push({
      t: Date.now(),
      why: `🧪 ${BOOKS[state.book].label.split(" · ")[0]} trades by itself`,
    });
    return;
  }
  // 🏁 Begin on: only its own launch snipes buy (Eugenius, 2026-12-26: "Use
  // only the begin strategy for paper trading for now and nothing else").
  if (state.begin && !agents.mayBuyInBegin(why)) {
    autoWhy.push({
      t: Date.now(),
      why: `🏁 only Begin may buy ${state.selected?.token.symbol ?? "–"}`,
    });
    return;
  }
  // 🌊 EMA waves on: only its wave 0 and wave 2 buys go through.
  if (state.emaWave && !emaw.mayBuy(why)) {
    autoWhy.push({
      t: Date.now(),
      why: `🌊 only EMA waves may buy ${state.selected?.token.symbol ?? "–"}`,
    });
    return;
  }
  // 📋 Terminal offer setting: only its own rule buys, from its two lists.
  if (auto && state.scanMode === "offer" && !state.emaWave && !isOfferBuy(why))
    return;
  // 🎒 PWE Small Fry picked: only its own dip buys, no chasing. Checked before
  // autoBuying, so a refused trigger can't block the dip buy next to it.
  const offer = isOfferBuy(why);
  const own = auto && !offer && !state.emaWave ? soloStrat() : "";
  if (own && !why.includes(own)) {
    autoWhy.push({
      t: Date.now(),
      why: `${strategies.STRATEGIES[state.strategy].label} waits for its own signal on ${state.selected?.token.symbol ?? "–"}`,
    });
    return;
  }
  // 🧭 One strategy per coin: another one's trigger doesn't buy.
  // 📋 The offer setting has read the setup on one-minute candles itself.
  const owner = auto && !offer ? ownerOf(why) : null;
  if (owner && quietFor(owner)) {
    const active = activeStrategy();
    autoWhy.push({
      t: Date.now(),
      why: active
        ? `🧭 only ${stratName(active)} may buy ${state.selected?.token.symbol ?? "–"}`
        : "🧠 still reading the market",
    });
    return;
  }
  // 📋 A strategy plan that doesn't pay after costs isn't bought.
  const planned = lastPlan?.pool === state.selected?.pool && lastPlan?.plan;
  if (
    auto &&
    owner &&
    owner === state.strategy &&
    planned?.check?.ok === false
  ) {
    autoWhy.push({
      t: Date.now(),
      why: `📋 ${state.selected?.token.symbol ?? "–"} plan not worth it: ${planned.check.why}`,
    });
    return;
  }
  if (auto && dayStopped()) {
    autoWhy.push({ t: Date.now(), why: `🛡 ${dayStopText()}` });
    return;
  }
  if (auto && pool && autoBuying.has(pool)) return;
  if (auto && pool) autoBuying.add(pool);
  try {
    return await practiceBuyOnce(sizeEth, why, opts);
  } finally {
    if (auto && pool) autoBuying.delete(pool);
  }
}
// 💸 Why this coin can't earn its fees back, or "".
function tooQuiet(p, rows) {
  const did = gain.moved(rows);
  // Begin's snipes are cut to a share of the pool, so they cost less there.
  const cost =
    p.sim && state.begin
      ? costOf(
          Math.min(
            Number(tradeSize(p.chain)) * sim.NATIVE[p.chain].usd,
            (p.liquidity || 0) * BEGIN_POOL_SHARE,
          ),
          p.liquidity,
        )
      : planCost(p);
  const need = gain.moveNeeded(cost);
  return did >= need
    ? ""
    : `💸 ${p.token.symbol} moved ${(did * 100).toFixed(1)}% in 5 minutes, the fees need ${(need * 100).toFixed(0)}%`;
}
// 🎯 Strategy only: on only for practice, never while 🔴 Live is on (live
// buys follow practice buys, so they keep every gate).
const stratOnly = () => !!state.stratOnly && !liveDesk.isOn();
// 🔓 Gates that "Gates off" releases are also released by Strategy only.
const gatesFree = () => state.gatesOff || stratOnly();

async function practiceBuyOnce(
  sizeEth,
  why = "Practice buy on signal",
  { skipReview = false, early = false, ownPlan = false } = {},
) {
  if (!state.selected) return;
  let confirmRead = null;
  // 🌊 The plan's own candles decide when it buys, so the other readings of
  // the chart don't hold it back. The safety checks below all stay.
  const plan = why.startsWith(emaw.WHY);
  // 🟢 Green Only buys the white candle at once (Eugenius, 2026-12-28), so the
  // readings that wait for a deeper green or a BUY flash don't hold it back.
  const white = why.startsWith("Auto") && why.includes(OWN_ONLY.greenonly);
  const own = isOfferBuy(why); // 📋 read on one-minute candles, not these
  if (why.startsWith("Auto")) {
    if (isPweCoin(state.selected.token.address)) {
      notify(
        `👀 ${state.selected.token.symbol} is a PWE coin: watch and alert only, never auto-bought`,
        "review",
      );
      return;
    }
    if (!state.paper) setPractice(true);
    // 🌊 On its EMA cross the plan buys whatever the 🔮 forecast says; ewSweep()
    // uses the forecast to choose between crosses.
    if (!plan && forecastAvoid(state.selected)) {
      const f = forecastFor(state.selected);
      autoWhy.push({
        t: Date.now(),
        why: `🔮 ${state.selected.token.symbol} left alone: ${Math.round(f.rug * 100)}% crash chance in the next 10 minutes (${f.confidence} confidence)`,
      });
      return;
    }
    if (rugged.has(state.selected.token.address)) return; // rugged earlier
    if (planDropped(state.selected.token.address)) {
      autoWhy.push({
        t: Date.now(),
        why: `🗑 you got rid of the plan for ${state.selected.token.symbol}`,
      });
      return;
    }
    const open = paper.holdings().filter((h) => h.amount > 0n);
    if (open.some((h) => h.address === state.selected.token.address)) return; // already holding this coin
    if (open.length >= autoMaxOpen()) {
      if (Date.now() - (scan.fullNote || 0) < 120_000) return;
      scan.fullNote = Date.now();
      notify(
        `🤖 Auto skipped ${state.selected.token.symbol}: ${maxPick()} practice positions already open`,
        "review",
      );
      return;
    }
    if (!plan && !white && !own && !stratOnly()) {
      const sel = state.selected;
      const lf = lastFlashes[lastFlashes.length - 1];
      const c = lastCallPts?.pool === sel.pool ? lastCallPts : null;
      const sellMode =
        lf && lf.side !== "buy"
          ? "last signal on the chart is SELL"
          : c?.call === "sell"
            ? `PWE CALL reads SELL ${c.points}`
            : null;
      if (sellMode) {
        autoWhy.push({ t: Date.now(), why: `🔴 sell mode: ${sellMode}` });
        if (state.scanMode === "agents")
          agentsLog(
            "block",
            `🔴 ${sel.token.symbol} in sell mode: ${sellMode}`,
          );
        if (state.scanMode === "agents") shadeWait.add(sel.token.address);
        return;
      }
    }
    // 🟢 Medium green (Eugenius, 2026-12-29): every Auto buy that reads the
    // seconds candles waits for a green one of the buy shade, with 🔓
    // gates off as well. 🌊 EMA waves and 🟢 Green Only buy on their own
    // candles, 📋 the offer setting checks its one-minute ones in offerStep().
    if (!stratOnly() && state.buyMedium && !plan && !white && !own) {
      if (!gain.entryNow(lastRows, state.buyShade)) {
        autoWhy.push({
          t: Date.now(),
          why: `🟢 ${state.selected.token.symbol}: waiting for a green candle of ${state.buyShade}/7 or deeper`,
        });
        if (state.scanMode === "agents")
          shadeWait.add(state.selected.token.address);
        return;
      }
    }
    if (!stratOnly() && state.emaGate && !plan && !white && !own) {
      const lens = gain.emaLensOf(state.emaPair);
      if (!gain.aboveEmas(lastRows, lens)) {
        autoWhy.push({
          t: Date.now(),
          why: `📈 ${state.selected.token.symbol}: ${gain.emaWaitText(lens)}`,
        });
        if (state.scanMode === "agents")
          shadeWait.add(state.selected.token.address);
        return;
      }
    }
    if (!stratOnly() && state.pocGate && !plan && !white && !own) {
      if (!gain.abovePoc(lastRows)) {
        autoWhy.push({
          t: Date.now(),
          why: `🧲 ${state.selected.token.symbol}: waiting for a close above the POC`,
        });
        if (state.scanMode === "agents")
          shadeWait.add(state.selected.token.address);
        return;
      }
    }
    if (!stratOnly() && state.feeGuard && !plan && !white && !own) {
      const no = tooQuiet(state.selected, lastRows);
      if (no) {
        autoWhy.push({ t: Date.now(), why: no });
        if (state.scanMode === "agents")
          shadeWait.add(state.selected.token.address);
        return;
      }
    }
    if (state.selfTune && !plan && !stratOnly()) {
      const t = entryType(why);
      const bad = tuneBad().get(t);
      if (bad) {
        autoWhy.push({
          t: Date.now(),
          why: `🧠 self-tune: ${t} paused (${bad.wins}/${bad.trades} wins, ${bad.pnlUsd < 0 ? "−" : "+"}$${Math.abs(bad.pnlUsd).toFixed(0)} in 3 h)`,
        });
        return;
      }
    }
    // 🟩 New coins (under 24 h): Auto buys only when the 1s candle shows mid
    // green (4/7) or deeper and the green is getting darker. Applies to every
    // Auto buy, 🎯 agents snipes too (they come back for another look).
    if (state.shadeRise && !plan && !white && devw.isNewCoin(state.selected)) {
      const g = greenDeepening(lastRows);
      if (!g.ok) {
        autoWhy.push({ t: Date.now(), why: `🟩 ${g.why}` });
        if (state.scanMode === "agents") {
          shadeWait.add(state.selected.token.address);
          agentsLog(
            "block",
            `🟩 ${state.selected.token.symbol}: ${g.why}, waiting for mid green getting darker`,
          );
        }
        if (!gatesFree()) return;
      }
      shadeOkWhy = g.why;
    }
    let renkoOk = null;
    if (state.renkoActive && !plan && state.scanMode !== "agents") {
      const rk = renkoConfirm(lastRows);
      renkoOk = rk.up;
      // ✅ 2 of 3: a red Renko can be made up by PWE CALL +3 and a trigger.
      const lenient = state.strictBuy && !state.strictAll;
      if (!rk.up && !lenient) {
        autoWhy.push({ t: Date.now(), why: `🧱 Renko ${rk.why}` });
        if (!gatesFree()) return;
      }
    }
    // 📈 Chart patterns: a bearish pattern on screen whose past hit rate on
    // this chart beat a 50% coin flip (3+ cases) blocks an Auto buy.
    if (
      state.patterns &&
      state.scanMode !== "agents" &&
      !state.classicFire &&
      !early
    ) {
      const bad = autoPat().list.find((q) => {
        const h = autoPat().hist?.[q.key];
        return q.bias === "bear" && h?.n >= 3 && h.rate > 0.5;
      });
      if (bad) {
        const h = autoPat().hist[bad.key];
        autoWhy.push({
          t: Date.now(),
          why: `📈 bearish ${pat.PATTERNS[bad.key]?.name || bad.key} (${Math.round(h.rate * 100)}% of ${h.n} past cases)`,
        });
        if (!gatesFree()) return;
      }
    }
    const adv = mood.moodAdvice(lastMood?.score ?? null, state.moodMode);
    if (adv.pause) {
      notify(
        `🧊 Cold meme market (mood ${lastMood.score}): ${gatesFree() ? "advice only, buying anyway" : "Auto skipped"} ${state.selected.token.symbol}`,
        "review",
      );
      if (!gatesFree()) return;
    }
    if (adv.factor < 1)
      sizeEth = String(+(Number(sizeEth) * adv.factor).toPrecision(3));
    // 🎒 Smaller coins get smaller buys (the Begin preset keeps its sizes).
    if (plan) {
      // 🌊 Sized to the pool already (ewBuy), the whole amount at once.
    } else if (primeOnly()) {
      // 🔱 Part now, the rest on the pullback line; small coins stay small.
      const c = state.capSize
        ? smallport.sizeByCap(capOf(state.selected)).mult
        : 1;
      sizeEth = String(
        +(Number(sizeEth) * (primeCfg.firstPct / 100) * c).toPrecision(3),
      );
    } else if (highOnly()) {
      // 🏔 Half now, half kept for a second buy lower down.
      sizeEth = String(
        +(
          Number(sizeEth) * highcap.firstShare(capOf(state.selected))
        ).toPrecision(3),
      );
    } else if (state.capSize && !state.begin) {
      const c = smallport.sizeByCap(capOf(state.selected), {
        hot: (hypeNow()?.narr.level ?? 0) >= 4,
      });
      if (c.mult < 1) {
        sizeEth = String(+(Number(sizeEth) * c.mult).toPrecision(3));
        autoWhy.push({
          t: Date.now(),
          why: `🎒 ${c.mult}× size on ${state.selected.token.symbol}: ${c.why}`,
        });
      }
    }
    if (state.sizeDown) {
      const a3 = recent3h();
      if (a3.trades >= 5 && a3.winRate < 0.35) {
        sizeEth = String(+(Number(sizeEth) * 0.5).toPrecision(3));
        const k = "sizedown";
        if (Date.now() - (pakNoted.get(k) || 0) > 300_000) {
          pakNoted.set(k, Date.now());
          notify(
            `📉 Half size: ${a3.wins} of ${a3.trades} practice trades won in the last 3 h, so Auto buys half size until that recovers`,
            "review",
          );
        }
      }
    }
    // Pakwone: only GR follows the trend (GG/RR are skipped); strict also
    // skips a GR without past proof, otherwise that one buys half size.
    // 📐 Fibonacci on: buy only inside the 0.5-0.786 retracement zone.
    if (state.fib && state.scanMode !== "agents" && !early) {
      const f = fibm.fibPlan(lastRows);
      const px = Number(state.selected.priceUsd) || lastRows.at(-1)?.close;
      if (!f || !fibm.inZone(f, px)) {
        autoWhy.push({
          t: Date.now(),
          why: f
            ? "📐 price outside the Fib entry zone"
            : "📐 no Fib swing yet",
        });
        if (!gatesFree()) return;
      }
    }
    // 🎨 The 7-shade color confirms the buy: last closed candle green 3/7+.
    // 🟢 Buy by shade has read the candle already, by the shade he picked.
    if (
      !(state.buyMedium && !plan && !own) &&
      state.sig.shadeRule !== false &&
      state.scanMode !== "agents" &&
      !early &&
      !white
    ) {
      const sr = shadeRead(lastRows);
      if (sr && !(sr.dir === "green" && sr.level >= SHADE_BUY_MIN)) {
        autoWhy.push({
          t: Date.now(),
          why: `🎨 candle ${sr.dir} ${sr.level + 1}/7, buy needs green 3/7+`,
        });
        if (!gatesFree()) return;
      }
    }
    // ⚡ Buy only after a BUY signal: never while the last flash is SELL.
    if (
      state.sig.buyOnlyAtBuy !== false &&
      state.scanMode !== "agents" &&
      !early &&
      !white
    ) {
      const lf = lastFlashes[lastFlashes.length - 1];
      if (lf && lf.side !== "buy") {
        autoWhy.push({ t: Date.now(), why: "⚡ last signal is SELL" });
        if (!gatesFree()) return;
      }
    }
    if (state.pakAlways && !plan) {
      const code = pakFor(state.selected)?.code || "";
      if (!longOk(code)) {
        const k = `pakA:${state.selected.pool}`;
        if (Date.now() - (pakNoted.get(k) || 0) > 60_000) {
          pakNoted.set(k, Date.now());
          autoWhy.push({
            t: Date.now(),
            why: `🧭 GR only: ${state.selected.token.symbol} code ${code && !code.includes("–") ? code : "not readable yet"}`,
          });
        }
        if (state.scanMode === "agents")
          agentsLog(
            "block",
            `🧭 Pakwone skipped ${state.selected.token.symbol}: GR only, code ${code || "not readable yet"}`,
          );
        if (!gatesFree()) return;
      }
    }
    if (state.strictBuy && !plan && state.scanMode !== "agents") {
      const c = lastCallPts?.pool === state.selected.pool ? lastCallPts : null;
      const callOk = !!(c && c.call === "long" && c.points >= CALL_BUY_MIN);
      if (renkoOk === null) renkoOk = renkoConfirm(lastRows).up;
      // The trigger that called this buy counts as one; 📣 CALL +3 used as
      // the trigger itself doesn't count twice.
      const trigOk = !/PWE CALL LONG/.test(why);
      const got = [renkoOk, callOk, trigOk].filter(Boolean).length;
      const need = state.strictAll ? 3 : 2;
      if (got < need) {
        autoWhy.push({
          t: Date.now(),
          why: `✅ ${got}/3 checks (Renko ${renkoOk ? "green" : "red"}, PWE CALL ${c ? `${c.call.toUpperCase()} ${c.points >= 0 ? "+" : ""}${c.points}` : "not read yet"}${trigOk ? ", trigger" : ""}), confirmed buy needs ${need}/3`,
        });
        if (!gatesFree()) return;
      }
      confirmRead = { renkoOk, callOk, trigOk, points: c?.points };
    }
    const pg = pakGate(state.selected);
    // Eugenius' rule: only GR (long) follows the trend; GG and RR never do,
    // so a coin without GR is skipped. A GR without enough past proof on
    // this chart buys half size (or is skipped with Strict on).
    if (!pg.pass && (state.classicFire || early)) {
      sizeEth = String(+(Number(sizeEth) * 0.5).toPrecision(3));
    } else if (!pg.pass && pg.code !== pakLong()) {
      const k = `pak:${state.selected.pool}`;
      if (Date.now() - (pakNoted.get(k) || 0) > 120_000) {
        pakNoted.set(k, Date.now());
        autoWhy.push({ t: Date.now(), why: `🧭 ${pg.why}` });
      }
      if (state.scanMode === "agents")
        agentsLog(
          "block",
          `🧭 Pakwone skipped ${state.selected.token.symbol}: ${pg.why}`,
        );
      if (!gatesFree()) return;
    }
    if (!pg.pass && !state.classicFire && !early) {
      const k = `pak:${state.selected.pool}`;
      const say = Date.now() - (pakNoted.get(k) || 0) > 120_000;
      if (say) pakNoted.set(k, Date.now());
      if (state.pakAuto) {
        if (say)
          notify(
            `🧭 Pakwone strict: Auto skipped ${state.selected.token.symbol} (${pg.why})`,
            "review",
          );
        if (!gatesFree()) return;
      }
      sizeEth = String(+(Number(sizeEth) * 0.5).toPrecision(3));
      if (say)
        notify(
          `🧭 Pakwone: ${state.selected.token.symbol} not a proven GR (${pg.why}), buying half size`,
          "review",
        );
    }
    // 🛡 MEV guard: bundled launches are skipped even with 🔓 gates released,
    // and Auto waits while sandwich bots work the pool. 🏁 Begin is left alone.
    const mevHard = state.mevGuard && !state.begin;
    if (mevHard) {
      const p = state.selected;
      const usd = await mevBuyUsd(sizeEth);
      if (state.selected?.pool !== p.pool) return;
      const mr = mevFor(p, "buy", usd);
      if (mr?.wait) {
        autoWhy.push({
          t: Date.now(),
          why: `🥪 sandwich bots on ${p.token.symbol}, waiting`,
        });
        const k = `mev:${p.pool}`;
        if (Date.now() - (pakNoted.get(k) || 0) > 120_000) {
          pakNoted.set(k, Date.now());
          notify(
            `🛡 Auto waits on ${p.token.symbol}: ${mr.bots.length} sandwiches in the last 5 min`,
            "review",
          );
        }
        return;
      }
    }
    // 🧠 Sentiment, funny, narrative, craze and X, read beforehand. His own
    // ask, so it counts with 🔓 gates released too, and since 2026-12-29 for
    // 🏁 Begin and the 🌊 plan as well ("focus on those as well before you
    // accept the trade"). A launch with nothing to read yet is looked at again.
    {
      const p = state.selected;
      const no = crowdStop(p);
      if (no) {
        autoWhy.push({ t: Date.now(), why: `🧠 ${p.token.symbol}: ${no}` });
        if (state.scanMode === "agents")
          agentsLog("block", `🧠 ${p.token.symbol}: ${no}`);
        if (state.scanMode === "agents") shadeWait.add(p.token.address);
        return;
      }
    }
    if (state.bundleCheck || mevHard) {
      const p = state.selected;
      const hard = mevHard || !state.gatesOff;
      const b = await bundleFor(p);
      if (state.selected?.pool !== p.pool) return;
      if (b.known && b.bundled) {
        autoWhy.push({ t: Date.now(), why: `📦 ${b.why}` });
        const k = `bundle:${p.pool}`;
        if (Date.now() - (pakNoted.get(k) || 0) > 120_000) {
          pakNoted.set(k, Date.now());
          notify(
            `📦 ${hard ? "Auto skipped" : "Advice (gate released, buying anyway)"} ${p.token.symbol}: ${b.why}. Coins like this are often dumped on later buyers`,
            "review",
          );
        }
        if (state.scanMode === "agents")
          agentsLog("block", `📦 ${p.token.symbol}: ${b.why}`);
        // Like a rug: Auto leaves it now and never comes back to it.
        if (hard) rugged.add(p.token.address);
        if (hard && state.sig.auto) {
          scan.next = Date.now();
          setTimeout(scanTick, 0);
        }
        if (hard) return;
      }
    }
    if (state.rug.on) {
      const p = state.selected;
      const g = await rugGate(p);
      if (state.selected?.pool !== p.pool) return;
      if (!g.pass) {
        autoWhy.push({
          t: Date.now(),
          why: `🛡 rug gate: ${g.fails.slice(0, 2).join("; ")}`,
        });
        notify(
          `🛡 Rug gate blocked ${p.token.symbol}: ${g.fails.slice(0, 2).join("; ")}`,
          "review",
        );
        if (state.scanMode === "agents")
          agentsLog(
            "block",
            `🛡 Rug gate blocked ${p.token.symbol}: ${g.fails.join("; ")} (${g.ms} ms)`,
          );
        return;
      }
    }
    // 🎯 Entry check: counts with 🔓 gates released too, like the MEV guard.
    if (
      state.scanMode !== "agents" &&
      !state.begin &&
      !early &&
      !ownPlan &&
      !stratOnly()
    ) {
      const p = state.selected;
      const late = await smartBlock(p);
      if (state.selected?.pool !== p.pool) return;
      if (late) {
        autoWhy.push({ t: Date.now(), why: `🎯 ${p.token.symbol}: ${late}` });
        return;
      }
    }
    if (state.research.autoGate && state.scanMode !== "agents") {
      const p = state.selected;
      const r = await runResearch(p).catch(() => null);
      if (state.selected?.pool !== p.pool) return;
      if (r?.verdict === "gibberish") {
        notify(
          `🔎 ${gatesFree() ? "Advice (gate released, buying anyway)" : "Auto skipped"} ${p.token.symbol}: research ${r.total}/100 looks like gibberish (${r.parts
            .flatMap((x) => x.notes)
            .slice(0, 2)
            .join("; ")})`,
          "review",
        );
        if (!gatesFree()) return;
      }
    }
    // 👨‍💻 New coins: buy only while the dev wallet is buying.
    if (
      state.stopCfg.devGate !== false &&
      state.scanMode !== "agents" &&
      !early
    ) {
      const p = state.selected;
      if (devw.isNewCoin(p)) {
        const d = await devFor(p);
        if (state.selected?.pool !== p.pool) return;
        if (d.state !== "buying") {
          const k = `dev:${p.pool}`;
          if (Date.now() - (pakNoted.get(k) || 0) > 120_000) {
            pakNoted.set(k, Date.now());
            notify(
              `👨‍💻 ${gatesFree() ? "Advice (gate released, buying anyway)" : "Auto waited on"} ${p.token.symbol}: ${devw.DEV_TEXT[d.state]} (new coin: buys only while the dev buys)`,
              "review",
            );
          }
          autoWhy.push({ t: Date.now(), why: devw.DEV_TEXT[d.state] });
          if (!gatesFree()) return;
        }
      }
    }
  }
  if (
    state.strictBuy &&
    !plan &&
    why.startsWith("Auto") &&
    state.scanMode !== "agents"
  ) {
    const cr = confirmRead || {};
    const pts = cr.points;
    const trig = why.replace(/^Auto practice buy on\s*/, "").slice(0, 60);
    const n = [cr.renkoOk, cr.callOk, cr.trigOk].filter(Boolean).length;
    notify(
      `✅ Confirmed buy ${state.selected.token.symbol} (${n}/3): ${pakFor(state.selected)?.code || pakLong()} ✓ · Renko ${cr.renkoOk ? "green ✓" : "red ✗"} · PWE CALL ${pts === undefined ? "–" : (pts >= 0 ? "+" : "") + pts} ${cr.callOk ? "✓" : "✗"} · trigger: ${trig}${state.rug.on ? " · safety check ✓" : ""}. Practice only`,
      "signal",
    );
    const ml = stratMarks.get(state.selected.pool) || [];
    ml.push({
      ts: lastRows.at(-1)?.time ?? Math.floor(Date.now() / 1000),
      text: `✅ CONFIRMED ${n}/3`,
    });
    stratMarks.set(state.selected.pool, ml.slice(-20));
  }
  if (!skipReview && !early && !gatesFree() && needsReview()) {
    notify(
      `⏸ ${state.selected.token.symbol} scored ${state.gate.total}/100: wait, let's review it together before buying`,
      "review",
    );
    return;
  }
  // ❄️ Frozen while the checks above were running.
  if (why.startsWith("Auto") && frozen()) return;
  // 🌱 Starter: the daily loss stop shrinks the buy or skips it.
  if (why.startsWith("Auto") && starter.roomUsd() !== null) {
    // The exits rest while the page is hidden, so no new trade opens then.
    if (document.hidden) return;
    const px = await nativeUsdNow();
    // 🏔 🔱 keep the other part for a second buy: leave room for it.
    const parts = plan
      ? 1
      : highOnly()
        ? 2
        : primeOnly()
          ? 100 / primeCfg.firstPct
          : 1;
    const most = starter.roomUsd() / parts;
    if (!(px > 0) || most < 1) {
      autoWhy.push({ t: Date.now(), why: "🌱 no room under the daily stop" });
      return;
    }
    if (Number(sizeEth) * px > most)
      sizeEth = String(+((most * 0.99) / px).toPrecision(3));
  }
  // 🛡 A buy too big for the coin's pool is made smaller.
  if (why.startsWith("Auto")) {
    const p = state.selected;
    const fit = await safeSize(p, sizeEth);
    if (state.selected?.pool !== p.pool || dayStopped()) return;
    if (fit.why) autoWhy.push({ t: Date.now(), why: fit.why });
    if (!fit.size) return;
    sizeEth = fit.size;
  }
  if (!state.paper) setPractice(true);
  if (why.startsWith("Auto")) sizeEth = String(affordable(Number(sizeEth)));
  // 🧯 Loss guards: tiny pools and costly round trips are left alone.
  if (why.startsWith("Auto")) {
    const p = state.selected;
    const no = await lossGuardNo(p, sizeEth);
    if (state.selected?.pool !== p?.pool) return;
    if (no) return void autoWhy.push({ t: Date.now(), why: no });
  }
  setSide("buy");
  $("amount").value = String(sizeEth);
  state.sellRaw = null;
  clearTimeout(quoteTimer);
  await getQuote();
  if (why.startsWith("Auto") && frozen()) return;
  if (!state.quote) {
    autoWhy.push({ t: Date.now(), why: "no quote for this trade right now" });
    return toast("No quote for this trade right now", "error");
  }
  if (
    why.startsWith("Auto") &&
    starter.roomUsd() !== null &&
    !(state.quote.amountInUsd <= starter.roomUsd())
  )
    return; // another buy took the room meanwhile
  // 🟢 The checks and the quote take a moment: still green now?
  let hit = null;
  if (white) {
    const g = greenRun(state.selected, engine().rows);
    if (!g.buy) {
      autoWhy.push({
        t: Date.now(),
        why: `🟢 ${state.selected.token.symbol} not bought: ${g.note}`,
      });
      return;
    }
    hit = g.plan.entryTime;
    greenBuying = {
      pool: state.selected.pool,
      green: { tf: engine().tf, since: hit },
    };
  }
  toast(why, "info");
  const pool = state.selected;
  const spend = state.quote.amountIn;
  devCopy.expect();
  try {
    await practiceTrade();
  } finally {
    greenBuying = null;
  }
  if (hit && paper.tokenBalance(pool.token.address) > 0n)
    greenBought.set(pool.pool, hit);
  // 🏔 🔱 Auto's own High-Cap Dip and Prime Swing Pro buys keep the other part
  // for one more buy.
  if (
    why.startsWith("Auto") &&
    (why.includes(OWN_ONLY.highcap) || why.includes(OWN_ONLY.primeswing))
  ) {
    const s = state.stops[stopId(paper.bookKey(), pool.token.address)];
    if (s?.high || s?.prime) {
      const first = BigInt(s.prime ? Math.round(primeOf(s).firstPct) : 50);
      if (first < 100n) s.addWei = String((spend * (100n - first)) / first);
      saveStops();
    }
  }
  paper.tagPosition(pool.token.address, {
    ...(why.startsWith("Voice") ? {} : { via: "auto" }),
    why: why.slice(0, 120),
  });
  // 👨‍💻 The developer wallets copy it (practice money).
  if (why.startsWith("Auto")) devCopy.followBuy(pool.token.address, why);
  emit("buy", { pool, reason: why });
  if (why.startsWith("Auto") && paper.tokenBalance(pool.token.address)) {
    // 🔴 The same trade for his own wallet, when live is on. Not awaited: he
    // may take seconds to approve, and Auto goes on meanwhile.
    // 🌊 EMA waves, 🟢 Green Only and 📋 the offer setting are practice only:
    // they lost money on recorded real coins.
    if (!plan && !hit && !own)
      liveDesk.follow(pool, Number(sizeEth) / Number(tradeSize()));
    secondFiring(pool);
  }
}

function bindSignals() {
  const fields = {
    "sig-impulse": "impulsePct",
    "sig-window": "impulseWindow",
    "sig-atr": "atrPeriod",
    "sig-rmin": "retraceMin",
    "sig-rmax": "retraceMax",
    "sig-size": "size",
    "sig-size-sol": "sizeSol",
    "sig-brick": "brickPct",
  };
  const show = (refreshSigUi = () => {
    for (const [id, key] of Object.entries(fields))
      $(id).value = state.sig[key];
    $("sig-on").checked = state.sig.on;
    $("sig-auto").checked = state.sig.auto;
    $("sig-flash").checked = state.sig.flash;
  });
  const save = () => {
    store.set("pwe.signals", state.sig);
    runSignals(chartRows);
  };
  show();
  for (const [id, key] of Object.entries(fields))
    $(id).addEventListener("change", () => {
      const v = $(id).value.trim();
      if (v === "" || !(Number(v) >= 0)) return show();
      state.sig[key] = key === "size" ? v : Number(v);
      if (state.sig.retraceMin > state.sig.retraceMax)
        [state.sig.retraceMin, state.sig.retraceMax] = [
          state.sig.retraceMax,
          state.sig.retraceMin,
        ];
      show();
      save();
    });
  $("sig-on").addEventListener("change", () => {
    state.sig.on = $("sig-on").checked;
    save();
  });
  if (!store.get("pwe.sig.offv1", false)) {
    store.set("pwe.sig.offv1", true);
    save();
  }
  $("sig-flash").addEventListener("change", () => {
    state.sig.flash = $("sig-flash").checked;
    save();
  });
  $("sig-flash-exit").checked = state.sig.flashExit !== false;
  $("sig-target-exit").checked = state.sig.targetExit !== false;
  $("sig-shade").checked = state.sig.shadeRule !== false;
  $("sig-shade").addEventListener("change", () => {
    state.sig.shadeRule = $("sig-shade").checked;
    save();
  });
  $("sig-wave-exit").checked = state.sig.waveExit !== false;
  $("sig-wave-exit").addEventListener("change", () => {
    state.sig.waveExit = $("sig-wave-exit").checked;
    save();
  });
  $("sig-target-exit").addEventListener("change", () => {
    state.sig.targetExit = $("sig-target-exit").checked;
    save();
  });
  $("sig-buy-only").checked = state.sig.buyOnlyAtBuy !== false;
  $("sig-flash-exit").addEventListener("change", () => {
    state.sig.flashExit = $("sig-flash-exit").checked;
    save();
  });
  $("sig-buy-only").addEventListener("change", () => {
    state.sig.buyOnlyAtBuy = $("sig-buy-only").checked;
    save();
  });
  $("sig-brick").addEventListener("change", () => loadChart({ quiet: true }));
  const showAuto = () => {
    const b = $("auto-btn");
    b.classList.toggle("on", !!state.sig.auto);
    b.setAttribute("aria-pressed", String(!!state.sig.auto));
    b.querySelector("b").textContent = state.sig.auto ? "ON" : "OFF";
    $("sig-auto").checked = !!state.sig.auto;
  };
  const setAuto = (on) => {
    if (on !== !!state.sig.auto)
      store.set("pwe.autoSince", on ? Date.now() : null);
    state.sig.auto = on;
    showAuto();
    if (on) {
      setFreeze(false); // turning Auto on is a clear "go"
      // Auto buys only ever use the practice wallet.
      if (!state.paper) setPractice(true);
      scan.pausedUntil = 0;
      scan.next = Date.now() + 3000;
      notify(
        liveDesk.isOn() && !liveDesk.isRehearsal()
          ? "🤖 Auto on: scanning the screener for setups. 🔴 Live is ON: its buys also ask your wallet for real SOL."
          : "🤖 Auto on: scanning the screener for setups. Practice wallet only, nothing real is traded.",
        "signal",
      );
      setTimeout(stratAutoTick, 1500);
      useAutoTf();
    } else toast("🤖 Auto practice buying off", "soft");
    renderScan();
    save();
  };
  setAutoFromLive = (on) => on !== !!state.sig.auto && setAuto(on);
  $("sig-auto").addEventListener("change", () =>
    setAuto($("sig-auto").checked),
  );
  $("auto-btn").addEventListener("click", () => setAuto(!state.sig.auto));
  showAuto();
  // 🎯 Strategy only: one switch for practice instead of many gate buttons.
  const paintStratOnly = () => {
    const b = $("strat-only");
    if (!b) return;
    const live = liveDesk.isOn();
    const on = state.stratOnly && !live;
    b.disabled = live;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(!!state.stratOnly));
    b.querySelector("b").textContent = live
      ? "off while Live is on"
      : on
        ? "ON · practice"
        : "OFF";
  };
  $("strat-only")?.addEventListener("click", () => {
    if (liveDesk.isOn())
      return toast("🎯 Strategy only works in practice: switch 🔴 Live off first", "soft");
    state.stratOnly = !state.stratOnly;
    store.set("pwe.stratOnly", state.stratOnly);
    paintStratOnly();
    toast(
      state.stratOnly
        ? "🎯 Strategy only ON (practice): Auto buys on the strategy's own signal. Skipped: 🧱 Renko, 📈 Above EMA, 🧲 Above POC, 🟢 Buy by shade, 💸 Beat the fees, 🧠 the crowd checks, 🔴 sell mode, 🎯 Smart entry, 🧠 self-tune and the gates 🔓 Gates off releases. Kept: stops, targets, trailing stop, rug gate, MEV guard, bundle and liquidity checks"
        : "🎯 Strategy only OFF: every gate you have on counts again",
      "soft",
    );
  });
  paintStratOnly();
  every(2_000, paintStratOnly);
  $("sig-defaults").addEventListener("click", () => {
    Object.assign(state.sig, signals.DEFAULTS);
    show();
    save();
  });
  $("sig-buy").addEventListener("click", () => {
    if (lastSignal) practiceBuyNow(tradeSize());
  });
}

// ---------- launch strategy ----------
let launchLines = [];
let launchToken = 0;
let launchBusy = null; // pool whose launch check is running
function clearLaunchLines() {
  if (candles) for (const l of launchLines) candles.removePriceLine(l);
  launchLines = [];
}

const needsReview = () =>
  !!state.gate?.needsReview && !state.reviewed.includes(state.gate.token);

// Buys and sells in the live trades over the last minute.
function flowLastMinute() {
  const since = Date.now() - 60_000;
  const flow = { buys: 0, sells: 0 };
  for (const t of state.tradeBuf.values())
    if (Date.parse(t.time) >= since)
      flow[t.kind === "buy" ? "buys" : "sells"]++;
  return flow;
}

// Which pools are trending (GeckoTerminal) and which tokens are boosted (DEX Screener).
function launchContext() {
  if (isSim())
    return cached("launch-ctx-sim", 30_000, async () => ({
      trending: new Set(
        (await sim.trendingPools()).slice(0, 5).map((p) => p.pool),
      ),
      boosted: new Set(),
    }));
  return cached("launch-ctx", 300_000, async () => {
    const [tr, bo] = await Promise.all([
      api.trendingPools().catch(() => []),
      dexscreener.trendingPools().catch(() => []),
    ]);
    return {
      trending: new Set(tr.map((p) => p.pool)),
      boosted: new Set(bo.map((p) => p.token.address)),
    };
  });
}

async function runLaunch() {
  const p = state.selected;
  if (!p) return;
  // One check at a time per coin: when market data is slow, a refresh must not
  // keep replacing a check that hasn't finished yet.
  if (launchBusy === p.pool) return;
  launchBusy = p.pool;
  const mine = ++launchToken;
  const L = state.launch;
  try {
    const [info, ctx] = await Promise.all([
      cached(`info:${p.token.address}`, 600_000, () =>
        data().tokenInfo(p.token.address),
      ).catch(() => null),
      launchContext(),
    ]);
    let links = p.links || null;
    if (!links && !p.sim)
      links = await cached(`links:${p.pool}`, 600_000, async () => {
        const q = await dexscreener.getPool(p.pool);
        return q?.links || null;
      }).catch(() => null);
    const score = launch.scoreNarrative({
      info,
      links,
      pool: p,
      ctx: {
        trending: ctx.trending.has(p.pool),
        boosted: ctx.boosted.has(p.token.address),
      },
    });
    const ageMin = p.createdAt
      ? (Date.now() - Date.parse(p.createdAt)) / 60_000
      : null;
    let ev;
    if (ageMin === null)
      ev = { state: "unknown", note: "Launch time is unknown for this pair" };
    else if (ageMin > L.maxAgeHours * 60)
      ev = {
        state: "too-old",
        note: `Launched ${fmtAge(p.createdAt)} ago, outside the ${L.maxAgeHours}h launch window`,
      };
    else {
      // 300 one-minute candles cover about 5 hours; after that use 5-minute candles.
      const label = ageMin <= 290 ? "1m" : "5m";
      const rows = await cached(
        `lc:${p.pool}:${label}`,
        p.sim ? 5_000 : 30_000,
        () => data().ohlcv(p.pool, label, p.side, 1, whileOpen(p)),
      );
      const since = Date.parse(p.createdAt) / 1000 - 300;
      ev = launch.evaluateLaunch(
        rows.filter((r) => r.time >= since),
        L,
        flowLastMinute(),
      );
    }
    if (mine !== launchToken || state.selected?.pool !== p.pool) return;
    state.gate = {
      token: p.token.address,
      total: score.total,
      needsReview: score.total < L.reviewScore,
    };
    renderLaunch(p, ev, score);
    lastLaunch = { pool: p.pool, ev, score: score.total };
    runStrategy();
  } catch (err) {
    if (mine === launchToken) $("launch-state").textContent = err.message;
  } finally {
    if (launchBusy === p.pool) launchBusy = null;
  }
}

const LAUNCH_ICONS = {
  "too-new": "⏳",
  "no-push": "➖",
  pushing: "⏫",
  "broke-floor": "⛔",
  waiting: "⏳",
  zone: "👀",
  signal: "🚀",
  "too-old": "🕰",
  unknown: "❔",
};

function renderLaunch(p, ev, score) {
  const gated = needsReview();
  $("launch-score").textContent = `${score.total}/100`;
  $("launch-score").className =
    `launch-score ${score.total >= state.launch.reviewScore ? "ok" : "low"}`;
  $("launch-parts").innerHTML = score.parts
    .map(
      (
        part,
      ) => `<li><div class="lp-head"><span>${esc(part.name)}</span><b>${part.score}/25</b></div>
      <div class="bar"><i style="width:${(part.score / 25) * 100}%"></i></div>
      <small class="muted">${esc(part.notes.join(" · "))}</small></li>`,
    )
    .join("");
  $("launch-desc").textContent = score.description
    ? score.description.length > 280
      ? score.description.slice(0, 280) + "…"
      : score.description
    : "";
  $("launch-missing").textContent = score.missing.join("; ");
  $("launch-gate").hidden = !state.gate.needsReview;
  $("launch-gate-why").textContent =
    `Scorecard ${score.total}/100 is under ${state.launch.reviewScore}. Look it over together before any buy.`;
  $("launch-reviewed").checked = state.reviewed.includes(p.token.address);

  let text = `${LAUNCH_ICONS[ev.state] || ""} ${ev.note}`;
  if (Number.isFinite(ev.roof))
    text += ` · roof ${fmtPrice(ev.roof)} · floor ${fmtPrice(ev.floor)} · first push +${ev.pushPct.toFixed(0)}%`;
  $("launch-state").textContent = text;

  const isSignal = ev.state === "signal";
  $("launch-buy").hidden = !isSignal || gated;
  $("launch-buy").textContent = `🚀 Practice buy ${tradeSize()} ${nativeSym()}`;
  if (isSignal) {
    const key = `launch:${p.pool}:${ev.injection.time}`;
    if (!state.announced.has(key)) {
      state.announced.add(key);
      if (gated)
        notify(
          `⏸ Buyer injection on ${p.token.symbol}, but it scored ${score.total}/100: let's review it together first`,
          "review",
        );
      else
        notify(
          `🚀 Buyer injection on ${p.token.symbol} in the patience zone`,
          "signal",
        );
    }
  }

  clearLaunchLines();
  if (state.launchLines && candles && Number.isFinite(ev.roof)) {
    const pl = (price, color, style, title) =>
      candles.createPriceLine({
        price,
        color,
        lineWidth: 1,
        lineStyle: style,
        axisLabelVisible: true,
        title,
      });
    launchLines = [
      pl(ev.roof, "#f2545b", 0, "Roof / resistance"),
      pl(ev.floor, "#2dd4bf", 0, "Floor / support"),
      pl(
        ev.zoneTop,
        "#c084fc",
        2,
        `Patience zone ${state.launch.zoneFromPct}%`,
      ),
    ];
  }
}

function bindLaunch() {
  const fields = {
    "l-age": "maxAgeHours",
    "l-push": "minPushPct",
    "l-from": "zoneFromPct",
    "l-to": "zoneToPct",
    "l-mult": "injectionMult",
    "l-review": "reviewScore",
  };
  const show = () => {
    for (const [id, key] of Object.entries(fields))
      $(id).value = state.launch[key];
    $("launch-lines").checked = state.launchLines;
  };
  const save = () => {
    store.set("pwe.launch", state.launch);
    cacheMap.forEach((_, k) => k.startsWith("lc:") && cacheMap.delete(k));
    runLaunch();
    if (state.feed === "launch") loadFeed();
  };
  show();
  for (const [id, key] of Object.entries(fields))
    $(id).addEventListener("change", () => {
      const v = Number($(id).value);
      if (!(v >= 0)) return show();
      state.launch[key] = v;
      if (state.launch.zoneFromPct > state.launch.zoneToPct)
        [state.launch.zoneFromPct, state.launch.zoneToPct] = [
          state.launch.zoneToPct,
          state.launch.zoneFromPct,
        ];
      show();
      save();
    });
  $("l-defaults").addEventListener("click", () => {
    state.launch = { ...launch.LAUNCH_DEFAULTS };
    show();
    save();
  });
  $("launch-lines").addEventListener("change", () => {
    state.launchLines = $("launch-lines").checked;
    store.set("pwe.launchLines", state.launchLines);
    runLaunch();
  });
  $("launch-reviewed").addEventListener("change", () => {
    const tok = state.gate?.token;
    if (!tok) return;
    state.reviewed = state.reviewed.filter((t) => t !== tok);
    if ($("launch-reviewed").checked) state.reviewed.push(tok);
    store.set("pwe.reviewed", state.reviewed);
    runLaunch();
  });
  $("launch-buy").addEventListener("click", () =>
    practiceBuyNow(tradeSize(), "Practice buy on buyer injection"),
  );

  const mute = $("mute");
  const showMute = () => {
    mute.textContent = isMuted() ? "🔇 OFF" : "🔊 ON";
    mute.title = isMuted()
      ? "All sound is off: chimes, call-outs, podcast and music. Click to turn it on"
      : "Sound is on. Click to silence everything: chimes, call-outs, podcast and music";

    mute.setAttribute("aria-pressed", String(!isMuted()));
  };
  showMute();
  onMuteChange(() => {
    showMute();
    musicTick();
  });
  mute.addEventListener("click", () => {
    setMuted(!isMuted());
    if (!isMuted()) sounds.buy();
  });
  const chime = $("chimes");
  const showChime = () => {
    chime.textContent = state.chimes ? "🔔" : "🔕";
    chime.title = state.chimes
      ? "Chimes on: a firing chime when a trade opens, a closing chime when it closes"
      : "Chimes off";
    chime.setAttribute("aria-pressed", String(state.chimes));
  };
  showChime();
  chime.addEventListener("click", () => {
    state.chimes = !state.chimes;
    store.set("pwe.chimes", state.chimes);
    showChime();
    if (state.chimes) {
      sounds.fire();
      soundOffHint();
    }
  });
}

// ---------- trading ----------
function renderTradeToken() {
  const p = state.selected;
  $("trade-token").innerHTML = p
    ? `${state.side === "buy" ? "Buy" : "Sell"} <b>${esc(p.token.symbol)}</b> <span class="muted">${fmtPrice(p.priceUsd)}</span>`
    : "No token selected";
  $("amount-label").textContent =
    state.side === "buy"
      ? `Amount (${nativeLabel()})`
      : `Amount (${p ? p.token.symbol : "token"})`;
  $("presets").innerHTML =
    state.side === "buy"
      ? TRADING.buyPresetsEth
          .map((v) => sizeFor(v))
          .map((v) => `<button type="button" data-preset="${v}">${v}</button>`)
          .join("")
      : TRADING.sellPresetsPct
          .map((v) => `<button type="button" data-pct="${v}">${v}%</button>`)
          .join("");
  updateTradeButton();
}

function resetTradeInputs() {
  $("amount").value = "";
  state.quote = null;
  state.sellRaw = null;
  state.tokenBal = null;
  state.tokenDec = null;
  $("quote").innerHTML = "";
  $("trade-status").textContent = "";
}

function setSide(side) {
  state.side = side;
  $("side-buy").classList.toggle("active", side === "buy");
  $("side-sell").classList.toggle("active", side === "sell");
  $("trade-btn").classList.toggle("btn-buy", side === "buy");
  $("trade-btn").classList.toggle("btn-sell", side === "sell");
  $("amount").value = "";
  state.quote = null;
  state.sellRaw = null;
  $("quote").innerHTML = "";
  renderTradeToken();
  renderBalanceLine();
}

function updateTradeButton() {
  const btn = $("trade-btn");
  let label;
  let disabled = true;
  if (!state.selected) label = "Select a token";
  else if (state.paper) {
    if (state.busy) label = "Working…";
    else if (!state.quote) label = "Enter an amount";
    else {
      label = `Practice ${state.side} ${state.selected.token.symbol}`;
      disabled = false;
    }
  } else if (isSol() ? !solWallet.connected : !wallet.connected) {
    label = "Connect wallet";
    disabled = false;
  } else if (!isSol() && !wallet.onRightChain) {
    label = `Switch to ${CHAIN.name}`;
    disabled = false;
  } else if (state.busy) label = "Working…";
  else if (!state.quote) label = "Enter an amount";
  else {
    label = `${state.side === "buy" ? "Buy" : "Sell"} ${state.selected.token.symbol}`;
    disabled = false;
  }
  btn.textContent = label;
  btn.disabled = disabled;
}

async function refreshTokenBalance() {
  state.tokenBal = null;
  if (state.paper && state.selected) {
    const token = state.selected.token.address;
    state.tokenBal = paper.tokenBalance(token);
    try {
      state.tokenDec = await decOf(token);
    } catch {
      /* shown as unknown */
    }
    return renderBalanceLine();
  }
  if (isSol()) {
    if (!solWallet.connected || !state.selected) return renderBalanceLine();
    const token = state.selected.token.address;
    try {
      const h = await holdingsSol(solWallet.address);
      if (state.selected?.token.address !== token) return;
      ethBal = h.sol;
      state.tokenBal = h.tokens[token]?.amount ?? 0n;
      state.tokenDec =
        h.tokens[token]?.decimals ?? (await api.tokenDecimals(token));
    } catch {
      /* shown as unknown */
    }
    return renderBalanceLine();
  }
  if (!wallet.connected || !wallet.onRightChain || !state.selected)
    return renderBalanceLine();
  const token = state.selected.token.address;
  try {
    const [dec, bal] = await Promise.all([
      tokenDecimals(token),
      tokenBalance(token, wallet.account),
    ]);
    if (state.selected?.token.address !== token) return;
    state.tokenDec = dec;
    state.tokenBal = bal;
  } catch {
    /* shown as unknown */
  }
  renderBalanceLine();
}

let ethBal = null;
function renderBalanceLine() {
  const el = $("balance-line");
  if (state.paper) ethBal = paper.ethBalance();
  else if (!(isSol() ? solWallet.connected : wallet.connected))
    return (el.textContent = "");
  if (state.side === "buy")
    el.textContent =
      ethBal === null
        ? ""
        : `Balance: ${formatUnits(ethBal, nativeDec(), 5)} ${nativeLabel()}`;
  else if (state.tokenBal !== null && state.tokenDec !== null && state.selected)
    el.textContent = `Balance: ${fmtAmount(formatUnits(state.tokenBal, state.tokenDec, 6))} ${state.selected.token.symbol}`;
  else el.textContent = "";
}

// What a practice fill on a real Solana coin pays. A list's price can be a
// minute old, and a new coin moves several times its price in that time, so:
// the coin's newest trade if it is under 30 s old, else DEX Screener's price
// (which also prices the exits), else the list's.
async function freshPrice(p) {
  const last = [...state.tradeBuf.values()]
    .filter((t) => t.priceUsd > 0)
    .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))[0];
  if (
    state.selected?.pool === p.pool &&
    Date.now() - Date.parse(last?.time) < 30_000
  )
    return last.priceUsd;
  const now = await dexscreener
    .tokenPrices([p.token.address], { [p.token.address]: p.pool })
    .catch(() => ({}));
  return now[p.token.address] || p.priceUsd;
}

let quoteTimer;
let quoteSeq = 0;
function scheduleQuote() {
  clearTimeout(quoteTimer);
  state.quote = null;
  updateTradeButton();
  quoteTimer = setTimeout(getQuote, 400);
}

async function getQuote() {
  const p = state.selected;
  const text = $("amount").value.trim();
  $("quote").innerHTML = "";
  if (!p || !text) return;
  const mine = ++quoteSeq;
  try {
    let amountIn;
    let tokenIn;
    let tokenOut;
    if (state.side === "buy") {
      amountIn = parseUnits(text, nativeDec());
      tokenIn = NATIVE;
      tokenOut = p.token.address;
    } else {
      const dec = state.tokenDec ?? (await decOf(p.token.address));
      state.tokenDec = dec;
      amountIn = state.sellRaw ?? parseUnits(text, dec);
      tokenIn = p.token.address;
      tokenOut = NATIVE;
    }
    if (amountIn <= 0n) return;
    $("quote").innerHTML =
      `<dt>Quote</dt><dd class="muted">Finding best route…</dd>`;
    let q;
    if (p.sim) q = sim.quote({ side: state.side, pool: p.pool, amountIn });
    else if (phantomOpen())
      q = await phantomQuote({
        side: state.side,
        token: p.token.address,
        amount18: amountIn,
        priceUsd: await freshPrice(p),
        slippageBps: guardBps(amountIn),
      });
    else if (isSol() && state.paper)
      q = sim.estimateQuote({
        side: state.side,
        priceUsd: await freshPrice(p),
        liquidity: fillDepth(p, await solUsd()),
        nativeUsd: await solUsd(),
        amountIn,
        real: true,
      });
    else if (isSol())
      q = await quoteSol({
        side: state.side,
        token: p.token.address,
        amountIn,
        slippageBps: guardBps(amountIn),
        taker: solWallet.address,
        fees: state.mevGuard
          ? mev.solFees({
              ...solFeeArgs(),
              tradeSol: mevUsd(amountIn) / ((await solUsd()) || Infinity),
            })
          : null,
      });
    else
      q = await quote({ tokenIn, tokenOut, amountIn }).catch(async (err) => {
        // Brand-new pools often have no aggregator route yet. For practice,
        // estimate the fill from the pool's price and liquidity instead.
        if (!state.paper || !(p.priceUsd > 0)) throw err;
        const ethUsd = await baseEthUsd();
        if (!(ethUsd > 0)) throw err;
        return {
          ...sim.estimateQuote({
            side: state.side,
            priceUsd: p.priceUsd,
            liquidity: p.liquidity,
            nativeUsd: ethUsd,
            amountIn,
            real: true,
          }),
          estimated: true,
        };
      });
    if (mine !== quoteSeq) return;
    const outDec =
      state.side === "buy"
        ? (state.tokenDec ??
          (await decOf(p.token.address).catch((err) => {
            if (q.estimated) return 18;
            throw err;
          })))
        : nativeDec();
    if (q.sol && q.amountOutUsd === null) {
      // Jupiter may leave out USD values: work them out from live prices.
      const sUsd = await solUsd();
      const inDec = state.side === "buy" ? nativeDec() : state.tokenDec;
      const inAmt = Number(q.amountIn) / 10 ** inDec;
      const outAmt = Number(q.amountOut) / 10 ** outDec;
      q.amountInUsd = inAmt * (state.side === "buy" ? sUsd : p.priceUsd);
      q.amountOutUsd = outAmt * (state.side === "buy" ? p.priceUsd : sUsd);
    }
    state.tokenDec = state.side === "buy" ? outDec : state.tokenDec;
    const outSym = state.side === "buy" ? p.token.symbol : nativeSym();
    const mr = state.mevGuard ? mevFor(p, state.side, q.amountInUsd) : null;
    q.slippageBps =
      q.sol && q.order?.slippageBps
        ? Number(q.order.slippageBps)
        : (mr?.slippageBps ?? state.slippageBps);
    q.maxBps = state.slippageBps;
    q.at = Date.now();
    const minRecv = minOut(q.amountOut, q.slippageBps);
    const impactWarn =
      q.impactPct !== null && q.impactPct > RISK.highPriceImpactPct;
    state.quote = q;
    $("quote").innerHTML = `
      <dt>You receive</dt><dd><b>${fmtAmount(formatUnits(q.amountOut, outDec, 8))} ${esc(outSym)}</b> <span class="muted">${fmtUsd(q.amountOutUsd)}</span></dd>
      <dt>Minimum after ${(q.slippageBps / 100).toFixed(1)}% slippage</dt><dd>${fmtAmount(formatUnits(minRecv, outDec, 8))} ${esc(outSym)}</dd>
      <dt>Price impact</dt><dd class="${impactWarn ? "down" : ""}">${q.impactPct === null ? "–" : q.impactPct.toFixed(2) + "%"}</dd>
      <dt>Network fee</dt><dd>${q.feeLamports ? `${+(q.feeLamports / 1e9).toFixed(6)} SOL priority + tip` : fmtUsd(q.gasUsd)}</dd>
      ${mr ? `<dt>🛡 MEV guard</dt><dd class="${mr.active ? "down" : ""}">${esc(mevText(mr))}</dd>` : ""}
      ${q.estimated ? `<dt>Route</dt><dd class="muted">practice estimate from pool price and liquidity (no DEX route yet)</dd>` : ""}
      ${q.phantom ? `<dt>👻 Phantom practice</dt><dd class="muted">${esc(phantom.costLine(q))}</dd>` : ""}
      ${TRADING.feeBps && isAddress(TRADING.feeReceiver) ? `<dt>Platform fee</dt><dd>${(TRADING.feeBps / 100).toFixed(2)}%</dd>` : ""}`;
  } catch (err) {
    if (mine === quoteSeq)
      $("quote").innerHTML =
        `<dt>Quote</dt><dd class="down">${esc(err.message)}</dd>`;
  }
  updateTradeButton();
}

// 🛡 MEV guard (Eugenius, 2026-12-22). The rules are in mev.js; here they get
// the coin on screen, the trade and the settings.
function mevFor(p, side, usd) {
  return mev.mevRead({
    side,
    usd: usd || 0,
    liquidity: p.liquidity,
    maxBps: state.slippageBps,
    trades: state.selected?.pool === p.pool ? [...state.tradeBuf.values()] : [],
  });
}
// Dollar size of the trade being typed.
function mevUsd(amountIn) {
  const p = state.selected;
  return state.side === "buy"
    ? (Number(amountIn) / 10 ** nativeDec()) * (solUsdCache.v || 0)
    : (Number(amountIn) / 10 ** (state.tokenDec ?? 6)) * (p?.priceUsd || 0);
}
const guardBps = (amountIn) =>
  state.mevGuard
    ? mevFor(state.selected, state.side, mevUsd(amountIn)).slippageBps
    : state.slippageBps;
async function mevBuyUsd(size) {
  const usd = isSim()
    ? sim.NATIVE[simChain()].usd
    : isSol()
      ? await solUsd()
      : await baseEthUsd().catch(() => 0);
  return Number(size) * (usd || 0);
}
const solFeeArgs = () => ({ level: state.mevFee.level, custom: state.mevFee });
// Practice cost of an exact fee; "auto" keeps the simulator's usual range.
function mevFeeUsd(q, chain = simChain()) {
  if (state.mevFee.level === "auto" || chain !== "solana") return null;
  const native = sim.NATIVE.solana.usd;
  const f = mev.solFees({
    ...solFeeArgs(),
    tradeSol: q.amountInUsd / native,
  });
  return ((f.priorityFeeLamports + f.jitoTipLamports) / 1e9) * native;
}
async function mevBaseFees() {
  const level = mev.BASE_FEES[state.mevFee.level] ? state.mevFee.level : "auto";
  const h = await rpc("eth_feeHistory", [
    "0xa",
    "latest",
    [mev.BASE_FEES[level].pct],
  ]);
  return mev.baseFees(h, level);
}
function mevText(r) {
  const parts = [];
  if (r.active)
    parts.push(`🥪 ${r.bots.length} sandwiches here in the last 5 min`);
  parts.push(
    !r.risk
      ? "pool size unknown"
      : r.risk.worth
        ? `a sandwich could take up to ${fmtUsd(r.risk.lossUsd)}${r.before.lossUsd > r.risk.lossUsd * 1.05 ? ` (${fmtUsd(r.before.lossUsd)} without the guard)` : ""}`
        : "too small for a sandwich to pay",
  );
  return parts.join(" · ");
}
// After a real buy: was it sandwiched? Read from the pool's own trades.
function mevCheckAfter(p, hash) {
  setTimeout(async () => {
    const list = await data()
      .trades(p.pool, p.token.address)
      .catch(() => []);
    const hit = mev.findSandwiches(list).find((h) => h.victims.includes(hash));
    if (hit)
      notify(
        `🥪 Your ${p.token.symbol} buy looks sandwiched by ${hit.wallet.slice(0, 6)}…. Lower your slippage or buy smaller on this pool`,
        "review",
      );
  }, 30_000);
}
function paintMev() {
  const f = state.mevFee;
  $("mev-on").checked = state.mevGuard;
  $("mev-state").textContent = state.mevGuard ? "ON" : "OFF";
  $("mev-level").value = f.level;
  $("mev-custom").hidden = f.level !== "custom";
  $("mev-prio").value = f.prio;
  $("mev-tip").value = f.tip;
  const s =
    f.level === "custom"
      ? { prio: f.prio, tip: f.tip, type: "exactFee" }
      : mev.SOL_FEES[f.level];
  const b = mev.BASE_FEES[f.level] || mev.BASE_FEES.auto;
  $("mev-note").textContent =
    `Solana: ${s.type === "maxCap" ? "up to " : ""}${s.prio} SOL priority + ${s.tip} SOL tip, never over ${mev.MEV.maxFeePct}% of the trade. ` +
    `Base: outbids ${b.pct}% of recent transactions, up to ${b.capGwei} gwei. ` +
    "Lowers what sandwich bots can take; it can't rule them out.";
}
function mevChanged() {
  store.set("pwe.mevGuard", state.mevGuard);
  store.set("pwe.mevFee", state.mevFee);
  for (const b of document.querySelectorAll("[data-mevguard]")) {
    b.classList.toggle("active", state.mevGuard);
    b.setAttribute("aria-pressed", String(state.mevGuard));
  }
  paintMev();
  if (state.quote) getQuote();
}
function bindMev() {
  $("mev-on").addEventListener("change", () => {
    state.mevGuard = $("mev-on").checked;
    mevChanged();
  });
  $("mev-level").addEventListener("change", () => {
    state.mevFee.level = $("mev-level").value;
    mevChanged();
  });
  for (const k of ["prio", "tip"])
    $(`mev-${k}`).addEventListener("change", () => {
      const v = Number($(`mev-${k}`).value);
      state.mevFee[k] = Number.isFinite(v)
        ? Math.min(0.05, Math.max(0, v))
        : 0.0005;
      mevChanged();
    });
  paintMev();
}
window.pweMev = () =>
  state.selected
    ? mevFor(state.selected, "buy", state.quote?.amountInUsd || 100)
    : null;

async function onTradeClick() {
  if (state.paper) {
    // An old quote is filled at today's price, not the one it was typed at.
    if (isSol() && state.quote && Date.now() - state.quote.at > 5000) {
      const pool = state.selected?.pool;
      await getQuote();
      if (state.selected?.pool !== pool) return;
    }
    return practiceTrade();
  }
  if (isSol()) {
    if (!solWallet.connected) return openWalletPicker();
  } else if (!wallet.connected) return openWalletPicker();
  else if (!wallet.onRightChain) {
    try {
      await switchToChain();
    } catch (err) {
      toast(err.message || "Could not switch network", "error");
    }
    return;
  }
  if (!state.quote || state.busy) return;
  if (state.side === "buy" && state.research.liveGate) {
    const p = state.selected;
    const r = await runResearch(p).catch(() => null);
    if (
      (!r || r.verdict !== "real") &&
      !state.researched.includes(p.token.address)
    ) {
      const msg = r
        ? `🔎 Research ${r.total}/100: ${research.VERDICT_TEXT[r.verdict]}. Read the Research card (buyers, website, X) and tick "I researched it" to unlock live buys of ${p.token.symbol}.`
        : `🔎 Research could not run for ${p.token.symbol}. Check its website and X yourself, then tick "I researched it".`;
      $("trade-status").textContent = msg;
      toast(msg, "error");
      $("research")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
  }
  // 🛡 An old quote is priced for a market that has moved: refresh it first.
  if (state.mevGuard && Date.now() - state.quote.at > mev.MEV.staleS * 1000) {
    const old = state.quote;
    const pool = state.selected?.pool;
    state.quote = null;
    await getQuote();
    if (state.selected?.pool !== pool || !state.quote || state.busy) return;
    if (state.quote.amountOut < minOut(old.amountOut, old.slippageBps)) {
      const msg =
        "🛡 The price moved while the quote was open. Check the new quote, then press again.";
      $("trade-status").textContent = msg;
      return toast(msg, "error");
    }
  }
  const q = state.quote;
  if (q.impactPct !== null && q.impactPct > RISK.highPriceImpactPct) {
    if (
      !window.confirm(
        `Price impact is ${q.impactPct.toFixed(1)}%. Trade anyway?`,
      )
    )
      return;
  }
  state.busy = true;
  updateTradeButton();
  const status = $("trade-status");
  try {
    const { hash } = isSol()
      ? await executeSol(q, (msg) => (status.textContent = msg))
      : await executeSwap(
          q,
          q.slippageBps ?? state.slippageBps,
          (msg) => (status.textContent = msg),
          state.mevGuard
            ? { deadlineS: mev.MEV.deadlineS, fees: mevBaseFees }
            : null,
        );
    if (state.mevGuard && state.side === "buy")
      mevCheckAfter(state.selected, hash);
    notify(
      state.side === "buy"
        ? `🟢 Bought ${state.selected.token.symbol}`
        : `🟠 Sold ${state.selected.token.symbol}`,
      state.side === "buy" ? "buy" : "sell",
      `${CHAIN.explorer}/tx/${hash}`,
    );
    const tok = state.selected.token.address;
    if (!state.held.includes(tok)) {
      state.held.push(tok);
      store.set("pwe.held", state.held);
    }
    resetTradeInputs();
    status.textContent = "Swap confirmed.";
    refreshTokenBalance();
    loadPortfolio();
  } catch (err) {
    const msg =
      err?.code === 4001
        ? "You rejected the request in your wallet."
        : err.message || "Swap failed";
    status.textContent = msg;
    toast(
      msg,
      "error",
      err?.hash ? `${CHAIN.explorer}/tx/${err.hash}` : undefined,
    );
  } finally {
    state.busy = false;
    updateTradeButton();
  }
}

// ✅ Big banner on the chart for his own (manual) practice trades
// (Eugenius, 2026-12-21: "show me if accepted ... put it on the screen").
let tradeBannerTimer = 0;
function tradeBanner(ok, html) {
  let el = $("trade-banner");
  if (!el) {
    el = document.createElement("div");
    el.id = "trade-banner";
    el.setAttribute("role", "status");
    el.addEventListener("click", () => (el.hidden = true));
  }
  const host = $("chart-area") || document.body;
  if (el.parentElement !== host) host.append(el);
  el.className = `trade-banner ${ok ? "ok" : "bad"}`;
  el.innerHTML = html;
  el.hidden = false;
  clearTimeout(tradeBannerTimer);
  tradeBannerTimer = setTimeout(() => (el.hidden = true), ok ? 8000 : 10000);
}

// 🧭 Rules check before he buys (Eugenius, 2026-12-21: "give me your
// opinion before i buy it with a notification"): a reading of HIS rules on
// the coin on screen, 👍 / ⏳ / ⛔ with the reasons. Not advice, not a forecast.
const rulesSaid = new Map(); // pool -> { verdict, at }
let rulesOpenAt = { pool: "", at: 0 };
function rulesCheck(p) {
  const good = [];
  const bad = [];
  const stop = [];
  const addr = p.token.address;
  if (isPweCoin(addr)) stop.push("PWE coin: watch only");
  if (rugged.has(addr)) stop.push("rug alarm or bundle seen earlier");
  const b = bundleCache.get(p.pool);
  if (b?.known && b.bundled) stop.push(`📦 ${b.why}`);
  const d = devw.devActivity(
    [...state.tradeBuf.values()],
    p.devAddr || pumpDevs.get(addr) || (p.sim ? sim.devOf?.(addr) : null),
  );
  if (d.state === "selling") stop.push("👨‍💻 dev wallet selling");
  else if (d.state === "buying") good.push("👨‍💻 dev buying");
  const lf = lastFlashes[lastFlashes.length - 1];
  const c = lastCallPts?.pool === p.pool ? lastCallPts : null;
  if ((lf && lf.side !== "buy") || c?.call === "sell")
    stop.push("🔴 sell mode (SELL signal / PWE CALL sell)");
  const code = pakFor(p)?.code || "";
  if (code && !code.includes("–"))
    (longOk(code) ? good : bad).push(`🧭 ${code}`);
  else bad.push("🧭 code not readable yet");
  if (lastRows.length >= 3) {
    const rk = renkoConfirm(lastRows);
    (rk.up ? good : bad).push(`🧱 Renko ${rk.up ? "green" : "red"}`);
  }
  if (c)
    (c.call === "long" && c.points >= CALL_BUY_MIN ? good : bad).push(
      `📣 CALL ${c.call.toUpperCase()} ${c.points >= 0 ? "+" : ""}${c.points}`,
    );
  {
    const bz = buzzScore(p);
    (bz.score >= 5 ? good : bad).push(`📣 buzz ${bz.score}/10`);
  }
  if (p.pumpBurst?.buyers === null) good.push(`🔴 ${burstText(p.pumpBurst)}`);
  else if (p.pumpFun || pumpStats.has(addr)) {
    const pb = pumpBurst(addr);
    (pb.buys >= 4 && pb.buyers >= 3 && pb.buys > pb.sells ? good : bad).push(
      `🔴 ${pb.buys} buys / ${pb.sells} sells in 60 s`,
    );
  }
  const verdict = stop.length
    ? "skip"
    : good.length >= 3 && good.length > bad.length
      ? "ok"
      : "wait";
  return { verdict, good, bad, stop };
}
function rulesCheckTick() {
  const p = state.selected;
  if (!p || state.rulesCheck === false) return;
  const now = Date.now();
  if (rulesOpenAt.pool !== p.pool) rulesOpenAt = { pool: p.pool, at: now };
  if (lastRows.length < 3 && now - rulesOpenAt.at < 10_000) return;
  if (paper.tokenBalance(p.token.address) > 0n) return; // already bought
  const r = rulesCheck(p);
  const had = rulesSaid.get(p.pool);
  if (had && (had.verdict === r.verdict || now - had.at < 20_000)) return;
  rulesSaid.set(p.pool, { verdict: r.verdict, at: now });
  const head =
    r.verdict === "ok"
      ? "👍 passes your rules"
      : r.verdict === "skip"
        ? "⛔ skip by your rules"
        : "⏳ wait: not enough of your rules yet";
  const why = [
    ...r.stop.map((x) => `✗ ${x}`),
    ...r.good.slice(0, 3).map((x) => `✓ ${x}`),
    ...r.bad.slice(0, 2).map((x) => `✗ ${x}`),
  ].slice(0, 5);
  notify(
    `Rules check ${p.token.symbol}: ${head} · ${why.join(" · ")}. A reading of your rules, not advice`,
    r.verdict === "ok" ? "signal" : "review",
  );
}
window.pweRules = () => (state.selected ? rulesCheck(state.selected) : null);

// ---------- 👻 Phantom practice wallet (phantompractice.js) ----------
// Eugenius (2026-12-31): practice on the SOL really in his Phantom wallet,
// "realistic ... not fake", with no SOL going out. Phantom shares its address
// only: nothing here signs, builds or sends a transaction, and the wallet the
// trade panel connects for Live is left alone.
const PHANTOM_KEY = `pwe.paper.solana.${PHANTOM.book}`;
const phantomBook = (key) => key === PHANTOM_KEY;
const phantomOpen = () =>
  isSol() && state.paper && !!BOOKS[state.book]?.phantom;
const phantomReady = () => isSol() && !!phantom.address();
// A live Jupiter quote for the open book, with Solana's fees on top.
async function phantomQuote({ side, token, amount18, priceUsd, slippageBps }) {
  const [decimals, sUsd] = await Promise.all([
    api.tokenDecimals(token),
    solUsd(),
  ]);
  const held = paper.tokenBalance(token);
  const units = Number(amount18) / 1e18;
  const tradeSol =
    side === "buy" ? units : (units * (priceUsd || 0)) / (sUsd || Infinity);
  return phantom.quote({
    side,
    token,
    amount18,
    decimals,
    slippageBps,
    // The priority fee and tip Live would send (🛡 MEV guard setting, never
    // above 1% of the trade).
    fees: mev.solFees({ ...solFeeArgs(), tradeSol }),
    solUsd: sUsd,
    priceUsd,
    newAccount: side === "buy" && held === 0n,
    closing: side === "sell" && BigInt(amount18) >= held,
  });
}
// The practice books share one open book in paper.js. A Phantom fill waits
// 1-2 s for Jupiter, so it puts its own book back before the trade is
// written, and phantomRestore() then gives back whatever book was open.
let phantomBack = null;
async function phantomKeep(fn) {
  const mine = [paper.bookKey(), paper.startAmount()];
  const back = () => {
    if (paper.bookKey() === mine[0]) return;
    phantomBack = [paper.bookKey(), paper.startAmount()];
    paper.useBook(...mine);
  };
  try {
    const r = await fn();
    back();
    return r;
  } catch (err) {
    back();
    // A failed transaction still pays Solana's network fee.
    if (err.feeWei) paper.adjust(-err.feeWei, "👻 failed transaction fee");
    throw err;
  }
}
function phantomRestore() {
  const b = phantomBack;
  phantomBack = null;
  if (b) paper.useBook(...b);
}
// A stop, target or Auto sell on the Phantom book. Jupiter can lose the
// route of a coin whose pool is gone: after 3 misses in a row the sale is
// estimated from the pool's price and size, less the network fee, so the
// position can't hang open for ever.
const phantomMiss = new Map(); // token -> quotes missed in a row
async function phantomSell(s, amountIn, px) {
  try {
    const q = await phantom.fill(
      await phantomQuote({
        side: "sell",
        token: s.token,
        amount18: amountIn,
        priceUsd: px,
        slippageBps: state.slippageBps,
      }),
    );
    phantomMiss.delete(s.token);
    return q;
  } catch (err) {
    if (err.slipped) throw err;
    const n = (phantomMiss.get(s.token) || 0) + 1;
    phantomMiss.set(s.token, n);
    if (n < 3) throw err;
    phantomMiss.delete(s.token);
    const sUsd = await solUsd();
    const q = sim.estimateQuote({
      side: "sell",
      priceUsd: px,
      liquidity: s.liqNow ?? s.liq,
      nativeUsd: sUsd,
      amountIn,
      real: true,
    });
    const fee = phantom.toWei(
      phantom.networkLamports(
        mev.solFees({
          ...solFeeArgs(),
          tradeSol: (q.amountOutUsd || 0) / (sUsd || Infinity),
        }),
      ),
    );
    const out = q.amountOut > fee ? q.amountOut - fee : 0n;
    notify(
      `👻 ${s.symbol}: Jupiter had no sell route 3 times (${err.message}). This practice sale is estimated from the pool's price and size, less the network fee`,
      "review",
    );
    return {
      ...q,
      amountOut: out,
      amountOutUsd: (Number(out) / 1e18) * sUsd,
      estimated: true,
    };
  }
}

// The real balance, read every minute: the first reading starts the book,
// later ones add deposits and take off withdrawals. Practice trades never
// change the real balance, so any change there is money in or out.
let phantomBusy = false;
let phantomReal = null; // last real balance read, lamports
let phantomErr = "";
async function phantomSync({ quiet = false } = {}) {
  if (phantomBusy || !phantom.address()) return paintPhantom();
  phantomBusy = true;
  try {
    const now = await phantom.realBalance();
    phantomReal = now;
    phantomErr = "";
    const startKey = `pwe.bookStart.${PHANTOM_KEY}`;
    // ♻ Reset all clears the start: read as a fresh start then.
    const seen = store.get(startKey, null) === null ? null : phantom.seen();
    const move = phantom.plan(seen, now);
    const sol = phantom.solOf(move.lamports);
    const nowSol = phantom.solOf(now).toFixed(9);
    const isOpen = paper.bookKey() === PHANTOM_KEY;
    const onBook = (fn) =>
      isOpen ? fn() : paper.inBook(PHANTOM_KEY, nowSol, fn);
    if (move.kind === "start") onBook(() => paper.reset(nowSol));
    else if (move.kind === "deposit")
      onBook(() =>
        paper.adjust(phantom.toWei(move.lamports), "👻 deposit in Phantom"),
      );
    else if (move.kind === "withdraw")
      onBook(() =>
        paper.adjust(
          -phantom.toWei(move.lamports),
          "👻 withdrawal from Phantom",
        ),
      );
    // "Reset practice funds" on this book goes back to the real balance now.
    store.set(startKey, nowSol);
    phantom.remember(now, move);
    if (move.kind !== "same") {
      if (isOpen) {
        paper.useBook("");
        syncBook();
      }
      if (move.kind === "start")
        notify(
          `👻 Phantom practice wallet ready: ${+(+nowSol).toFixed(6)} SOL, the balance really in your Phantom wallet. Practice trades use live Jupiter quotes and Solana's fees; nothing is signed or sent`,
          "review",
        );
      else
        notify(
          `👻 ${move.kind === "deposit" ? "Deposit" : "Withdrawal"} seen in Phantom: ${move.kind === "deposit" ? "+" : "−"}${+sol.toFixed(6)} SOL ${move.kind === "deposit" ? "added to" : "taken from"} your Phantom practice wallet`,
          "review",
        );
      if (paper.bookKey() === PHANTOM_KEY) {
        refreshTokenBalance();
        loadPortfolio();
      }
    }
  } catch (err) {
    phantomErr = err.message || "Couldn't read the Phantom balance";
    if (!quiet) toast(`👻 ${phantomErr}`, "error");
  } finally {
    phantomBusy = false;
    paintPhantom();
  }
}
async function openPhantomBook() {
  if (!isSol())
    return toast(
      "👻 Phantom practice is for Solana. Pick Solana as the chain first",
      "error",
    );
  if (!phantom.address())
    return toast("👻 Connect Phantom first (address only)", "error");
  if (phantom.seen() === null) await phantomSync();
  if (!state.paper) setPractice(true);
  await setBook(PHANTOM.book, { quiet: true });
  toast(
    `👻 Phantom practice wallet open: ${formatUnits(paper.ethBalance(), 18, 6)} practice SOL from your real balance. Live quotes and real fees; nothing is signed or sent`,
    "ok",
  );
  paintPhantom();
}
function paintPhantom() {
  const box = $("ph-status");
  if (!box) return;
  const addr = phantom.address();
  const open = paper.bookKey() === PHANTOM_KEY && state.paper;
  $("ph-btn").classList.toggle("on", open);
  $("ph-btn").textContent = open ? "👻 Phantom practice ON" : "👻 Phantom practice";
  $("ph-connect").hidden = !!addr;
  $("ph-paste-row").hidden = !!addr;
  $("ph-open").hidden = !addr || open;
  $("ph-sync").hidden = !addr;
  $("ph-restart").hidden = !addr;
  $("ph-forget").hidden = !addr;
  if (!isSol()) {
    box.textContent =
      "Solana only. Pick Solana as the chain to use your Phantom practice wallet.";
    return;
  }
  if (!addr) {
    box.textContent =
      "Connect Phantom to practice on your real SOL balance. Phantom only shares its address: nothing is signed or sent, and no SOL leaves your wallet.";
    return;
  }
  const st = phantom.state();
  const real =
    phantomReal !== null
      ? `${+phantom.solOf(phantomReal).toFixed(6)} SOL`
      : "not read yet";
  const practice = (() => {
    let b = null;
    try {
      b =
        paper.bookKey() === PHANTOM_KEY
          ? paper.ethBalance()
          : BigInt(
              JSON.parse(localStorage.getItem(PHANTOM_KEY) || "null")?.eth ??
                "0",
            );
    } catch {
      b = null;
    }
    return b === null ? "–" : `${formatUnits(b, 18, 6)} SOL`;
  })();
  box.innerHTML =
    `<span>Phantom ${esc(shortAddr(addr))}</span>` +
    `<span>Real balance: <b>${esc(real)}</b>${st.seenAt ? ` <small class="muted">read ${esc(clock(st.seenAt))}</small>` : ""}</span>` +
    `<span>Practice balance: <b>${esc(practice)}</b></span>` +
    `<span class="muted small">${open ? "Practice trades now use this wallet." : "Not open: pick Trade on Phantom practice."} Live quotes from Jupiter, Solana network and priority fees, new-account rent, 1-2 s fills. Nothing is signed or sent.</span>` +
    (phantomErr
      ? `<span class="down small">${esc(phantomErr)}</span>`
      : "");
}
function bindPhantom() {
  if (!$("ph-btn")) return;
  initDwell(document);
  initDwellPicks(document);
  $("ph-connect").addEventListener("click", async () => {
    try {
      const addr = await phantom.connect(listSolWallets());
      toast(
        `👻 Phantom ${shortAddr(addr)} connected for practice (address only, no signing)`,
        "ok",
      );
      await phantomSync();
      await openPhantomBook();
    } catch (err) {
      toast(
        `👻 ${err?.code === 4001 ? "Phantom connection was turned down" : err.message || "Could not connect Phantom"}`,
        "error",
      );
    }
  });
  $("ph-paste-go").addEventListener("click", async () => {
    try {
      phantom.setAddress($("ph-paste").value);
      $("ph-paste").value = "";
      await phantomSync();
      await openPhantomBook();
    } catch (err) {
      toast(`👻 ${err.message}`, "error");
    }
  });
  $("ph-open").addEventListener("click", () => openPhantomBook());
  $("ph-sync").addEventListener("click", () => phantomSync());
  $("ph-restart").addEventListener("click", async () => {
    phantom.restart();
    store.set(`pwe.bookStart.${PHANTOM_KEY}`, null);
    for (const [id, st] of Object.entries(state.stops))
      if (phantomBook(st.book)) delete state.stops[id];
    saveStops();
    await phantomSync();
    toast(
      "👻 Phantom practice started over from your real balance, with no trades",
      "ok",
    );
  });
  $("ph-forget").addEventListener("click", async () => {
    if (paper.bookKey() === PHANTOM_KEY) await setBook("", { quiet: true });
    phantom.forget();
    phantomReal = null;
    toast(
      "👻 Phantom address forgotten here. The practice trades are kept",
      "info",
    );
    paintPhantom();
  });
  every(PHANTOM.syncMs, () => {
    if (phantomReady()) phantomSync({ quiet: true });
  });
  if (phantomReady()) phantomSync({ quiet: true });
  paintPhantom();
}

// Fills a practice trade at the live quote. Nothing is signed or sent.
let missedFill = ""; // pool of a buy the (simulated) chain refused
async function practiceTrade() {
  const q = state.quote;
  const p = state.selected;
  if (!q || !p || state.busy) return;
  state.busy = true;
  updateTradeButton();
  try {
    const decimals = state.tokenDec ?? (await decOf(p.token.address));
    if (state.side === "buy" && overOwnMax(p.token.address))
      throw new Error(
        `This account holds ${ownMax()} coins at once, and all places are taken. Sell one first. Nothing was bought.`,
      );
    // Simulator: the real fill happens now (realistic mode adds the delay,
    // sandwich bots and the odd failed transaction here).
    const f = p.sim
      ? sim.fill({
          side: state.side,
          pool: p.pool,
          amountIn: q.amountIn,
          mev:
            state.mevGuard && state.side === "buy"
              ? {
                  slippageBps: q.slippageBps,
                  maxBps: q.maxBps,
                  feeUsd: mevFeeUsd(q),
                }
              : null,
        })
      : q.phantom
        ? await phantomKeep(() => phantom.fill(q))
        : q;
    const res = paper.applyTrade({
      side: state.side,
      token: p.token.address,
      symbol: p.token.symbol,
      decimals,
      amountIn: f.amountIn,
      amountOut: f.amountOut,
      usdIn: f.amountInUsd,
      usdOut: f.amountOutUsd,
      why: state.side === "sell" ? "manual" : null,
    });
    // Your own buy (the Auto path tags its reason right after this).
    if (state.side === "buy")
      paper.tagPosition(p.token.address, { why: "✋ Manual buy" });
    if (state.side === "buy") {
      addStop(p);
      rugWatchAdd(p);
      moodRemember(p.token.address);
      researchRemember(p.token.address);
      xRemember(p);
      crowdRemember(p);
    } else dropStopIfFlat(p.token.address);
    if (state.side === "buy") buyFlashUntil = Date.now() + 20_000;
    if (state.side === "buy")
      notify(
        `🟢 Practice buy: ${p.token.symbol} for ${formatUnits(q.amountIn, 18, 6)} ${nativeSym()}`,
        "buy",
      );
    else if (res?.pnlUsd > 0)
      notify(
        `💰 Sold ${p.token.symbol} +${fmtUsdFull(res.pnlUsd)}${res.pnlPct !== null ? ` (${fmtPct(res.pnlPct)})` : ""} profit 🎉 added${subtotalNote()}`,
        "profit",
      );
    else if (res?.pnlUsd < 0)
      notify(
        `🔴 Sold ${p.token.symbol} −${fmtUsdFull(-res.pnlUsd)}${res.pnlPct !== null ? ` (${fmtPct(res.pnlPct)})` : ""} taken off${subtotalNote()}`,
        "loss",
      );
    else notify(`🟠 Practice sell: ${p.token.symbol}`, "sell");
    if (state.side === "sell") {
      loadPortfolio()
        ?.then?.(renderChartPnl)
        ?.catch?.(() => {});
      renderChartPnl();
      flashChartPnl(res?.pnlUsd);
    }
    if (p.sim && state.side === "sell") {
      const what = sim.reveal(p.token.address);
      if (what)
        setTimeout(
          () => toast(`🎓 ${p.token.symbol} was a simulated ${what}`, "soft"),
          900,
        );
    }
    {
      const px = Number(p.priceUsd) || 0;
      const usd = state.side === "buy" ? f.amountInUsd : f.amountOutUsd;
      tradeBanner(
        true,
        `✅ ${state.side === "buy" ? "BUY" : "SELL"} ACCEPTED: <b>${esc(p.token.symbol)}</b>` +
          `<div>${Number.isFinite(usd) ? fmtUsd(usd) : ""}${px ? ` at ${fmtPrice(px)}` : ""} · ${esc(BOOKS[state.book]?.label?.split(" · ")[0] || "Practice")} wallet · see the P&amp;L box</div>`,
      );
    }
    resetTradeInputs();
    $("trade-status").textContent =
      `Practice trade filled${f.feesUsd != null ? ` after ${f.delaySec}s · fees ${fmtUsd(f.feesUsd)} · impact ${f.impactPct.toFixed(1)}%${f.sandwichPct ? ` · 🥪 sandwiched −${f.sandwichPct.toFixed(1)}%` : ""}` : ""}. Nothing was sent to ${isSim() ? "any chain" : CHAIN.name}.`;
    if (f.sandwichPct)
      toast(
        `🥪 A sandwich bot took ${f.sandwichPct.toFixed(1)}% of your ${p.token.symbol} buy (simulated)`,
        "soft",
      );
    refreshTokenBalance();
    loadPortfolio();
  } catch (err) {
    if (p.sim && state.side === "buy") missedFill = p.pool;
    if (err.feeWei) loadPortfolio(); // 👻 the failed transaction's fee
    $("trade-status").textContent = err.message;
    toast(err.message, "error");
    tradeBanner(
      false,
      `❌ ${state.side === "buy" ? "BUY" : "SELL"} NOT ACCEPTED: <b>${esc(p.token.symbol)}</b><div>${esc(err.message)}</div>`,
    );
  } finally {
    phantomRestore();
    state.busy = false;
    updateTradeButton();
  }
}

function setPractice(on) {
  state.paper = on;
  store.set("pwe.practice", on);
  document.body.classList.toggle("practice", on);
  $("practice-note").hidden = !on;
  $("paper-reset").hidden = !on;
  $("journal").hidden = !on;
  $("pnl-pill").hidden = !on;
  resetTradeInputs();
  renderTradeToken();
  onWalletChange();
}

// Practice portfolio: paper holdings valued at live prices, with profit and loss.
// ---------- practice journal: open and closed trades with P&L ----------
let journalTab = "open";
let lastJournal = null; // { prices, totalPnl } from the last portfolio load
const signedUsd = fmtSignedUsd;
const stamp = (t) =>
  t
    ? new Date(t).toLocaleString([], {
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      })
    : "–";

const journalBooks = () =>
  (isSim()
    ? ["pwe.paper.sim.solana", "pwe.paper.sim.base"]
    : ["pwe.paper", "pwe.paper.solana"]
  ).map(bookKeyFor);
// Every practice book in this browser (Pakwone, Denise B, PWE300, sim…).
function allBookKeys() {
  const keys = new Set();
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (/^pwe\.paper/.test(k) && !/backup|resetKey/i.test(k)) keys.add(k);
  }
  keys.add(paper.bookKey());
  return [...keys];
}
const lastHoursRows = () =>
  paper
    // 🧪 The simulation wallets' results don't steer the other books.
    .closedFrom(allBookKeys().filter((k) => !simWallets.isWalletKey(k)))
    .filter((t) => t.closedAt);
// ⏱ Last 3 h: plain-text analysis with Copy, so he can paste it here.
function openHours(hours = 3) {
  const a = analyzeHours(lastHoursRows(), { hours });
  const text = analysisText(a);
  let box = $("hours-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "hours-box";
    box.className = "hours-box";
    document.body.append(box);
  }
  box.innerHTML =
    `<div class="hb-head"><b>⏱ Last ${hours} h of practice</b>` +
    `<button type="button" data-hcopy>📋 Copy</button>` +
    `<button type="button" data-hclose>✕</button></div>` +
    `<pre>${esc(text)}</pre>`;
  box.hidden = false;
  box.querySelector("[data-hclose]").onclick = () => (box.hidden = true);
  box.querySelector("[data-hcopy]").onclick = () =>
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast("📋 Copied: paste it to Claude", "soft"))
      .catch(() => toast("Copy blocked: select the text and copy it", "error"));
}
// ---------- 🛡 Safety · 🧮 Math · 🔬 Science ----------
// (Eugenius, 2026-12-29: "can you offer safety, math, and science on this
// build out so we can receive proper trading efforts"). Rules: safety.js and
// proof.js. The day's limit holds practice Auto on real prices only: the
// simulator is for trying things out, and 🌱 Starter has its own limit.
function dayNow() {
  if (
    isSim() ||
    !state.paper ||
    starter.roomUsd() !== null ||
    simWallets.isWallet(state.book)
  )
    return null;
  const usd =
    BOOKS[state.book]?.usd ??
    (isSol() ? Number(paper.startAmount()) * (solUsdKnown() || 0) : 0);
  const books = journalBooks();
  return safety.dayState({
    rows: paper.closedFrom(books),
    open: [
      ...paper
        .holdingsFrom(books)
        .map((h) => openPnlMemo.get(`${h.book}:${h.address}`)),
      shortsOpenPnl(),
    ],
    startUsd: usd,
    cfg: state.safety,
    now: Date.now(),
  });
}
const liftKey = () => `${state.book}|${safety.dayOf(Date.now())}`;
const dayLifted = () => store.get("pwe.safety.lift", "") === liftKey();
const dayStopped = () => state.safety.on && !dayLifted() && !!dayNow()?.over;
const dayStopText = () =>
  `today's loss limit of ${fmtUsdFull(dayNow()?.limit ?? 0)} is reached. 🔬 Checks can lift it`;

// The size Auto may buy of this coin: { size, why }. No size: no buy.
// 🧯 Why Auto should leave this coin alone (Eugenius, 2026-12-31: "Build
// them"), or "". Real coins only; 🏁 Begin keeps its own pool rule ($3,000+).
async function lossGuardNo(p, sizeEth) {
  if (!p || isSim() || p.sim || p.pweSim || state.begin) return "";
  const cfg = state.lossGuard;
  const sym = p.token?.symbol || "the coin";
  const small = lossg.poolTooSmall(Number(p.liquidity), sym, cfg);
  if (small) return small;
  // Live Jupiter quotes both ways, without a wallet: nothing is signed.
  if (!isSol() || !(cfg.maxRoundTripPct > 0)) return "";
  const lamports = BigInt(Math.round(Number(sizeEth) * 1e9));
  if (!(lamports > 0n)) return "";
  try {
    const slippageBps = state.slippageBps;
    const token = p.token.address;
    const inQ = await quoteSol({ side: "buy", token, amountIn: lamports, slippageBps });
    const outQ = await quoteSol({
      side: "sell",
      token,
      amountIn: inQ.amountOut,
      slippageBps,
    });
    return lossg.tripTooCostly(
      lossg.roundTripPct(lamports, outQ.amountOut),
      sym,
      cfg,
    );
  } catch {
    return `🧯 ${sym}: no price both ways right now, so the round trip can't be checked`;
  }
}
async function safeSize(p, sizeEth) {
  if (!state.safety.on || p.sim) return { size: sizeEth };
  const px = await nativeUsdNow().catch(() => null);
  const most = safety.maxBuyUsd(
    fillDepth(p, isSol() ? px : 0),
    state.safety.impactPct,
  );
  // Without a price or a pool size nothing can be judged; the quote that
  // follows has its own answer to that.
  if (!(px > 0) || most === null || Number(sizeEth) * px <= most)
    return { size: sizeEth };
  if (most < safety.MIN_BUY_USD)
    return {
      why: `🛡 ${p.token.symbol}'s pool is too small: even a ${fmtUsd(safety.MIN_BUY_USD)} buy moves the price over ${state.safety.impactPct}%`,
    };
  return {
    // Rounded down, so it stays inside the limit.
    size: String(+((most * 0.995) / px).toPrecision(3)),
    why: `🛡 ${p.token.symbol}: ${fmtUsd(most)} instead of ${fmtUsd(Number(sizeEth) * px)}, because its pool is small`,
  };
}

let proofCache = { at: 0, key: "", v: null };
function proofNow() {
  const key = `${isSim()}|${state.book}`;
  if (proofCache.key !== key || Date.now() - proofCache.at > 10_000)
    proofCache = {
      at: Date.now(),
      key,
      v: proof.proofOf(paper.positions(paper.closedFrom(journalBooks())), {
        rules: paper.FILL_RULES,
        sim: isSim(),
      }),
    };
  return proofCache.v;
}
window.pweProof = () => ({ ...proofNow(), day: dayNow() });

// ---------- ⚑ the winning flag (js/winner.js) ----------
let winSeen = { at: 0, v: win.emptyTally() };
function winTally({ now = false } = {}) {
  if (!now && Date.now() - winSeen.at < 10_000) return winSeen.v;
  // Read again each time: the other half of a split screen saves here too.
  const old = win.readTally(store.get("pwe.winner", null));
  const keys = allBookKeys().filter((k) => !simWallets.isWalletKey(k));
  const v = { ...old };
  for (const kind of ["sim", "real"]) {
    const sim = kind === "sim";
    v[kind] = win.addTrades(
      old[kind],
      paper.positions(
        paper
          .closedFrom(
            keys.filter((k) => k.startsWith("pwe.paper.sim.") === sim),
          )
          .map(win.named),
      ),
      { rules: paper.FILL_RULES, sim },
    );
  }
  if (v.sim !== old.sim || v.real !== old.real) store.set("pwe.winner", v);
  winSeen = { at: Date.now(), v };
  return v;
}
const winnerNow = () => win.winnerOf(winTally()[isSim() ? "sim" : "real"]);
const winPlace = () => (isSim() ? "simulated prices" : "real prices");
const winFlag = () =>
  `<span class="win-flag" title="Best average gain per Auto practice trade so far, on ${winPlace()}. Past practice, not a forecast">⚑ Winning · ${isSim() ? "simulated" : "real prices"}</span>`;
const winUsed = (key) =>
  key === win.BEGIN
    ? state.begin
    : key === "emawave"
      ? state.emaWave
      : !state.begin && !state.emaWave && state.strategy === key;
function winUse(key) {
  if (winUsed(key)) return;
  if (key === win.BEGIN) return setBegin(true, { startAuto: false });
  if (key === "emawave") return setEmaWave(true, { startAuto: false });
  const sel = $("strategy");
  if (![...sel.options].some((o) => o.value === key)) return;
  setEmaWave(false, { back: false });
  setBegin(false);
  if (state.scanMode === "agents") setScanModeTo("strategy");
  sel.value = key;
  sel.dispatchEvent(new Event("change", { bubbles: true }));
}
function winnerHtml() {
  const w = winnerNow();
  if (!w) {
    const top = win
      .standings(winTally()[isSim() ? "sim" : "real"])
      .sort((a, b) => b.n - a.n)[0];
    return `<p class="muted small">⚑ No winning strategy yet on ${winPlace()}. ${
      !top
        ? `The flag needs ${win.MIN_TRADES} finished Auto trades of one strategy.`
        : top.n < win.MIN_TRADES
          ? `${esc(top.label)} has ${top.n} of the ${win.MIN_TRADES} finished trades the flag needs.`
          : "None is ahead after costs."
    }</p>`;
  }
  return (
    `<div class="win-head">${winFlag()}${
      winUsed(w.key)
        ? `<span class="muted small">In use</span>`
        : `<button type="button" class="btn small-btn" data-winuse="${esc(w.key)}">Use it</button>`
    }</div><b>${esc(w.label)}</b>` +
    `<p><b class="up">${pct1(w.avg)}</b> a trade on average · ${w.wins} of ${w.n} won (${Math.round((w.wins / w.n) * 100)}%) · <span class="${pctClass(w.usd)}">${signedUsd(w.usd)}</span></p>` +
    `<p class="muted small">${
      isSim()
        ? "Made-up coins, and most of them climb first, so quick buying looks better here than with real SOL."
        : "Practice money on real prices, after costs. Past results, not a promise."
    } Counts trades since the December 29 price fix, and stays saved after a Reset of this journal.</p>`
  );
}
// Marks the winner's button above the chart and fills the journal's box. CSS
// draws the button's flag, so it stays when the row is built again.
function paintWinner() {
  const w = winnerNow();
  const root = document.documentElement;
  if ((root.dataset.winner || "") !== (w?.key || ""))
    root.dataset.winner = w?.key || "";
  root.dataset.winOn = isSim() ? "sim" : "real";
  const box = $("journal-winner");
  const html = winnerHtml();
  if (!box || box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
}
window.pweWinner = () => ({
  sim: win.standings(winTally({ now: true }).sim),
  real: win.standings(winTally().real),
});

const pct1 = (v) =>
  v === null
    ? "–"
    : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%`;
const pct0 = (v) => (v === null ? "–" : `${Math.round(v * 100)}%`);

function safetyHtml() {
  const c = state.safety;
  const d = dayNow();
  const pick = (key, list, label) =>
    `<label>${label} <select data-safety="${key}">${list.map((v) => `<option value="${v}"${v === c[key] ? " selected" : ""}>${v}%</option>`).join("")}</select></label>`;
  const day = isSim()
    ? "The limits work on real prices. In the simulator they rest."
    : starter.roomUsd() !== null
      ? "🌱 Starter has its own daily limit."
      : !d
        ? "Open a practice account to see today's limit."
        : d.limit === null
          ? "Waiting for the coin price to work out today's limit."
          : `Today: down <b>${fmtUsdFull(d.lost)}</b> of the ${fmtUsdFull(d.limit)} limit. ${!c.on ? "The limits are off." : !d.over ? "Auto may buy." : dayLifted() ? "Limit reached, but you lifted it for today." : "<b class='down'>Limit reached: Auto buys nothing more today.</b>"}`;
  return (
    `<h4>🛡 Safety</h4><p>${day}</p>` +
    `<div class="ck-set"><label><input type="checkbox" data-safety="on"${c.on ? " checked" : ""} /> Limits on</label>` +
    pick("dayPct", safety.DAY_PCTS, "Most Auto may lose in a day") +
    pick("impactPct", safety.IMPACT_PCTS, "Most a buy may move the price") +
    (c.on && d?.over && !dayLifted()
      ? `<button type="button" class="btn small-btn" data-lift>Let Auto buy again today</button>`
      : "") +
    `</div>`
  );
}
function mathHtml(r) {
  const m = r.math;
  const none =
    m.n === 0
      ? `<p>No finished Auto trades to count yet.</p>`
      : `<p>An average trade made <b class="${pctClass(m.avg)}">${pct1(m.avg)}</b> after costs, over ${m.n} trade${m.n === 1 ? "" : "s"}.</p>` +
        `<dl><dt>Average win</dt><dd>${pct1(m.avgWin)}</dd><dt>Average loss</dt><dd>${m.avgLoss === null ? "–" : pct1(-m.avgLoss)}</dd>` +
        `<dt>Trades won</dt><dd>${pct0(m.winRate)}</dd><dt>Needed to break even</dt><dd>${pct0(m.needWinRate)}</dd></dl>`;
  return (
    `<h4>🧮 Math</h4>${none}` +
    (r.extra
      ? `<p class="muted">Each trade is charged ${r.extra.toFixed(1)}% more than the practice fill, for the trading fees, network fees and slippage a real trade pays.</p>`
      : "") +
    (r.old
      ? `<p class="muted">${r.old} older trade${r.old === 1 ? " is" : "s are"} left out. Until December 29, 2026 practice fills cost too little, and a bug closed some trades at another coin's price.</p>`
      : "")
  );
}
function scienceHtml(r) {
  const s = r.science;
  if (r.sim)
    return `<h4>🔬 Science</h4><p><b>${proof.VERDICT.sim}.</b> These coins and prices are made up. Only trades on real prices count as evidence.</p>`;
  const range =
    s.lo === null
      ? ""
      : `<p>The true average is likely between <b>${pct1(s.lo)}</b> and <b>${pct1(s.hi)}</b> a trade.</p>`;
  const need =
    s.key === "early"
      ? `<p>The first reading comes at ${proof.NEED.start} trades on ${proof.NEED.startCoins} coins. Now: ${s.n} on ${s.coins}.</p>`
      : s.missing.length && s.key !== "losing"
        ? `<p>Still missing: ${s.missing.join(", ")}.</p>`
        : "";
  return (
    `<h4>🔬 Science</h4><p><b>${proof.VERDICT[s.key]}</b></p>${range}${need}` +
    (r.byStrategy.length
      ? `<table class="journal-table"><thead><tr><th>Strategy</th><th>Trades</th><th>Average</th><th>Verdict</th></tr></thead><tbody>${r.byStrategy
          .map(
            (x) =>
              `<tr><td>${esc(x.label)}</td><td>${x.n}</td><td class="${pctClass(x.avg)}">${pct1(x.avg)}</td><td>${proof.VERDICT[x.key]}</td></tr>`,
          )
          .join("")}</tbody></table>`
      : "") +
    `<p class="muted">Passing takes ${proof.NEED.trades} trades on ${proof.NEED.coins} coins, a gain after costs that luck can't explain, also without the ${proof.NEED.best} best trades and in both halves of the time. Past practice is not a promise.</p>`
  );
}
function paintChecks() {
  const box = $("checks-box");
  if (!box || box.hidden) return;
  const r = proofNow();
  const html = `${safetyHtml()}${mathHtml(r)}${scienceHtml(r)}`;
  const body = box.querySelector(".ck-body");
  // An open menu would close under his finger.
  if (body.dataset.html === html || body.contains(document.activeElement))
    return;
  body.dataset.html = html;
  body.innerHTML = html;
}
function openChecks() {
  let box = $("checks-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "checks-box";
    box.className = "hours-box checks-box";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Safety, math and science");
    box.innerHTML = `<div class="hb-head"><b>🛡 Safety · 🧮 Math · 🔬 Science</b><button type="button" data-ckclose aria-label="Close">✕</button></div><div class="ck-body"></div>`;
    document.body.append(box);
    box.addEventListener("click", (e) => {
      if (e.target.closest("[data-ckclose]")) box.hidden = true;
      if (e.target.closest("[data-lift]")) {
        store.set("pwe.safety.lift", liftKey());
        document.activeElement?.blur();
        paintChecks();
        toast("🛡 Auto may buy again until midnight", "soft");
      }
    });
    box.addEventListener("change", (e) => {
      const k = e.target.dataset.safety;
      if (!k) return;
      state.safety = safety.readSafety({
        ...state.safety,
        [k]: k === "on" ? e.target.checked : e.target.value,
      });
      store.set("pwe.safety", state.safety);
      e.target.blur();
      paintChecks();
    });
    setInterval(paintChecks, 2000);
  }
  box.hidden = false;
  proofCache.at = 0;
  paintChecks();
}
window.pweHours = (h = 3) =>
  analysisText(analyzeHours(lastHoursRows(), { hours: h }));

// 🧠 Self-tune (same day): an Auto entry type that lost money in the last
// 3 h with 4+ trades and under 40% wins is paused until it recovers; every
// pause is shown in the "last skip" line. Switchable, practice only.
let tuneCache = { at: 0, bad: new Map() };
function tuneBad() {
  // 🏁 Begin's snipes are the only buyer, so pausing them for 3 hours stopped
  // simulated practice altogether. 📉 Size down still halves the size.
  if (isSim() && state.begin) return new Map();
  if (Date.now() - tuneCache.at < 60_000) return tuneCache.bad;
  const a = analyzeHours(lastHoursRows(), { hours: 3 });
  const bad = new Map();
  for (const x of a.byEntry)
    if (
      x.key !== "not recorded" &&
      x.key !== "✋ Manual" &&
      x.trades >= 4 &&
      x.winRate < 0.4 &&
      x.pnlUsd < 0
    )
      bad.set(x.key, x);
  tuneCache = { at: Date.now(), bad };
  return bad;
}
window.pweTune = () => Object.fromEntries(tuneBad());
let recentCache = { at: 0, a: { trades: 0, wins: 0, winRate: null } };
function recent3h() {
  if (Date.now() - recentCache.at > 60_000)
    recentCache = {
      at: Date.now(),
      a: analyzeHours(lastHoursRows(), { hours: 3 }),
    };
  return recentCache.a;
}

// 🖨 Printable report of the last 3 days across every practice book.
function openReport(days = 3) {
  const rows = paper.closedFrom(
    [
      "pwe.paper",
      "pwe.paper.solana",
      "pwe.paper.sim.solana",
      "pwe.paper.sim.base",
    ].map(bookKeyFor),
  );
  const html = reportHtml(buildReport(rows, { days }));
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const w = window.open(url, "_blank");
  if (!w) {
    // Pop-ups blocked: save the report as a file instead.
    const a = document.createElement("a");
    a.href = url;
    a.download = `pwe-practice-report-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    toast("🖨 Report saved as a file (pop-ups are blocked).");
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function renderJournal(prices, totalPnl) {
  lastJournal = { prices, totalPnl };
  renderShorts();
  if (!state.paper) return;
  // The same total as the chart's P&L box: both chains' closed trades plus
  // every open position's last known P&L, so it never jumps between books.
  const bt = bookTotalPnl();
  totalPnl = bt.total;
  const st = { realized: realizedSubtotal() };
  // Win rate, Closed and Stats cover both chains' practice books.
  const allClosed = paper.closedFrom(journalBooks());
  const stAll = paper.journalStats(allClosed);
  const open = paper.holdings().filter((h) => h.amount > 0n);
  const unreal = totalPnl - st.realized;
  const pill = $("pnl-pill-v");
  pill.textContent = signedUsd(totalPnl);
  pill.className = totalPnl > 0 ? "up" : totalPnl < 0 ? "down" : "";
  $("pnl-pill").title =
    `Practice P&L: total ${signedUsd(totalPnl)}, realized ${signedUsd(st.realized)}, open ${signedUsd(unreal)}. Click to open the practice journal.`;
  $("journal-sum").innerHTML = [
    ["Total P&amp;L", signedUsd(totalPnl), "total", totalPnl],
    ["Realized", signedUsd(st.realized), "", st.realized],
    ["Open P&amp;L", signedUsd(unreal), "", unreal],
    [
      "Win rate",
      stAll.winRate === null
        ? "–"
        : `${stAll.winRate.toFixed(0)}% (${stAll.wins}/${stAll.count} trades · Solana + Base)`,
      "",
      null,
    ],
  ]
    .map(
      ([k, v, cls, n]) =>
        `<div class="${cls}"><small>${k}</small><b class="${n === null ? "" : pctClass(n)}">${v}</b></div>`,
    )
    .join("");
  paintWinner();
  for (const b of document.querySelectorAll("#journal [data-jtab]"))
    b.classList.toggle("active", b.dataset.jtab === journalTab);
  if (journalTab === "open") {
    $("journal-head").innerHTML =
      "<tr><th>Coin · entry time</th><th>Entry</th><th>Now</th><th>P&amp;L</th></tr>";
    $("journal-rows").innerHTML = open.length
      ? open
          .map((h) => {
            const units = Number(h.amount) / 10 ** (h.decimals ?? 18);
            const entry = units > 0 ? h.costUsd / units : null;
            const px = prices[h.address] ?? null;
            const value = px === null ? null : units * px;
            const pl = value === null ? null : value - h.costUsd;
            const pct =
              pl === null || !(h.costUsd > 0) ? null : (pl / h.costUsd) * 100;
            return `<tr><td>${esc(h.symbol)}${xEntry(h.tag?.x)}<small>${stamp(h.openedAt)}</small></td><td>${entry === null ? "–" : fmtPrice(entry)}</td><td>${px === null ? "–" : fmtPrice(px)}</td><td class="${pctClass(pl)}">${signedUsd(pl)}<small>${pct === null ? "" : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`}</small></td></tr>`;
          })
          .join("")
      : "";
    $("journal-rows").innerHTML += paper
      .shorts()
      .map((s) => {
        const px = shortPx.get(s.id) ?? null;
        const r = paper.shortPnl(s, px);
        return `<tr><td>${esc(s.symbol)} <small style="display:inline" class="down">SHORT</small><small>${stamp(s.openedAt)}</small></td><td>${fmtPrice(s.entryPx)}</td><td>${px === null ? "–" : fmtPrice(px)}</td><td class="${pctClass(r.pnlUsd)}">${signedUsd(r.pnlUsd)}<small>${r.pnlPct === null ? "" : `${r.pnlPct >= 0 ? "+" : ""}${r.pnlPct.toFixed(1)}%`}</small></td></tr>`;
      })
      .join("");
    if (!$("journal-rows").innerHTML)
      $("journal-rows").innerHTML =
        `<tr><td colspan="4" class="muted">No open practice trades.</td></tr>`;
  } else if (journalTab === "stats") {
    const rows = paper.presetStats(allClosed.map(win.named));
    const best = winnerNow();
    $("journal-head").innerHTML =
      "<tr><th>Strategy · trades</th><th>Win rate</th><th>Avg R</th><th>Avg P&amp;L</th></tr>";
    $("journal-rows").innerHTML = rows.length
      ? rows
          .map(
            (r) =>
              `<tr><td>${esc(r.label)}${r.preset === best?.key ? ` ${winFlag()}` : ""}<small>${r.count}/${paper.PROOF_TRADES} trades toward proof</small><span class="proof-bar"><i style="width:${(r.progress * 100).toFixed(0)}%"></i></span></td><td>${r.winRate.toFixed(0)}%<small>${r.wins}/${r.count}</small></td><td class="${pctClass(r.avgR)}">${r.avgR === null ? "–" : `${r.avgR >= 0 ? "+" : ""}${r.avgR.toFixed(2)}R`}<small>${r.rCount < r.count ? `${r.rCount} with a stop` : ""}</small></td><td class="${pctClass(r.avgPnl)}">${signedUsd(r.avgPnl)}</td></tr>`,
          )
          .join("") +
        `<tr><td colspan="4" class="muted small">A trade = one position, all its partial sells together. R = P&amp;L ÷ money at risk at the planned stop. A strategy shows an edge only after ${paper.PROOF_TRADES}+ trades with average R above +0.1. Practice fills skip slippage and failed transactions.</td></tr>`
      : `<tr><td colspan="4" class="muted">No finished practice trades yet.</td></tr>`;
  } else {
    const list = allClosed.slice(0, 50);
    // Running subtotal: every closed trade's P&L added, oldest first.
    const runAt = new Map();
    let run = 0;
    for (const t of [...allClosed].reverse()) {
      if (Number.isFinite(t.pnlUsd)) run += t.pnlUsd;
      runAt.set(t, run);
    }
    $("journal-head").innerHTML =
      "<tr><th>Coin · entry → closed</th><th>Entry</th><th>Exit</th><th>P&amp;L · subtotal</th></tr>";
    $("journal-rows").innerHTML = list.length
      ? list
          .map(
            (t) =>
              `<tr><td>${esc(t.symbol)}${t.side === "short" ? ' <small style="display:inline" class="down">SHORT</small>' : ""}${t.partial ? ' <small style="display:inline">part</small>' : ""}${xEntry(t.x)}<small>${stamp(t.openedAt)} → ${stamp(t.closedAt)}</small></td><td>${t.entryPx === null ? "–" : fmtPrice(t.entryPx)}</td><td>${t.exitPx === null ? "–" : fmtPrice(t.exitPx)}</td><td class="${pctClass(t.pnlUsd)}">${signedUsd(t.pnlUsd)}<small>${t.pnlPct === null ? "" : `${t.pnlPct >= 0 ? "+" : ""}${t.pnlPct.toFixed(1)}%`} · Σ <b class="${pctClass(runAt.get(t))}">${signedUsd(runAt.get(t))}</b></small></td></tr>`,
          )
          .join("")
      : `<tr><td colspan="4" class="muted">No closed practice trades yet.</td></tr>`;
  }
}

function bindVoicePick() {
  const level = $("announce");
  level.value = announceAll() ? "all" : "min";
  level.addEventListener("change", () => setAnnounceAll(level.value === "all"));
  const sel = $("voice-pick");
  if (!sel || !voiceAvailable()) {
    sel?.closest("label")?.setAttribute("hidden", "");
    return;
  }
  const fill = () => {
    const list = voiceList();
    if (!list.length) return;
    const cur = pickVoice(list)?.name;
    sel.innerHTML = list
      .map((v) => {
        const tag =
          voiceScore(v) >= 100
            ? " ★ natural"
            : voiceScore(v) >= 60
              ? " · good"
              : "";
        return `<option value="${esc(v.name)}"${v.name === cur ? " selected" : ""}>${esc(v.name)} (${esc(v.lang)})${tag}</option>`;
      })
      .join("");
  };
  fill();
  speechSynthesis.addEventListener?.("voiceschanged", fill);
  sel.addEventListener("change", () => {
    setVoiceName(sel.value);
    sampleVoice();
  });
  $("voice-test").addEventListener("click", () => {
    if (!voiceOn()) setVoice(true);
    sampleVoice();
    soundOffHint();
  });
}

function bindVoice() {
  const b = $("voice");
  const show = () => {
    b.setAttribute("aria-pressed", String(voiceOn()));
    b.classList.toggle("off", !voiceOn());
  };
  if (!voiceAvailable()) {
    b.hidden = true;
    return;
  }
  show();
  b.addEventListener("click", () => {
    setVoice(!voiceOn());
    show();
    if (voiceOn()) {
      say("Call-outs on");
      soundOffHint();
    }
  });
}

function bindJournal() {
  $("pnl-pill").addEventListener("click", () => {
    const j = $("journal");
    j.scrollIntoView({ behavior: "smooth", block: "start" });
    j.classList.add("flash");
    setTimeout(() => j.classList.remove("flash"), 1500);
  });
  for (const b of document.querySelectorAll("#journal [data-jtab]"))
    b.addEventListener("click", () => {
      journalTab = b.dataset.jtab;
      if (lastJournal) renderJournal(lastJournal.prices, lastJournal.totalPnl);
    });
  // Two clicks to reset, so a stray click doesn't wipe the journal.
  let armed = null;
  $("journal-report")?.addEventListener("click", () => openReport(3));
  $("journal-hours")?.addEventListener("click", () => openHours(3));
  $("journal-checks")?.addEventListener("click", openChecks);
  $("journal-winner").addEventListener("click", (e) => {
    const b = e.target.closest("[data-winuse]");
    if (!b) return;
    winUse(b.dataset.winuse);
    paintWinner();
  });
  setInterval(paintWinner, 5000);
  const btn = $("journal-reset");
  btn.addEventListener("click", () => {
    if (!armed) {
      btn.textContent = "Click again to reset";
      btn.classList.add("confirm");
      armed = setTimeout(() => {
        armed = null;
        btn.textContent = "Reset";
        btn.classList.remove("confirm");
      }, 4000);
      return;
    }
    clearTimeout(armed);
    armed = null;
    btn.textContent = "Reset";
    btn.classList.remove("confirm");
    resetPaperRecord();
  });
}

// 📒 Reset (Eugenius, 2026-12-20: "reset the paper trading the win rate"):
// a fresh start for every practice book the journal and the 🏆 record read
// (both chains), the win-rate line and the "Paper trading" clock. The old
// closed trades are kept once in this browser as a backup first.
function resetPaperRecord() {
  const books = journalBooks();
  const old = paper.closedFrom(books);
  winTally({ now: true }); // the last trades still count for the ⚑ flag
  if (old.length)
    store.set("pwe.journal.backup", {
      at: new Date().toISOString(),
      trades: old,
    });
  for (const k of books) paper.resetKey(k);
  store.set(`pwe.bookSince.${state.book || "original"}`, Date.now());
  recordCache = { at: 0, text: "" };
  $("paper-reset").click();
  paintPaperTime();
  toast(
    `📒 Practice record reset: 0 trades, win rate starts fresh${old.length ? ` (${old.length} old trades kept as a backup in this browser)` : ""}`,
    "ok",
  );
}
window.pweJournalBackup = () => store.get("pwe.journal.backup", null);

async function loadPaperPortfolio() {
  const weth = CHAIN.nativePriceToken;
  const held = paper.holdings();
  const prices = isSim()
    ? {
        ...(await sim.tokenPrices(held.map((h) => h.address))),
        [weth]: sim.NATIVE[simChain()].usd,
      }
    : await heldPrices([weth, ...held.map((h) => h.address)]);
  if (!state.paper) return;
  const ethAmt = formatUnits(paper.ethBalance(), 18, 6);
  const ethPrice = prices[weth] ?? null;
  let total = ethPrice === null ? 0 : parseFloat(ethAmt) * ethPrice;
  let pnl = 0;
  const rows = [
    `<li><b>${esc(nativeLabel())} <small class="muted">practice</small></b><span>${fmtAmount(ethAmt)}</span><span>${fmtUsd(ethPrice === null ? null : parseFloat(ethAmt) * ethPrice)}</span></li>`,
  ];
  // Re-read: a trade may have filled while prices were loading.
  for (const h of paper.holdings()) {
    const amt = formatUnits(h.amount, h.decimals, 6);
    const price = prices[h.address] ?? null;
    const value = price === null ? null : parseFloat(amt) * price;
    const unreal = value === null ? null : value - h.costUsd;
    pnl += (unreal ?? 0) + (h.realizedUsd || 0);
    if (value) total += value;
    if (h.amount === 0n) continue;
    rows.push(
      `<li data-token="${esc(h.address)}" tabindex="0"><b>${esc(h.symbol)}${h.openedAt ? ` <small class="muted" title="Entry time">in ${clock(h.openedAt)}</small>` : ""}</b><span>${fmtAmount(amt)}</span><span>${fmtUsd(value)} <small class="${pctClass(unreal)}">${
        unreal === null ? "" : signedUsd(unreal)
      }</small></span></li>`,
    );
  }
  const recent = paper.history().slice(0, 6);
  if (recent.length) {
    rows.push(`<li class="muted small hist-head">Recent practice trades</li>`);
    for (const t of recent)
      rows.push(
        `<li class="small hist"><span class="${t.side === "buy" ? "up" : "down"}">${t.side === "buy" ? "Buy" : "Sell"} ${esc(t.symbol)}</span><span>${fmtUsd(
          t.side === "buy" ? t.usdIn : t.usdOut,
        )}</span><span class="muted" title="${esc(fmtAge(t.time))} ago">${clock(t.time)}</span></li>`,
      );
  }
  $("holdings").innerHTML = rows.join("");
  rememberOpenPnl(prices);
  renderJournal(prices, pnl);
  $("portfolio-total").innerHTML =
    `${fmtUsd(total)} <small class="${pctClass(pnl)}">P&amp;L ${signedUsd(pnl)}</small>`;
}

// ---------- wallet & portfolio ----------
function openWalletPicker() {
  if (isSol()) return openSolWalletPicker();
  const list = listWallets();
  const practice = `<li><button class="btn wide btn-gold" data-practice="1">Practice wallet (${paper.START_ETH} ${CHAIN.nativeSymbol} on ${CHAIN.name}, paper funds)</button></li>`;
  $("wallet-list").innerHTML =
    practice +
    (list.length
      ? list
          .map(
            (w, i) =>
              `<li><button class="btn wide" data-wallet="${i}">${
                safeImageUrl(w.info.icon) ||
                /^data:image\//.test(w.info.icon || "")
                  ? `<img src="${esc(w.info.icon)}" alt="" />`
                  : ""
              }${esc(w.info.name)}</button></li>`,
          )
          .join("")
      : `<li class="muted small">No browser wallet found. You can still practice.</li>`);
  $("wallet-picker").hidden = false;
  $("wallet-list").onclick = async (e) => {
    if (e.target.closest("[data-practice]")) {
      $("wallet-picker").hidden = true;
      setPractice(true);
      toast(
        `Practice mode on: paper funds, live prices, nothing is sent to ${CHAIN.name}`,
        "ok",
      );
      return;
    }
    const btn = e.target.closest("[data-wallet]");
    if (!btn) return;
    $("wallet-picker").hidden = true;
    if (state.paper) setPractice(false);
    try {
      await connect(list[Number(btn.dataset.wallet)]);
      if (!wallet.onRightChain)
        await switchToChain().catch(() =>
          toast(`Switch your wallet to ${CHAIN.name}`, "error"),
        );
    } catch (err) {
      toast(
        err?.code === 4001
          ? "Connection request rejected."
          : err.message || "Could not connect",
        "error",
      );
    }
  };
}

function openSolWalletPicker() {
  const list = listSolWallets();
  $("wallet-list").innerHTML =
    `<li><button class="btn wide btn-gold" data-practice="1">Practice wallet (20 SOL paper funds)</button></li>` +
    (list.length
      ? list
          .map(
            (w, i) =>
              `<li><button class="btn wide" data-wallet="${i}">${
                /^data:image\//.test(w.icon || "")
                  ? `<img src="${esc(w.icon)}" alt="" />`
                  : ""
              }${esc(w.name)}</button></li>`,
          )
          .join("")
      : `<li class="muted small">No Solana wallet found. Install Phantom, Solflare or Backpack and reload. You can still practice.</li>`);
  $("wallet-picker").hidden = false;
  $("wallet-list").onclick = async (e) => {
    if (e.target.closest("[data-practice]")) {
      $("wallet-picker").hidden = true;
      setPractice(true);
      toast(
        "Practice mode on: paper SOL, live prices, nothing is sent to Solana",
        "ok",
      );
      return;
    }
    const btn = e.target.closest("[data-wallet]");
    if (!btn) return;
    $("wallet-picker").hidden = true;
    if (state.paper) setPractice(false);
    try {
      await connectSol(list[Number(btn.dataset.wallet)]);
    } catch (err) {
      toast(err.message || "Could not connect", "error");
    }
  };
}

function renderWalletButton() {
  const btn = $("connect");
  if (state.paper) btn.textContent = "Practice wallet · Exit";
  else if (isSol())
    btn.textContent = solWallet.connected
      ? `${shortAddr(solWallet.address)} · Disconnect`
      : "Connect wallet";
  else if (!wallet.connected) btn.textContent = "Connect wallet";
  else if (!wallet.onRightChain)
    btn.textContent = `Wrong network · switch to ${CHAIN.name}`;
  else btn.textContent = `${shortAddr(wallet.account)} · Disconnect`;
}

async function loadPortfolio() {
  if (state.paper) return loadPaperPortfolio();
  if (isSol()) return loadSolPortfolio();
  if (!wallet.connected || !wallet.onRightChain) {
    $("holdings").innerHTML = `<li class="muted small">${
      wallet.connected
        ? `Switch your wallet to ${CHAIN.name}.`
        : "Connect a wallet to see your holdings."
    }</li>`;
    $("portfolio-total").textContent = "";
    return;
  }
  const owner = wallet.account;
  const tracked = [
    ...new Set(
      [
        ...PWE_COINS.filter((c) => isAddress(c.address)).map((c) =>
          c.address.toLowerCase(),
        ),
        ...state.watch.map((w) => w.token),
        ...state.held,
      ].filter(isAddress),
    ),
  ];
  try {
    const weth = "0x4200000000000000000000000000000000000006";
    const [eth, prices, ...bals] = await Promise.all([
      nativeBalance(owner),
      api.tokenPrices([weth, ...tracked]).catch(() => ({})),
      ...tracked.map(async (t) => {
        const [bal, dec] = await Promise.all([
          tokenBalance(t, owner),
          tokenDecimals(t),
        ]);
        return { token: t, bal, dec };
      }),
    ]);
    ethBal = eth;
    renderBalanceLine();
    const symbols = new Map([
      ...PWE_COINS.filter((c) => isAddress(c.address)).map((c) => [
        c.address.toLowerCase(),
        c.symbol,
      ]),
      ...state.watch.map((w) => [w.token, w.symbol]),
      ...state.feedPools
        .filter((x) => x.token)
        .map((x) => [x.token.address, x.token.symbol]),
      ...(state.selected
        ? [[state.selected.token.address, state.selected.token.symbol]]
        : []),
    ]);
    const rows = [
      {
        sym: `${CHAIN.nativeSymbol} on ${CHAIN.name}`,
        amount: formatUnits(eth, 18, 6),
        price: prices[weth] ?? null,
        token: null,
      },
    ];
    for (const b of bals) {
      if (b.bal === 0n) continue;
      rows.push({
        sym: symbols.get(b.token) || shortAddr(b.token),
        amount: formatUnits(b.bal, b.dec, 6),
        price: prices[b.token] ?? null,
        token: b.token,
      });
    }
    let total = 0;
    $("holdings").innerHTML = rows
      .map((r) => {
        const usd = r.price === null ? null : parseFloat(r.amount) * r.price;
        if (usd) total += usd;
        return `<li ${r.token ? `data-token="${esc(r.token)}" tabindex="0"` : ""}><b>${esc(r.sym)}</b><span>${fmtAmount(r.amount)}</span><span>${fmtUsd(usd)}</span></li>`;
      })
      .join("");
    $("portfolio-total").textContent = fmtUsd(total);
  } catch (err) {
    $("holdings").innerHTML = `<li class="down small">${esc(err.message)}</li>`;
  }
}

// Real Solana wallet: SOL and every token it holds, valued at live prices.
async function loadSolPortfolio() {
  if (!solWallet.connected) {
    $("holdings").innerHTML =
      `<li class="muted small">Connect a Solana wallet (Phantom, Solflare, Backpack) to see your holdings.</li>`;
    $("portfolio-total").textContent = "";
    return;
  }
  try {
    const h = await holdingsSol(solWallet.address);
    ethBal = h.sol;
    renderBalanceLine();
    const mints = Object.keys(h.tokens).filter((m) => h.tokens[m].amount > 0n);
    const prices = await api
      .tokenPrices([SOLANA.nativeMint, ...mints.slice(0, 29)])
      .catch(() => ({}));
    const symbols = new Map(
      [...state.feedPools, ...(state.selected ? [state.selected] : [])]
        .filter((x) => x.token)
        .map((x) => [x.token.address, x.token.symbol]),
    );
    const rows = [
      {
        sym: "SOL",
        amount: formatUnits(h.sol, 9, 6),
        price: prices[SOLANA.nativeMint] ?? null,
        token: null,
      },
      ...mints.map((m) => ({
        sym: symbols.get(m) || shortAddr(m),
        amount: formatUnits(h.tokens[m].amount, h.tokens[m].decimals, 6),
        price: prices[m] ?? null,
        token: m,
      })),
    ];
    let total = 0;
    $("holdings").innerHTML = rows
      .map((r) => {
        const usd = r.price === null ? null : parseFloat(r.amount) * r.price;
        if (usd) total += usd;
        return `<li ${r.token ? `data-token="${esc(r.token)}" tabindex="0"` : ""}><b>${esc(r.sym)}</b><span>${fmtAmount(r.amount)}</span><span>${fmtUsd(usd)}</span></li>`;
      })
      .join("");
    $("portfolio-total").textContent = fmtUsd(total);
  } catch (err) {
    $("holdings").innerHTML = `<li class="down small">${esc(err.message)}</li>`;
  }
}

function onWalletChange() {
  renderWalletButton();
  updateTradeButton();
  loadPortfolio();
  refreshTokenBalance();
}

// The Data menu: a live source, "sim" (every simulated launch) or "pwe" (the
// simulated PWE coins and nothing else). "pwe" is the simulator with sim.js's
// PWE-only session, so everything that asks isSim() holds for it too.
const sourcePick = () =>
  isSim() ? (sim.isPweOnly() ? "pwe" : "sim") : state.source;
function setSource(v) {
  const only = v === "pwe";
  if (sim.isQuick()) {
    sim.setQuick(false); // picked in the menu: the normal pace again
    state.selected = null;
    $("token-head").innerHTML = "";
  }
  if ((only || v === "sim") && sim.isPweOnly() !== only) {
    sim.setPweOnly(only);
    state.selected = null;
    $("token-head").innerHTML = "";
  }
  state.source = only ? "sim" : v;
  store.set("pwe.source", state.source);
  $("source").value = sourcePick();
}
// Everything that shows prices follows the new Data source.
function sourceChanged() {
  $("source").value = sourcePick();
  applySourceMode();
  if (state.feed === "search") state.feed = "new";
  document
    .querySelectorAll(".tab")
    .forEach((t) =>
      t.classList.toggle("active", t.dataset.feed === state.feed),
    );
  state.feedPools = [];
  renderFeed();
  loadFeed();
  if (state.selected) {
    refreshPool();
    crossCheck();
  }
}
// A new simulator session: the coin on screen belongs to the old one.
function newSimSession(start = sim.restart) {
  start();
  state.selected = null;
  $("token-head").innerHTML = "";
  applySourceMode();
  loadFeed();
}

// ⌛ A session launches coins for 2 hours and nothing started the next one, so
// 🏁 Begin (coins under 2 minutes old) had nothing left to buy while Auto
// still read "Active" (Eugenius, 2026-12-28: "nothing is firing"). With Auto
// on the next session starts by itself: for Begin when the last launch is too
// old to buy, for the other strategies when every coin has ended. It waits for
// open practice trades, in every book, so it never cuts one short.
// 🚀 PWE coins only has its own restart (simWalletsTick).
const simRenewDue = () =>
  isSim() &&
  !sim.isPweOnly() &&
  autoLive() &&
  (state.begin ? !sim.launchesLeft(scoutMaxMin() * 60) : !sim.coinsLeft());
const simHeld = () =>
  paper.holdingsFrom(
    allBookKeys().filter(
      (k) => k.startsWith("pwe.paper.sim.") && !simWallets.isWalletKey(k),
    ),
  ).length > 0;
function renewSim() {
  if (!simRenewDue() || simHeld() || aside.busy || state.busy) return;
  newSimSession(sim.renew);
  notify(
    "🎮 The simulator ran out of new launches, so the next 2-hour session started by itself",
    "review",
  );
}

// 🧪 The ten simulation wallets (js/simwallets.js): each trades 🏁 Begin on the
// simulated PWE coins by itself, whichever book is open. New buys need Auto on
// and not ❄ frozen; open trades are always watched. One tab does the work.
const simw = simWallets.createWallets({
  sim,
  paper,
  state: { ...simWallets.blankState(), ...store.get("pwe.simWallets", null) },
  withBook(key, start, fn) {
    paper.useBook(key, start);
    try {
      return fn();
    } finally {
      syncBook();
    }
  },
});
const simwOn = () => isSim() && sim.isPweOnly();
let simwOwner = !navigator.locks;
let simwSaved = 0;
function initSimWallets() {
  navigator.locks?.request("pwe-sim-wallets", () => {
    // The tab before this one may have traded since this page opened.
    Object.assign(simw.state, store.get("pwe.simWallets", null));
    simwOwner = true;
    return new Promise(() => {}); // held until this tab closes
  });
  const box = $("simw");
  box.open = store.get("pwe.simw.open", true);
  box.addEventListener("toggle", () => {
    store.set("pwe.simw.open", box.open);
    paintSimWallets();
  });
  $("simw-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-simw]");
    if (b) setBook(b.dataset.simw);
  });
  every(1000, simWalletsTick);
}
async function simWalletsTick() {
  if (!simwOn()) return;
  if (simwOwner) {
    await simw.tick({ buy: autoLive() });
    // Every coin tried and nothing open anywhere: the next nine launches.
    if (
      autoLive() &&
      simw.done() &&
      !paper.holdingsFrom(journalBooks()).length
    ) {
      simw.state.tried = {};
      newSimSession();
    }
    if (Date.now() - simwSaved > 5000 || simw.state.dirty) {
      simwSaved = Date.now();
      delete simw.state.dirty;
      store.set("pwe.simWallets", simw.state);
    }
  }
  paintSimWallets();
}
function paintSimWallets() {
  const box = $("simw");
  box.hidden = !simwOn();
  if (box.hidden) return;
  const rows = simw.rows();
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const cls = (v) => (v > 0 ? "up" : v < 0 ? "down" : "");
  const pnl = sum("pnl");
  $("simw-sum").innerHTML =
    `${rows.filter((r) => r.symbol).length} of ${rows.length} in a trade · ${sum("trades")} closed, ${sum("wins")} won · <b class="${cls(pnl)}">${signedUsd(pnl)}</b>${autoLive() ? "" : " · <b>Auto is off: no new buys</b>"}`;
  if (!box.open) return;
  $("simw-list").innerHTML = rows
    .map(
      (r) =>
        `<button type="button" data-simw="${r.id}" class="${state.book === r.id ? "active" : ""}" title="Open this wallet's journal. It keeps trading by itself"><span><b>Wallet ${r.n}</b> $${r.usd} a trade</span><b class="${cls(r.pnl)}">${signedUsd(r.pnl)}</b><small>${r.trades ? `${r.wins} of ${r.trades} won` : "no closed trades"}</small><small>${r.symbol ? `in ${esc(r.symbol)} <i class="${cls(r.openPnl)}">${signedUsd(r.openPnl)}</i>` : "waiting for a launch"}</small></button>`,
    )
    .join("");
}

// Simulator mode: banner, practice wallet forced on, separate paper books.
function applySourceMode() {
  const on = isSim();
  document.body.classList.toggle("sim", on);
  $("chain-pill").textContent = "Solana + Base (sim)";
  $("chain-pill").hidden = !on;
  $("chain").hidden = on;
  $("sim-banner").hidden = !on;
  paintSimWallets();
  if (on) {
    const s = sim.info();
    const end = new Date(s.end * 1000);
    $("sim-when").textContent =
      `${s.only ? "Only the nine PWE coins launch, 6 minutes apart. This session runs" : s.quick ? "🔥 Quick practice: a new launch every 20 to 40 seconds" : "New launches arrive every 2 to 4 minutes"} until ${end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.${s.realistic ? " Realistic mode: most launches fail, and every fill pays fees." : ""}`;
    $("sim-realistic").checked = !!s.realistic;
    $("sim-pwe").checked = !!s.pwe;
    $("sim-pwe").parentElement.hidden = !!s.only;
    $("sim-dev-adds").checked = s.devAdds;
    $("sim-dev-adds").parentElement.hidden = !s.pwe;
    $("sim-pwe-pace").value = s.pace || "daily";
    $("sim-pwe-pace").hidden = !s.pwe || s.only;
    if (state.selected && !state.selected.sim) {
      state.selected = null;
      $("token-head").innerHTML = "";
    }
  } else if (state.selected?.sim) state.selected = null;
  syncBook();
  if (on && !state.paper) setPractice(true);
  else {
    renderTradeToken();
    renderBalanceLine();
    loadPortfolio();
  }
}

// Base / Solana switch. Reloads the page so every panel starts clean on the new chain.
function bindChain() {
  const box = $("chain");
  box
    .querySelectorAll("button")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.chain === CHAIN.key),
    );
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-chain]");
    if (!b || b.dataset.chain === CHAIN.key) return;
    store.set("pwe.chain", b.dataset.chain);
    if (isSim()) store.set("pwe.source", "gecko");
    location.href = `${location.pathname}#chain=${b.dataset.chain}`;
    location.reload();
  });
  $("jup-box").hidden = CHAIN.key !== "solana";
  $("jup-key").value = getJupKey();
  $("jup-key").addEventListener("change", () => {
    setJupKey($("jup-key").value);
    toast(
      $("jup-key").value
        ? "Jupiter key saved in this browser"
        : "Jupiter key removed",
      "ok",
    );
  });
}

// ---------- wiring ----------
function bind() {
  document.querySelectorAll(".tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      document
        .querySelectorAll(".tab")
        .forEach((t) => t.classList.toggle("active", t === tab));
      // 📁 Strategies is a folder, not a coin list: Auto keeps scanning the
      // last coin tab underneath.
      showStratFolder(!!tab.dataset.folder);
      if (tab.dataset.folder) return;
      state.feed = tab.dataset.feed;
      if (state.feed !== "fomo") stopFomo();
      state.feedPools = [];
      renderFeed();
      loadFeed();
    }),
  );
  bindFomo();
  bindAxiom();
  $("f-minliq").addEventListener("input", renderFeed);
  if (!(state.source in SOURCES)) state.source = "gecko";
  $("source").value = sourcePick();
  $("source").addEventListener("change", () => {
    const v = $("source").value;
    // 📋 Made-up coins picked: the offer setting ends there.
    if (offerSaved() && (v === "sim" || v === "pwe"))
      return offerOff({ source: v }).catch((err) =>
        toast(err.message, "error"),
      );
    setSource(v);
    sourceChanged();
  });
  $("f-hide-flat").addEventListener("change", renderFeed);
  $("sim-realistic").addEventListener("change", (e) => {
    sim.setRealistic(e.target.checked);
    state.selected = null;
    $("token-head").innerHTML = "";
    applySourceMode();
    loadFeed();
    toast(
      e.target.checked
        ? "🎯 Realistic simulator: new session with rugs, bundles, fees, delays and failed transactions"
        : "🎮 Classic simulator: new session",
      "soft",
    );
  });
  $("sim-pwe").addEventListener("change", (e) => {
    sim.setPweLaunch(e.target.checked);
    state.selected = null;
    $("token-head").innerHTML = "";
    applySourceMode();
    loadFeed();
    toast(
      e.target.checked
        ? "🚀 PWE launch practice: ⭐ PWE3D launches first as the main attraction (2 SOL pool, random fate); on the daily pace one more coin unlocks each day. Simulation only"
        : "🎮 PWE launch practice off: new simulator session",
      "soft",
    );
  });
  $("sim-dev-adds").addEventListener("change", (e) => {
    sim.setDevAdds(e.target.checked);
    state.selected = null;
    $("token-head").innerHTML = "";
    applySourceMode();
    loadFeed();
    toast(
      e.target.checked
        ? "👨‍💻 New session: each simulated PWE coin's developer buys 25% of its pool at 30 seconds and at 1 minute. Simulation only"
        : "👨‍💻 New session: no timed developer buys",
      "soft",
    );
  });
  $("sim-pwe-pace").addEventListener("change", (e) => {
    sim.setPwePace(e.target.value);
    state.selected = null;
    $("token-head").innerHTML = "";
    applySourceMode();
    loadFeed();
    toast(
      e.target.value === "daily"
        ? "⭐ Daily pace: PWE3D opens every session, and one more PWE coin unlocks each day. Simulation only"
        : "⏩ Fast pace: all nine PWE coins launch this session, 6 minutes apart. Simulation only",
      "soft",
    );
  });
  $("sim-restart").addEventListener("click", () => {
    newSimSession();
    toast("🎮 New 2-hour simulator session started", "soft");
  });

  $("early-on").checked = state.early;
  $("early-on").addEventListener("change", (e) => setEarly(e.target.checked));
  const pick = (e) => {
    if (e.target.closest("[data-early-off]")) return setEarly(false);
    const drop = e.target.closest("[data-axdrop]")?.dataset.axdrop;
    if (drop) {
      state.axiomCoins = state.axiomCoins.filter((c) => c.pool !== drop);
      saveAxiom();
      feedCache.delete("axiom");
      return loadFeed();
    }
    const star = e.target.closest("[data-star]");
    if (star) {
      e.stopPropagation();
      return toggleWatch(star.dataset.star);
    }
    const row = e.target.closest("[data-pool]");
    if (row) {
      const p = state.feedPools.find((x) => x.pool === row.dataset.pool);
      if (p) {
        scanPause("you opened a coin");
        selectPool(p);
      }
    }
  };
  $("feed-list").addEventListener("click", pick);
  $("feed-list").addEventListener(
    "keydown",
    (e) => e.key === "Enter" && pick(e),
  );
  $("token-head").addEventListener("click", async (e) => {
    const star = e.target.closest("[data-star]");
    if (star) return toggleWatch(star.dataset.star);
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      await navigator.clipboard?.writeText(copy.dataset.copy).catch(() => {});
      toast("Address copied", "ok");
    }
  });
  $("holdings").addEventListener("click", (e) => {
    const li = e.target.closest("[data-token]");
    if (li) {
      $("search").value = li.dataset.token;
      runSearch(li.dataset.token);
    }
  });

  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    runSearch($("search").value);
  });

  $("tf")
    .querySelectorAll("button")
    .forEach((x) => x.classList.toggle("active", x.dataset.tf === state.tf));
  $("tf").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tf]");
    if (!b) return;
    pickTf(b.dataset.tf);
  });

  bindMev();
  $("slippage").value = (state.slippageBps / 100).toString();
  $("slippage").addEventListener("change", () => {
    const pct = parseFloat($("slippage").value);
    const bps = Math.round(
      Math.min(
        Math.max(Number.isFinite(pct) ? pct : 1, 0.1),
        TRADING.maxSlippageBps / 100,
      ) * 100,
    );
    state.slippageBps = bps;
    $("slippage").value = (bps / 100).toString();
    store.set("pwe.slippageBps", bps);
    if (state.quote) getQuote();
  });

  $("side-buy").addEventListener("click", () => setSide("buy"));
  $("side-sell").addEventListener("click", () => setSide("sell"));
  $("amount").addEventListener("input", () => {
    state.sellRaw = null;
    scheduleQuote();
  });
  $("presets").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.preset) {
      $("amount").value = b.dataset.preset;
      state.sellRaw = null;
    } else if (b.dataset.pct) {
      if (state.tokenBal === null || state.tokenDec === null)
        return toast(
          state.paper
            ? "You hold none of this token in your practice wallet"
            : "Connect a wallet that holds this token first",
          "error",
        );
      state.sellRaw = percentOf(state.tokenBal, Number(b.dataset.pct));
      $("amount").value = formatUnits(
        state.sellRaw,
        state.tokenDec,
        state.tokenDec,
      );
    }
    scheduleQuote();
  });
  $("trade-btn").addEventListener("click", onTradeClick);

  // ♻ Reset all accounts: click twice (the first click asks).
  let resetAsk = 0;
  $("reset-all")?.addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (Date.now() - resetAsk > 4000) {
      resetAsk = Date.now();
      b.textContent = "Click again: reset ALL accounts";
      setTimeout(() => {
        if (Date.now() - resetAsk >= 3900)
          b.textContent = "♻ Reset all accounts";
      }, 4000);
      return;
    }
    wipeAllBooks();
    try {
      (window.top || window).location.reload();
    } catch {
      location.reload();
    }
  });
  $("paper-reset").addEventListener("click", () => {
    paper.reset();
    toast(
      `Practice wallet reset to ${paper.startAmount()} ${nativeSym()}`,
      "ok",
    );
    refreshTokenBalance();
    loadPortfolio();
  });
  $("connect").addEventListener("click", () => {
    if (isSim()) {
      toast(
        "The simulator uses practice wallets only. Pick GeckoTerminal or DEX Screener as the source to trade for real.",
        "info",
      );
    } else if (state.paper) {
      setPractice(false);
      toast("Practice mode off", "info");
    } else if (isSol()) {
      if (solWallet.connected) disconnectSol();
      else openWalletPicker();
    } else if (!wallet.connected) openWalletPicker();
    else if (!wallet.onRightChain)
      switchToChain().catch((err) => toast(err.message, "error"));
    else disconnect();
  });
  $("wallet-close").addEventListener(
    "click",
    () => ($("wallet-picker").hidden = true),
  );
  wallet.onChange(onWalletChange);
}

function every(ms, fn) {
  setInterval(() => {
    if (!document.hidden) fn();
  }, ms);
}

async function start() {
  // 🖥 The chart window shows the chart only: no Auto there, ever.
  if (CHART_WIN) state.sig.auto = false;
  // 📋 The offer setting trades real prices, also after a reload.
  const offerOn = !!store.get(OFFER_KEY, null) && state.scanMode === "offer";
  // 🖥 His PC copy opens on real coins, whatever the simulator left behind.
  if (PC_COPY) {
    if (sim.isQuick() && !quickUndo()) sim.setQuick(false);
    if (state.source === "sim" && !sim.isPweOnly()) {
      state.source = "gecko";
      store.set("pwe.source", "gecko");
    }
  }
  if (simLink(location, offerOn)) {
    state.source = "sim";
    store.set("pwe.source", "sim");
  } else if (offerOn && isSim()) {
    state.source = "gecko";
    store.set("pwe.source", "gecko");
  }
  discoverWallets();
  discoverSol();
  onSolChange(onWalletChange);
  bind();
  bindChain();
  bindSignals();
  bindLaunch();
  bindStops();
  bindPhantom();
  // The top bar can take two rows: panels that hang under it follow.
  const bar = document.querySelector(".topbar");
  new ResizeObserver(() =>
    document.documentElement.style.setProperty(
      "--bar-h",
      `${bar.offsetHeight}px`,
    ),
  ).observe(bar);
  bindStrategy();
  bindPractices();
  bindLaunchRace();
  bindSophonics();
  bindMtf();
  bindProfile();
  bindJournal();
  bindFx();
  bindWatermark();
  bindAgents();
  bindRug();
  bindErp();
  bindFullpage();
  bindShorts();
  bindMood();
  bindResearch();
  bindFeedSort();
  bindVoice();
  bindVoicePick();
  bindScan();
  bindFreeze();
  bindNotes();
  bindUpnext();
  bindDraw();
  bindQuickOrder();
  bindTfFloat();
  paintTfTag();
  bindShades();
  bindPlanPanel();
  bindPatterns();
  bindPak();
  bindTop();
  bindBooks();
  bindTalk();
  bindPulley();
  bindStratFloat();
  every(500, placeLivePrice);
  every(5000, headsUpTick);
  every(1000, renderPlanPanel);
  renderChartStatus();
  every(2000, renderChartStatus);
  every(2000, renderChartPnl);
  every(2000, renderChartStrat);
  initTrades();
  initCreator();
  initDevTrader();
  initWalletTab();
  initRadarTab();
  initLive();
  initStarter();
  bindCloseBy();
  beginOnce();
  emaWaveOnce();
  initSimWallets();
  devCopy.init({
    store,
    esc,
    notify,
    toast,
    signedUsd,
    isSim,
    autoOn: autoLive,
    openPnl: (book, token) => openPnlMemo.get(`${book}:${token}`),
    isPweCoin,
  });
  every(2000, devCopy.tick);
  forexDesk.init({ store, esc, toast });
  buyLoop.init({ store, esc, toast });
  splitView.init(splitCtx);
  every(2000, renderTrades);
  every(1000, tradeLampTick);
  every(12_000, birdCoachTick);
  every(2000, hotTick);
  every(1000, watchTick);
  every(2000, paintAutoWatch);
  document.addEventListener("contextmenu", (e) => {
    if (!e.target.closest?.("[data-autowatch]")) return;
    e.preventDefault();
    autoWatch = [];
    store.set("pwe.autoWatch.v1", autoWatch);
    paintAutoWatch();
    toast("⭐ Auto watch list cleared", "soft");
  });
  // Prices for open trades on coins not on screen (they showed "…").
  every(12_000, async () => {
    const want = paper
      .holdingsFrom(journalBooks())
      .map((h) => h.address)
      .filter((a) => a !== state.selected?.token?.address);
    if (!want.length) return;
    const px = isSim()
      ? await sim.tokenPrices(want).catch(() => ({}))
      : await heldPrices(want.slice(0, 30));
    for (const [a, v] of Object.entries(px || {}))
      if (v > 0) lastPxMemo.set(a, Number(v));
  });
  initPumpLive();
  every(5000, pumpTick);
  initHype();
  initHolders();
  every(3000, hypeTick);
  initX();
  initCrowd();
  initAiCam({
    read: () => {
      const p = state.selected;
      // chartFor: the candles on the chart may still be the last coin's.
      if (!p || chartFor !== `${p.pool}|${state.tf}`) return null;
      return {
        pool: p.pool,
        symbol: p.token.symbol,
        tf: state.tf,
        rows: chartRows,
      };
    },
    frozen,
  });
  every(2000, targetExitTick);
  setInterval(buyFlashTick, 450);
  $("chart-strat").addEventListener("click", () => {
    chartStratFolded = !chartStratFolded;
    store.set("pwe.chartStrat.folded", chartStratFolded);
    renderChartStrat();
  });
  // The box is redrawn every 2 s, which would swallow a slow click, so the
  // press itself picks the tab. detail 0 is the keyboard.
  $("chart-pnl").addEventListener("pointerdown", (e) => {
    if (e.button === 0 && e.target.closest("[data-checks]")) {
      pnlTabAt = Date.now();
      return openChecks();
    }
    const t = e.target.closest("[data-pnlarea]");
    if (t && e.button === 0) {
      pnlTabAt = Date.now();
      setPnlArea(t.dataset.pnlarea);
    }
  });
  $("chart-pnl").addEventListener("click", (e) => {
    if (e.detail && Date.now() - pnlTabAt < 1500) return (pnlTabAt = 0);
    const t = e.target.closest("[data-pnlarea]");
    if (t) return setPnlArea(t.dataset.pnlarea);
    if (e.target.closest("[data-checks]")) return openChecks();
    // A coin name in the P&L box opens that coin on the chart (Eugenius,
    // 2026-12-21: "give links to those ... to get that coin on the chart").
    const c = e.target.closest("[data-opencoin]");
    if (c) return openHeldCoin(c.dataset.opencoin);
    $("pnl-pill").click();
  });
  $("chart-pnl").addEventListener("keydown", (e) => {
    const c = e.target.closest("[data-opencoin]");
    if (c && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openHeldCoin(c.dataset.opencoin);
    }
  });
  $("chart-levels").addEventListener("change", (e) => {
    if (!e.target.closest("[data-lvlines]")) return;
    state.levelLines = e.target.checked;
    store.set("pwe.levels.lines", state.levelLines);
    renderLevels();
  });
  makeDraggable($("chart-strat"), "strat", renderChartStrat);
  makeDraggable($("chart-pnl"), "pnl", renderChartPnl);
  makeDraggable($("chart-cross"), "cross", renderCross);
  makeDraggable($("chart-badge"), "badge", placeChartStatus);
  makeDraggable($("pulley-box"), "pulley", placePulley);
  every(2000, () => renderCross());
  window.addEventListener("pwe:select", () =>
    setTimeout(renderChartStatus, 50),
  );
  initSplits();
  chart3d = new Chart3D($("chart3d"));
  chart3d.setLight(state.chartBg);
  $("chart3d")
    .querySelector("[data-light]")
    .addEventListener("click", () => cycleChartBg());
  $("chart3d")
    .querySelector("[data-c3='spin']")
    .addEventListener("click", () => chart3d.setAuto(!chart3d.auto));
  $("chart3d")
    .querySelector("[data-c3='back']")
    .addEventListener("click", () => {
      const back = store.get("pwe.view2d", "split");
      $("view").querySelector(`[data-view="${back}"]`)?.click();
    });
  every(2000, render3d);
  initTradeTags();
  every(1_000, paintFakes);
  initPlanScore();
  every(1500, autoFitTick);
  every(1000, stratAutoTick);
  every(20_000, forecastSettle);
  window.addEventListener("pwe:select", () => setTimeout(render3d, 300));
  quantum = new QuantumView($("quantum"));
  quantum.start();
  const buyBtns = document.querySelectorAll("[data-buyonly]");
  const paintBuyOnly = () => {
    for (const b of buyBtns)
      b.setAttribute("aria-pressed", String(state.buyOnly));
    quantum.setBuyOnly(state.buyOnly);
    render3d();
  };
  for (const b of buyBtns)
    b.addEventListener("click", () => {
      state.buyOnly = !state.buyOnly;
      store.set("pwe.buyOnly", state.buyOnly);
      paintBuyOnly();
    });
  paintBuyOnly();
  const setView = (v) => {
    const keep = [...$("chart-area").classList].filter((c) =>
      ["fullpage", "short", "has-draw"].includes(c),
    );
    $("chart-area").className = [
      "chart-area",
      `view-${v}`,
      ...(v === "3d" ? ["view-erp", "view-3d"] : []),
      ...keep,
    ].join(" ");
    syncRail();
    chart3d?.show(v === "3d");
    if (v !== "3d") store.set("pwe.view2d", v);
    if (v === "3d") render3d();
    $("view")
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    store.set("pwe.view", v);
    requestAnimationFrame(renderErp);
  };
  // One-time reset (2026-12-21, his "no chart"): undo the view settings a
  // rolled-back build saved (Chart view + Chart only on open).
  if (!store.get("pwe.viewReset.v1", false)) {
    store.set("pwe.viewReset.v1", true);
    if (store.get("pwe.rail.v2", false)) store.set("pwe.view", "split");
    localStorage.removeItem("pwe.chartOnly");
    localStorage.removeItem("pwe.rail.v2");
  }
  setView(store.get("pwe.view", "split"));
  const setCtype = (v) => {
    state.ctype = v;
    store.set("pwe.ctype", v);
    $("ctype")
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("active", b.dataset.ctype === v));
  };
  setCtype(state.ctype);
  $("ctype").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ctype]");
    if (!b) return;
    setCtype(b.dataset.ctype);
    loadChart();
  });
  $("view").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (b) setView(b.dataset.view);
  });
  applySourceMode();
  if (state.paper) setPractice(true);
  renderTradeToken();
  await loadFeed();
  const hashPool = location.hash.match(
    /pool=(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})/,
  )?.[1];
  if (hashPool) {
    const p =
      state.feedPools.find((x) => x.pool === hashPool) ||
      (await market()
        .getPool(hashPool)
        .catch(() => null));
    // The link keeps the last coin on screen: yours only if you opened it.
    if (p) selectPool(p, { auto: scan.pick !== hashPool });
  }
  // Live polls wait their turn when the market-data line is already long.
  const lineLong = () => !isSim() && api.apiQueueStats().waiting > 4;
  // Lists refresh every 30 s; a busy line can delay them, never past 90 s.
  every(
    30_000,
    () =>
      (!lineLong() || Date.now() - feedAt > 90_000) &&
      loadFeed({ quiet: true }),
  );
  every(1000, paintFeedAge);
  paintPaperThumb();
  every(2000, paintPaperThumb);
  $("paper-thumb")?.addEventListener("click", () => {
    const pf = document.querySelector(".panel.portfolio");
    if (!pf) return;
    pf.scrollIntoView({ behavior: "smooth", block: "center" });
    pf.classList.remove("pt-flash");
    void pf.offsetWidth;
    pf.classList.add("pt-flash");
  });
  every(10_000, refreshFeedRows);
  every(REFRESH_MS.pool, () => !lineLong() && refreshPool());
  every(REFRESH_MS.trades, () => !readsTrades() && !lineLong() && loadTrades());
  every(
    REFRESH_MS.tradesFast,
    () => readsTrades() && !lineLong() && loadTrades(),
  );
  every(REFRESH_MS.chart, () => loadChart({ quiet: true }));
  every(REFRESH_MS.chart, runLaunch);
  every(15_000, loadMtf); // cached: 15 s in the simulator, 2 min live
  // Simulated coins move fast: refresh them more often (no API limits).
  every(5_000, () => {
    if (!isSim()) return;
    refreshPool();
    loadChart({ quiet: true });
    if (!isTradeTf()) loadTrades();
  });
  every(10_000, () => isSim() && runLaunch());
  every(isSim() ? 15_000 : 30_000, () => emaSweep());
  every(podcast.PODCAST_EVERY_MS, () => podcastTick());
  every(5_000, () => sboxTick());
  {
    const q = $("qo-maxopen");
    if (q) {
      paintMaxOpen();
      q.addEventListener("change", () => setMaxOpen(q.value));
    }
  }
  bindStratFolder();
  renderPodcast();
  every(5_000, async () => {
    await settleEndedSims().catch(() => {});
    await checkStops({ simOnly: true });
    renewSim();
  });
  {
    const c = $("dev-entry");
    c.checked = state.devEntry;
    c.addEventListener("change", () => setDevEntry(c.checked));
  }
  every(1_000, () => ewTick().catch(() => {}));
  every(1_000, () => greenTick().catch(() => {}));
  every(3_000, () => ewSweep().catch(() => {}));
  every(2_000, rulesCheckTick);
  every(1_000, flowBuyTick);
  every(1_000, () => {
    musicTick();
    paintShadeNow();
    syncRail();
    renderLevels();
    birdRedTick();
    waveFast();
    rebuyTick();
    devEntryTick();
    emaBuyTick();
    fib786Tick();
    pakShortTick();
  });
  every(10_000, () => checkStops());
  every(20_000, agentsPoll);
  every(4_000, rugWatchTick);
  let earlyBusy = false;
  every(2_000, async () => {
    if (earlyBusy) return;
    earlyBusy = true;
    await earlyTick().catch(() => {});
    earlyBusy = false;
  });
  every(10_000, () => isSim() && state.paper && loadPortfolio());
  every(REFRESH_MS.portfolio, loadPortfolio);
  // ⧉ Split screen halves: ?auto=1 turns Auto on, ?view=chart opens the
  // chart-only view.
  if (OFFER_LINK) {
    // Once: a reload later must not set it up again.
    history.replaceState(null, "", location.pathname + location.hash);
    offerOn().catch((err) => toast(err.message, "error"));
  }
  if (SPLIT_BOOK) {
    const q = location.search;
    setTimeout(() => {
      if (/[?&]view=chart\b/.test(q)) $("top-chart-full")?.click();
      if (/[?&]auto=1\b/.test(q) && !state.sig.auto) $("auto-btn")?.click();
    }, 4000);
  }

  // Reconnect silently if the wallet already trusts this site.
  const savedSol = localStorage.getItem("pwe.solwallet");
  if (isSol() && savedSol)
    setTimeout(() => {
      const w = listSolWallets().find((x) => x.name === savedSol);
      if (w) connectSol(w, { silent: true }).catch(() => {});
    }, 400);
  const saved = localStorage.getItem("pwe.wallet");
  if (saved && !isSol()) {
    setTimeout(async () => {
      const entry = listWallets().find((w) => w.info.uuid === saved);
      if (!entry) return;
      const accounts = await entry.provider
        .request({ method: "eth_accounts" })
        .catch(() => []);
      if (accounts?.length) connect(entry).catch(() => {});
    }, 300);
  }
}

start();
