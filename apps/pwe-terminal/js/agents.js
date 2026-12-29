// 🎯 PWE AI Agents snipe, in the browser and on the practice wallet only.
// A port of the PWE AI Agents playbook (apps/pwe-ai-agents, STRATEGY.md):
//   Funding Tracker  watches operator ("sprayer") wallets on Base; when one
//                    funds a fresh wallet inside your ETH range, that wallet is
//                    armed, and any token it creates is armed.
//   Launch Scout     falls back to brand-new pools when no play is armed.
//   Safety Guard     honeypot.is simulation + GoPlus contract flags + taxes.
//   Exit Manager     take profit, stop loss, drawdown (trailing), time limit.
// What a browser can't do: there is no public mempool on Base and the page
// can't stream blocks fast enough to race bots, so it finds pools through
// Blockscout + DEX Screener, seconds to minutes after launch. Real snipes
// need the local agents (node src/cli.mjs run), with their own key and caps.

export const AGENT_DEFAULTS = {
  takeProfitPct: 150,
  drawdownArmPct: 100,
  drawdownPct: 25,
  stopLossPct: 40,
  maxHoldSec: 600,
  maxBuyTaxPct: 10,
  maxSellTaxPct: 10,
  scout: true, // paper-snipe fresh launches when no play is armed
  scoutMaxAgeMin: 30,
  scoutMinLiqUsd: 3000,
};

export const BLOCKSCOUT = "https://base.blockscout.com/api/v2";
export const HONEYPOT = "https://api.honeypot.is/v2/IsHoneypot";
export const GOPLUS = "https://api.gopluslabs.io/api/v1/token_security/8453";
const ARM_TTL_MS = 2 * 3600_000;

const isAddr = (a) => /^0x[0-9a-fA-F]{40}$/.test(String(a || "").trim());
const lc = (a) => String(a || "").toLowerCase();

// ---------- Exit Manager (same rules as src/lib/exitRules.mjs) ----------
// pos.costEth can be any price unit: the entry price, with value the price now.
export function decideExit(pos, valueEth, nowSec, cfg) {
  const pnlPct =
    pos.costEth > 0 ? ((valueEth - pos.costEth) / pos.costEth) * 100 : 0;
  const peakPct = Math.max(pos.peakPct ?? pnlPct, pnlPct);
  const out = (reason) => ({ exit: true, reason, pnlPct, peakPct });
  if (pnlPct >= cfg.takeProfitPct)
    return out(`take profit +${pnlPct.toFixed(0)}%`);
  if (pnlPct <= -cfg.stopLossPct) return out(`stop loss ${pnlPct.toFixed(0)}%`);
  if (cfg.drawdownArmPct > 0 && peakPct >= cfg.drawdownArmPct) {
    const peakValue = pos.costEth * (1 + peakPct / 100);
    const fromPeak = ((valueEth - peakValue) / peakValue) * 100;
    if (fromPeak <= -cfg.drawdownPct)
      return out(
        `drawdown ${fromPeak.toFixed(0)}% from the +${peakPct.toFixed(0)}% peak`,
      );
  }
  if (cfg.maxHoldSec > 0 && nowSec - pos.openedAt >= cfg.maxHoldSec)
    return out(`time limit ${cfg.maxHoldSec}s`);
  return { exit: false, pnlPct, peakPct };
}

// Targets 1-3 of a snipe, as prices: a third, two thirds and all of the take
// profit. Replayed on recorded launches: closer targets won more trades but
// earned less a trade.
export const snipeTargets = (entry, cfg) =>
  entry > 0 && cfg?.takeProfitPct > 0
    ? [1 / 3, 2 / 3, 1].map((k) => entry * (1 + (k * cfg.takeProfitPct) / 100))
    : null;

// ---------- 🏁 Begin only ----------
// While Begin is on, Auto buys nothing but its own snipes. Your own buys (the
// button, voice) don't start with "Auto" and still work.
// 🏁 Begin buys only in a coin's first two minutes (Eugenius, 2026-12-26): in
// the simulator later buys lost most of the gain (tools/begin-sim.mjs).
export const BEGIN_MAX_AGE_MIN = 2;
export const SNIPE_WHY = "Auto · 🎯 Agents snipe";
export const mayBuyInBegin = (why) =>
  !String(why).startsWith("Auto") || String(why).startsWith(SNIPE_WHY);

