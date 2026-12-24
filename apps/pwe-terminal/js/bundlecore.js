// 🔗 AutoBundle core: finds the best coin that is not a copy of another coin,
// then says which one to follow. Pure logic plus one finder that is handed its
// data sources, so the same file runs in the PWE Terminal and the PWE3D
// Exchange (src/bundlecore.js there is a copy; its test compares the two).
//
// Nobody can prove a meme is original. judge() reads public signs (who used the
// name first, borrowed names, shared links) and says "unproven" when it can't
// tell. Only "original" may be followed. For study and practice, not advice.

export const BUNDLE = {
  name: "AutoBundle",
  style: "intraday",
  minOriginal: 75, // originality score a coin needs, 0-100
  minLiq: 50_000, // USD in the coin's pools
  minBuyShare: 0.55, // buys as a share of trades in the entry window
  minAgeMin: 30, // younger coins have no name history to check
  liveNameLiq: 1_000, // an older namesake with this much liquidity is alive
  waitMin: 12, // minutes the Terminal may wait for its entry on one coin
  restMin: 30, // minutes a coin rests after a trade or a miss
  switchBy: 12, // points another coin must lead by before we switch
  judgePerScan: 6, // name searches per scan
};

// The entry window must move, and the longer one must agree.
export const STYLES = {
  scalp: {
    label: "Scalping",
    entry: "m5",
    confirm: null,
    minChange: 3,
    list: "5m",
  },
  intraday: {
    label: "Intraday",
    entry: "m5",
    confirm: "h1",
    minChange: 2,
    list: "1h",
  },
  swing: {
    label: "Swing",
    entry: "h1",
    confirm: "h24",
    minChange: 3,
    list: "24h",
  },
};
const WINDOW = { m5: "5 min", h1: "1 hour", h6: "6 hours", h24: "24 hours" };

// Names other coins like to borrow. The real coin itself is not caught by this:
// it is matched by an exact name, and the name search decides who was first.
export const FAMOUS = [
  "BONK",
  "WIF",
  "DOGWIF",
  "DOGWIFHAT",
  "PEPE",
  "DOGE",
  "DOGECOIN",
  "SHIB",
  "SHIBA",
  "FLOKI",
  "TRUMP",
  "MELANIA",
  "POPCAT",
  "MOODENG",
  "PNUT",
  "FARTCOIN",
  "BRETT",
  "PENGU",
  "PUDGY",
  "GIGACHAD",
  "SPX6900",
  "AI16Z",
  "CHILLGUY",
  "NEIRO",
  "TURBO",
  "MOG",
  "PONKE",
  "AIXBT",
  "ZEREBRO",
  "WOJAK",
  "ANSEM",
  "PWE3D",
  "PAKWONE",
];
// Big coins, wrapped coins and company names: not a new original meme.
const MAJORS = [
  "SOL",
  "WSOL",
  "BTC",
  "WBTC",
  "CBBTC",
  "ETH",
  "WETH",
  "ZEC",
  "XRP",
  "BNB",
  "ADA",
  "LTC",
  "TRX",
  "SUI",
  "HYPE",
  "JUP",
  "RAY",
  "JTO",
  "PYTH",
  "USDC",
  "USDT",
  "USDS",
  "USD1",
  "PYUSD",
  "MSOL",
  "JITOSOL",
  "BSOL",
  "JLP",
];
const COMPANIES =
  /\b(openai|anthropic|claude|chatgpt|gemini|grok|tesla|spacex|nvidia|apple|google|microsoft|amazon|meta|netflix|coinbase|robinhood|disney|nintendo|pokemon|xstock|prestocks|tokenized)\b/i;
const COPY_WORDS =
  /(^|[^a-z0-9])(v[2-9]|[2-9]\.0|2|killer|clone|fork|jr|junior|classic|wrapped|bridged|reborn|relaunch|cto)$/i;

const LOOKS = {
  0: "o",
  1: "i",
  3: "e",
  4: "a",
  5: "s",
  7: "t",
  "@": "a",
  $: "s",
  "!": "i",
};
/** Name with case, accents, spaces, emoji and look-alike characters removed. */
export function norm(s) {
  const t = String(s ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/^\$/, "");
  const flat = t.replace(/[^a-z0-9@$!]/g, "");
  // Digits alone are a name of their own (67, 420), not letters in disguise.
  return /[a-z]/.test(flat)
    ? flat.replace(/[013457@$!]/g, (c) => LOOKS[c])
    : flat;
}

