import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.window ??= globalThis;
const { rankVoices, voiceScore } = await import("../js/voice.js");

test("natural voices rank above robotic ones", () => {
  const list = [
    { name: "Microsoft David - English (United States)", lang: "en-US" },
    { name: "Google US English", lang: "en-US" },
    {
      name: "Microsoft Aria Online (Natural) - English (United States)",
      lang: "en-US",
    },
    { name: "eSpeak English", lang: "en" },
    { name: "Google français", lang: "fr-FR" },
  ];
  const r = rankVoices(list).map((v) => v.name);
  assert.equal(
    r[0],
    "Microsoft Aria Online (Natural) - English (United States)",
  );
  assert.equal(r[1], "Google US English");
  assert.ok(voiceScore(list[3]) < voiceScore(list[0]));
  assert.ok(voiceScore(list[4]) < voiceScore(list[1]));
});

const { brief, isImportant } = await import("../js/voice.js");
test("only trades, rug alarms, sell questions and real money are important", () => {
  for (const sound of ["buy", "sell", "profit", "loss"])
    assert.ok(isImportant("x", { sound }));
  assert.ok(
    isImportant("🔴 LIVE bought NEON", { sound: "review", real: true }),
  );
  assert.ok(isImportant("Wave 1 topped on X. Sell? Your call: 💰 SELL"));
  for (const m of ["🛡 Rug gate blocked NEON", "🟢 ⚡ LONG flash on NEON"])
    assert.ok(!isImportant(m, { sound: "review" }));
  assert.ok(!isImportant("TP1 hit: sold 1/2 of NEON", { sound: "profit" }));
  for (const m of ["🔴 SELL call on NEON: red", "🔴 ⚡ SHORT flash on NEON: x"])
    assert.ok(!isImportant(m, { sound: "sell" }));
});
test("spoken lines are short", () => {
  assert.equal(
    brief("🟢 Practice buy: NEON for $20. Your coin stays on the chart"),
    "🟢 Practice buy: NEON for $20",
  );
  assert.equal(
    brief(
      "⏱ Wave 1 end: fell 23.6% of the wave's height from the +12% top, closed 100% at +5%: sold NEON +$12.00",
    ),
    "Sold NEON +$12.00",
  );
  assert.equal(
    brief("🔬 Micro: closed under EMA 34, sold 100% at +4%: sold NEON +$3"),
    "Sold NEON +$3",
  );
  assert.equal(
    brief("💰 Sold everything at +158.7%: sold NEON +$700.82"),
    "Sold NEON +$700.82",
  );
  assert.equal(
    brief("🚨 RUG-WATCH (liquidity −40%): sold NEON −$9.00"),
    "Rug alarm. Sold NEON −$9.00",
  );
  assert.equal(
    brief(
      "🌊 Wave 1 topped on NEON (top +30.0%, now +21.0%). Sell? Your call: 💰 SELL or keep holding",
    ),
    "🌊 Wave 1 topped on NEON. Sell?",
  );
});

test("a warning is said once per coin, and not used up while sound is off", async () => {
  const said = [];
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  globalThis.speechSynthesis = {
    speak: (u) => said.push(u.text),
    cancel() {},
    getVoices: () => [],
  };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  const { warnOnce } = await import("../js/voice.js");
  const { setMuted } = await import("../js/sound.js");
  setMuted(true);
  assert.equal(warnOnce("fake:a", "Fake buy signal on NEON."), false);
  setMuted(false);
  assert.equal(warnOnce("fake:a", "Fake buy signal on NEON."), true);
  assert.equal(warnOnce("fake:a", "Fake buy signal on NEON."), false);
  // Another coin with the same name is another coin.
  assert.equal(warnOnce("fake:b", "Fake buy signal on NEON 2."), true);
  assert.equal(said.length, 2);
});
