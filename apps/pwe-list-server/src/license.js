// The license check. Keys come from Whop: this server asks Whop whether a key
// is paid up, and keeps count of the devices that use it. Keys are only kept
// as a hash.

const OK = new Set(["active", "trialing", "completed"]);
const CHECK_MS = 10 * 60_000; // ask Whop again after this
const BAD_MS = 60_000;
const GRACE_MS = 24 * 3_600_000; // Whop is down: a key that was fine stays on
const DEVICE_MS = 7 * 86_400_000; // an unused device frees its place

export async function hashKey(key) {
  const d = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`pwe:${key}`),
  );
  return [...new Uint8Array(d)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Membership ids (mem_...) also open Whop's endpoint but are no secret.
export const looksLikeKey = (k) =>
  /^[A-Za-z0-9-]{8,80}$/.test(k || "") && !/^mem/i.test(k);
const looksLikeDevice = (d) => /^[A-Za-z0-9-]{16,64}$/.test(d || "");

// -> { ok, why } from Whop, or throws when Whop can't be asked.
export async function askWhop(key, { apiKey, product }, fetcher = fetch) {
  const res = await fetcher(
    `https://api.whop.com/api/v1/memberships/${encodeURIComponent(key)}`,
    { headers: { Authorization: `Bearer ${apiKey}` } },
  );
  if (res.status === 404) return { ok: false, why: "unknown" };
  if (!res.ok) throw new Error(`Whop error ${res.status}`);
  const m = await res.json();
  if (m.license_key !== key) return { ok: false, why: "unknown" };
  if ((m.product_id || m.product?.id) !== product)
    return { ok: false, why: "unknown" };
  return OK.has(m.status)
    ? { ok: true, why: "" }
    : { ok: false, why: m.status === "past_due" ? "past_due" : "ended" };
}

// store: { get(id), set(id, record) }. A record is { ok, why, at, okAt,
// devices: { id: lastSeen } }.
export async function checkLicense(
  { key, device },
  { store, ask, maxDevices = 2, now = Date.now() },
) {
  if (!looksLikeKey(key) || !looksLikeDevice(device))
    return { ok: false, why: "unknown" };
  const id = await hashKey(key);
  let r = await store.get(id);
  if (!r || now - r.at > (r.ok ? CHECK_MS : BAD_MS)) {
    try {
      const a = await ask(key);
      r = {
        ...a,
        at: now,
        okAt: a.ok ? now : 0,
        devices: r?.devices || {},
      };
      // Unknown keys are not stored: guesses must not fill the storage.
      if (a.why === "unknown") return a;
      await store.set(id, r);
    } catch {
      if (!r?.ok || now - r.okAt > GRACE_MS) return { ok: false, why: "busy" };
    }
  }
  if (!r.ok) return { ok: false, why: r.why };
  const devices = Object.fromEntries(
    Object.entries(r.devices).filter(([, t]) => now - t < DEVICE_MS),
  );
  if (!devices[device] && Object.keys(devices).length >= maxDevices)
    return { ok: false, why: "devices" };
  // Written at most once an hour per device.
  if (!(now - (devices[device] || 0) < 3_600_000)) {
    devices[device] = now;
    await store.set(id, { ...r, devices });
  }
  return { ok: true, why: "" };
}
