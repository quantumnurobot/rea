// Cloudflare entry point. One Durable Object does all the reading, so the
// day's spending limit holds however many windows ask.

import { DurableObject } from "cloudflare:workers";
import { handle, newState } from "./app.js";

export class Reader extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.kept = new Map(); // readings: memory only, gone within minutes
    this.busy = new Map();
    this.fails = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get("state")) || newState();
    });
  }

  fetch(req) {
    return handle(req, {
      env: this.env,
      state: this.state,
      save: () => this.ctx.storage.put("state", this.state),
      kept: this.kept,
      busy: this.busy,
      fails: this.fails,
      fetcher: (...a) => fetch(...a),
    });
  }
}

export default {
  fetch: (req, env) => env.READER.get(env.READER.idFromName("main")).fetch(req),
};
