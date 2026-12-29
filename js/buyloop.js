// 🟢 Buy practice: the engine. Eugenius, 2026-12-28: "how PWE coins
// are active to buy with all the ingredients positive (sentiment, narrative
// and others) as simulated practice of buying for 15 solid minutes in a loop",
// with data made up for practice.
//
// Later that day: rounds of 30 and 60 minutes too, and 1 to 10 coins offered,
// the ones he picks.
//
// A round is made-up trading in ten coins, the nine PWE coins and $SAI, and
// every condition is set to be good ON PURPOSE. So a round shows what a buy looks
// like and when it comes; its profit says nothing about real coins.
//
// Pure: a round is worked out from its seed one second at a time, so the same
// seed, second and offered coins always give the same trades (that is how a
// reload resumes).
// The readings are not painted green: the made-up numbers go through the
// terminal's own hype, narrative and scorecard rules.
import { hypeScore, narrativeLevel } from "./hype.js?v=437513d5";
import { scoreNarrative } from "./launch.js?v=437513d5";
import { candleUp, momentumSeries, shadeLevel } from "./shades.js?v=437513d5";

const MAX_S = 3600; // the longest round
// About 5 SOL on 2026-12-28: Eugenius, "use $300 for now and adjust the fees".
// Then "$25 start is too small - increase it to $50", so about six trades fit
// at once and the other coins wait until one is sold.
export const START_USD = 300;
export const TRADE_USD = 50;
// 💼 The accounts to practice with; each has its own rounds and results.
// Eugenius, 2026-12-28: a $5,000 account named PKWONE, "add it also on practice
// area". $500 a buy, so its money covers about ten buys at once.
export const ACCOUNTS = {
  small: { name: "$300", start: START_USD, trade: TRADE_USD },
  pkwone: { name: "💵 PKWONE · $5,000", start: 5000, trade: 500 },
};
export const BAR_S = 5;
export const COINS = [
  ["PWE3D", "PWE3D", "3D art"],
  ["PWEDATING", "PWE Dating", "Dating"],
  ["PWEBFP", "PWE BFP", "Community"],
  ["PWEFXAUTO", "PWE FX Auto", "Trading bots"],
  ["PWELOCK", "PWE Lock", "Security"],
  ["PWEMEMEAUTO", "PWE Meme Auto", "Meme bots"],
  ["PWEVETTERLAND", "PWE Vetterland", "Adventure"],
  ["PWESNMR", "PWE SNMR", "Science"],
  ["PWEVVUE", "PWE VVUE", "Video"],
  ["SAI", "Stars In Action", "Movies"],
];
// Set to rise the most, with normal pullbacks: Eugenius, 2026-12-28, "add that
// PWE3D to be strongest". A setting of this simulation, and the screen says so.
export const LEAD = "PWE3D";
export const SYMBOLS = COINS.map((c) => c[0]);
const SUPPLY = 1e9;
const LEAD_S = 120; // each coin has two minutes of trades before the start
// With the network fee and the price impact a $50 buy and its sell cost about
// 3%, what the replays on real coins count.
export const BOT_FEE = 0.01; // trading bot, each way
export const POOL_FEE = 0.0025; // the pool itself, each way
const FEE = BOT_FEE + POOL_FEE;
export const NETWORK_USD = 0.05; // network and priority fee, each way
// When to buy and when to sell. Buy near the low of a pullback once the price
// turns up; hold while it climbs; sell when it closes under the trailing stop.
export const RULES = {
  turnPct: 3, // up this much from the last low
  latePct: 14, // but no later than this
  // Under the highest price since the buy. Eugenius, 2026-12-28: 7, then 20,
  // then "increase the trailing stop to 30% now".
  trailPct: 30,
  stopPct: 9, // under the buy price
  restS: 8, // seconds before the same coin may be bought again
};

