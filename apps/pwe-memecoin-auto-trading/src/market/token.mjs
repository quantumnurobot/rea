// Token model shared by the sim and live feeds, plus the pool math the paper broker uses.

export function makeToken(fields) {
  return {
    id: fields.id,
    symbol: fields.symbol,
    name: fields.name ?? fields.symbol,
    chain: fields.chain ?? "solana",
    source: fields.source ?? "sim",
    launchpad: fields.launchpad ?? null,
    createdAt: fields.createdAt ?? 0,
    stage: fields.stage ?? "new", // new | final | migrated | dead
    migratedAt: fields.migratedAt ?? null,
    curvePct: fields.curvePct ?? 0,
    priceUsd: fields.priceUsd ?? 0,
    mcapUsd: fields.mcapUsd ?? 0,
    liquidityUsd: fields.liquidityUsd ?? 0,
    athUsd: fields.priceUsd ?? 0,
    volume5mUsd: fields.volume5mUsd ?? 0,
    buys5m: fields.buys5m ?? 0,
    sells5m: fields.sells5m ?? 0,
    holders: fields.holders ?? null,
    top10Pct: fields.top10Pct ?? null,
    devPct: fields.devPct ?? null,
    sniperPct: fields.sniperPct ?? null,
    bundlePct: fields.bundlePct ?? null,
    insiderPct: fields.insiderPct ?? null,
    devSold: fields.devSold ?? false,
    rugged: fields.rugged ?? false,
    socials: fields.socials ?? { x: false, telegram: false, website: false },
    url: fields.url ?? null,
    links: fields.links ?? [], // social / website links (live), for Hermes play reading
    description: fields.description ?? "",
    origin: fields.origin ?? null, // simulator: the launch's play
    smartBuys: [], // [{t, wallet, usd}]
    history: [], // [{t, price}]
    flow: [], // [{t, buys, sells, vol}] per-second buckets (sim)
  };
}

/** Price impact (%) of trading `usd` against a constant-product pool with `liquidityUsd` total. */
export function impactPct(usd, liquidityUsd) {
  const reserve = Math.max(liquidityUsd / 2, 1);
  return ((1 + usd / reserve) ** 2 - 1) * 100;
}

export function recordPrice(token, t) {
  token.history.push({ t, price: token.priceUsd });
  if (token.priceUsd > token.athUsd) token.athUsd = token.priceUsd;
  // keep ~15 minutes of history
  while (token.history.length > 2 && token.history[0].t < t - 900)
    token.history.shift();
}
