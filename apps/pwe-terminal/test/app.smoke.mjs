// Browser test for the all-in-one app page: app.html, its manifest, links,
// videos, and the save, share and copy buttons.
// Usage: node test/app.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const shot = process.argv[2];
const LINK = "https://quantumnurobot.github.io/rea/app.html";

async function open(phone, init) {
  const ctx = await browser.newContext({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1400, height: 900 },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: shot ? 2 : 1,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.outside = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && page.errors.push(m.text()));
  await page.route(/^https:|^wss:/, (r) => {
    page.outside.push(r.request().url());
    return r.abort();
  });
  if (init) await page.addInitScript(init);
  await page.goto(`${base}/app.html`);
  return page;
}

try {
  for (const phone of [true, false]) {
    const page = await open(phone);
    const name = phone ? "phone" : "desktop";
    assert.ok(
      (await page.evaluate(() => innerWidth - screen.width)) <= 0,
      `${name} fits`,
    );
    // Every local page, picture and video the app points at exists.
    const urls = await page.$$eval("[href], [src], [poster]", (all) =>
      all.flatMap((n) => [n.href, n.src, n.poster]).filter(Boolean),
    );
    for (const u of new Set(urls.filter((u) => u.startsWith(base))))
      assert.ok((await page.request.head(u)).ok(), u);
    if (shot) {
      await page.screenshot({ path: `${shot}-${name}.png` });
      await page.screenshot({
        path: `${shot}-${name}-full.png`,
        fullPage: true,
      });
    }
    await page.click("#copy-link");
    await page.waitForSelector("text=Link copied.");
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      LINK,
    );
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.outside, []);
    // Sign up leads to the questions, and the logo leads back.
    await page.click("#sign-up");
    await page.click("#serious");
    await page.click(".home");
    await page.waitForURL(/app\.html/);
    await page.context().close();
  }

  // Each video really plays under the page's own security policy.
  const page = await open(true);
  const lengths = await page.$$eval("video", (all) =>
    Promise.all(
      all.map(
        (v) =>
          new Promise((ok, no) => {
            v.onloadedmetadata = () => ok(v.duration);
            v.onerror = () => no(new Error(v.src));
            v.preload = "metadata";
            v.load();
          }),
      ),
    ),
  );
  assert.equal(lengths.length, 3);
  assert.ok(lengths.every((s) => s > 150));

  // The browser accepts the manifest as installable.
  const cdp = await page.context().newCDPSession(page);
  const manifest = await cdp.send("Page.getAppManifest");
  assert.deepEqual(manifest.errors, []);
  const { installabilityErrors } = await cdp.send(
    "Page.getInstallabilityErrors",
  );
  // Test windows are private ones, which never install anything.
  assert.deepEqual(
    installabilityErrors
      .map((e) => e.errorId)
      .filter((e) => e !== "in-incognito"),
    [],
  );

  // Save button: hidden until offered, steps come back after a "no".
  assert.ok(await page.isHidden("#install"));
  await page.evaluate(() => {
    const e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = async () => {};
    e.userChoice = Promise.resolve({ outcome: "dismissed" });
    dispatchEvent(e);
  });
  assert.ok(await page.isHidden("#install-help"));
  await page.click("#install");
  await page.waitForSelector("#install-help:visible");
  await page.evaluate(() => dispatchEvent(new Event("appinstalled")));
  assert.ok(await page.isVisible("#installed"));
  await page.context().close();

  // Share button: only where the device has a share sheet, always the one link.
  const sharing = await open(true, () => {
    navigator.share = async (d) => (window.shared = d);
  });
  await sharing.click("#share-link");
  assert.equal(await sharing.evaluate(() => window.shared.url), LINK);
  assert.match(await sharing.evaluate(() => window.shared.text), /Not proven/);
  await sharing.context().close();
  console.log("app page test passed");
} finally {
  await browser.close();
  server.close();
}
