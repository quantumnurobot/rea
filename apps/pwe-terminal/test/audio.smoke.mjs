// Browser test for the top-bar sound switch: off by default, silences every
// source (chimes, call-outs, podcast, music) at once, is remembered, and
// reaches other open tabs. Usage: node test/audio.smoke.mjs [page path]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const url = `http://127.0.0.1:${server.address().port}/?sim=1`;
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
// Record every tone and every spoken line; speech stays "speaking" until
// cancel(), like a long podcast segment does.
await context.addInitScript(() => {
  window.__a = { tones: 0, spoken: 0, cancels: 0, queue: 0 };
  const start = AudioScheduledSourceNode.prototype.start;
  for (const C of [OscillatorNode, AudioBufferSourceNode])
    C.prototype.start = function (...args) {
      window.__a.tones++;
      return start.apply(this, args);
    };
  const voice = { name: "Google US English", lang: "en-US" };
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      get speaking() {
        return window.__a.queue > 0;
      },
      get pending() {
        return window.__a.queue > 1;
      },
      getVoices: () => [voice],
      addEventListener() {},
      speak() {
        window.__a.spoken++;
        window.__a.queue++;
      },
      cancel() {
        window.__a.cancels++;
        window.__a.queue = 0;
      },
    },
  });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
});
// His browser: sound was on (old setting), podcast and music switched on.
const seed = await context.newPage();
await seed.route("**/*", (r) => r.fulfill({ body: "<p>seed</p>" }));
await seed.goto(url);
await seed.evaluate(() => {
  localStorage.setItem("pwe.muted", "0");
  localStorage.setItem("pwe.early", "false"); // the full list: Early can start empty
  localStorage.setItem("pwe.podcast", "true");
  localStorage.setItem("pwe.music", "true");
});
await seed.close();

const open = async () => {
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector("#feed-list li[data-pool]");
  await page.waitForSelector("[data-podcast]", { state: "attached" });
  return page;
};
const errors = [];
const stats = (p) => p.evaluate(() => ({ ...window.__a }));
const reset = (p) =>
  p.evaluate(() => Object.assign(window.__a, { tones: 0, spoken: 0 }));
const pressed = (p) => p.getAttribute("#mute", "aria-pressed");
// Clicks everything that makes a sound when sound is on.
const makeNoise = async (p) => {
  for (const sel of ["#chimes", "#voice", "[data-podcast]", "[data-music]"])
    for (let i = 0; i < 2; i++)
      await p.evaluate((s) => document.querySelector(s).click(), sel);
  await p.evaluate(() => document.querySelector("#voice-test").click());
  await p.waitForTimeout(2500);
};

try {
  const page = await open();
  assert.equal(await pressed(page), "false", "sound is off by default");
  assert.match(await page.innerText("#mute"), /off/i);
  await makeNoise(page);
  let s = await stats(page);
  assert.deepEqual([s.tones, s.spoken], [0, 0], "silent while off");

  // On: everything can be heard.
  await page.click("#mute");
  assert.equal(await pressed(page), "true");
  await makeNoise(page);
  s = await stats(page);
  assert.ok(
    s.tones > 0 && s.queue > 0,
    `audible while on ${JSON.stringify(s)}`,
  );

  // Off again, mid-sentence: speech is cut and nothing new starts.
  await page.click("#mute");
  await reset(page);
  assert.equal((await stats(page)).queue, 0, "speech stops at once");
  await makeNoise(page);
  s = await stats(page);
  assert.deepEqual([s.tones, s.spoken, s.queue], [0, 0, 0], "silent after off");

  // Remembered, both ways.
  await page.reload();
  await page.waitForSelector("[data-podcast]", { state: "attached" });
  assert.equal(await pressed(page), "false", "off is remembered");
  await page.click("#mute");
  await page.reload();
  await page.waitForSelector("[data-podcast]", { state: "attached" });
  assert.equal(await pressed(page), "true", "on is remembered");

  // A second open tab follows the switch.
  const other = await open();
  await other.click("#voice-test", { force: true }).catch(() => {});
  await makeNoise(other);
  assert.ok((await stats(other)).queue > 0);
  await page.click("#mute");
  await other.waitForFunction(
    () => document.querySelector("#mute").ariaPressed === "false",
  );
  assert.equal((await stats(other)).queue, 0, "other tab goes quiet too");
  assert.deepEqual(errors, []);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  console.log("audio switch: ok");
} finally {
  await browser.close();
  server.close();
}
