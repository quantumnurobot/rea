// 🎙 PWE Podcast (Eugenius, 2026-12-19: "a podcast kind of dual speaker that
// can make audio announcement as play by play ... once every 30 seconds ...
// assistance of what is going on and even future predictions and when it
// will close the trade based upon sentiments, x/twitter ... and over all fun").
//
// Two hosts take turns on what changed since their last segment. "When will
// it close" is told as what the exit rules will do (stop, trail, targets),
// never as a forecast; X posts can't be read here, so the hosts say so and use
// the crowd-data hype score instead. Practice trades only, not advice.
// Pure: segment() builds the lines; main.js speaks them.

export const HOSTS = ["Nova", "Ace"];
export const PODCAST_EVERY_MS = 30_000;

const pct = (v, d = 1) =>
  `${v > 0 ? "plus " : v < 0 ? "minus " : ""}${Math.abs(v).toFixed(d)} percent`;
const pick = (arr, seed) => arr[Math.abs(seed | 0) % arr.length];
const bucket = (v, step) => (Number.isFinite(v) ? Math.round(v / step) : "x");

// snap: what the terminal sees now (see main.js podcastSnap). mem: kept
// between calls ({ n, keys: {topic: key}, lastTopic }). Returns
// { topic, key, lines: [{ host, text }] } or null when nothing is new.
export function segment(snap = {}, mem = {}) {
  mem.n = (mem.n || 0) + 1;
  mem.keys ||= {};
  const n = mem.n;
  const topics = [];
  const sym = snap.symbol || "this coin";

  // 1. Trade events since the last segment (buys, sells, closes).
  if (snap.events?.length) {
    const e = snap.events.at(-1);
    const more =
      snap.events.length > 1
        ? ` That's ${snap.events.length} moves since we last talked.`
        : "";
    topics.push({
      topic: "event",
      key: `${e.kind}:${e.symbol}:${e.at}`,
      lines: [
        {
          host: 0,
          text:
            e.kind === "buy"
              ? `${pick(["Here we go!", "And Auto pulls the trigger!", "We're in!"], n)} A practice buy on ${e.symbol}${e.why ? `, ${e.why}` : ""}.${more}`
              : e.kind === "win"
                ? `${pick(["Ka-ching!", "Winner, winner!", "That's how it's done!"], n)} ${e.symbol} closed in profit${Number.isFinite(e.pnlPct) ? `, ${pct(e.pnlPct)}` : ""}.${more}`
                : e.kind === "extend"
                  ? `${pick(["It's running!", "Look at it go!", "Extension time!"], n)} ${e.symbol} blew through its target, so the target moves up.${more}`
                  : e.kind === "loss"
                    ? `Ouch. ${e.symbol} closed at a loss${Number.isFinite(e.pnlPct) ? `, ${pct(e.pnlPct)}` : ""}.${more}`
                    : `${e.symbol}: Auto sold part of the bag${Number.isFinite(e.pnlPct) ? ` at ${pct(e.pnlPct)}` : ""}.${more}`,
        },
        {
          host: 1,
          text:
            e.kind === "buy"
              ? "Practice wallet only, so no real money on the line. Let's see how the exit rules handle it."
              : e.kind === "extend"
                ? "We stay long while the candles stay green. A pink or dark red candle, or a drop under the retracement line, and we're out."
                : e.kind === "loss"
                  ? "The stop did its job. Small losses keep the book alive for the next one."
                  : "Banked on the practice book. On to the next.",
        },
      ],
    });
  }

  // 2. The open trade on screen: where it stands and what closes it.
  const t = snap.trade;
  if (t && Number.isFinite(t.pnlPct)) {
    const lines = [
      {
        host: 1,
        text: `${sym} trade check: ${pct(t.pnlPct)} on the practice position${Number.isFinite(t.minutes) ? `, ${Math.max(1, Math.round(t.minutes))} minutes in` : ""}.`,
      },
    ];
    const plan = [];
    if (Number.isFinite(t.nextTpPct))
      plan.push(
        `the next target is ${pct(t.nextTpPct)} away, where it sells part`,
      );
    if (Number.isFinite(t.stopPct))
      plan.push(
        `the ${t.trailing ? "trailing stop" : "stop"} sits ${Math.abs(t.stopPct).toFixed(1)} percent below`,
      );
    if (plan.length)
      lines.push({
        host: 0,
        text: `When does it close? Not a forecast, just the rules: ${plan.join(", and ")}.${t.whiteRed ? " If a sell signal comes, it waits for a white then red candle and a red hummingbird first." : ""}`,
      });
    topics.push({
      topic: "trade",
      key: `${sym}:${bucket(t.pnlPct, 3)}:${t.tpHit || 0}:${t.trailing ? 1 : 0}`,
      lines,
    });
  }

  // 3. The coin on screen: strength, levels, buyers.
  if (snap.strength) {
    const s = snap.strength;
    const lines = [
      {
        host: 0,
        text: `${sym} reads ${s.label.toLowerCase()} right now, strength ${s.score} out of 100.${Number.isFinite(snap.dayPos) ? ` Price is ${Math.round(snap.dayPos * 100)} percent of the way up today's range.` : ""}`,
      },
    ];
    const bits = [];
    if (Number.isFinite(snap.buyShare))
      bits.push(
        `buyers are ${Math.round(snap.buyShare * 100)} percent of the last hour's trades`,
      );
    if (snap.abovePdh) bits.push("it's above yesterday's high");
    if (snap.belowPdl) bits.push("it's below yesterday's low");
    if (Number.isFinite(snap.momentum))
      bits.push(`the hummingbird is ${snap.momentum >= 0 ? "green" : "red"}`);
    if (bits.length) lines.push({ host: 1, text: `And ${bits.join(", ")}.` });
    topics.push({
      topic: "coin",
      key: `${sym}:${bucket(s.score, 8)}:${bucket(snap.dayPos, 0.2)}`,
      lines,
    });
  }

  // 3b. 📐 Geometric reasoner: harmonic/AB=CD geometry, Fibonacci, chart
  // patterns and how many levels cluster at the price (confluence).
  const g = snap.geo;
  if (
    g &&
    (g.harmonic || g.chartPattern || g.hits?.length || g.abcdPct != null)
  ) {
    const say = [];
    if (g.harmonic)
      say.push(
        `a ${g.harmonic.bullish ? "bullish" : "bearish"} ${g.harmonic.name} ${g.harmonic.complete ? "has completed" : "is forming"}${Number.isFinite(g.harmonic.przPct) ? `, its reversal zone ${pct(g.harmonic.przPct)} from here` : ""}`,
      );
    if (g.chartPattern)
      say.push(
        `the chart shows a ${g.chartPattern.name}, ${g.chartPattern.state}${Number.isFinite(g.chartPattern.targetPct) ? `, measured target ${pct(g.chartPattern.targetPct)}` : ""}`,
      );
    if (Number.isFinite(g.abcdPct))
      say.push(`the AB equals CD leg points to ${pct(g.abcdPct)}`);
    const lines = [
      {
        host: 1,
        text: `Geometric reasoner on ${sym}: ${say.length ? say.join("; ") : "no clean shape yet"}.`,
      },
    ];
    if (Number.isFinite(g.score))
      lines.push({
        host: 0,
        text: `Confluence ${g.score} out of 100${g.hits?.length ? `: ${g.hits.slice(0, 3).join(", ")} line up at this price` : ", no levels stacked here yet"}${g.pakwone ? `. Pakwone reads ${g.pakwone.split("").join(" ")}` : ""}. Geometry describes the shape, it doesn't promise the move.`,
      });
    topics.push({
      topic: "geometry",
      key: `${sym}:${g.harmonic?.name || ""}:${g.harmonic?.complete ? 1 : 0}:${g.chartPattern?.name || ""}:${g.chartPattern?.state || ""}:${bucket(g.score, 25)}`,
      lines,
    });
  }

  // 4. Sentiment: hype and X.
  if (Number.isFinite(snap.hype)) {
    topics.push({
      topic: "hype",
      key: `${sym}:${snap.hype}`,
      lines: [
        {
          host: 1,
          text: `Sentiment check on ${sym}: hype score ${snap.hype} out of 10${snap.hypeWord ? `, ${snap.hypeWord}` : ""}.`,
        },
        {
          host: 0,
          text: pick(
            [
              "We can't read X posts from inside the terminal, so that score comes from trades, holders and the coin's own links.",
              "No X feed in here, folks. The hype number is built from the crowd's trading, not from tweets.",
            ],
            n,
          ),
        },
      ],
    });
  }

  // 5. Auto's scan when nothing is open.
  if (snap.auto && !t) {
    topics.push({
      topic: "scan",
      key: `${snap.lastSkip || ""}:${snap.ready || 0}:${snap.openCount || 0}`,
      lines: [
        {
          host: 0,
          text: `Auto is hunting${snap.tf ? ` on ${snap.tf} candles` : ""}${snap.ready ? `, ${snap.ready} coins look ready` : ""}.${snap.lastSkip ? ` Last pass: ${snap.lastSkip}.` : ""}`,
        },
        {
          host: 1,
          text: pick(
            [
              "Patience is a position too. The gates keep us out of the rugs.",
              "No trade is better than a bad trade. We wait for the setup.",
              "Scanning New and Trending. When price crosses the EMAs, we move.",
            ],
            n,
          ),
        },
      ],
    });
  }

  // 6. The book.
  if (Number.isFinite(snap.todayPnl)) {
    topics.push({
      topic: "book",
      key: `${bucket(snap.todayPnl, 10)}:${snap.todayTrades || 0}`,
      lines: [
        {
          host: 1,
          text: `Scoreboard: today the practice book is ${snap.todayPnl >= 0 ? "up" : "down"} ${Math.abs(snap.todayPnl).toFixed(0)} dollars over ${snap.todayTrades || 0} trades.`,
        },
        {
          host: 0,
          text:
            snap.todayPnl >= 0
              ? "Paper profits, real lessons. Keep it rolling."
              : "Red day so far. The stops keep it small.",
        },
      ],
    });
  }

  // Newest-first priority, but skip anything already said with the same key,
  // and don't do the same topic twice in a row unless it's a trade event.
  // Rotation: the topic that hasn't been on air the longest goes next.
  mem.when ||= {};
  const fresh = topics.filter((x) => mem.keys[x.topic] !== x.key);
  const choice =
    fresh.find((x) => x.topic === "event") ||
    fresh
      .filter((x) => x.topic !== mem.lastTopic)
      .sort((x, y) => (mem.when[x.topic] || 0) - (mem.when[y.topic] || 0))[0] ||
    null;
  if (!choice) return null;
  mem.keys[choice.topic] = choice.key;
  mem.lastTopic = choice.topic;
  mem.when[choice.topic] = n;
  // The "no X feed" note once per show; after that a lighter line.
  if (choice.topic === "hype") {
    if (mem.xSaid)
      choice.lines[1] = {
        host: 0,
        text: pick(
          [
            "Crowd's leaning in. Let's see if the buyers stick around.",
            "Hype is fuel, not a plan. The stops stay where they are.",
            "Loud room. We trade the chart, not the noise.",
          ],
          n,
        ),
      };
    mem.xSaid = true;
  }
  // Open with a show line now and then.
  if (n === 1)
    choice.lines.unshift({
      host: 0,
      text: "Welcome to the PWE Podcast, I'm Nova, here with Ace. Play by play on practice trades, not financial advice.",
    });
  return choice;
}
