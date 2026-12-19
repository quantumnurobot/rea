// Play Finder: research agent. Give it a token or a dev wallet; it unravels the
// "play" around it and writes a CSV, so you can decide whether a dev is worth arming:
//   token -> creator (dev wallet) -> who funded the dev (the operator)
//   operator -> every other wallet it funded -> every token those wallets created
//   each token -> launch time, top pool, how far it ran in its first 1/5/15/60 minutes
// It ends with a WATCH_OPERATORS line you can paste into .env.
// Read-only: it never signs anything.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { formatEther, getAddress, isAddress } from "viem";
import { API } from "../config.mjs";
import { ERC20 } from "../lib/abi.mjs";
import { getJson } from "../lib/http.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ZERO = "0x0000000000000000000000000000000000000000";

export class PlayFinder {
  constructor({
    cfg,
    client,
    fetchJson = getJson,
    log = console.log,
    sleepFn = sleep,
  }) {
    Object.assign(this, { cfg, client, fetchJson, log, sleepFn });
  }

  async explorer(params) {
    const q = new URLSearchParams(params);
    if (this.cfg.explorerKey) q.set("apikey", this.cfg.explorerKey);
    const sep = this.cfg.explorerApi.includes("?") ? "&" : "?";
    const r = await this.fetchJson(`${this.cfg.explorerApi}${sep}${q}`, {
      timeoutMs: 15000,
    });
    if (!r.json)
      throw new Error(
        `explorer unreachable (${r.error ?? r.status}). Set EXPLORER_API_URL / EXPLORER_API_KEY.`,
      );
    return Array.isArray(r.json.result) ? r.json.result : [];
  }

  txlist(address, sort = "asc", offset = 200) {
    return this.explorer({
      module: "account",
      action: "txlist",
      address,
      sort,
      page: "1",
      offset: String(offset),
    });
  }

  async creatorOf(token) {
    const gp = await this.fetchJson(
      `${API.goplus}?contract_addresses=${token}`,
      { timeoutMs: 8000 },
    );
    const c = gp.json?.result?.[token.toLowerCase()]?.creator_address;
    if (c && isAddress(c)) return getAddress(c);
    const rows = await this.explorer({
      module: "contract",
      action: "getcontractcreation",
      contractaddresses: token,
    });
    const r = rows[0];
    return r?.contractCreator && isAddress(r.contractCreator)
      ? getAddress(r.contractCreator)
      : null;
  }

  /** First wallet that sent ETH to `wallet`, and how much. */
  async funderOf(wallet) {
    const txs = await this.txlist(wallet, "asc", 50);
    const first = txs.find(
      (t) =>
        t.to?.toLowerCase() === wallet.toLowerCase() &&
        BigInt(t.value || 0) > 0n,
    );
    return first
      ? {
          funder: getAddress(first.from),
          valueWei: BigInt(first.value),
          time: Number(first.timeStamp),
        }
      : null;
  }

  /** Wallets `operator` sent ETH to (newest first). */
  async fundedBy(operator, limit = 25) {
    const txs = await this.txlist(operator, "desc", 300);
    const out = new Map();
    for (const t of txs) {
      if (
        t.from?.toLowerCase() !== operator.toLowerCase() ||
        !t.to ||
        BigInt(t.value || 0) === 0n
      )
        continue;
      const to = getAddress(t.to);
      if (!out.has(to))
        out.set(to, {
          wallet: to,
          valueWei: BigInt(t.value),
          time: Number(t.timeStamp),
        });
      if (out.size >= limit) break;
    }
    return [...out.values()];
  }

  /** Tokens a wallet created: plain deployments plus tokens minted to it. */
  async tokensCreatedBy(wallet) {
    const txs = await this.txlist(wallet, "asc", 300);
    const tokens = new Map();
    for (const t of txs)
      if (
        t.from?.toLowerCase() === wallet.toLowerCase() &&
        t.contractAddress &&
        isAddress(t.contractAddress)
      )
        tokens.set(getAddress(t.contractAddress), Number(t.timeStamp));
    const mints = await this.explorer({
      module: "account",
      action: "tokentx",
      address: wallet,
      sort: "asc",
      page: "1",
      offset: "200",
    });
    for (const m of mints)
      if (
        m.from === ZERO &&
        isAddress(m.contractAddress) &&
        !tokens.has(getAddress(m.contractAddress))
      )
        tokens.set(getAddress(m.contractAddress), Number(m.timeStamp));
    return [...tokens.entries()].map(([token, time]) => ({ token, time }));
  }

  async tokenInfo(token) {
    const read = (fn) =>
      this.client
        .readContract({ address: token, abi: ERC20, functionName: fn })
        .catch(() => "");
    const [name, symbol] = await Promise.all([read("name"), read("symbol")]);
    return { name: String(name), symbol: String(symbol) };
  }

  /** How far the token ran from its first traded minute (GeckoTerminal, 1-minute candles). */
  async runUp(token) {
    const t = await this.fetchJson(
      `${API.geckoterminal}/tokens/${token}?include=top_pools`,
      { timeoutMs: 10000 },
    );
    await this.sleepFn(2100); // GeckoTerminal public limit: ~30 calls a minute
    const attrs = t.json?.data?.attributes ?? {};
    const pool = t.json?.data?.relationships?.top_pools?.data?.[0]?.id?.replace(
      /^base_/,
      "",
    );
    const out = { fdvUsd: num(attrs.fdv_usd), pool: pool ?? "" };
    if (!pool) return out;
    const o = await this.fetchJson(
      `${API.geckoterminal}/pools/${pool}/ohlcv/minute?aggregate=1&limit=1000&currency=usd&token=${token}`,
      { timeoutMs: 10000 },
    );
    await this.sleepFn(2100);
    const candles = (o.json?.data?.attributes?.ohlcv_list ?? [])
      .slice()
      .sort((a, b) => a[0] - b[0]);
    Object.assign(out, peaks(candles));
    return out;
  }