const host = (u) => {
  try {
    const x = new URL(u);
    return (
      x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/+$/, "")
    ).toLowerCase();
  } catch {
    return "";
  }
};
const SHARED_HOSTS =
  /^(x|twitter|t|instagram|tiktok|youtube|youtu|reddit|pump|dexscreener|linktr|google|wikipedia|en\.wikipedia|truthsocial|facebook|discord|github|medium)\.[a-z]+/;
/** The coin's own X profile and own website, or "". A link to one post, a
 * community or a news story is not the coin's own page. */
export function ownLinks({ websites = [], socials = [] } = {}) {
  let x = "";
  for (const s of socials || []) {
    const h = host(s?.url || "");
    const m = h.match(/^(?:x|twitter)\.com\/([a-z0-9_]{1,15})$/);
    if (m && !["i", "home", "search", "explore"].includes(m[1])) x = m[1];
  }
  const site = (websites || [])
    .map((w) => host(w?.url || w || ""))
    .find((h) => h && !SHARED_HOSTS.test(h));
  return { x, site: site || "" };
}

const num = (v) =>
  v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);

/** All pools of the listed tokens -> one coin per token (deepest pool leads). */
export function coinsFromPairs(pairs) {
  const by = new Map();
  for (const p of pairs || []) {
    const mint = p?.baseToken?.address;
    if (!mint || !p.pairAddress) continue;
    const key = `${p.chainId}:${mint}`;
    const liq = num(p.liquidity?.usd) || 0;
    const c = by.get(key) || {
      liq: 0,
      top: null,
      first: null,
      web: [],
      soc: [],
    };
    c.liq += liq;
    if (!c.top || liq > (num(c.top.liquidity?.usd) || 0)) c.top = p;
    if (p.pairCreatedAt && (!c.first || p.pairCreatedAt < c.first))
      c.first = p.pairCreatedAt;
    c.web.push(...(p.info?.websites || []));
    c.soc.push(...(p.info?.socials || []));
    by.set(key, c);
  }
  return [...by.values()].map(({ liq, top: p, first, web, soc }) => ({
    chain: p.chainId,
    mint: p.baseToken.address,
    pool: p.pairAddress,
    symbol: String(p.baseToken.symbol || "?"),
    name: String(p.baseToken.name || p.baseToken.symbol || "?"),
    image: p.info?.imageUrl || "",
    price: num(p.priceUsd),
    mcap: num(p.marketCap) ?? num(p.fdv),
    liq,
    createdAt: first,
    change: {
      m5: num(p.priceChange?.m5),
      h1: num(p.priceChange?.h1),
      h6: num(p.priceChange?.h6),
      h24: num(p.priceChange?.h24),
    },
    txns: p.txns || {},
    links: ownLinks({ websites: web, socials: soc }),
  }));
}

const sameName = (a, b) => {
  const as = norm(a.symbol),
    an = norm(a.name),
    bs = norm(b.symbol),
    bn = norm(b.name);
  return (
    (as && (as === bs || as === bn)) ||
    (an.length > 2 && (an === bn || an === bs))
  );
};
const sameProject = (a, b) =>
  (a.links?.x && a.links.x === b.links?.x) ||
  (a.links?.site && a.links.site === b.links?.site);
const day = (t) => new Date(t).toISOString().slice(0, 10);

/** Which well-known coin's name this coin borrows, or "". */
export function borrowed(c) {
  const sym = norm(c.symbol);
  const words = String(c.name)
    .split(/[^\p{L}\p{N}]+/u)
    .map(norm)
    .filter(Boolean);
  const whole = norm(c.name);
  for (const f of FAMOUS) {
    const n = norm(f);
    if (sym === n || whole === n) continue; // same name: the search decides
    const edge =
      n.length >= 4 &&
      (sym.startsWith(n) ||
        sym.endsWith(n) ||
        whole.startsWith(n) ||
        whole.endsWith(n));
    if (edge || words.includes(n)) return f;
  }
  return "";
}

/**
 * Is this coin the first of its name? found = coins from a search for its
 * ticker and name (any chain), or null when the search failed.
 * -> { status: "original" | "copy" | "unproven", score, reasons: [{ ok, text }] }
 */
