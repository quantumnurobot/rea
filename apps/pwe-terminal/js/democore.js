// ⏱ PWE Demo Auto Trading: the timer rules, shared by demo.html and the
// terminal (demo.js). A demo lasts 4 hours from its first open and can be
// extended once, to 1 full day from that same start. The record lives in
// this browser (localStorage pwe.demo), so clearing site data starts over.
// 🎁 A free trial (trial.html, ?trial=4) is the same record with days set:
// it lasts that many days from its start and has no extension.

export const KEY = "pwe.demo";
export const BASE_MS = 4 * 60 * 60 * 1000;
export const EXT_MS = 24 * 60 * 60 * 1000;

export function read(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || "null");
    if (!v || !Number.isFinite(v.start)) return null;
    const days = Number.isInteger(v.days) && v.days > 0 && v.days <= 30 ? v.days : 0;
    return { start: v.start, ext: !!v.ext, ...(days && { days }) };
  } catch {
    return null;
  }
}
export function write(rec, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(rec));
  } catch {
    // private browsing: the demo still runs for this visit
  }
  return rec;
}
export const begin = (now = Date.now(), storage) =>
  read(storage) || write({ start: now, ext: false }, storage);
// A free trial starts now unless one is already running; it replaces a demo.
export function beginTrial(days, now = Date.now(), storage) {
  const had = read(storage);
  if (had?.days === days) return had;
  return write({ start: now, ext: false, days }, storage);
}
// ?trial=4 in a link asks for a 4-day trial (1 to 30 days).
export const trialDays = (search = "") => {
  const d = Number((String(search).match(/[?&]trial=(\d{1,2})\b/) || [])[1]);
  return d >= 1 && d <= 30 ? d : 0;
};
export const isTrial = (rec) => !!rec?.days;
export const endsAt = (rec) =>
  rec.start + (rec.days ? rec.days * 86_400_000 : rec.ext ? EXT_MS : BASE_MS);
export const left = (rec, now = Date.now()) => Math.max(0, endsAt(rec) - now);
export const canExtend = (rec, now = Date.now()) =>
  !rec.days && !rec.ext && now < rec.start + EXT_MS;
export function extend(rec, storage) {
  return write({ ...rec, ext: true }, storage);
}
export function clock(ms) {
  const m = Math.ceil(ms / 60000);
  const h = Math.floor(m / 60);
  if (h >= 24) return `${Math.floor(h / 24)} d ${h % 24} h`;
  return h ? `${h} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`;
}
