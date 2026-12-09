// Trade Executor: the only agent that can move money. It buys what the Guard approved
// and sells what the Exit Manager asks for, inside hard limits:
//   - DRY_RUN (default) records paper trades and never signs anything
//   - BUY_ETH per trade, MAX_TOTAL_ETH at risk across open positions, MAX_OPEN_POSITIONS
//   - one buy per token, ever ("first buy only" + "token cap")
//   - DAILY_LOSS_LIMIT_ETH halts new buys for the rest of the day
//   - KEEP_FOR_GAS_ETH is never spent
import { formatEther, maxUint256, parseEther, parseGwei } from "viem";
import { BASE, isLive } from "../config.mjs";
import { ERC20 } from "../lib/abi.mjs";
import {
  canTradeDirect,
  directBuyTx,
  directQuoteBuy,
  directQuoteSell,
  directSellTx,
  minOutFor,
} from "../lib/dex.mjs";
import { kyberBuild, kyberQuote } from "../lib/kyber.mjs";

export class TradeExecutor {
  constructor({
    bus,
    cfg,
    client,
    walletClient = null,
    account = null,
    store,
    deps = {},
  }) {
    Object.assign(this, { bus, cfg, client, walletClient, account, store });
    this.live = isLive(cfg);
    this.deps = {
      kyberQuote,
      kyberBuild,
      directQuoteBuy: (l, a) => directQuoteBuy(client, l, a),
      directQuoteSell: (l, a) => directQuoteSell(client, l, a),
      ...deps,
    };
    this.pending = new Set();
    bus.on("approved", (m) =>
      this.buy(m.launch, m).catch((e) => this.fail("buy", m.launch, e)),
    );
  }

  fail(what, launch, e) {
    this.pending.delete(launch?.token);
    this.bus.say("trader", "error", {
      what,
      token: launch?.token,
      text: e.shortMessage ?? e.message,
    });
  }

  /** Why a buy may not happen right now, or "" if it may. */
  blocker(launch) {
    const s = this.store.state;
    this.store.rollDay();
    if (this.pending.has(launch.token)) return "buy already in flight";
    if (s.positions.some((p) => p.token === launch.token))
      return "already bought this token once";
    const open = this.store.open();
    if (open.length >= this.cfg.maxOpen)
      return `max ${this.cfg.maxOpen} open positions`;
    const atRisk = open.reduce((a, p) => a + p.costEth, 0);
    if (atRisk + this.cfg.buyEth > this.cfg.maxTotalEth + 1e-12)
      return `would put ${(atRisk + this.cfg.buyEth).toFixed(4)} ETH at risk (MAX_TOTAL_ETH ${this.cfg.maxTotalEth})`;
    if (s.realizedTodayEth <= -this.cfg.dailyLossEth)
      return `daily loss limit hit (${s.realizedTodayEth.toFixed(4)} ETH)`;
    return "";
  }

  async quoteBuy(launch, amountIn) {
    if (canTradeDirect(launch)) {
      try {
        return await this.deps.directQuoteBuy(launch, amountIn);
      } catch {
        /* pool may not be seeded yet; try the aggregator */
      }
    }
    return this.deps.kyberQuote({
      tokenIn: BASE.native,
      tokenOut: launch.token,
      amountIn,
    });
  }

  async buy(launch, meta = {}) {
    const why = this.blocker(launch);
    if (why) {
      this.bus.say("trader", "skipped", { token: launch.token, why });
      return null;
    }
    this.pending.add(launch.token);
    const amountIn = parseEther(String(this.cfg.buyEth));
    if (this.live) {
      const bal = await this.client.getBalance({
        address: this.account.address,
      });
      const keep = parseEther(String(this.cfg.keepGasEth));
      if (bal < amountIn + keep) {
        this.pending.delete(launch.token);
        this.bus.say("trader", "skipped", {
          token: launch.token,
          why: `wallet has ${formatEther(bal)} ETH, needs ${this.cfg.buyEth} + ${this.cfg.keepGasEth} for gas`,
        });
        return null;
      }
    }
    const q = await this.quoteBuy(launch, amountIn);
    const minOut = minOutFor(q.amountOut, this.cfg.slippageBps);
    let tokens = q.amountOut;
    let hash = null;
    if (this.live) {
      const req = q.routeSummary
        ? await this.deps.kyberBuild(q, {
            sender: this.account.address,
            slippageBps: this.cfg.slippageBps,
          })
        : directBuyTx(launch, {
            amountIn,
            minOut,
            recipient: this.account.address,
          });
      hash = await this.send(req);
      const receipt = await this.client.waitForTransactionReceipt({
        hash,
        timeout: 60_000,
      });
      if (receipt.status !== "success")
        throw new Error(`buy reverted (${hash})`);
      tokens = await this.client.readContract({
        address: launch.token,
        abi: ERC20,
        functionName: "balanceOf",
        args: [this.account.address],
      });
    }
    const pos = {
      id: `${launch.token}-${Date.now()}`,
      token: launch.token,
      launch,
      status: "open",
      mode: this.live ? "LIVE" : "DRY-RUN",
      costEth: this.cfg.buyEth,
      tokens: tokens.toString(),
      openedAt: Math.floor(Date.now() / 1000),
      peakPct: 0,
      via: q.via,
      buyTx: hash,
      verdict: meta.verdict
        ? {
            buyTax: meta.verdict.buyTax,
            sellTax: meta.verdict.sellTax,
            notes: meta.verdict.notes,
          }
        : undefined,
    };
    this.store.state.positions.push(pos);
    this.store.state.spentTodayEth += this.cfg.buyEth;
    this.store.save();
    this.pending.delete(launch.token);
    this.bus.say("trader", "bought", { position: pos });
    return pos;
  }

