// The HTTP side: GET /v1/wallets with a license key, and GET /health.

import { checkLicense } from "./license.js";
import { publicList, summary } from "./collect.js";

const FAILS_PER_MIN = 20; // wrong keys per address, against guessing

export function corsHeaders(origin, allowed) {
  const ok = String(allowed || "")
    .split(",")
    .map((s) => s.trim())
    .includes(origin);
  return ok
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization, X-PWE-Device",
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : { Vary: "Origin" };
}

export async function handle(req, ctx) {
  const headers = {
    ...corsHeaders(req.headers.get("Origin"), ctx.env.ALLOWED_ORIGINS),
    "Cache-Control": "no-store",
  };
  const json = (body, status = 200) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  const { pathname } = new URL(req.url);
  if (pathname === "/health") return json(summary(ctx.state));
  if (pathname !== "/v1/wallets") return json({ error: "not_found" }, 404);

  const now = ctx.now ?? Date.now();
  const ip = req.headers.get("CF-Connecting-IP") || "?";
  const f = ctx.fails.get(ip);
  if (f && now - f.t < 60_000 && f.n >= FAILS_PER_MIN)
    return json({ error: "slow_down" }, 429);
  const key = (req.headers.get("Authorization") || "").replace(
    /^Bearer\s+/i,
    "",
  );
  const lic = await checkLicense(
    { key, device: req.headers.get("X-PWE-Device") },
    {
      store: ctx.licenses,
      ask: ctx.ask,
      maxDevices: Math.max(1, Number(ctx.env.DEVICES) || 2),
      now,
    },
  );
  if (!lic.ok) {
    if (lic.why === "unknown") {
      if (ctx.fails.size > 5_000) ctx.fails.clear();
      ctx.fails.set(
        ip,
        f && now - f.t < 60_000 ? { t: f.t, n: f.n + 1 } : { t: now, n: 1 },
      );
    }
    return json({ error: lic.why }, lic.why === "busy" ? 503 : 403);
  }
  return json({
    ...summary(ctx.state),
    list: publicList(ctx.state, { excludeWallets: ctx.env.EXCLUDE_WALLETS }),
    feed: ctx.state.feed,
    source: "Data provided by CoinGecko",
  });
}
