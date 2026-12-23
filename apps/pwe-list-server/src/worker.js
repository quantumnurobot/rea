// Cloudflare entry point. One Durable Object holds the record and wakes itself
// every 35 seconds, so there is a single collector however many people ask.

import { DurableObject } from "cloudflare:workers";
import { handle } from "./app.js";
import { newState, step, STEP_MS } from "./collect.js";
import { askWhop } from "./license.js";
import * as market from "./market.js";

const PER_ROW = 500; // wallets per stored value, to stay under its size limit

export class Collector extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.fails = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.state = newState();
      const head = await ctx.storage.get("head");
      if (!head) return;
      const { parts, ...rest } = head;
      const wallets = {};
      for (let i = 0; i < parts; i++)
        Object.assign(wallets, await ctx.storage.get(`wallets:${i}`));
      this.state = { ...this.state, ...rest };
      this.state.book.wallets = wallets;
    });
  }

  async save() {
    const { book, ...rest } = this.state;
    const all = Object.entries(book.wallets);
    const parts = Math.ceil(all.length / PER_ROW);
    await this.ctx.storage.transaction(async (t) => {
      const had = (await t.get("head"))?.parts || 0;
      for (let i = 0; i < parts; i++)
        await t.put(
          `wallets:${i}`,
          Object.fromEntries(all.slice(i * PER_ROW, (i + 1) * PER_ROW)),
        );
      for (let i = parts; i < had; i++) await t.delete(`wallets:${i}`);
      await t.put("head", {
        ...rest,
        book: { coins: book.coins, wallets: {} },
        parts,
      });
    });
  }

  async wake() {
    if ((await this.ctx.storage.getAlarm()) == null)
      await this.ctx.storage.setAlarm(Date.now() + 1_000);
  }

  async alarm() {
    // Set first: a failure below must not stop the collector.
    await this.ctx.storage.setAlarm(Date.now() + STEP_MS);
    if (!this.env.COINGECKO_KEY) {
      this.state.problem = "no data key yet";
      return;
    }
    const key = this.env.COINGECKO_KEY;
    await step(
      this.state,
      {
        pools: () => market.pools(key),
        trades: (pool, token, min) => market.trades(pool, token, min, key),
      },
      {
        excludeTokens: this.env.EXCLUDE_TOKENS,
        excludeWallets: this.env.EXCLUDE_WALLETS,
      },
    );
    await this.save();
  }

  async fetch(req) {
    const { storage } = this.ctx;
    return handle(req, {
      env: this.env,
      state: this.state,
      fails: this.fails,
      licenses: {
        get: (id) => storage.get(`key:${id}`),
        set: (id, r) => storage.put(`key:${id}`, r),
      },
      ask: (key) => {
        if (!this.env.WHOP_API_KEY || !this.env.WHOP_PRODUCT)
          throw new Error("Whop is not set up");
        return askWhop(key, {
          apiKey: this.env.WHOP_API_KEY,
          product: this.env.WHOP_PRODUCT,
        });
      },
    });
  }
}

const one = (env) => env.COLLECTOR.get(env.COLLECTOR.idFromName("main"));
export default {
  fetch: (req, env) => one(env).fetch(req),
  scheduled: (_event, env, ctx) => ctx.waitUntil(one(env).wake()),
};