// 🟢⚪ Green and white (Eugenius, 2026-12-29: "buy at green and sell at white on
// the practices screens", and white is the "white candle"). Reads the shades on
// the chart, on candles of `barS` seconds, while the candle is still forming:
// a move is drawn white, then green, white again as it runs out, then red. Buys
// once the candle is green, sells all of it once it is white, or red when the
// price drops too fast to show a white one. The stop loss is underneath. Off
// (0), the rules above decide.
//
// This replaces buying at the white candle and selling at the red one (Dec 28).
// Still from then: "do not follow the numbers of the elliott wave but show only".
//
// The color at every second, worked out once per coin and candle size.
function candleOf(c, i, barS) {
  c.shades ||= {};
  return (c.shades[barS] ||= shadesOf(c.price, barS))[i];
}
function shadesOf(price, barS) {
  const rows = []; // the newest candles: the shade reads back 10 and 1 more
  let time = null;
  return Array.from(price, (px, i) => {
    const at = Math.floor((i - LEAD_S) / barS);
    const last = rows.at(-1);
    if (at === time) {
      last.high = Math.max(last.high, px);
      last.low = Math.min(last.low, px);
      last.close = px;
    } else {
      const open = last ? last.close : px;
      const high = Math.max(open, px);
      rows.push({ open, high, low: Math.min(open, px), close: px });
      if (rows.length > 16) rows.shift();
      time = at;
    }
    const k = rows.length - 1;
    const up = candleUp(rows, k);
    if (!shadeLevel(up, momentumSeries(rows)[k])) return "white";
    return up ? "green" : "red";
  });
}

// 📈 The EMA cross (Eugenius, 2026-12-29: "when the candle crosses 34 and 89 ema
// buy it and stay in trade until it crosses down thru 34 and 89 ema", "for
// practice chart"). Then, same day: "add stop loss ... widen the trailing stop if
// it retraces and hold the trade until pull back is finished and re enter the
// trade when it goes up from retracement of fibonnachi rules down to 50%".
//
//   buy    on the candle that crosses up through both lines, as it happens
//   hold   through a pullback, down to 50% of the climb before it
//   sell   under both lines, at the stop loss, or under that 50%
//   again  when a pullback of 38.2% to 50% turns up while the price is over
//          both lines; also the first buy of a coin that crossed them earlier
export const EMA_LENS = [34, 89]; // the main chart's two lines
function emaOf(c, i, barS) {
  c.emas ||= {};
  return (c.emas[barS] ||= emaStates(c.price, barS))[i];
}
// The price against the two lines at every second:
//   "cross"  over both, on the candle that came up through them
//   "above"  over both since an earlier candle
//   "between" and "below"
export function emaStates(price, barS) {
  const k = EMA_LENS.map((n) => 2 / (n + 1));
  let ema = null; // at the last closed candle
  let side = 0; // the last side of both lines it was on
  let bar = Math.floor(-LEAD_S / barS);
  let crossed = null; // the candle of the last cross up
  return Array.from(price, (px, i) => {
    const at = Math.floor((i - LEAD_S) / barS);
    if (at !== bar) {
      const last = price[i - 1];
      ema = ema ? ema.map((e, j) => e + (last - e) * k[j]) : k.map(() => last);
      bar = at;
    }
    if (!ema) return "between"; // the first candle is the start of both lines
    const now = ema.map((e, j) => e + (px - e) * k[j]);
    if (px < Math.min(...now)) {
      side = -1;
      return "below";
    }
    if (px <= Math.max(...now)) return "between";
    if (side === -1) crossed = at;
    side = 1;
    return crossed === at ? "cross" : "above";
  });
}
// The climbs and pullbacks of a price, at every second:
//   stop   half way down the current climb, where the trailing stop is; 0 until
//          a climb of FIB.climbPct, and it only moves up
//   broke  the pullback has just gone under that
//   again  the pullback was 38.2% to 50% deep and has turned up
// A new high after a pullback starts the next climb at the pullback's low.
export const FIB = { from: 0.382, to: 0.5, climbPct: 8, turnPct: 3 };
export function climbs(price) {
  let low = price[0];
  let top = low;
  let dip = low; // the lowest since the top
  let stop = 0;
  const real = () => top >= low * (1 + FIB.climbPct / 100);
  const depth = () => (top - dip) / (top - low);
  return Array.from(price, (px) => {
    if (px < low) low = top = dip = px;
    if (px > top) {
      if (real() && depth() >= FIB.from) low = dip;
      top = dip = px;
    }
    dip = Math.min(dip, px);
    if (real()) stop = Math.max(stop, top - (top - low) * FIB.to);
    if (px < stop) {
      low = top = dip = px;
      stop = 0;
      return { stop, broke: true, again: false };
    }
    const turned = px >= dip * (1 + FIB.turnPct / 100);
    return {
      stop,
      broke: false,
      again: real() && depth() >= FIB.from && turned,
    };
  });
}
const climbOf = (c, i) => (c.climbs ||= climbs(c.price))[i];

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One coin's round: waves up, each followed by a pullback of 38-60% of it. More
// than a third of the turns can fail: they look right, rise a little and then fall
// under the low. So some buys lose, as they do with every sign green.
// `ahead`, for the lead coin: the best level of the others at each second.
function makeCoin([symbol, name, theme], k, seed, ahead) {
  const rnd = mulberry32(seed + k * 7919);
  const r = (a, b) => a + rnd() * (b - a);
  const n = MAX_S + LEAD_S + 1;
  const price = new Float64Array(n);
  const buys = new Uint8Array(n);
  const sells = new Uint8Array(n);
  const vol = new Float64Array(n);
  const p0 = r(20_000, 60_000) / SUPPLY;
  let level = 0; // log of the price against the start
  let noise = 0;
  let left = 0;
  let step = 0;
  let up = false;
  let size = 0;
  let fails = false;
  let owed = 0.5; // carries part-trades over, so the buyer share stays put
  for (let t = 0; t < n; t++) {
    if (left <= 0) {
      up = !up;
      if (up) {
        // Fewer failed turns while the coin is under its first price, so an
        // hour of them can't drain a coin that is meant to look healthy.
        // And more once it is up 2.2 times, or an hour turns $300 into
        // thousands, which no wallet should expect.
        fails = rnd() < (level < 0 ? 0.25 : level < 0.8 ? 0.42 : 0.75);
        if (ahead) fails = rnd() < (level < ahead[t] + 0.45 ? 0.04 : 0.8);
        size = fails ? r(0.06, 0.1) : r(0.2, 0.42);
      }
      const move = up ? size : -size * (fails ? r(1.5, 2) : r(0.38, 0.6));
      left = Math.round(up ? r(35, 75) * (fails ? 0.4 : 1) : r(18, 40));
      step = move / left;
    }
    left--;
    level += step;
    noise = noise * 0.9 + (rnd() - 0.5) * 0.014;
    price[t] = p0 * Math.exp(level + noise);
    const trades = 2 + Math.floor(rnd() * 3);
    owed += trades * (up ? 0.7 : 0.62);
    buys[t] = Math.min(trades, Math.floor(owed));
    owed -= buys[t];
    sells[t] = trades - buys[t];
    vol[t] = trades * r(20, 90);
  }
  return {
    symbol,
    name,
    theme,
    k,
    price,
    buys,
    sells,
    vol,
    liq0: r(52_000, 90_000),
    holders0: Math.round(r(520, 900)),
    perMin: r(18, 40),
    top10: r(16, 27),
    gt: r(70, 90),
  };
}

