// GMGN trading API, through the official gmgn-cli package's client (it signs requests
// locally; the signing key never leaves this computer).
//
// Credentials are NOT in this app's .env. You set them once, yourself, in your own
// terminal with `gmgn-cli config` and `gmgn-cli config --apply` (hidden input). They live
// in ~/.config/gmgn/.env, which this module reads only to sign requests.
//
// Note: GMGN trades from the wallet bound to your GMGN API key, which you fund on gmgn.ai.

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const GMGN_HOST = "https://openapi.gmgn.ai";
export const GMGN_ENV = join(homedir(), ".config", "gmgn", ".env");
export const GMGN_NATIVE = "0x0000000000000000000000000000000000000000"; // ETH on base (GMGN's table)

/** Read GMGN_API_KEY / GMGN_PRIVATE_KEY from the shell env or ~/.config/gmgn/.env. */
export function readGmgnCredentials(env = process.env, file = GMGN_ENV) {
  const out = {
    apiKey: env.GMGN_API_KEY || "",
    privateKeyPem: env.GMGN_PRIVATE_KEY || "",
  };
  if ((!out.apiKey || !out.privateKeyPem) && existsSync(file)) {
    const parsed = parseEnv(readFileSync(file, "utf8"));
    out.apiKey ||= parsed.GMGN_API_KEY ?? "";
    out.privateKeyPem ||= parsed.GMGN_PRIVATE_KEY ?? "";
  }
  out.privateKeyPem = out.privateKeyPem.replace(/\\n/g, "\n");
  return out;
}

/** Minimal .env parser for the two GMGN keys (handles quoted multi-line values). */
export function parseEnv(text) {
  const out = {};
  const re =
    /^\s*(GMGN_API_KEY|GMGN_PRIVATE_KEY)\s*=\s*("([\s\S]*?)"|'([\s\S]*?)'|[^\r\n]*)/gm;
  for (const m of text.matchAll(re)) out[m[1]] = (m[3] ?? m[4] ?? m[2]).trim();
  return out;
}

/**
 * GMGN condition orders that mirror our exit settings, attached to the buy so GMGN
 * itself sells: take profit, stop loss and a trailing take profit ("drawdown").
 */
export function conditionOrdersFor(cfg) {
  const orders = [
    {
      order_type: "profit_stop",
      side: "sell",
      price_scale: String(cfg.takeProfitPct),
      sell_ratio: "100",
    },
    {
      order_type: "loss_stop",
      side: "sell",
      price_scale: String(cfg.stopLossPct),
      sell_ratio: "100",
    },
  ];
  if (cfg.drawdownArmPct > 0 && cfg.drawdownPct > 0)
    orders.push({
      order_type: "profit_stop_trace",
      side: "sell",
      price_scale: String(cfg.drawdownArmPct),
      drawdown_rate: String(cfg.drawdownPct),
      sell_ratio: "100",
    });
  return orders;
}

/** Slippage as GMGN wants it: whole percent 0-100. */
export const gmgnSlippage = (bps) =>
  Math.max(1, Math.min(100, Math.round(bps / 100)));

export class Gmgn {
  /** @param {{client?: object, creds?: object, chain?: string, sleepFn?: Function}} opts */
  constructor({ client, creds, chain = "base", sleepFn } = {}) {
    this.chain = chain;
    this.creds = creds ?? readGmgnCredentials();
    this._client = client ?? null;
    this.sleepFn = sleepFn ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  get hasApiKey() {
    return Boolean(this.creds.apiKey);
  }

  get canTrade() {
    return Boolean(this.creds.apiKey && this.creds.privateKeyPem);
  }

  async client() {
    if (this._client) return this._client;
    if (!this.hasApiKey)
      throw new Error(
        "GMGN API key not set up. Run `npx gmgn-cli config`, then `npx gmgn-cli config --apply` in your own terminal.",
      );
    const { OpenApiClient } =
      await import("gmgn-cli/dist/client/OpenApiClient.js");
    this._client = new OpenApiClient({
      apiKey: this.creds.apiKey,
      privateKeyPem: this.creds.privateKeyPem || undefined,
      host: GMGN_HOST,
    });
    return this._client;
  }

  /** Quote: needs only the API key. */
  async quote({ from, inputToken, outputToken, amount, slippageBps }) {
    const c = await this.client();
    const q = await c.quoteOrder(
      this.chain,
      from.toLowerCase(),
      inputToken,
      outputToken,
      amount.toString(),
      gmgnSlippage(slippageBps),
    );
    return {
      amountOut: BigInt(q.output_amount),
      minOut: q.min_output_amount ? BigInt(q.min_output_amount) : undefined,
      via: "GMGN",
    };
  }

  /** Submit a swap and wait until GMGN reports it confirmed, failed or expired. */
  async swap(params, { timeoutMs = 60_000 } = {}) {
    if (!this.canTrade)
      throw new Error(
        "GMGN signing key missing. Run `npx gmgn-cli config --apply` in your own terminal.",
      );
    const c = await this.client();
    const body = {
      chain: this.chain,
      from_address: params.from.toLowerCase(),
      input_token: params.inputToken,
      output_token: params.outputToken,
      slippage: gmgnSlippage(params.slippageBps),
    };
    if (params.percent !== undefined) {
      body.input_amount = "0";
      body.input_amount_bps = String(Math.round(params.percent * 100));
    } else body.input_amount = params.amount.toString();
    if (params.conditionOrders?.length) {
      body.condition_orders = params.conditionOrders;
      body.sell_ratio_type = "hold_amount";
    }
    let r = await c.swap(body);
    const deadline = Date.now() + timeoutMs;
    while (
      r &&
      !["confirmed", "failed", "expired"].includes(r.status) &&
      Date.now() < deadline
    ) {
      await this.sleepFn(1000);
      r = { ...r, ...(await c.queryOrder(r.order_id, this.chain)) };
    }
    if (r?.status !== "confirmed")
      throw new Error(
        `GMGN order ${r?.order_id ?? "?"} ${r?.status ?? "no reply"}${r?.error_status ? `: ${r.error_status}` : ""}`,
      );
    return {
      orderId: r.order_id,
      hash: r.hash,
      strategyOrderId: r.strategy_order_id,
      inputAmount: r.report?.input_amount
        ? BigInt(r.report.input_amount)
        : undefined,
      outputAmount: r.report?.output_amount
        ? BigInt(r.report.output_amount)
        : undefined,
    };
  }

  async userInfo() {
    const c = await this.client();
    return c.getUserInfo();
  }
}
