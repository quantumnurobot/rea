import { test } from "node:test";
import assert from "node:assert/strict";
import * as abi from "../js/abi.js";
import * as fmt from "../js/format.js";
import { mergeCandles } from "../js/api.js";

const A = "0x1111111111111111111111111111111111111111";
const B = "0x2222222222222222222222222222222222222222";

test("ERC-20 calldata matches the standard selectors and padding", () => {
  assert.equal(
    abi.encodeBalanceOf(A),
    "0x70a08231" + "0".repeat(24) + "1".repeat(40),
  );
  assert.equal(
    abi.encodeAllowance(A, B),
    "0xdd62ed3e" +
      "0".repeat(24) +
      "1".repeat(40) +
      "0".repeat(24) +
      "2".repeat(40),
  );
  assert.equal(
    abi.encodeApprove(B, 255n),
    "0x095ea7b3" + "0".repeat(24) + "2".repeat(40) + "0".repeat(62) + "ff",
  );
  assert.throws(() => abi.encodeBalanceOf("0x123"));
});

test("parseUnits and formatUnits round-trip and never round up", () => {
  assert.equal(abi.parseUnits("1.5", 18), 1500000000000000000n);
  assert.equal(abi.parseUnits(".25", 6), 250000n);
  assert.equal(abi.parseUnits("0.1234567", 6), 123456n);
  assert.throws(() => abi.parseUnits("1e5", 18));
  assert.throws(() => abi.parseUnits("", 18));
  assert.equal(abi.formatUnits(1500000000000000000n, 18), "1.5");
  assert.equal(abi.formatUnits(1n, 18, 18), "0.000000000000000001");
  assert.equal(abi.formatUnits(10n ** 18n, 18), "1");
});

test("percentOf, minOut and decodeUint", () => {
  assert.equal(abi.percentOf(1001n, 50), 500n);
  assert.equal(abi.percentOf(1001n, 100), 1001n);
  assert.equal(abi.minOut(10_000n, 100), 9_900n);
  assert.equal(abi.decodeUint("0x"), 0n);
  assert.equal(abi.decodeUint("0x" + "0".repeat(62) + "12"), 18n);
});

test("esc neutralises HTML in token names", () => {
  assert.equal(
    fmt.esc('<img src=x onerror="a">'),
    "&#60;img src=x onerror=&#34;a&#34;&#62;",
  );
  assert.equal(fmt.safeImageUrl("javascript:alert(1)"), "");
  assert.equal(fmt.safeImageUrl('https://x.y/a.png" onload="'), "");
  assert.equal(
    fmt.safeImageUrl("https://assets.geckoterminal.com/a.png"),
    "https://assets.geckoterminal.com/a.png",
  );
});

test("price, usd, pct and age formatting", () => {
  assert.equal(fmt.fmtPrice(0.00000123), "$0.0₅123");
  assert.equal(fmt.fmtPrice(0.0123), "$0.0123");
  assert.equal(fmt.fmtPrice(2.5), "$2.5");
  assert.equal(fmt.fmtUsd(1_234_567), "$1.23M");
  assert.equal(fmt.fmtUsd(null), "–");
  assert.equal(fmt.fmtSignedUsd(1635.4), "+$1,635");
  assert.equal(fmt.fmtSignedUsd(-1234567.891), "-$1,234,568");
  assert.equal(fmt.fmtSignedUsd(999.999), "+$1,000");
  assert.equal(fmt.fmtSignedUsd(-635.4), "-$635.40");
  assert.equal(fmt.fmtSignedUsd(-0.001), "+$0.00");
  assert.equal(fmt.fmtSignedUsd(null), "–");
  assert.equal(fmt.fmtSignedUsd(NaN), "–");
  assert.equal(fmt.fmtPct(12.345), "+12.3%");
  assert.equal(fmt.fmtPct(-250), "-250%");
  const now = Date.parse("2026-12-04T12:00:00Z");
  assert.equal(fmt.fmtAge("2026-12-04T11:59:30Z", now), "30s");
  assert.equal(fmt.fmtAge("2026-12-04T09:00:00Z", now), "3h");
  assert.equal(fmt.fmtAge("2026-11-30T12:00:00Z", now), "4d");
});

test("30m candles merge pairs of 15m candles", () => {
  const c = (time, o, h, l, cl, v) => ({
    time,
    open: o,
    high: h,
    low: l,
    close: cl,
    volume: v,
  });
  const out = mergeCandles(
    [
      c(1800, 1, 2, 0.5, 1.5, 10),
      c(2700, 1.5, 3, 1, 2, 5),
      c(3600, 2, 2.5, 1.8, 2.2, 7),
    ],
    1800,
  );
  assert.deepEqual(out, [
    c(1800, 1, 3, 0.5, 2, 15),
    c(3600, 2, 2.5, 1.8, 2.2, 7),
  ]);
});
