// The HTTP side: GET /v1/coin (with the access code) and GET /health.

import { checkCode, corsHeaders } from "./gate.js";
import { readCoin } from "./x.js";

const KEEP_MS = 10 * 60_000; // one reading per coin per 10 minutes
const MAX_KEPT = 500;

export const newState = () => ({ day: "", spent: 0, problem: "" });
const clamp = (v, lo, hi, d) =>
  Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) && v !== "" ? +v : d));

function coinFrom(q, now) {
  const mint = q.get("mint") || "";
  if (!/^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(mint))
    return null;
  const created = Number(q.get("created"));
  return {
    mint,
    symbol: (q.get("symbol") || "").slice(0, 40),
    name: (q.get("name") || "").slice(0, 80),
    createdAt: created > 0 && created <= now ? created : null,
  };
}

// ctx: { env, state, save(), kept: Map, busy: Map, fails: Map, fetcher, now }
export async function handle(req, ctx) {
  const { env, state } = ctx;
  const headers = {
    ...corsHeaders(req.headers.get("Origin"), env.ALLOWED_ORIGINS),
    "Cache-Control": "no-store",
  };
  const json = (body, status = 200) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return json({ error: "method" }, 405);

  const now = ctx.now ?? Date.now();
  const url = new URL(req.url);
  const limit = clamp(env.DAILY_USD, 0, 1000, 2);
  const day = new Date(now).toISOString().slice(0, 10);
  if (state.day !== day) Object.assign(state, { day, spent: 0 });
  const ready = !!(env.X_BEARER_TOKEN && env.ACCESS_CODE);
  if (url.pathname === "/health")
    return json({ ready, problem: state.problem });
  if (url.pathname !== "/v1/coin") return json({ error: "not_found" }, 404);
  if (!ready) return json({ error: "setup" }, 503);

  const no = await checkCode(req, env.ACCESS_CODE, ctx.fails, now);
  if (no) return json({ error: no }, no === "code" ? 403 : 429);

  const coin = coinFrom(url.searchParams, now);
  if (!coin) return json({ error: "coin" }, 400);
  const answer = (read) =>
    json({
      ...read,
      left: Math.max(0, Math.round((limit - state.spent) * 100) / 100),
    });
  const had = ctx.kept.get(coin.mint);
  if (had && now - had.at < KEEP_MS) return answer(had);

  // Two windows asking for the same coin share one paid reading.
  let job = ctx.busy.get(coin.mint);
  if (!job) {
    job = readCoin(coin, {
      key: env.X_BEARER_TOKEN,
      fetcher: ctx.fetcher,
      now,
      sample: Math.round(clamp(env.SAMPLE, 10, 100, 10)),
      spend: (usd) => {
        if (state.spent + usd > limit + 1e-9) return false;
        state.spent += usd;
        return true;
      },
    }).finally(() => ctx.busy.delete(coin.mint));
    ctx.busy.set(coin.mint, job);
  }
  try {
    const read = await job;
    if (read.error) return json({ error: read.error, left: 0 }, 429);
    state.problem = "";
    if (ctx.kept.size >= MAX_KEPT)
      ctx.kept.delete(ctx.kept.keys().next().value);
    ctx.kept.delete(coin.mint);
    ctx.kept.set(coin.mint, read);
    return answer(read);
  } catch (e) {
    state.problem = e.status ? e.message : "X can't be reached";
    // 401/403: the key; 402: out of credits; 429: X's own limit.
    const why = { 401: "x_key", 402: "x_credits", 403: "x_key", 429: "x_busy" };
    return json({ error: why[e.status] || "x_down" }, 502);
  } finally {
    await ctx.save();
  }
}