  async run(target, { maxWallets = 15, maxTokens = 25 } = {}) {
    if (!isAddress(target)) throw new Error(`"${target}" is not an address`);
    target = getAddress(target);
    const code = await this.client
      .getCode({ address: target })
      .catch(() => undefined);
    const isContract = Boolean(code && code !== "0x");
    this.log(
      `Play Finder: ${target} looks like a ${isContract ? "token/contract" : "wallet"}`,
    );
    const dev = isContract ? await this.creatorOf(target) : target;
    if (!dev) throw new Error("could not find who created this token");
    this.log(`  dev wallet: ${dev}`);
    const fund = await this.funderOf(dev);
    const operator = fund?.funder ?? null;
    this.log(
      operator
        ? `  funded first by: ${operator} with ${formatEther(fund.valueWei)} ETH`
        : "  no funding source found",
    );
    let wallets = [{ wallet: dev, valueWei: fund?.valueWei ?? 0n }];
    if (operator) {
      const siblings = await this.fundedBy(operator, maxWallets);
      for (const s of siblings) if (s.wallet !== dev) wallets.push(s);
    }
    wallets = wallets.slice(0, maxWallets);
    this.log(
      `  checking ${wallets.length} wallet(s) funded by the same source…`,
    );
    const rows = [];
    for (const w of wallets) {
      const created = await this.tokensCreatedBy(w.wallet).catch(() => []);
      for (const c of created) {
        if (rows.length >= maxTokens) break;
        const info = await this.tokenInfo(c.token);
        const run = await this.runUp(c.token).catch(() => ({}));
        rows.push({
          token: c.token,
          symbol: info.symbol,
          name: info.name,
          dev: w.wallet,
          devFundingEth: formatEther(w.valueWei ?? 0n),
          created: c.time ? new Date(c.time * 1000).toISOString() : "",
          ...run,
        });
        this.log(
          `    ${info.symbol || "?"} ${c.token} · peak 5m ${fmtPct(run.peak5m)} · 60m ${fmtPct(run.peak60m)}`,
        );
      }
    }
    const fundings = wallets
      .filter((w) => w.wallet !== dev || fund)
      .map((w) => w.valueWei)
      .filter((v) => v > 0n);
    const suggestion =
      operator && fundings.length ? suggestOperator(operator, fundings) : "";
    const file = this.writeCsv(target, rows);
    return { target, dev, operator, rows, file, suggestion };
  }

  writeCsv(target, rows) {
    mkdirSync(this.cfg.dataDir, { recursive: true });
    const file = join(
      this.cfg.dataDir,
      `play-${target.slice(0, 10)}-${new Date().toISOString().slice(0, 10)}.csv`,
    );
    const cols = [
      "token",
      "symbol",
      "name",
      "dev",
      "devFundingEth",
      "created",
      "pool",
      "fdvUsd",
      "startPrice",
      "peak1m",
      "peak5m",
      "peak15m",
      "peak60m",
      "athPct",
    ];
    const esc = (v) =>
      v === undefined || v === null
        ? ""
        : /[",\n]/.test(String(v))
          ? `"${String(v).replace(/"/g, '""')}"`
          : String(v);
    writeFileSync(
      file,
      [
        cols.join(","),
        ...rows.map((r) => cols.map((c) => esc(r[c])).join(",")),
      ].join("\n") + "\n",
    );
    return file;
  }
}

const num = (v) =>
  v === null || v === undefined || v === "" ? undefined : Number(v);
const fmtPct = (x) =>
  x === undefined ? "?" : `${x >= 0 ? "+" : ""}${x.toFixed(0)}%`;

/** Peaks (% above the first minute's open) within 1, 5, 15 and 60 minutes, and overall. */
export function peaks(candles) {
  if (!candles.length) return {};
  const [t0, open] = candles[0];
  const start = Number(open);
  if (!(start > 0)) return {};
  const within = (min) => {
    const hi = candles
      .filter((c) => c[0] - t0 < min * 60)
      .reduce((m, c) => Math.max(m, Number(c[2])), 0);
    return ((hi - start) / start) * 100;
  };
  const ath = candles.reduce((m, c) => Math.max(m, Number(c[2])), 0);
  return {
    startPrice: start,
    peak1m: within(1),
    peak5m: within(5),
    peak15m: within(15),
    peak60m: within(60),
    athPct: ((ath - start) / start) * 100,
  };
}

/** A WATCH_OPERATORS entry covering the amounts this operator has sent, with 50% margin. */
export function suggestOperator(operator, amountsWei) {
  const min = amountsWei.reduce((a, b) => (b < a ? b : a));
  const max = amountsWei.reduce((a, b) => (b > a ? b : a));
  const lo = Number(formatEther(min)) * 0.5;
  const hi = Number(formatEther(max)) * 1.5;
  const f = (x) => String(Number(x.toPrecision(3)));
  return `${operator}:${f(lo)}-${f(hi)}:fresh:play`;
}