// The highest of the coins at each second, as a log against their start.
function bestLevel(coins) {
  return coins[0].price.map((_, t) =>
    Math.max(...coins.map((c) => Math.log(c.price[t] / c.price[0]))),
  );
}

const sum = (list, a, b) => {
  let s = 0;
  for (let i = Math.max(0, a); i <= b; i++) s += list[i];
  return s;
};

// Everything the checks need to know about a coin at second t.
export function readCoin(c, t) {
  const i = t + LEAD_S;
  const back = (s) => (c.price[i] / c.price[Math.max(0, i - s)] - 1) * 100;
  const span = (s) => ({
    buys: sum(c.buys, i - s + 1, i),
    sells: sum(c.sells, i - s + 1, i),
  });
  const all = span(3600);
  const volume = sum(c.vol, 0, i);
  const price = c.price[i];
  return {
    i,
    price,
    cap: price * SUPPLY,
    m1: span(60),
    holders: Math.round(c.holders0 + (c.perMin * i) / 60),
    newHolders: Math.round(c.perMin),
    vol1: sum(c.vol, i - 59, i),
    pool: {
      liquidity: c.liq0 * Math.sqrt(price / c.price[0]),
      change: { m5: back(300), h1: back(3600) },
      txns: { h1: all, h24: all },
      volume: { h1: volume, h24: volume },
    },
  };
}