// ---------- watch lists ----------
// "0xOperator:0.03-0.26:fresh:sprayer" per line or comma (the .env format).
export function parseOperators(text) {
  const out = [];
  for (const raw of String(text || "").split(/[\n,]+/)) {
    const [addr, range = "", ...flags] = raw.trim().split(":");
    if (!isAddr(addr)) continue;
    const [lo, hi] = range.split("-").map(Number);
    out.push({
      address: lc(addr),
      minEth: Number.isFinite(lo) ? lo : 0,
      maxEth: Number.isFinite(hi) ? hi : Infinity,
      freshOnly: flags.includes("fresh"),
      label: flags.filter((f) => f !== "fresh").join(" ") || "operator",
    });
  }
  return out;
}

export function parseAddresses(text) {
  return [
    ...new Set(
      String(text || "")
        .split(/[\s,]+/)
        .filter(isAddr)
        .map(lc),
    ),
  ];
}

// ---------- Safety Guard (same rules as src/lib/safety.mjs) ----------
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
  };
}

export function readGoPlus(json, token) {
  const r = json?.result?.[lc(token)];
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
  const tax = (v) =>
    v === "" || v === undefined ? undefined : Number(v) * 100;
  return {
    status: bad.length ? "fail" : "pass",
    why: bad.length ? `GoPlus: ${bad.join(", ")}` : "",
    warn,
    buyTax: tax(r.buy_tax),
    sellTax: tax(r.sell_tax),
  };
}

const maxDefined = (...v) => {
  const d = v.filter((x) => Number.isFinite(x));
  return d.length ? Math.max(...d) : undefined;
};

// pass: no check failed and at least one check could run.
export function verdict(c, cfg) {
  const reasons = [];
  const unknown = [];
  const notes = [];
  if (c.excluded) reasons.push("excluded (a PWE coin or on your list)");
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
  const ran = [c.honeypot, c.goplus].some((x) => x && x.status !== "unknown");
  if (!reasons.length && !ran) reasons.push("no safety check could run yet");
  return { pass: !reasons.length, reasons, unknown, notes, buyTax, sellTax };
}

export async function runGuard(token, cfg, { fetchFn = fetch, excluded } = {}) {
  const get = (url) =>
    fetchFn(url)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  const [hp, gp] = await Promise.all([
    get(`${HONEYPOT}?address=${token}&chainID=8453`),
    get(`${GOPLUS}?contract_addresses=${token}`),
  ]);
  return verdict(
    { honeypot: readHoneypot(hp), goplus: readGoPlus(gp, token), excluded },
    cfg,
  );
}

// ---------- Funding Tracker (Blockscout) ----------
const blockOf = (t) => Number(t.block_number ?? t.block ?? 0);
const weiToEth = (v) => Number(BigInt(v || "0")) / 1e18;
const tokenAddrOf = (t) => lc(t.token?.address_hash || t.token?.address);

