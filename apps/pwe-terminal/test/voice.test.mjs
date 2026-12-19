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
