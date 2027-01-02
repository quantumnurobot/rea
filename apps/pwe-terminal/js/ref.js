// 🤝 Referral codes (Eugenius, 2027-01-02: an affiliate link per person who
// brings people in). A link with ?ref=CODE on any PWE page keeps the code in
// this browser for 30 days, and the Join PWE sign-up carries it into the email
// and the CRM as "Referred by". Tracking only: nothing is paid from here.

const KEY = "pwe.ref";
const DAYS = 30;
export const cleanRef = (v) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 30);

export function keepRef(search = location.search, storage = globalThis.localStorage) {
  const code = cleanRef(new URLSearchParams(search).get("ref"));
  if (!code) return currentRef(storage);
  try {
    storage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    // private browsing: the code lasts this visit only
  }
  return code;
}
export function currentRef(storage = globalThis.localStorage, now = Date.now()) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || "null");
    return v && now - v.at < DAYS * 86_400_000 ? cleanRef(v.code) : "";
  } catch {
    return "";
  }
}
