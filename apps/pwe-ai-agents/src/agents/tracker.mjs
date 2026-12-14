// Funding Tracker: the "anticipate the launch" agent.
//  1. Operator wallets ("sprayers"): when one sends ETH inside your min-max range to a
//     fresh wallet, that wallet is armed as the next dev wallet.
//  2. Armed dev wallets and WATCH_DEPLOYERS: any token they create is armed, so the
//     moment a pool for it appears the Scout hands it straight to the Guard.
//  3. Plain deployers: the address of their next contracts is predicted from their nonce.
import { getAddress, toEventSelector } from "viem";
import { EVENTS } from "../lib/abi.mjs";
import {
  flattenCalls,
  fundingMatches,
  predictDeployments,
} from "../lib/funding.mjs";

const ARM_TTL_MS = 48 * 3600 * 1000;
const transferTopic = toEventSelector(EVENTS.transfer);
const ZERO_TOPIC =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

export class FundingTracker {
  constructor({ bus, cfg, client, store, now = () => Date.now() }) {
    Object.assign(this, { bus, cfg, client, store, now });
    this.stopFn = null;
    this.traceWorks = true;
  }

  get active() {
    return (
      this.cfg.operators.length ||
      this.cfg.watchDeployers.length ||
      this.store.state.armedWallets.length
    );
  }

  armWallet(address, why) {
    const a = getAddress(address);
    const list = this.store.state.armedWallets;
    if (list.some((w) => w.address === a)) return;
    list.push({ address: a, why, at: this.now() });
    this.store.save();
    this.bus.say("tracker", "armed-wallet", { address: a, why });
  }

  armToken(token, why) {
    const t = getAddress(token);
    const list = this.store.state.armedTokens;
    if (list.some((x) => x.token === t)) return;
    list.push({ token: t, why, at: this.now() });
    this.store.save();
    this.bus.say("tracker", "armed-token", { token: t, why });
  }

  prune() {
    const cut = this.now() - ARM_TTL_MS;
    const s = this.store.state;
    s.armedWallets = s.armedWallets.filter((w) => w.at >= cut);
    s.armedTokens = s.armedTokens.filter((w) => w.at >= cut);
  }

  async predictFromDeployers() {
    for (const d of this.cfg.watchDeployers) {
      try {
        const nonce = await this.client.getTransactionCount({ address: d });
        for (const addr of predictDeployments(d, nonce, 3))
          this.armToken(
            addr,
            `predicted next contract of deployer ${d.slice(0, 10)}`,
          );
      } catch (e) {
        this.bus.say("tracker", "warn", {
          text: `nonce for ${d}: ${e.shortMessage ?? e.message}`,
        });
      }
    }
  }

  /** ETH transfers inside a transaction, internal ones included when the RPC can trace. */
  async transfersIn(tx) {
    const direct =
      tx.value > 0n && tx.to
        ? [{ from: tx.from, to: tx.to, value: tx.value }]
        : [];
    if (!tx.input || tx.input === "0x" || !this.traceWorks) return direct;
    try {
      const trace = await this.client.request({
        method: "debug_traceTransaction",
        params: [tx.hash, { tracer: "callTracer" }],
      });
      return flattenCalls(trace);
    } catch {
      this.traceWorks = false;
      this.bus.say("tracker", "warn", {
        text: "this RPC cannot trace transactions, so transfers made through a contract are not seen. Use an RPC with debug_traceTransaction (Alchemy, QuickNode, Chainstack) to catch 'contract mode' operators.",
      });
      return direct;
    }
  }

  async isFresh(address) {
    const n = await this.client.getTransactionCount({ address });
    return n === 0;
  }

  /** Look at one block's transactions. */
  async onBlock(block) {
    const ops = this.cfg.operators;
    const armed = new Set(this.store.state.armedWallets.map((w) => w.address));
    const deployers = new Set(this.cfg.watchDeployers);
    for (const tx of block.transactions ?? []) {
      if (typeof tx === "string") continue;
      const from = getAddress(tx.from);
      const op = ops.find((o) => o.address === from);
      if (op) {
        for (const tr of await this.transfersIn(tx)) {
          if (getAddress(tr.from) !== op.address) continue;
          const fresh = await this.isFresh(tr.to).catch(() => false);
          if (fundingMatches(op, tr, fresh))
            this.armWallet(
              tr.to,
              `funded by ${op.label} (${Number(tr.value) / 1e18} ETH)`,
            );
        }
      }
      if (armed.has(from) || deployers.has(from))
        await this.tokensFrom(tx, from);
    }
  }

  /** Tokens a watched wallet just created: a deployed contract, or a fresh mint. */
  async tokensFrom(tx, from) {
    let receipt;
    try {
      receipt = await this.client.getTransactionReceipt({ hash: tx.hash });
    } catch {
      return;
    }
    if (receipt.status !== "success") return;
    if (receipt.contractAddress)
      this.armToken(
        receipt.contractAddress,
        `deployed by ${from.slice(0, 10)}`,
      );
    for (const log of receipt.logs) {
      // ERC-20 Transfer from the zero address = a mint, i.e. a token being born.
      if (
        log.topics[0] === transferTopic &&
        log.topics[1] === ZERO_TOPIC &&
        log.topics.length === 3
      )
        this.armToken(log.address, `minted in a tx from ${from.slice(0, 10)}`);
    }
    // A watched deployer used up a nonce: predict again.
    if (this.cfg.watchDeployers.includes(from))
      await this.predictFromDeployers();
  }

  async start() {
    this.prune();
    if (!this.active) {
      this.bus.say("tracker", "info", {
        text: "no operators or deployers to watch (set WATCH_OPERATORS / WATCH_DEPLOYERS)",
      });
      return;
    }
    await this.predictFromDeployers();
    this.stopFn = this.client.watchBlocks({
      includeTransactions: true,
      onBlock: (b) =>
        this.onBlock(b).catch((e) =>
          this.bus.say("tracker", "warn", { text: e.message }),
        ),
      onError: (e) =>
        this.bus.say("tracker", "warn", { text: e.shortMessage ?? e.message }),
    });
    this.bus.say("tracker", "info", {
      text: `watching ${this.cfg.operators.length} operator(s), ${this.cfg.watchDeployers.length} deployer(s), ${this.store.state.armedWallets.length} armed wallet(s)`,
    });
  }

  stop() {
    this.stopFn?.();
  }
}