  /** What selling the whole position would return now, in ETH. */
  async valueEth(pos) {
    const amount = BigInt(pos.tokens);
    if (amount === 0n) return 0;
    if (canTradeDirect(pos.launch)) {
      try {
        const q = await this.deps.directQuoteSell(pos.launch, amount);
        return Number(q.amountOut) / 1e18;
      } catch {
        /* fall back */
      }
    }
    const q = await this.deps.kyberQuote({
      tokenIn: pos.token,
      tokenOut: BASE.native,
      amountIn: amount,
    });
    return Number(q.amountOut) / 1e18;
  }

  async sell(pos, reason, valueEth) {
    if (pos.status !== "open" || this.pending.has(pos.id)) return null;
    this.pending.add(pos.id);
    try {
      const amount = BigInt(pos.tokens);
      let got = valueEth ?? (await this.valueEth(pos));
      let hash = null;
      if (this.live) {
        let req;
        try {
          const q = await this.deps.kyberQuote({
            tokenIn: pos.token,
            tokenOut: BASE.native,
            amountIn: amount,
          });
          req = await this.deps.kyberBuild(q, {
            sender: this.account.address,
            slippageBps: this.cfg.slippageBps,
          });
          got = Number(q.amountOut) / 1e18;
        } catch (e) {
          if (!canTradeDirect(pos.launch)) throw e;
          const q = await this.deps.directQuoteSell(pos.launch, amount);
          req = directSellTx(pos.launch, {
            amountIn: amount,
            minOut: minOutFor(q.amountOut, this.cfg.slippageBps),
            recipient: this.account.address,
          });
          got = Number(q.amountOut) / 1e18;
        }
        await this.ensureAllowance(pos.token, req.to, amount);
        hash = await this.send(req);
        const receipt = await this.client.waitForTransactionReceipt({
          hash,
          timeout: 60_000,
        });
        if (receipt.status !== "success")
          throw new Error(`sell reverted (${hash})`);
      }
      pos.status = "closed";
      pos.closedAt = Math.floor(Date.now() / 1000);
      pos.exitReason = reason;
      pos.proceedsEth = got;
      pos.pnlEth = got - pos.costEth;
      pos.sellTx = hash;
      this.store.rollDay();
      this.store.state.realizedTodayEth += pos.pnlEth;
      this.store.save();
      this.bus.say("trader", "sold", { position: pos });
      return pos;
    } finally {
      this.pending.delete(pos.id);
    }
  }

  async ensureAllowance(token, spender, amount) {
    const have = await this.client.readContract({
      address: token,
      abi: ERC20,
      functionName: "allowance",
      args: [this.account.address, spender],
    });
    if (have >= amount) return;
    const hash = await this.walletClient.writeContract({
      address: token,
      abi: ERC20,
      functionName: "approve",
      args: [spender, maxUint256],
    });
    await this.client.waitForTransactionReceipt({ hash, timeout: 60_000 });
  }

  /** Sign and send. Refuses outright unless every live switch is on. */
  async send(req) {
    if (!this.live || !this.walletClient)
      throw new Error("refusing to send: not in live mode");
    return this.walletClient.sendTransaction({
      to: req.to,
      data: req.data,
      value: req.value ?? 0n,
      maxPriorityFeePerGas: parseGwei(String(this.cfg.priorityGwei)),
    });
  }
}
