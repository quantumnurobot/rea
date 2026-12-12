import { test } from "node:test";
import assert from "node:assert/strict";
import {
  status,
  sessionOpen,
  marketOpen,
  SESSIONS,
  fmtIn,
} from "../js/sessions.js";

const at = (iso) => Date.parse(iso);
const S = Object.fromEntries(SESSIONS.map((s) => [s.key, s]));

test("London and New York overlap on a winter weekday afternoon", () => {
  // Wed 10 Dec 2025, 14:00 UTC = 14:00 London, 09:00 New York.
  const st = status(at("2025-12-10T14:00:00Z"));
  const open = st.list.filter((s) => s.isOpen).map((s) => s.key);
  assert.deepEqual(open, ["london", "newyork"]);
  assert.deepEqual(st.overlaps, ["London–New York"]);
  // London closes at 17:00 London time: in 3 hours.
  assert.equal(st.list.find((s) => s.key === "london").inMs, 3 * 3600_000);
});

test("daylight saving follows each city's clock", () => {
  // Summer: 07:30 UTC = 08:30 London (BST), so London is open.
  assert.equal(sessionOpen(S.london, at("2025-07-09T07:30:00Z")), true);
  // Winter: 07:30 UTC = 07:30 London, not open yet.
  assert.equal(sessionOpen(S.london, at("2025-12-10T07:30:00Z")), false);
});

test("the forex week closes Friday 17:00 New York", () => {
  assert.equal(marketOpen(at("2025-12-12T21:59:00Z")), true); // Fri 16:59 NY
  assert.equal(marketOpen(at("2025-12-12T22:00:00Z")), false);
  assert.equal(marketOpen(at("2025-12-13T12:00:00Z")), false); // Saturday
  assert.equal(marketOpen(at("2025-12-14T22:00:00Z")), true); // Sun 17:00 NY
  const sat = status(at("2025-12-13T12:00:00Z"));
  assert.equal(sat.list.filter((s) => s.isOpen).length, 0);
  // The week, and so Sydney, opens Sunday 17:00 New York = 22:00 UTC
  // (Monday 09:00 in Sydney in December).
  assert.equal(
    sat.list.find((s) => s.key === "sydney").inMs,
    at("2025-12-14T22:00:00Z") - at("2025-12-13T12:00:00Z"),
  );
});

test("countdown text", () => {
  assert.equal(fmtIn(90 * 60_000), "1h 30m");
  assert.equal(fmtIn(5 * 60_000), "5m");
  assert.equal(fmtIn(26 * 3600_000), "1d 2h");
});

test("spoken call-outs drop emoji and tiny prices", async () => {
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  const { spoken } = await import("../js/voice.js");
  assert.equal(
    spoken("💰 Sold TKN +$12.30 (+5.2%) profit 🎉"),
    "Sold TKN plus $12.30 (plus 5.2%) profit",
  );
  assert.equal(
    spoken("🟢 ⚡ LONG flash on PEPE at $0.0₄2337"),
    "LONG flash on PEPE",
  );
});

test("PWE Hub clock is Los Angeles with daylight saving", async () => {
  const fx = await import("../js/sessions.js");
  // 2026-01-15 20:00 UTC = 12:00 PST; 2026-07-15 20:00 UTC = 13:00 PDT.
  assert.equal(fx.clockIn(Date.UTC(2026, 0, 15, 20)), "12:00:00 PST");
  assert.equal(fx.clockIn(Date.UTC(2026, 6, 15, 20)), "13:00:00 PDT");
  // London opens 08:00 London = 00:00 LA on a winter Wednesday.
  const london = fx.SESSIONS.find((s) => s.key === "london");
  const e = fx.nextEdges(london, Date.UTC(2026, 0, 14, 7));
  assert.equal(fx.timeIn(e.openAt), "Wed 12:00 AM");
  assert.equal(fx.timeIn(e.closeAt), "Wed 9:00 AM");
});