// Short: a second line would push the chart below it down.
const EMA_SAYS = {
  cross: "crossing up now",
  again: "up from a pullback",
  above: "over both: wait",
  between: "between them",
  below: "under both",
};
// The ingredients: { key, icon, name, value, ok }. Same bars for every coin.
export function ingredients(c, t, colors = 0, rule = "white") {
  const x = readCoin(c, t);
  const info = {
    description: `[Made up for practice] ${c.name}: ${c.theme.toLowerCase()} memes, a daily art contest and a community call every evening. Fair launch, no team wallet, liquidity locked. A practice coin with an invented story, made for fun, with no promise of any return.`,
    categories: ["Meme", c.theme],
    websites: ["https://practice.example"],
    twitter_handle: "practice",
    telegram_handle: "practice",
    discord_url: "https://discord.example",
    gt_score: c.gt,
    is_honeypot: false,
    holders: {
      count: x.holders,
      distribution_percentage: { top_10: String(c.top10) },
    },
  };
  const facts = {
    market: { holders: x.holders },
    project: { x: "practice", ownSite: true, socials: ["telegram", "discord"] },
  };
  const hype = hypeScore({ pool: x.pool, facts, flow: x.m1 });
  const story = narrativeLevel({
    cat: { key: c.theme, label: c.theme },
    stats: { n: 9, h1: 5 },
    indexH1: 2,
    coinH1: x.pool.change.h1,
    facts,
  });
  const card = scoreNarrative({
    info,
    pool: x.pool,
    ctx: { trending: true },
  });
  const share = x.m1.buys / (x.m1.buys + x.m1.sells);
  const turn = turnOf(c, x.i);
  const candle = colors && rule === "white" && candleOf(c, x.i, colors);
  let ema = colors && rule === "ema" && emaOf(c, x.i, colors);
  if (ema === "above" && climbOf(c, x.i).again) ema = "again";
  return {
    ...x,
    turn,
    list: [
      {
        key: "sentiment",
        icon: "💬",
        name: "Sentiment",
        value: `${Math.round(share * 100)}% buyers`,
        ok: share >= 0.55,
      },
      {
        key: "narrative",
        icon: "🧭",
        name: "Narrative",
        value: `${story.level}/5 · ${c.theme}`,
        ok: story.level >= 4,
      },
      {
        key: "hype",
        icon: "🔥",
        name: "Hype",
        value: `${hype.score}/10`,
        ok: hype.score >= 6,
      },
      // Made up like the rest: a practice coin has no real posts or jokes.
      {
        key: "funny",
        icon: "😂",
        name: "Funny",
        value: `made-up ${c.theme.toLowerCase()} jokes`,
        ok: true,
      },
      {
        key: "craze",
        icon: "🚀",
        name: "Social craze",
        value: `${x.m1.buys + x.m1.sells} trades last minute`,
        ok: true,
      },
      {
        key: "x",
        icon: "𝕏",
        name: "X says",
        value: "early hype (made-up posts)",
        ok: true,
      },
      {
        key: "community",
        icon: "👥",
        name: "Community",
        value: `${x.holders.toLocaleString("en-US")} holders, +${x.newHolders}/min`,
        ok: x.holders >= 500 && x.newHolders > 0,
      },
      {
        key: "volume",
        icon: "📊",
        name: "Volume",
        value: `$${Math.round(x.vol1).toLocaleString("en-US")} last minute`,
        ok: x.vol1 >= 2_000,
      },
      {
        key: "liquidity",
        icon: "💧",
        name: "Liquidity",
        value: `$${Math.round(x.pool.liquidity).toLocaleString("en-US")}, locked`,
        ok: x.pool.liquidity >= 30_000,
      },
      {
        key: "safety",
        icon: "🛡",
        name: "Safety",
        value: `top 10 hold ${c.top10.toFixed(0)}%, dev hasn't sold`,
        ok: c.top10 <= 30 && !info.is_honeypot,
      },
      {
        key: "score",
        icon: "🏅",
        name: "Scorecard",
        value: `${card.total}/100`,
        ok: card.total >= 60,
      },
      ema
        ? {
            key: "ema",
            icon: "📈",
            name: "EMA 34 + 89",
            value: EMA_SAYS[ema],
            ok: ema === "cross" || ema === "again",
          }
        : candle
          ? {
              key: "candle",
              icon: "🕯",
              name: "Candle",
              value: candle === "green" ? "green" : `${candle}: no buy`,
              ok: candle === "green",
            }
          : {
              key: "momentum",
              icon: "📈",
              name: "Momentum",
              value: turn.text,
              ok: turn.ok,
            },
    ],
  };
}

