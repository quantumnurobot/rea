// ⏱ PWE Demo Auto Trading: the timer rules, shared by demo.html and the
// terminal (demo.js). A demo lasts 4 hours from its first open and can be
// extended once, to 1 full day from that same start. The record lives in
// this browser (localStorage pwe.demo), so clearing site data starts over.

export const KEY = "pwe.demo";
export const BASE_MS = 4 * 60 * 60 * 1000;
export const EXT_MS = 24 * 60 * 60 * 1000;

export function read(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || "null");
    return v && Number.isFinite(v.start) ? { start: v.start, ext: !!v.ext } : null;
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
export const endsAt = (rec) => rec.start + (rec.ext ? EXT_MS : BASE_MS);
export const left = (rec, now = Date.now()) => Math.max(0, endsAt(rec) - now);
export const canExtend = (rec, now = Date.now()) => !rec.ext && now < rec.start + EXT_MS;
export function extend(rec, storage) {
  return write({ ...rec, ext: true }, storage);
}
export function clock(ms) {
  const m = Math.ceil(ms / 60000);
  const h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`;
}