export function createTracker({ fetchFn = fetch, store, now = Date.now } = {}) {
  const KEY = "pwe.agents.tracker";
  const st = store?.get(KEY, null) || { seen: {}, devs: {}, tokens: {} };
  const events = [];
  const save = () => store?.set(KEY, st);
  const log = (kind, text, extra = {}) => {
    events.unshift({ at: now(), kind, text, ...extra });
    events.length = Math.min(events.length, 30);
  };
  const get = async (path) => {
    const r = await fetchFn(`${BLOCKSCOUT}${path}`);
    if (!r.ok) throw new Error(`Blockscout ${r.status}`);
    return (await r.json())?.items || [];
  };
  const armToken = (token, why, by) => {
    if (st.tokens[token]) return;
    st.tokens[token] = { at: now(), why, by };
    log("token", `🎯 armed token ${token.slice(0, 8)}… (${why})`, { token });
  };

  async function isFresh(wallet, beforeBlock) {
    const txs = await get(`/addresses/${wallet}/transactions?filter=from`);
    return !txs.some(
      (t) => lc(t.from?.hash) === wallet && blockOf(t) < beforeBlock,
    );
  }

  async function checkCreator(addr, why, since, quoteTokens) {
    const txs = await get(`/addresses/${addr}/transactions?filter=from`);
    for (const t of txs) {
      const c = lc(t.created_contract?.hash);
      if (c && Date.parse(t.timestamp) >= since) armToken(c, why, addr);
    }
    // Launchpads (Clanker, Zora …) create the token inside a factory call and
    // send the dev an allocation: the first new ERC-20 it receives counts.
    const tr = await get(`/addresses/${addr}/token-transfers?type=ERC-20`);
    for (const t of tr) {
      const tok = tokenAddrOf(t);
      if (
        tok &&
        lc(t.to?.hash) === addr &&
        !quoteTokens.has(tok) &&
        Date.parse(t.timestamp) >= since
      )
        armToken(tok, why, addr);
    }
  }

  // One pass over every watched wallet. Returns the armed tokens.
  async function poll({
    operators,
    deployers,
    tokens,
    quoteTokens = new Set(),
  }) {
    const t0 = now();
    for (const tok of tokens) armToken(tok, "on your watch list", "you");
    for (const op of operators) {
      try {
        const txs = await get(
          `/addresses/${op.address}/transactions?filter=from`,
        );
        for (const t of txs) {
          const to = lc(t.to?.hash);
          if (!to || st.seen[t.hash] || t.created_contract) continue;
          if (t0 - Date.parse(t.timestamp) > ARM_TTL_MS) continue;
          st.seen[t.hash] = t0;
          const eth = weiToEth(t.value);
          if (eth < op.minEth || eth > op.maxEth) continue;
          if (op.freshOnly && !(await isFresh(to, blockOf(t)))) continue;
          st.devs[to] = {
            at: Date.parse(t.timestamp),
            by: op.address,
            eth,
            label: op.label,
          };
          log(
            "dev",
            `🔫 armed dev wallet ${to.slice(0, 8)}… (${op.label} sent ${eth.toFixed(3)} ETH)`,
            { wallet: to },
          );
        }
      } catch (err) {
        log("error", `Operator ${op.address.slice(0, 8)}…: ${err.message}`);
      }
    }
    for (const [dev, d] of Object.entries(st.devs)) {
      if (t0 - d.at > ARM_TTL_MS) {
        delete st.devs[dev];
        continue;
      }
      try {
        await checkCreator(
          dev,
          `dev wallet funded by ${d.label}`,
          d.at,
          quoteTokens,
        );
      } catch (err) {
        log("error", `Dev ${dev.slice(0, 8)}…: ${err.message}`);
      }
    }
    for (const dep of deployers)
      try {
        await checkCreator(dep, "known deployer", t0 - ARM_TTL_MS, quoteTokens);
      } catch (err) {
        log("error", `Deployer ${dep.slice(0, 8)}…: ${err.message}`);
      }
    for (const [tok, a] of Object.entries(st.tokens))
      if (t0 - a.at > ARM_TTL_MS && !tokens.includes(tok))
        delete st.tokens[tok];
    for (const [h, at] of Object.entries(st.seen))
      if (t0 - at > ARM_TTL_MS) delete st.seen[h];
    save();
    return armed();
  }

  const armed = () =>
    Object.entries(st.tokens).map(([token, a]) => ({ token, ...a }));
  const devs = () =>
    Object.entries(st.devs).map(([wallet, d]) => ({ wallet, ...d }));
  const disarm = (token) => {
    delete st.tokens[token];
    save();
  };
  return { poll, armed, devs, events, log, disarm };
}

export const RISK_NOTES = [
  "Not financial advice. Most new tokens go to zero, and many are built to trap snipers.",
  "Practice wallet only here. Real snipes need the local PWE AI Agents with your own hot wallet, small caps and dry-run first.",
  "Paper fills are an upper bound: real fills are worse, because bots in the same block pay big priority fees.",
  "Never snipe or front-run PWE's own coins: they are always excluded.",
  "An operator whose coins 'always run' may be using early snipers as exit liquidity.",
];