// Momentum, the one ingredient that comes and goes: has the price turned up
// from its last low, and is it still near that low?
function turnOf(c, i) {
  let low = i;
  for (let j = i; j >= Math.max(0, i - 45); j--)
    if (c.price[j] < c.price[low]) low = j;
  const up = (c.price[i] / c.price[low] - 1) * 100;
  const rising = c.price[i] > c.price[Math.max(0, i - BAR_S)];
  const ok = rising && up >= RULES.turnPct && up <= RULES.latePct;
  const text = ok
    ? `turning up, +${up.toFixed(0)}% off the low`
    : up > RULES.latePct
      ? `+${up.toFixed(0)}% off the low: wait for a dip`
      : "dipping: wait for the turn";
  return { ok, up, text };
}

export class Round {
  constructor(
    seed,
    lengthS = 900,
    offered = SYMBOLS,
    account = ACCOUNTS.small,
  ) {
    this.seed = seed;
    this.account = account;
    this.trade = account.trade; // dollars a buy
    this.lengthS = lengthS;
    this.t = 0;
    this.offers = []; // [second, symbols]: what was offered from when
    this.offer(offered);
    this.colorLog = []; // [second, candle seconds, rule]: which
    // rule reads the chart's candles since when. 0 = off; no rule (saved before
    // the EMA cross) is 🟢⚪.
    this.setColors(0);
    const make = (ahead) => (c, k) =>
      (c[0] === LEAD) === !!ahead ? makeCoin(c, k, seed, ahead) : null;
    const others = COINS.map(make());
    const ahead = bestLevel(others.filter(Boolean));
    this.coins = others.map((c, k) => c || make(ahead)(COINS[k], k));
    this.cash = account.start;
    this.fees = 0; // paid so far
    this.open = new Map(); // symbol -> trade
    this.closed = []; // oldest first
    this.buys = []; // oldest first, open and closed
    this.rest = new Map();
    this.turned = new Set(); // sold, and still green or crossing since
  }
  // Enough free money to buy this coin? One buy's worth is kept back for the
  // main coin until its first buy, so a round is never without it.
  canPay(symbol) {
    const keep =
      symbol !== LEAD &&
      this.offered.includes(LEAD) &&
      !this.buys.some((b) => b.symbol === LEAD);
    return this.cash >= this.trade * (keep ? 2 : 1);
  }
  get done() {
    return this.t >= this.lengthS;
  }
  // Which coins may be bought from now on. One that is already bought and no
  // longer offered is held until its normal exit.
  offer(symbols) {
    this.offered = SYMBOLS.filter((q) => symbols.includes(q));
    if (this.offers.at(-1)?.[0] === this.t) this.offers.pop();
    this.offers.push([this.t, this.offered]);
  }
  setColors(barS, rule = "white") {
    this.colors = barS;
    this.rule = rule; // "white" 🟢⚪ or "ema" 📈
    if (this.colorLog.at(-1)?.[0] === this.t) this.colorLog.pop();
    this.colorLog.push([this.t, barS, rule]);
  }
  // One second: exits first, then buys. Returns what happened.
  step() {
    if (this.done) return [];
    const t = ++this.t;
    const out = [];
    for (const c of this.coins) {
      const i = t + LEAD_S;
      const px = c.price[i];
      const held = this.open.get(c.symbol);
      const ema =
        this.colors && this.rule === "ema" ? emaOf(c, i, this.colors) : null;
      const bar = this.colors && !ema ? candleOf(c, i, this.colors) : null;
      if (held) {
        held.peak = Math.max(held.peak, px);
        const why =
          t >= this.lengthS
            ? "round over"
            : px <= held.entry * (1 - RULES.stopPct / 100)
              ? "stop loss"
              : ema
                ? climbOf(c, i).broke
                  ? "trailing stop"
                  : ema === "below"
                    ? "EMA cross down"
                    : ""
                : bar
                  ? bar === "green"
                    ? ""
                    : `${bar} candle`
                  : px <= held.peak * (1 - RULES.trailPct / 100)
                    ? "trailing stop"
                    : "";
        if (why) out.push({ type: "sell", trade: this.sell(c, held, px, why) });
        continue;
      }
      if (bar ? bar !== "green" : ema !== "cross") this.turned.delete(c.symbol);
      // No new buys in the last seconds: there is no time left to sell them.
      if (
        !this.offered.includes(c.symbol) ||
        t > this.lengthS - 15 ||
        (!bar && !ema && t < (this.rest.get(c.symbol) || 0))
      )
        continue;
      // Cheap check first; the full list is only worked out on a turn.
      const go = ema
        ? (ema === "cross" && !this.turned.has(c.symbol)) ||
          (ema === "above" && climbOf(c, i).again)
        : bar
          ? bar === "green" && !this.turned.has(c.symbol)
          : turnOf(c, i).ok;
      if (!go || !this.canPay(c.symbol)) continue;
      const x = ingredients(c, t, this.colors, this.rule, this.had(c.symbol));
      if (x.list.every((q) => q.ok))
        out.push({ type: "buy", trade: this.buy(c, x) });
    }
    return out;
  }
  buy(c, x) {
    // Your own order pushes the price a little: half the pool is the SOL side.
    const entry = x.price * (1 + this.trade / (x.pool.liquidity / 2));
    const trade = {
      n: this.buys.length + 1,
      symbol: c.symbol,
      at: this.t,
      again: this.had(c.symbol),
      entry,
      peak: x.price,
      usd: this.trade,
      qty: (this.trade * (1 - FEE) - NETWORK_USD) / entry,
    };
    this.cash -= this.trade;
    this.fees += this.trade * FEE + NETWORK_USD;
    this.open.set(c.symbol, trade);
    this.buys.push(trade);
    return trade;
  }
  sell(c, trade, px, why) {
    const got = this.worth(trade, px);
    Object.assign(trade, {
      exit: px,
      exitAt: this.t,
      why,
      pnl: got - trade.usd,
    });
    this.cash += got;
    this.fees += trade.qty * px * FEE + NETWORK_USD;
    this.open.delete(c.symbol);
    this.rest.set(c.symbol, this.t + RULES.restS);
    this.turned.add(c.symbol);
    this.closed.push(trade);
    return trade;
  }
  worth(trade, px) {
    return Math.max(0, trade.qty * px * (1 - FEE) - NETWORK_USD);
  }
  had(symbol) {
    return this.buys.some((b) => b.symbol === symbol);
  }
  // 📈 Where a held coin would be sold now: the stop loss, or the trailing stop
  // once that is higher. { price, name }
  stopOf(symbol) {
    const { entry } = this.open.get(symbol);
    const c = this.coins.find((x) => x.symbol === symbol);
    const loss = entry * (1 - RULES.stopPct / 100);
    const { stop } = climbOf(c, this.t + LEAD_S);
    return stop > loss
      ? { price: stop, name: "TRAILING STOP" }
      : { price: loss, name: "STOP LOSS" };
  }
  priceOf(symbol) {
    const c = this.coins.find((x) => x.symbol === symbol);
    return c.price[this.t + LEAD_S];
  }
  summary() {
    let open = 0;
    for (const o of this.open.values())
      open += this.worth(o, this.priceOf(o.symbol)) - o.usd;
    const realized = this.closed.reduce((a, c) => a + c.pnl, 0);
    return {
      buys: this.buys.length,
      closed: this.closed.length,
      wins: this.closed.filter((c) => c.pnl > 0).length,
      pnl: realized + open,
      fees: this.fees,
      equity: this.account.start + realized + open,
    };
  }
  // Candles of barS seconds up to now; time 0 is the start of the round.
  bars(symbol, barS = BAR_S) {
    const c = this.coins.find((x) => x.symbol === symbol);
    const end = this.t + LEAD_S;
    const rows = [];
    for (let i = 0; i <= end; i++) {
      const sec = i - LEAD_S;
      const time = Math.floor(sec / barS) * barS;
      const px = c.price[i];
      const last = rows[rows.length - 1];
      if (last?.time === time) {
        last.high = Math.max(last.high, px);
        last.low = Math.min(last.low, px);
        last.close = px;
      } else {
        const open = last ? last.close : px;
        rows.push({
          time,
          open,
          high: Math.max(open, px),
          low: Math.min(open, px),
          close: px,
        });
      }
    }
    return rows;
  }
}

// Play a round forward to second t (a reload picks up where it was).
export function replay(
  seed,
  t,
  lengthS = 900,
  offers = [[0, SYMBOLS]],
  account = ACCOUNTS.small,
  colorLog = [[0, 0]],
) {
  const r = new Round(seed, lengthS, offers[0][1], account);
  let k = 1;
  let j = 0;
  for (;;) {
    while (colorLog[j] && colorLog[j][0] <= r.t) {
      const [, barS, rule] = colorLog[j++];
      r.setColors(barS, rule);
    }
    while (offers[k] && offers[k][0] <= r.t) r.offer(offers[k++][1]);
    if (r.t >= t || r.done) return r;
    r.step();
  }
}
