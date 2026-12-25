// The HTTP side, all behind the access code:
//   GET  /v1/read?c=<contract>.<ticker>&c=…   state and counts, 30 coins
//   POST /v1/stop, /v1/start                  the kill switch
// The J7 login never appears in an answer.

import { checkCode, corsHeaders } from "../../pwe-x-server/src/gate.js";

const MAX_COINS = 30;
const MINT = /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/;

// ctx: { env, j7, fails: Map, now }
export async function handle(req, ctx) {
  const { env, j7 } = ctx;
  const headers = {
    ...corsHeaders(req.headers.get("Origin"), env.ALLOWED_ORIGINS, "GET, POST"),
    "Cache-Control": "no-store",
  };
  const json = (body, status = 200) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  const now = ctx.now ?? Date.now();
  const url = new URL(req.url);
  if (!env.ACCESS_CODE) return json({ error: "setup" }, 503);
  const no = await checkCode(req, env.ACCESS_CODE, ctx.fails, now);
  if (no) return json({ error: no }, no === "code" ? 403 : 429);

  const route = `${req.method} ${url.pathname}`;
  if (route === "POST /v1/stop") await j7.stop();
  else if (route === "POST /v1/start") {
    await j7.start();
    await j7.tick(env.J7_LOGIN);
  } else if (route !== "GET /v1/read") return json({ error: "not_found" }, 404);

  const status = j7.status();
  const coins = {};
  if (status.state === "live")
    for (const c of url.searchParams.getAll("c").slice(0, MAX_COINS)) {
      const [mint, ...rest] = c.split(".");
      if (MINT.test(mint))
        coins[mint] = j7.posts.count({ mint, symbol: rest.join(".") }, now);
    }
  return json({ ...status, coins });
}
