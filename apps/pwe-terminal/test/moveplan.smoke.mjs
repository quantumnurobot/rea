// 🎯 The plan is drawn where a move starts and stays there while the price
// goes on, in the simulator. node test/moveplan.smoke.mjs [shot.png]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1800, height: 950 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    localStorage.setItem("pwe.hype.read", "false");
    localStorage.setItem("pwe.tf", JSON.stringify("2s"));
    localStorage.setItem("pwe.tfLock", JSON.stringify("2s"));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  await page.waitForSelector("#feed-list .row[data-pool]", {
    state: "attached",
  });
  const read = () =>
    page.evaluate(() => ({
      pool: location.hash.split("pool=")[1],
      px: window.pweRows().at(-1)?.close,
      move: window.pweMove(),
      lines: window.pwePlan().lines,
    }));
  // The coins are random: look for one that is on its way up.
  let ran = 0;
  const entries = new Map(); // pool + start -> the entries drawn for it
  for (let k = 0; k < 12 && ran < 2; k++) {
    await page.evaluate((i) => {
      const rows = document.querySelectorAll("#feed-list .row[data-pool]");
      rows[i % rows.length]?.click();
    }, k);
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(500);
      const v = await read();
      const entry = v.lines.find((l) => l.title.includes("Entry"));
      if (!v.move || !entry) continue;
      const key = `${v.pool}|${v.move.entryTime}`;
      entries.set(key, (entries.get(key) || new Set()).add(entry.price));
      for (const n of [1, 2, 3])
        assert.ok(v.lines.some((l) => l.title.includes(`TP${n}`)));
      if (v.px > v.move.tp1 && entry.title.includes("start, now +")) {
        ran++;
        if (shot) await page.screenshot({ path: shot });
        break;
      }
    }
  }
  assert.ok(entries.size > 0, "a move was drawn");
  assert.ok(ran > 0, "a coin past target 1 keeps its entry at the start");
  for (const [k, set] of entries) assert.equal(set.size, 1, `${k} moved`);
  assert.deepEqual(errors, []);
  console.log(`moveplan smoke ok (${entries.size} moves)`);
} finally {
  await browser.close();
  server.close();
}
