// Cloudflare entry point. One Durable Object holds the login and the one feed
// connection, and wakes itself every half minute to keep both alive.

import { DurableObject } from "cloudflare:workers";
import { handle } from "./app.js";
import { J7 } from "./j7.js";
import { Posts } from "./posts.js";

const TICK_MS = 30_000;

async function open(url) {
  const res = await fetch(url, { headers: { Upgrade: "websocket" } });
  const ws = res.webSocket;
  if (!ws) throw new Error(`J7 feed error ${res.status}`);
  const s = { send: (t) => ws.send(t), close: () => ws.close() };
  ws.addEventListener("message", (e) => s.onmessage?.(e.data));
  ws.addEventListener("close", () => s.onclose?.());
  ws.addEventListener("error", () => s.onclose?.());
  // After the caller has set its handlers, so the first message isn't lost.
  queueMicrotask(() => ws.accept());
  return s;
}

export class Reader extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.fails = new Map();
    this.j7 = new J7({
      open,
      fetcher: (...a) => fetch(...a),
      posts: new Posts(),
      store: {
        get: () => ctx.storage.get("j7"),
        set: async (r) => {
          await ctx.storage.put("j7", r);
          // On disk before the renewed login is used: losing it ends it.
          await ctx.storage.sync();
        },
      },
    });
  }

  async wake() {
    if ((await this.ctx.storage.getAlarm()) == null)
      await this.ctx.storage.setAlarm(Date.now());
  }

  async alarm() {
    // Set first: a failure below must not stop the reader.
    await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
    await this.j7.tick(this.env.ACCESS_CODE && this.env.J7_LOGIN);
  }

  async fetch(req) {
    await this.wake();
    return handle(req, { env: this.env, j7: this.j7, fails: this.fails });
  }
}

export default {
  fetch: (req, env) => env.READER.get(env.READER.idFromName("main")).fetch(req),
};
