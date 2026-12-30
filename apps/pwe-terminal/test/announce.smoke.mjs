// Browser test for minimum announcements (Eugenius, 2026-12-29: "you have been
// repeating the same"): with sound on and Auto trading the simulator, only
// trades, rug alarms, sell questions and one warning per coin (FAKE signal, GET
// RID OF plan) are spoken, and no line twice in a row.
// Usage: node test/announce.smoke.mjs [simulated seconds] (MEASURE=1 only prints)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const seconds = Number(process.argv[2]) || 300;
const server = await startServer(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() => {
  window.__said = [];
  let queue = 0;
  const speech = {
    get speaking() {
      return queue > 0;
    },
    get pending() {
      return queue > 1;
    },
    getVoices: () => [{ name: "Google US English", lang: "en-US" }],
    addEventListener() {},
    speak(u) {
      window.__said.push([Date.now(), u.text]);
      queue++;
      setTimeout(() => {
        queue = Math.max(0, queue - 1);
        u.onend?.();
      }, 1500);
    },
    cancel() {
      queue = 0;
    },
  };
  Object.defineProperty(window, "speechSynthesis", { value: speech });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  localStorage.setItem("pwe.sound", "on");
  localStorage.setItem("pwe.birdTalk", "true");
  // The full coin list, and no extra buy gates, so there are trades to announce.
  for (const k of [
    "early",
    "buyMedium",
    "emaGate",
    "pocGate",
    "feeGuard",
    "crowdGate",
  ])
    localStorage.setItem(`pwe.${k}`, "false");
});
try {
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date("2026-12-29T14:00:00Z") });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  await page.waitForSelector("#feed-list li[data-pool]");
  await page.evaluate(() => document.querySelector("#auto-block-go").click());
  for (let i = 0; i < seconds; i++) {
    await page.clock.fastForward(1000);
    await page.evaluate(() => 0);
  }
  const said = await page.evaluate(() => window.__said);
  const t0 = said[0]?.[0] || 0;
  console.log(`${said.length} lines in ${seconds} s`);
  for (const [t, text] of said)
    console.log(`${Math.round((t - t0) / 1000)}s ${text}`);
  if (!process.env.MEASURE) {
    assert.ok(said.length > 0, "Auto's trades are announced");
    for (const [i, [t, text]] of said.entries()) {
      assert.match(
        text,
        /^(Practice buy|Bought|Sold|Practice sell|Rug alarm|Second)|Sell\?$|^Fake buy signal on |the plan says get rid of it\./,
      );
      assert.ok(
        !said.slice(0, i).some(([t2, x]) => x === text && t - t2 < 20_000),
        `said twice: ${text}`,
      );
    }
    // 🚫 Warnings: coins picked by hand, Auto off. Each kind is heard, once per
    // coin, and only when the terminal really marks it.
    await page.evaluate(() => {
      window.__said.length = 0;
      if (document.querySelector("#auto-btn").ariaPressed === "true")
        document.querySelector("#auto-btn").click();
    });
    const heard = { fake: 0, drop: 0 };
    for (let i = 0; i < 24 && !(heard.fake && heard.drop); i++) {
      await page.evaluate((k) => {
        const rows = [...document.querySelectorAll("#feed-list .row")];
        rows[k % rows.length].click();
      }, i);
      for (let n = 0; n < 40; n++) {
        await page.clock.fastForward(1000);
        await page.evaluate(() => 0);
      }
      const now = await page.evaluate(() => ({
        said: window.__said.map((x) => x[1]),
        fakes: window.pweFakes().marks.length,
      }));
      const fakes = now.said.filter((t) => /^Fake/.test(t)).length;
      const drops = now.said.filter((t) => /get rid of/.test(t)).length;
      if (fakes > heard.fake) assert.ok(now.fakes > 0, "a FAKE mark is shown");
      heard.fake = fakes;
      heard.drop = drops;
    }
    const lines = (await page.evaluate(() => window.__said)).map((x) => x[1]);
    console.log(lines.join("\n"));
    assert.ok(heard.fake && heard.drop, `both heard: ${JSON.stringify(heard)}`);
    assert.equal(new Set(lines).size, lines.length, "once per coin");
    assert.deepEqual(errors, []);
    console.log("announcements: ok");
  }
} finally {
  await browser.close();
  server.close();
}
