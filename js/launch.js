// Launch strategy and narrative scorecard. Pure functions, unit tested.
//
// Strategy: only new launches that made a strong first push. Wait patiently
// while price pulls back from the roof (resistance, the push high) toward the
// floor (support, the base the push started from). Signal only when other
// buyers inject: a burst of above-normal volume on green candles, with buys
// leading sells in the live trades.
//
// Scorecard: culture/narrative, fan base, trending value and credibility,
// each out of 25, from public token data. Below the review score, the coin
// is flagged "Wait - review together" instead of signalling a buy.
//
// For study and practice, not advice.

export const LAUNCH_DEFAULTS = {
  maxAgeHours: 24, // only coins launched within this many hours
  minPushPct: 100, // first push: roof at least this far above the launch price
  zoneFromPct: 50, // patience zone: pulled back this far from roof toward floor...
  zoneToPct: 100, // ...down to (but not below) the floor
  injectionMult: 2, // buyer injection: volume this many times the pullback median
  injectionCandles: 3, // look at this many latest candles for the injection
  reviewScore: 60, // scorecard total needed before a buy signal is shown
};

const median = (xs) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return 0;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// rows: candles from launch onward, oldest first. flow: { buys, sells } in the last minute, optional.
export function evaluateLaunch(rows, options = {}, flow = null) {
  const o = { ...LAUNCH_DEFAULTS, ...options };
  if (rows.length < 3)
    return { state: "too-new", note: "Not enough candles since launch yet" };
  const launchPrice = rows[0].open;
  let roofIdx = 0;
  for (let i = 1; i < rows.length; i++)
    if (rows[i].high > rows[roofIdx].high) roofIdx = i;
  const roof = rows[roofIdx].high;
  let floorIdx = 0;
  for (let i = 1; i <= roofIdx; i++)
    if (rows[i].low < rows[floorIdx].low) floorIdx = i;
  const floor = rows[floorIdx].low;
  const pushPct = ((roof - launchPrice) / launchPrice) * 100;
  const last = rows[rows.length - 1];
  const range = roof - floor;
  const depthPct = range > 0 ? ((roof - last.close) / range) * 100 : 0;
  const zoneTop = roof - (range * o.zoneFromPct) / 100;
  const zoneBottom = roof - (range * o.zoneToPct) / 100;
  const base = {
    launchPrice,
    roof,
    roofTime: rows[roofIdx].time,
    floor,
    floorTime: rows[floorIdx].time,
    pushPct,
    depthPct,
    zoneTop,
    zoneBottom,
  };

  if (pushPct < o.minPushPct)
    return {
      ...base,
      state: "no-push",
      note: `First push is +${pushPct.toFixed(0)}%, below the +${o.minPushPct}% rule`,
    };
  if (roofIdx >= rows.length - 2)
    return {
      ...base,
      state: "pushing",
      note: "Still pushing to new highs: stay patient",
    };
  if (last.close < floor)
    return {
      ...base,
      state: "broke-floor",
      note: "Price closed below the floor (support): skip",
    };
  if (depthPct < o.zoneFromPct)
    return {
      ...base,
      state: "waiting",
      note: `Pulled back ${depthPct.toFixed(0)}% of the push; waiting for ${o.zoneFromPct}%`,
    };

  // In the patience zone: look for other buyers injecting.
  const pullback = rows.slice(roofIdx + 1);
  const normal = median(
    pullback
      .slice(0, Math.max(1, pullback.length - o.injectionCandles))
      .map((r) => r.volume),
  );
  const recent = rows.slice(-o.injectionCandles);
  const hit = recent.find(
    (r) =>
      r.close > r.open && normal > 0 && r.volume >= normal * o.injectionMult,
  );
  const flowOk =
    !flow || flow.buys + flow.sells === 0 || flow.buys >= flow.sells;
  if (hit && flowOk) {
    return {
      ...base,
      state: "signal",
      note: `Buyer injection: ${(hit.volume / normal).toFixed(1)}x normal volume on a green candle`,
      injection: {
        time: hit.time,
        price: hit.close,
        mult: hit.volume / normal,
      },
    };
  }
  return {
    ...base,
    state: "zone",
    note:
      hit && !flowOk
        ? "Volume spike, but sellers lead the live trades: keep waiting"
        : "In the patience zone: waiting for other buyers to inject",
  };
}

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// info: GeckoTerminal token info attributes (may be null); links: DEX Screener
// info { websites, socials }; pool: the terminal's pool; ctx: { trending, boosted }.
export function scoreNarrative({
  info = null,
  links = null,
  pool = null,
  ctx = {},
} = {}) {
  const parts = [];
  const desc = (info?.description || "").trim();
  const websites = [
    ...(info?.websites || []),
    ...(links?.websites || []).map((w) => w?.url).filter(Boolean),
  ];
  const socials = new Set();
  if (info?.twitter_handle) socials.add("x");
  if (info?.telegram_handle) socials.add("telegram");
  if (info?.discord_url) socials.add("discord");
  if (info?.farcaster_url) socials.add("farcaster");
  for (const s of links?.socials || [])
    if (s?.type) socials.add(s.type === "twitter" ? "x" : s.type);

  // Culture and narrative: is there a story the community can rally around?
  {
    const notes = [];
    let s = 0;
    if (desc.length >= 200)
      ((s += 12), notes.push("Clear project description"));
    else if (desc.length > 0) ((s += 6), notes.push("Short description"));
    else notes.push("No description published");
    if ((info?.categories || []).length)
      ((s += 6),
        notes.push(`Category: ${info.categories.slice(0, 2).join(", ")}`));
    if (websites.length) ((s += 7), notes.push("Has a website"));
    parts.push({
      key: "culture",
      name: "Culture & narrative",
      score: clamp(s, 0, 25),
      notes,
    });
  }
  // Fan base: social channels and how many wallets hold or buy it.
  {
    const notes = [];
    let s = Math.min(10, socials.size * 4);
    notes.push(
      socials.size ? `Socials: ${[...socials].join(", ")}` : "No social links",
    );
    const holders = info?.holders?.count;
    if (Number.isFinite(holders)) {
      s += holders >= 2000 ? 10 : holders >= 500 ? 7 : holders >= 100 ? 4 : 1;
      notes.push(`${holders.toLocaleString("en-US")} holders`);
    }
    const buyers = pool?.txns?.h24?.buyers ?? pool?.txns?.h24?.buys;
    if (Number.isFinite(buyers)) {
      s += buyers >= 500 ? 5 : buyers >= 100 ? 3 : 1;
      notes.push(`${buyers} buys in 24h`);
    }
    parts.push({
      key: "fans",
      name: "Fan base",
      score: clamp(s, 0, 25),
      notes,
    });
  }
  // Entertainment and trending value.
  {
    const notes = [];
    let s = 0;
    if (ctx.trending) ((s += 10), notes.push("On GeckoTerminal trending"));
    if (ctx.boosted)
      ((s += 5),
        notes.push(
          "Promoted on DEX Screener (paid boost, not proof of quality)",
        ));
    const vol = pool?.volume?.h24;
    const liq = pool?.liquidity;
    if (Number.isFinite(vol) && Number.isFinite(liq) && liq > 0) {
      const turn = vol / liq;
      s += turn >= 5 ? 10 : turn >= 2 ? 7 : turn >= 0.5 ? 4 : 1;
      notes.push(`24h volume is ${turn.toFixed(1)}x liquidity`);
    }
    if (!notes.length) notes.push("No trending signal");
    parts.push({
      key: "trend",
      name: "Trending value",
      score: clamp(s, 0, 25),
      notes,
    });
  }
  // Credibility: safety and distribution checks.
  {
    const notes = [];
    let s = 0;
    const gt = info?.gt_score;
    if (Number.isFinite(gt))
      ((s += Math.round((gt / 100) * 8)),
        notes.push(`GeckoTerminal score ${gt.toFixed(0)}/100`));
    if (info?.is_honeypot === true)
      ((s -= 25), notes.push("Flagged as a honeypot"));
    const top10 = parseFloat(info?.holders?.distribution_percentage?.top_10);
    if (Number.isFinite(top10)) {
      s += top10 <= 30 ? 7 : top10 <= 50 ? 4 : 0;
      notes.push(`Top 10 wallets hold ${top10.toFixed(0)}%`);
    }
    const liq = pool?.liquidity;
    if (Number.isFinite(liq))
      ((s += liq >= 50_000 ? 6 : liq >= 10_000 ? 3 : 0),
        notes.push(`Liquidity $${Math.round(liq).toLocaleString("en-US")}`));
    if ((pool?.txns?.h24?.sells || 0) > 0)
      ((s += 4), notes.push("Holders can sell"));
    else notes.push("No sells seen yet");
    parts.push({
      key: "cred",
      name: "Credibility",
      score: clamp(s, 0, 25),
      notes,
    });
  }
  const total = parts.reduce((a, p) => a + p.score, 0);
  return {
    total,
    parts,
    description: desc,
    missing: [
      "X follower counts and post engagement",
      "Telegram and Discord member counts",
      "Influencer mentions and social sentiment",
    ],
  };
}
