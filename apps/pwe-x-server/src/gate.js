// Who may use one of these small servers: the terminal's own address in a
// browser, with the access code. Shared by pwe-x-server and pwe-j7-reader.

const FAILS_PER_MIN = 20;

export function corsHeaders(origin, allowed, methods = "GET") {
  const ok = String(allowed || "")
    .split(",")
    .map((s) => s.trim())
    .includes(origin);
  return ok
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization",
        "Access-Control-Allow-Methods": methods,
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : { Vary: "Origin" };
}

async function sameText(a, b) {
  const hash = async (s) =>
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    );
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

// -> "" when the code is right, else "code" or "slow_down". `fails` is a Map
// that remembers wrong codes per address, against guessing.
export async function checkCode(req, code, fails, now) {
  const ip = req.headers.get("CF-Connecting-IP") || "?";
  const f = fails.get(ip);
  const recent = f && now - f.t < 60_000;
  if (recent && f.n >= FAILS_PER_MIN) return "slow_down";
  const given = (req.headers.get("Authorization") || "").replace(
    /^Bearer\s+/i,
    "",
  );
  if (code && (await sameText(given, code))) return "";
  if (fails.size > 5_000) fails.clear();
  fails.set(ip, recent ? { t: f.t, n: f.n + 1 } : { t: now, n: 1 });
  return "code";
}
