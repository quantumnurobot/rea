// Browser test for 📷 AI camera, against the real server code with a made-up
// Claude. Usage: node test/aicam.smoke.mjs [screenshot-prefix]
// THREE_R128=<three.min.js> also checks the PWE3D view, which loads three.js
// r128 from cdnjs.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { handle, newState } from "../../pwe-ai-camera/src/app.js";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const shot = process.argv[2];
const three = process.env.THREE_R128;
const page = await browser.newPage({
  viewport: { width: 1500, height: 1000 },
  deviceScaleFactor: shot ? 2 : 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

// What the made-up Claude says, and what reached it.
let price = 0;
let ema = "above";
let reason = "Test answer <b>not from Claude</b>.";
const looks = [];
const ctx = {
  env: {
    ALLOWED_ORIGINS: new URL(base).origin,
    ANTHROPIC_API_KEY: "k",
    ACCESS_CODE: "code",
  },
  state: newState(),
  save: async () => {},
  shared: { fails: new Map(), busy: false },
  client: () => ({
    beta: {
      messages: {
        create: async (req) => {
          looks.push(req);
          const answer = {
            price,
            ema,
            wave: "2",
            call: "buy",
            reason,
          };
          return {
            model: req.model,
            stop_reason: "end_turn",
            content: [{ type: "text", text: JSON.stringify(answer) }],
            usage: { input_tokens: 1500, output_tokens: 200 },
          };
        },
      },
    },
  }),
};
await page.route(/^https:|^wss:/, async (r) => {
  const q = r.request();
  const host = new URL(q.url()).hostname;
  if (three && host === "cdnjs.cloudflare.com")
    return r.fulfill({ path: three, contentType: "text/javascript" });
  if (host !== "pwe-ai-camera.test.workers.dev") return r.abort();
  const res = await handle(
    new Request(q.url(), {
      method: q.method(),
      headers: q.headers(),
      body: q.postDataBuffer() || undefined,
    }),
    ctx,
  );
  return r.fulfill({
    status: res.status,
    headers: Object.fromEntries(res.headers),
    body: Buffer.from(await res.arrayBuffer()),
  });
});
// The boxed price is the only bold text in the picture.
await page.addInitScript(() => {
  const real = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...a) {
    if (this.canvas.id === "aicam-shot" && this.font.startsWith("bold"))
      window.boxedPrice = Number(t);
    return real.call(this, t, ...a);
  };
});

await page.clock.install();
await page.goto(base);
await page.evaluate(() => {
  localStorage.setItem("pwe.early", "false");
  localStorage.setItem("pwe.paperMode", "true");
});
await page.goto(`${base}?sim=1`);
await page.waitForSelector("#feed-list .row");
await page.click("#aicam-btn");
assert.ok(await page.locator("#aicam-look").isDisabled(), "no server yet");
// The oldest coin on the list has the most candles.
await page.locator("#feed-list .row").last().click();
await page.waitForSelector("#aicam-shot:visible");

const status = () => page.locator("#aicam-note").innerText();
const connect = async (code) => {
  await page.fill("#aicam-url", "https://pwe-ai-camera.test.workers.dev");
  await page.fill("#aicam-code", code);
  await page.click("#aicam-connect button[type=submit]");
};
await connect("wrong");
await page.click("#aicam-look");
await page.waitForFunction(() =>
  /Wrong access code/.test(document.getElementById("aicam-note").textContent),
);
assert.equal(looks.length, 0);

// A misread picture is flagged.
await connect("code");
price = 123;
await page.click("#aicam-look");
await page.waitForSelector("#aicam-call .aicam-wrong");
const call = page.locator("#aicam-call");
assert.match(await call.innerText(), /misread the price/);
assert.match(await call.innerText(), /<b>not from Claude<\/b>/, "escaped");
const jpeg = Buffer.from(looks[0].messages[0].content[0].source.data, "base64");
assert.ok(jpeg.length > 5_000, "a real picture was sent");

// A right reading isn't.
price = await page.evaluate(() => window.boxedPrice);
await page.click("#aicam-look");
await page.waitForFunction(
  () =>
    !/misread the price/.test(
      document.getElementById("aicam-call").textContent,
    ),
);
assert.match(await page.locator("#aicam-score").innerText(), /2 looks.*\$1\.9/);
ema = "below";

// Keep looking: again by itself, and never with the camera closed.
await page.click("#aicam-keep");
const n = looks.length;
for (let i = 0; i < 10 && looks.length <= n + 1; i++) {
  await page.clock.fastForward(5_000);
  await page.waitForTimeout(300);
}
assert.ok(looks.length > n + 1, "looked again by itself");
await page.click("#aicam-x");
const closed = looks.length;
for (let i = 0; i < 6; i++) {
  await page.clock.fastForward(5_000);
  await page.waitForTimeout(200);
}
assert.equal(looks.length, closed, "a closed camera never spends");
await page.click("#aicam-btn");
assert.equal(
  await page.locator("#aicam-keep").getAttribute("aria-pressed"),
  "false",
);
assert.equal(await status(), "");

if (three) {
  await page.click("#aicam-3d");
  const studio = page.frameLocator("#aicam-studio iframe");
  await studio.locator("#aicam-css").waitFor({ state: "attached" });
  await page.waitForTimeout(4_000);
  assert.ok(await studio.locator("#view3d").isVisible());
  assert.ok(!(await studio.locator("#fsIco").isVisible()));
}
if (shot) {
  reason = "Example answer from the test, not from Claude.";
  price = await page.evaluate(() => window.boxedPrice);
  await page.click("#aicam-look");
  await page.waitForFunction(() =>
    /Example answer/.test(document.getElementById("aicam-call").textContent),
  );
  const wide = page.locator("#aicam-box");
  await page.evaluate(() => {
    document.getElementById("aicam-form").open = false;
  });
  await wide.screenshot({ path: `${shot}-box.png` });
  await page.screenshot({ path: `${shot}-page.png` });
}
assert.deepEqual(errors, []);
await browser.close();
server.close();
console.log("aicam smoke: ok");