export function judge(
  c,
  found,
  { now = Date.now(), cfg = BUNDLE, sim = false } = {},
) {
  const reasons = [];
  const say = (ok, text) => reasons.push({ ok, text });
  const copy = (text) => (
    say(false, text),
    { status: "copy", score: 0, reasons }
  );
  const unsure = (text) => (
    say(false, text),
    { status: "unproven", score: 40, reasons }
  );

  if (MAJORS.includes(String(c.symbol).toUpperCase()))
    return copy(
      `${c.symbol} is a big or wrapped coin, not a new original meme`,
    );
  if (COMPANIES.test(`${c.name} ${c.symbol}`))
    return copy("Uses a company's or product's name");
  const from = borrowed(c);
  if (from) return copy(`Borrows its name from ${from}`);
  if (COPY_WORDS.test(String(c.name).trim()))
    return copy(`"${c.name}" says it is a remake of another coin`);

  if (!found)
    return unsure(
      "The name search didn't answer, so we can't tell who was first",
    );
  // The search may know older or deeper pools of this same coin.
  for (const o of found)
    if (o.mint === c.mint && o.chain === c.chain) {
      if (o.createdAt && (!c.createdAt || o.createdAt < c.createdAt))
        c.createdAt = o.createdAt;
      if (o.liq > c.liq) c.liq = o.liq;
    }
  if (!c.createdAt) return unsure("Its launch time is unknown");
  if ((now - c.createdAt) / 60_000 < cfg.minAgeMin && !sim)
    return unsure(`Younger than ${cfg.minAgeMin} minutes: too new to check`);

  const others = found.filter(
    (o) => !(o.mint === c.mint && o.chain === c.chain),
  );
  // The same team's coin on another chain is not a rival.
  const twins = others.filter(
    (o) => sameName(c, o) && !(o.chain !== c.chain && sameProject(c, o)),
  );
  const reuse = others.find(
    (o) =>
      o.chain === c.chain &&
      sameProject(c, o) &&
      o.createdAt &&
      o.createdAt < c.createdAt,
  );
  if (reuse)
    return copy(
      `Uses the same links as the older coin ${reuse.symbol} (${day(reuse.createdAt)})`,
    );

  const older = twins.filter((o) => o.createdAt && o.createdAt < c.createdAt);
  // Same ticker, different name, and tiny next to this coin: a clash, not the
  // coin this one copied.
  const clash = (o) => norm(o.name) !== norm(c.name) && c.liq >= 10 * o.liq;
  const live = older.filter((o) => o.liq >= cfg.liveNameLiq);
  const alive = live.filter((o) => !clash(o)).sort((a, b) => b.liq - a.liq)[0];
  if (alive)
    return copy(
      `${alive.symbol} on ${alive.chain} used this name first (${day(alive.createdAt)}, ${usd(alive.liq)} liquidity)`,
    );
  const blur = twins.find(
    (o) => !o.createdAt && o.liq >= cfg.liveNameLiq && c.liq < 10 * o.liq,
  );
  if (blur)
    return unsure(
      `Another ${blur.symbol} trades on ${blur.chain} and its launch time is unknown`,
    );
  const giant = twins.find(
    (o) => (o.mcap || 0) > 10 * (c.mcap || 0) && o.liq > c.liq,
  );
  if (giant)
    return unsure(`A much bigger ${giant.symbol} trades on ${giant.chain}`);

  let score = 40 + 25;
  say(true, "First live coin found with this name");
  const younger = twins.length - older.length;
  if (younger > 0) {
    score += 5;
    say(
      true,
      `${younger} later coin${younger === 1 ? " uses" : "s use"} the same name`,
    );
  }
  if (live.length) {
    score -= 10;
    say(
      false,
      `Shares its ticker with a much smaller older coin (${live[0].name})`,
    );
  }
  const dead = older.length - live.length;
  if (dead) {
    score -= Math.min(20, dead * 10);
    say(
      false,
      `${dead} dead coin${dead === 1 ? "" : "s"} used the name before`,
    );
  }
  if (c.links?.x) ((score += 10), say(true, `Own X page @${c.links.x}`));
  else say(false, "No X page of its own");
  if (c.links?.site)
    ((score += 10), say(true, `Own website ${c.links.site.split("/")[0]}`));
  else say(false, "No website of its own");
  const h = (now - c.createdAt) / 3_600_000;
  if (h >= 24) ((score += 10), say(true, "Older than a day"));
  else if (h >= 3) ((score += 5), say(true, "Older than 3 hours"));
  return {
    status: "original",
    score: Math.max(0, Math.min(100, score)),
    reasons,
  };
}

