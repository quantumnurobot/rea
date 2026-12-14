// Safety Guard rules. Pure functions: given what the checks returned, decide pass/fail.
// A check can PASS, FAIL (with a reason) or be UNKNOWN (service down, token too new).

/** Normalise a honeypot.is v2 reply. */
export function readHoneypot(json) {
  if (!json || typeof json !== "object")
    return { status: "unknown", why: "honeypot.is: no reply" };
  if (json.honeypotResult?.isHoneypot === true)
    return {
      status: "fail",
      why: `honeypot.is: honeypot (${json.honeypotResult.honeypotReason ?? "sell fails"})`,
    };
  if (json.simulationSuccess !== true)
    return { status: "unknown", why: "honeypot.is: simulation did not run" };
  const r = json.simulationResult ?? {};
  return {
    status: "pass",
    buyTax: Number(r.buyTax ?? 0),
    sellTax: Number(r.sellTax ?? 0),
    risk: json.summary?.risk,
    flags: (json.flags ?? json.summary?.flags ?? []).map((f) =>
      typeof f === "string" ? f : (f.flag ?? f.description),
    ),
    liquidityUsd: Number(json.pair?.liquidity ?? NaN),
  };
}

/** Normalise a GoPlus token_security reply for one address. */
export function readGoPlus(json, token) {
  const r = json?.result?.[String(token).toLowerCase()];
  if (!r) return { status: "unknown", why: "GoPlus: token not indexed yet" };
  const yes = (k) => r[k] === "1";
  const bad = [];
  if (yes("is_honeypot")) bad.push("honeypot");
  if (yes("cannot_sell_all")) bad.push("cannot sell all");
  if (yes("cannot_buy")) bad.push("cannot buy");
  if (yes("hidden_owner")) bad.push("hidden owner");
  if (yes("can_take_back_ownership")) bad.push("owner can take back ownership");
  if (yes("owner_change_balance")) bad.push("owner can change balances");
  if (yes("selfdestruct")) bad.push("self-destruct");
  if (yes("transfer_pausable")) bad.push("transfers can be paused");
  if (yes("slippage_modifiable")) bad.push("tax can be changed");
  if (yes("is_blacklisted")) bad.push("has a blacklist");
  const warn = [];
  if (yes("is_mintable")) warn.push("mintable");
  if (yes("is_proxy")) warn.push("upgradeable proxy");
  if (r.is_open_source === "0") warn.push("source not verified");
  return {
    status: bad.length ? "fail" : "pass",
    why: bad.length ? `GoPlus: ${bad.join(", ")}` : "",
    warn,
    buyTax:
      r.buy_tax === "" || r.buy_tax === undefined
        ? undefined
        : Number(r.buy_tax) * 100,
    sellTax:
      r.sell_tax === "" || r.sell_tax === undefined
        ? undefined
        : Number(r.sell_tax) * 100,
  };
}

/**
 * Combine the checks.
 * @param {{honeypot, goplus, liquidityEth?: number, excluded?: boolean}} c
 */
export function verdict(c, cfg) {
  const reasons = [];
  const unknown = [];
  const notes = [];
  if (c.excluded) reasons.push("on your EXCLUDE_TOKENS list");
  for (const check of [c.honeypot, c.goplus]) {
    if (!check) continue;
    if (check.status === "fail") reasons.push(check.why);
    else if (check.status === "unknown") unknown.push(check.why);
    if (check.warn?.length) notes.push(...check.warn);
  }
  const buyTax = maxDefined(c.honeypot?.buyTax, c.goplus?.buyTax);
  const sellTax = maxDefined(c.honeypot?.sellTax, c.goplus?.sellTax);
  if (buyTax !== undefined && buyTax > cfg.maxBuyTaxPct)
    reasons.push(`buy tax ${buyTax.toFixed(1)}% > ${cfg.maxBuyTaxPct}%`);
  if (sellTax !== undefined && sellTax > cfg.maxSellTaxPct)
    reasons.push(`sell tax ${sellTax.toFixed(1)}% > ${cfg.maxSellTaxPct}%`);
  if (c.liquidityEth === undefined || Number.isNaN(c.liquidityEth))
    unknown.push("pool liquidity unknown");
  else if (c.liquidityEth < cfg.minLiquidityEth)
    reasons.push(
      `liquidity ${c.liquidityEth.toFixed(3)} ETH < ${cfg.minLiquidityEth} ETH`,
    );
  const sellChecked = [c.honeypot, c.goplus].some((x) => x?.status === "pass");
  if (!sellChecked) unknown.push("nobody confirmed the token can be sold");
  const pass =
    reasons.length === 0 &&
    (unknown.length === 0 || cfg.allowUnknownChecks) &&
    (sellChecked || cfg.allowUnknownChecks);
  return { pass, reasons, unknown, notes, buyTax, sellTax };
}

function maxDefined(a, b) {
  const xs = [a, b].filter((x) => typeof x === "number" && Number.isFinite(x));
  return xs.length ? Math.max(...xs) : undefined;
}
