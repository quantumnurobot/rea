// The HTTP side:
//   POST /v1/look?tf=5s   a JPEG of the chart in, the reading out (access code)
//   GET  /health          is it set up?
// Pictures are passed on and forgotten: none is stored here.

import { checkCode, corsHeaders } from "../../pwe-x-server/src/gate.js";
import { look, MODEL } from "./look.js";

const MAX_BYTES = 400_000;

export const newState = () => ({ day: "", spent: 0 });

// Anthropic's refusals -> what the terminal says.
export function whyFailed(e) {
  if (e?.status === 401 || e?.status === 403) return "ai_key";
  if (e?.status === 429 || e?.status === 529) return "ai_busy";
  if (e?.status === 400)
    return /credit/i.test(e.message || "") ? "ai_credits" : "ai_refused";
  if (e?.status === 402) return "ai_credits";
  if (e?.status === 404) return "ai_model";
  return "ai_down";
}

// ctx: { env, state, save(), shared: { fails, busy }, client(), now }
export async function handle(req, ctx) {
  const { env, state, shared } = ctx;
  const headers = {
    ...corsHeaders(req.headers.get("Origin"), env.ALLOWED_ORIGINS, "GET, POST"),
    "Cache-Control": "no-store",
  };
  const json = (body, status = 200) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });

  const now = ctx.now ?? Date.now();
  const url = new URL(req.url);
  const ready = !!(env.ANTHROPIC_API_KEY && env.ACCESS_CODE);
  const route = `${req.method} ${url.pathname}`;
  if (route === "GET /health") return json({ ready });
  if (route !== "POST /v1/look") return json({ error: "not_found" }, 404);
  if (!ready) return json({ error: "setup" }, 503);
  const no = await checkCode(req, env.ACCESS_CODE, shared.fails, now);
  if (no) return json({ error: no }, no === "code" ? 403 : 429);

  const tf = url.searchParams.get("tf") || "";
  if (!/^\d{1,2}[smhd]$/.test(tf)) return json({ error: "picture" }, 400);
  if (Number(req.headers.get("Content-Length")) > MAX_BYTES)
    return json({ error: "picture" }, 413);
  const jpeg = new Uint8Array(await req.arrayBuffer());
  const isJpeg = jpeg[0] === 0xff && jpeg[1] === 0xd8 && jpeg[2] === 0xff;
  if (!isJpeg || jpeg.length > MAX_BYTES)
    return json({ error: "picture" }, 400);

  const day = new Date(now).toISOString().slice(0, 10);
  if (state.day !== day) Object.assign(state, { day, spent: 0 });
  const usd = Number(env.DAILY_USD);
  const limit = env.DAILY_USD !== "" && usd >= 0 ? usd : 2;
  const left = () => Math.max(0, limit - state.spent);
  if (!(left() > 0)) return json({ error: "budget", left: 0 }, 429);
  // One look at a time, so the limit can be passed by one look at most.
  if (shared.busy) return json({ error: "busy" }, 429);

  shared.busy = true;
  try {
    const { answer, usd: cost } = await look(ctx.client(), {
      model: env.MODEL || MODEL,
      jpeg,
      tf,
    });
    state.spent += cost;
    if (!answer) return json({ error: "ai_refused", left: left() }, 502);
    return json({ ...answer, usd: cost, left: left() });
  } catch (e) {
    return json({ error: whyFailed(e), left: left() }, 502);
  } finally {
    shared.busy = false;
    await ctx.save();
  }
}