export function usd(v) {
  if (!Number.isFinite(v)) return "$?";
  return v >= 1e6
    ? `$${(v / 1e6).toFixed(1)}M`
    : v >= 1e3
      ? `$${Math.round(v / 1e3)}K`
      : `$${Math.round(v)}`;
}

export function buyShare(c, win) {
  const t = c.txns?.[win] || {};
  const b = Number(t.buys) || 0,
    s = Number(t.sells) || 0;
  return b + s >= 5 ? b / (b + s) : null;
}

/** The PWE Auto entry rules: enough liquidity, moving up, buyers ahead. */
export function moving(c, cfg = BUNDLE) {
  const st = STYLES[cfg.style] || STYLES.intraday;
  const change = c.change?.[st.entry] ?? null;
  const share = buyShare(c, st.entry);
  const r = (ok, why) => ({ ok, why, change, share });
  if (!(c.price > 0)) return r(false, "No price");
  if (c.liq < cfg.minLiq)
    return r(false, `Liquidity ${usd(c.liq)}, needs ${usd(cfg.minLiq)}`);
  if (change === null || change < st.minChange)
    return r(
      false,
      `${WINDOW[st.entry]} move ${change === null ? "unknown" : `${change.toFixed(1)}%`}, needs +${st.minChange}%`,
    );
  if (share === null || share < cfg.minBuyShare)
    return r(
      false,
      share === null
        ? "Too few trades to read"
        : `${Math.round(share * 100)}% buys, needs ${Math.round(cfg.minBuyShare * 100)}%`,
    );
  if (st.confirm && !(c.change?.[st.confirm] > 0))
    return r(false, `${WINDOW[st.confirm]} trend is not up`);
  return r(
    true,
    `+${change.toFixed(1)}% in ${WINDOW[st.entry]}, ${Math.round(share * 100)}% buys`,
  );
}

/** 0-100: movement 40, buyers 25, originality 20, liquidity 15. */
export function rate(c, move, orig, cfg = BUNDLE) {
  const lim = (x) => Math.max(0, Math.min(1, x));
  const parts = {
    move: Math.round(40 * lim((move.change || 0) / 25)),
    buyers: Math.round(25 * lim(((move.share ?? 0.5) - 0.5) / 0.3)),
    original: Math.round(20 * lim((orig?.score || 0) / 100)),
    liquidity: Math.round(
      15 * lim(Math.log10(Math.max(1, c.liq / cfg.minLiq)) / 1.3),
    ),
  };
  return {
    parts,
    score: parts.move + parts.buyers + parts.original + parts.liquidity,
  };
}

/**
 * The finder. src = { trending(list) -> [mint], coins(mints) -> [coin],
 * search(text) -> [coin] }. scan(cfg) -> { rows, checked, note }, best first.
 * Verdicts are kept: 30 minutes for a copy, 10 for the rest.
 */
