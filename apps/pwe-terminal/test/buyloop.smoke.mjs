// Browser test: 🟢 Buy practice opens over the terminal, starts by
// itself, buys for the whole round, starts the next one, resumes after a
// reload, stops on Stop, and leaves the practice books alone.
// Usage: node test/buyloop.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fmtUsdFull } from "../js/format.js";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 950 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date("2026-12-28T13:00:00Z") });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i += 5) {
      await page.clock.fastForward(5000);
      await page.evaluate(() => 0);
    }
  };
  const look = () =>
    page.evaluate(() => {
      const v = window.pweBuyLoop();
      return {
        on: v.timer.on,
        n: v.timer.round,
        t: v.round.t,
        seed: v.round.seed,
        buys: v.round.buys.length,
        past: v.past,
        sel: v.sel,
        offered: v.round.offered,
        open: v.round.open.size,
      };
    });
  const books = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("pwe.paper"))
        .map((k) => [k, (JSON.parse(localStorage[k]).history || []).length]),
    );

  await page.goto(url);
  await run(5);
  assert.equal(await page.locator("#bl").isHidden(), true);
  assert.equal((await look()).on, false, "nothing runs until it is opened");
  await page.locator("#bl-btn").click();
  assert.equal(await page.locator("#bl").isVisible(), true);
  await run(240);
  let v = await look();
  assert.equal(v.on, true);
  assert.ok(v.buys >= 1, `${v.buys} buys in 4 minutes`);
  assert.equal(await page.locator(".bl-coin").count(), 10);
  assert.match(
    await page.locator(".bl-coin b").first().textContent(),
    /★ \$PWE3D/,
  );
  assert.match(
    await page.locator("#bl .bl-warn").textContent(),
    /PWE3D is set to climb the most in this simulation/,
  );
  assert.equal(
    await page.locator("#bl-coins", { hasText: "needs free money" }).count(),
    await page.evaluate(() => {
      const { round } = window.pweBuyLoop();
      const waits = (q) => !round.open.has(q) && !round.canPay(q);
      return round.offered.some(waits) ? 1 : 0;
    }),
  );
  assert.match(await page.locator("#bl").textContent(), /Fees paid\$\d+\.\d\d/);
  assert.equal(await page.locator("#bl-list div").count(), 12);
  // The list shows the newest 60.
  assert.equal(await page.locator("#bl-log tr").count(), Math.min(60, v.buys));
  assert.match(
    await page.locator("#bl-log-sum").textContent(),
    new RegExp(`^Total${v.buys} buys\\$[\\d,.]+[+−]\\$.* open$`),
  );
  // ⏱ The main chart's candle sizes; ones too long for the round are off.
  const names = (q) => page.locator(`#bl-tfs button${q}`).allTextContents();
  const main = await page.locator("#tf button").allTextContents();
  assert.deepEqual(
    await names(""),
    main.map((q) => q.trim()),
  );
  assert.deepEqual(await names(":disabled"), ["15m", "30m", "1h", "4h", "1d"]);
  assert.deepEqual(await names('[aria-pressed="true"]'), ["5s"]);
  await page.locator('[data-bltf="1s"]').click();
  assert.deepEqual(await names('[aria-pressed="true"]'), ["1s"]);
  if (shot) {
    await page.evaluate(() => document.querySelector("#bl-follow").click());
    await page.evaluate(() => document.querySelector("#bl-follow").click());
    await page.screenshot({ path: `${shot}.png` });
  }

  // 🌊 Elliott waves: on at first, hidden and shown by the button.
  const wavesBtn = page.locator("#bl-waves");
  assert.match(await wavesBtn.textContent(), /Hide/);
  await wavesBtn.click();
  assert.match(await wavesBtn.textContent(), /Show/);
  if (shot) await page.screenshot({ path: `${shot}-hidden.png` });

  // The coin's name on the chart: the coin shown, dragged, kept, put back.
  const wm = page.locator("#bl-wm");
  assert.equal(
    (await page.locator("#bl-wm-name").textContent()).replace(" ▲", ""),
    (await look()).sel,
  );
  const spot = () => wm.boundingBox();
  await wm.scrollIntoViewIfNeeded();
  const s0 = await spot();
  await page.mouse.move(s0.x + 20, s0.y + 10);
  await page.mouse.down();
  // To the right: a long name starts too near the left edge.
  await page.mouse.move(s0.x + 80, s0.y + 70, { steps: 4 });
  await page.mouse.up();
  const s1 = await spot();
  assert.ok(Math.abs(s1.x - s0.x - 60) < 2 && Math.abs(s1.y - s0.y - 60) < 2);
  assert.ok(await page.evaluate(() => !!localStorage["pwe.buyLoop.wm"]));
  await run(5);
  assert.ok(Math.abs((await spot()).y - s1.y) < 2, "stays after a redraw");
  if (shot) await page.screenshot({ path: `${shot}-name.png` });
  await wm.dblclick({ position: { x: 20, y: 10 } });
  assert.ok(Math.abs((await spot()).y - s0.y) < 2, "back in the middle");

  // A coin picked by hand stays on the chart.
  await page.locator('.bl-coin[data-blcoin="PWELOCK"]').click();
  await run(60);
  assert.equal((await look()).sel, "PWELOCK");

  // 1 to 10 coins, and which ones.
  await page.locator("#bl-count").selectOption("3");
  assert.deepEqual((await look()).offered, ["PWE3D", "PWEDATING", "PWEBFP"]);
  await page.locator('[data-bloffer="SAI"]').click();
  await page.locator('[data-bloffer="PWEDATING"]').click();
  assert.deepEqual((await look()).offered, ["PWE3D", "PWEBFP", "SAI"]);
  assert.equal(await page.locator("#bl-count").inputValue(), "3");
  await page.locator("#bl-count").selectOption("1");
  await page.locator('[data-bloffer="PWE3D"]').click();
  assert.deepEqual((await look()).offered, ["PWE3D"], "never none");
  const before = (await look()).buys;
  await run(120);
  const late = await page.evaluate(
    (k) =>
      window
        .pweBuyLoop()
        .round.buys.slice(k)
        .map((b) => b.symbol),
    before,
  );
  assert.ok(late.every((q) => q === "PWE3D"));

  // A reload goes on where the round was.
  v = await look();
  await page.goto(`${url}?again#buy-practice`);
  await run(5);
  const w = await look();
  assert.equal(w.seed, v.seed);
  assert.match(await wavesBtn.textContent(), /Show/, "still hidden");
  await wavesBtn.click();
  assert.match(await wavesBtn.textContent(), /Hide/);
  assert.deepEqual(w.offered, ["PWE3D"], "the picked coins are kept");
  assert.ok(w.buys >= v.buys, "and so are the buys");
  await page.locator("#bl-count").selectOption("10");
  assert.ok(w.t >= v.t - 5 && w.t <= v.t + 12, `${v.t}s, then ${w.t}s`);
  assert.equal(await page.locator("#bl").isVisible(), true, "opened by link");

  // 🔄 Refresh: comes back here with the round, and says when the site has a
  // newer version than the page (the live site tags main.js with ?v=).
  const refresh = page.locator("#bl-refresh");
  assert.equal(await refresh.textContent(), "🔄 Refresh");
  let tag = "aaa1111";
  await page.route(
    (u) => /^\/(index\.html)?$/.test(u.pathname),
    async (r) => {
      const res = await r.fetch();
      const body = (await res.text()).replace(
        /js\/main\.js"/,
        `js/main.js?v=${tag}"`,
      );
      await r.fulfill({ response: res, body });
    },
  );
  v = await look();
  await Promise.all([page.waitForEvent("load"), refresh.click()]);
  await run(5);
  const f = await look();
  assert.equal(f.seed, v.seed, "the same round");
  assert.deepEqual(f.offered, v.offered);
  assert.equal(await page.locator("#bl").isVisible(), true);
  assert.equal(await refresh.textContent(), "🔄 Refresh", "it is the newest");
  tag = "bbb2222";
  await run(185);
  await page.waitForFunction(() =>
    /new version/.test(document.querySelector("#bl-refresh").textContent),
  );
  await Promise.all([page.waitForEvent("load"), refresh.click()]);
  await run(5);
  assert.equal(await refresh.textContent(), "🔄 Refresh");

  // The full round, then the next one by itself, also with the screen closed.
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#bl").isHidden(), true);
  assert.equal(new URL(page.url()).hash, "", "a reload stays closed");
  await run(480);
  v = await look();
  assert.equal(v.n, 2, "round 2 runs");
  assert.ok(v.past[0].buys >= 6, `${v.past[0].buys} buys in round 1`);
  assert.equal(v.past[0].closed, v.past[0].buys);
  await page.locator("#bl-btn").click();
  await run(5);
  assert.equal(await page.locator("#bl-past tr").count(), 1);
  // 🧾 The totals of the round that ended.
  const p = v.past[0];
  const totals = await page.locator("#bl-totals").textContent();
  assert.match(totals, /Round 1 totals/);
  for (const text of [
    `Trades${p.closed}`,
    `Won${p.wins} (`,
    `Lost${p.closed - p.wins}`,
    `Fees paid$${p.fees.toFixed(2)}`,
    `Ending balance${fmtUsdFull(p.equity)}`,
  ])
    assert.ok(totals.includes(text), `${text} in ${totals}`);
  assert.ok(Math.abs(p.equity - 300 - p.pnl) < 0.01);
  if (shot) await page.screenshot({ path: `${shot}-totals.png` });

  // Stop stays stopped, and Start goes on from the same second.
  await page.locator("#bl-start").click();
  v = await look();
  await run(30);
  assert.equal((await look()).t, v.t);
  await page.locator("#bl-start").click();
  await run(10);
  assert.ok((await look()).t > v.t && (await look()).t <= v.t + 12);

  // Rounds of 30 and 60 minutes; a shorter length ends a longer round.
  await page.locator('[data-blmin="60"]').click();
  await run(5);
  assert.match(await page.locator("#bl-clock").textContent(), /^5\d:\d\d$/);
  await run(1000);
  assert.equal((await look()).n, 2, "still round 2");
  await page.locator('[data-bltf="15m"]').click();
  assert.deepEqual(await names('[aria-pressed="true"]'), ["15m"]);
  await page.locator('[data-blmin="15"]').click();
  await run(5);
  v = await look();
  assert.equal(v.n, 3);
  assert.deepEqual(await names('[aria-pressed="true"]'), ["5m"]);
  await page.locator('[data-bltf="2s"]').click();
  // The profit column is not cut off.
  assert.ok(
    await page.evaluate(() => {
      const side = document.querySelector("#bl .fxd-side");
      return side.scrollWidth <= side.clientWidth;
    }),
    "the side panel fits",
  );
  assert.equal(v.past[0].closed, v.past[0].buys, "all sold at the end");
  // 📈 The EMA cross from the start, both lines drawn; the others can be picked,
  // and the pick is kept on a reload.
  const how = () =>
    page.evaluate(() => {
      const { round, rule, emaLines } = window.pweBuyLoop();
      const why = [...new Set(round.closed.map((b) => b.why))];
      const lines = emaLines.map((l) => l.data().length);
      return { rule, barS: round.colors, how: round.rule, why, lines };
    });
  const choose = (id) => page.locator("#bl-rule").selectOption(id);
  let c = await how();
  assert.equal(c.rule, "ema");
  assert.equal(c.how, "ema");
  assert.equal(c.barS, 2, "it reads the candles on the chart");
  assert.ok(c.lines.length === 2 && c.lines.every((n) => n > 10), "two lines");
  await choose("turn");
  assert.equal((await how()).barS, 0);
  assert.equal(await page.locator("#bl-how-ema").isHidden(), true);
  await choose("white");
  await run(60);
  c = await how();
  assert.equal(c.barS, 2);
  assert.deepEqual(c.lines, [0, 0], "no lines for the other rules");
  assert.ok(c.why.includes("white candle"), c.why.join());
  await choose("ema");
  await run(120);
  c = await how();
  assert.ok(
    c.why.some((w) => /EMA cross down|trailing stop/.test(w)),
    c.why.join(),
  );
  if (shot) await page.screenshot({ path: `${shot}-colors.png` });
  // The newest buy says BUY, with the wave numbers on and off.
  const last = await page.evaluate(() => window.pweBuyLoop().round.buys.at(-1));
  await page
    .locator(`[data-blcoin="${last.symbol}"]`)
    .first()
    .dispatchEvent("pointerdown");
  const words = () =>
    page.evaluate(() =>
      window
        .pweBuyLoop()
        .series.markers()
        .filter((m) => m.shape === "arrowUp" && m.color !== "transparent")
        .map((m) => m.text),
    );
  assert.match((await words()).at(-1), /^BUY( AGAIN)?$/);
  await wavesBtn.click();
  assert.match((await words()).at(-1), /^BUY( AGAIN)?$/);
  await wavesBtn.click();
  // The newest sale of a coin says CLOSE with its result.
  const shut = await page.evaluate(() =>
    window.pweBuyLoop().round.closed.at(-1),
  );
  await page
    .locator(`[data-blcoin="${shut.symbol}"]`)
    .first()
    .dispatchEvent("pointerdown");
  const closed = await page.evaluate(() =>
    window
      .pweBuyLoop()
      .series.markers()
      .filter((m) => m.shape === "arrowDown")
      .map((m) => m.text),
  );
  assert.match(closed.at(-1), /^CLOSE [+−-]\$/);

  const all = v.past.reduce((a, q) => a + q.buys, 0);
  assert.match(
    await page.locator("#bl-sum").textContent(),
    new RegExp(`^Total\\d+m${all}`),
  );

  // 💼 PKWONE: its own $5,000 and rounds; the $300 round waits meanwhile.
  const small = await look();
  await page.locator('[data-blaccount="pkwone"]').click();
  await run(240);
  const pk = await look();
  assert.equal(pk.on, true);
  assert.equal(pk.n, 1);
  assert.deepEqual(pk.past, []);
  assert.equal(await page.locator("#bl-totals").isHidden(), true);
  assert.ok(pk.buys >= 1, `${pk.buys} PKWONE buys`);
  assert.match(await page.locator("#bl-log").textContent(), /\$500/);
  assert.match(
    await page.locator("#bl").textContent(),
    /starts with\s+\$5,000/,
  );
  if (shot) await page.screenshot({ path: `${shot}-pkwone.png` });
  await page.goto(`${url}?pk#buy-practice`);
  await run(5);
  assert.equal((await look()).seed, pk.seed, "PKWONE is still open");
  await page.locator('[data-blaccount="small"]').click();
  const back = await look();
  assert.equal(back.seed, small.seed);
  assert.equal(back.past.length, small.past.length);
  assert.ok(back.t - small.t <= 2, `${small.t}s, then ${back.t}s`);

  // One desk at a time.
  await page.locator("#fxd-btn").click();
  assert.equal(await page.locator("#bl").isHidden(), true);
  assert.equal(await page.locator("#fxd").isVisible(), true);
  await page.locator("#bl-btn").click();
  assert.equal(await page.locator("#fxd").isHidden(), true);
  assert.equal(await page.locator("#bl").isVisible(), true);

  // 🧹 Reset: the first press only asks, the second starts the account over.
  const resetBtn = page.locator("#bl-reset");
  const old = await look();
  assert.ok(old.past.length);
  await resetBtn.click();
  assert.match(await resetBtn.textContent(), /again/);
  assert.equal((await look()).past.length, old.past.length);
  if (shot) {
    await resetBtn.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${shot}-reset.png` });
  }
  await run(5);
  assert.match(await resetBtn.textContent(), /Reset$/m, "it calms down");
  await resetBtn.click();
  await resetBtn.click();
  const clean = await look();
  assert.deepEqual(
    [clean.past.length, clean.n, clean.buys, clean.on],
    [0, 1, 0, old.on],
  );
  assert.deepEqual(clean.offered, old.offered);
  assert.notEqual(clean.seed, old.seed);
  const kept = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("pwe.buyLoop.backup")),
  );
  assert.equal(kept.past.length, old.past.length, "the old rounds are kept");

  // Small screens: nothing wider than the window.
  await page.setViewportSize({ width: 390, height: 844 });
  await run(5);
  assert.ok(
    await page.evaluate(
      () => document.querySelector("#bl").scrollWidth <= window.innerWidth,
    ),
    "fits a phone",
  );
  if (shot) await page.screenshot({ path: `${shot}-phone.png` });

  for (const [k, trades] of await books())
    assert.equal(trades, 0, `${k} untouched`);
  assert.deepEqual(errors, []);
  console.log(`buy loop smoke ok: ${old.past.at(-1).buys} buys in round 1`);
} finally {
  await browser.close();
  server.close();
}
