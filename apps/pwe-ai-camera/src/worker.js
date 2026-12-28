// Cloudflare entry point. One Durable Object does all the looking, so the
// day's spending limit holds however many windows ask.

import { DurableObject } from "cloudflare:workers";
import Anthropic from "@anthropic-ai/sdk";
import { handle, newState } from "./app.js";

export class Camera extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.shared = { fails: new Map(), busy: false };
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get("state")) || newState();
    });
  }

  fetch(req) {
    return handle(req, {
      env: this.env,
      state: this.state,
      save: () => this.ctx.storage.put("state", this.state),
      shared: this.shared,
      // An old picture is worthless, so a slow or failed look is not retried.
      client: () =>
        new Anthropic({
          apiKey: this.env.ANTHROPIC_API_KEY,
          timeout: 30_000,
          maxRetries: 0,
        }),
    });
  }
}

export default {
  fetch: (req, env) => env.CAMERA.get(env.CAMERA.idFromName("main")).fetch(req),
};