export function createFinder(
  src,
  { now = Date.now, sim = false, skip = () => false } = {},
) {
  const verdicts = new Map();
  const lookup = async (c, cfg) => {
    const hit = verdicts.get(c.mint);
    const keep = hit?.status === "copy" ? 30 : hit?.failed ? 1 : 10;
    if (hit && now() - hit.at < keep * 60_000 && hit.min === cfg.minAgeMin)
      return hit;
    // The ticker or name alone may already settle it, without a search.
    let v = judge(c, [], { now: now(), cfg, sim });
    let failed = false;
    if (v.status === "original") {
      const terms = [
        ...new Set(
          [c.symbol, c.name].map((s) => s.trim()).filter((s) => norm(s)),
        ),
      ];
      const found = [];
      try {
        for (const t of terms) found.push(...(await src.search(t)));
      } catch {
        failed = true;
      }
      v = judge(c, failed ? null : found, { now: now(), cfg, sim });
    }
    v = { ...v, at: now(), min: cfg.minAgeMin, failed };
    verdicts.set(c.mint, v);
    return v;
  };
  return {
    verdicts,
    async scan(cfg) {
      const st = STYLES[cfg.style] || STYLES.intraday;
      const mints = [...new Set(await src.trending(st.list))];
      const coins = (await src.coins(mints)).filter(
        (c) => c.symbol !== "?" && !skip(c.mint),
      );
      const rows = coins
        .map((c) => ({ coin: c, move: moving(c, cfg), orig: null }))
        .sort(
          (a, b) =>
            b.move.ok - a.move.ok ||
            rate(b.coin, b.move, null, cfg).score -
              rate(a.coin, a.move, null, cfg).score,
        );
      // Movers get checked first; spare checks go to the rest of the list.
      let left = cfg.judgePerScan;
      for (const r of rows) {
        const known = verdicts.get(r.coin.mint);
        const fresh = known && now() - known.at < 10 * 60_000;
        if (!fresh && left-- <= 0) continue;
        r.orig = await lookup(r.coin, cfg);
        r.move = moving(r.coin, cfg); // the search may have found more liquidity
      }
      for (const r of rows) {
        Object.assign(r, rate(r.coin, r.move, r.orig, cfg));
        r.ok =
          r.move.ok &&
          r.orig?.status === "original" &&
          r.orig.score >= cfg.minOriginal;
        r.why = !r.orig
          ? "Not checked yet"
          : r.orig.status !== "original"
            ? r.orig.reasons.at(-1).text
            : r.orig.score < cfg.minOriginal
              ? `Originality ${r.orig.score}, needs ${cfg.minOriginal}`
              : r.move.why;
      }
      rows.sort((a, b) => b.ok - a.ok || b.score - a.score);
      return { rows, checked: rows.filter((r) => r.orig).length, at: now() };
    },
  };
}

/** Which coin to follow: one at a time, and never swapped while it is held. */
export function newLead() {
  return { pick: null, since: 0, rest: {}, lastClose: 0 };
}
/**
 * term = what the Terminal last said: { mint, holding, closedAt }.
 * Returns { lead, event: "" | "pick" | "drop", why }.
 */
export function follow(lead, rows, term, cfg = BUNDLE, now = Date.now()) {
  const rest = Object.fromEntries(
    Object.entries(lead.rest).filter(([, until]) => until > now),
  );
  const l = { ...lead, rest };
  const drop = (why) => {
    l.rest = { ...rest, [l.pick.mint]: now + cfg.restMin * 60_000 };
    l.pick = null;
    return why;
  };
  let event = "",
    why = "";
  if (l.pick && term?.mint === l.pick.mint) {
    if (term.holding)
      return { lead: l, event, why: "Holding: exits run in the Terminal" };
    if (term.closedAt > l.since)
      ((event = "drop"), (why = drop("Trade closed, this coin rests")));
  }
  if (l.pick && now - l.since > cfg.waitMin * 60_000)
    ((event = "drop"),
      (why = drop(`No entry in ${cfg.waitMin} minutes, moving on`)));
  const best = rows?.find((r) => r.ok && !l.rest[r.coin.mint]);
  if (l.pick && rows) {
    const mine = rows.find((r) => r.coin.mint === l.pick.mint);
    if (mine && mine.orig && mine.orig.status !== "original")
      ((event = "drop"), (why = drop("It turned out not to be original")));
    else if (
      mine &&
      mine.move.change !== null &&
      mine.move.change < 0 &&
      !mine.ok
    )
      ((event = "drop"), (why = drop("It stopped moving up before an entry")));
    else if (
      best &&
      best.coin.mint !== l.pick.mint &&
      best.score >= (mine?.score ?? l.pick.score) + cfg.switchBy
    )
      ((event = "drop"),
        (why = `${best.coin.symbol} is now clearly stronger`),
        (l.pick = null));
  }
  const next = rows?.find((r) => r.ok && !l.rest[r.coin.mint]);
  if (!l.pick && next) {
    const c = next.coin;
    l.pick = {
      mint: c.mint,
      pool: c.pool,
      symbol: c.symbol,
      name: c.name,
      image: c.image,
      score: next.score,
      orig: next.orig.score,
      why: next.move.why,
    };
    l.since = now;
    event = "pick";
    why = `${c.symbol}: ${next.move.why}, originality ${next.orig.score}/100`;
  }
  return {
    lead: l,
    event,
    why:
      why ||
      (l.pick
        ? `Waiting for the entry on ${l.pick.symbol}`
        : "No coin passes every check right now"),
  };
}
