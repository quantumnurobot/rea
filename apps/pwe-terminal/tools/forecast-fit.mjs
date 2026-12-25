// Fits the 🔮 forecast (js/forecast.js) and writes js/forecast-model.js.
//   node tools/forecast-fit.mjs --real snap.jsonl [--sim 80] [--write]
// real: one JSON line per coin and minute, recorded from DEX Screener for every
//   new and trending pool seen, kept until the end so dead coins count too:
//   { at, pool, dex, px, liq, mc, tx, vol, ch, born } or { at, pool, gone: 1 }
// sim: that many two-hour simulator sessions, read once a minute.
// All scores below come from coins (or a later time) the fit never saw.
import fs from "node:fs";
import { PriceTrack, stageOf } from "../js/early.js";
import {
  CLASSES,
  FEATURES,
  HORIZON_MS,
  brier,
  edgeOf,
  features,
  forecast,
  outcomeOf,
} from "../js/forecast.js";

const arg = (k, d = null) => {
  const i = process.argv.indexOf(`--${k}`);
  return i < 0 ? d : (process.argv[i + 1] ?? true);
};
const MIN = 60_000;
const hash = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

// ---------- samples ----------
// snaps: [{ at, p (coin as the lists have it) }] of one coin, oldest first.
function samples(pool, snaps) {
  const track = new PriceTrack({ keepMs: 1e12 });
  const out = [];
  snaps.forEach(({ at, p, gone }, i) => {
    if (gone || !(p.priceUsd > 0)) return;
    track.see(p, at);
    if (!((p.txns.m5?.buys || 0) + (p.txns.m5?.sells || 0))) return;
    // The first reading at or after ten minutes, at most 3 minutes late.
    const j = snaps.findIndex(
      (s, k) => k > i && s.at - at >= HORIZON_MS - 20_000,
    );
    if (j < 0 || snaps[j].at - at > HORIZON_MS + 3 * MIN) return;
    const px = (s) => ({ px: s.p.priceUsd, liq: s.p.liquidity });
    const path = snaps
      .slice(i + 1, j + 1)
      .filter((s) => !s.gone && s.p.priceUsd > 0);
    if (!path.length) return;
    const got = outcomeOf(px({ p }), path.map(px), px(path.at(-1)));
    const tr = track.read(p.pool, at);
    out.push({
      pool,
      at,
      p,
      tr,
      x: features(p, tr, at),
      y: CLASSES.indexOf(got),
      move: path.at(-1).p.priceUsd / p.priceUsd - 1,
    });
  });
  return out;
}

function readReal(file) {
  const by = new Map();
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line) continue;
    let r;
    try {
      r = JSON.parse(line);
    } catch {
      continue; // the recorder was still writing this line
    }
    const p = r.gone
      ? null
      : {
          pool: r.pool,
          dex: r.dex,
          priceUsd: r.px,
          liquidity: r.liq,
          marketCap: r.mc,
          createdAt: r.born ? new Date(r.born).toISOString() : null,
          change: r.ch || {},
          volume: r.vol || {},
          txns: r.tx || {},
        };
    if (!by.has(r.pool)) by.set(r.pool, []);
    by.get(r.pool).push({ at: r.at, p, gone: !!r.gone });
  }
  return [...by].flatMap(([k, v]) => samples(k, v));
}

async function readSim(sessions) {
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  const real = Date.now;
  let now = Date.parse("2026-01-01T00:00:00Z");
  Date.now = () => now;
  const sim = await import("../js/sim.js");
  const out = [];
  for (let s = 0; s < sessions; s++) {
    now += 86_400_000;
    // A fixed seed per session, so the same command gives the same coins.
    mem.set(
      "pwe.sim",
      JSON.stringify({
        start: Math.floor(now / 1000),
        seed: (s + 1) * 7919,
        realistic: true,
        pwe: false,
      }),
    );
    await freshSession(sim, mem);
    const by = new Map();
    for (let m = 0; m < 130; m++) {
      for (const p of await sim.newPools()) {
        if (!by.has(p.pool)) by.set(p.pool, []);
        by.get(p.pool).push({ at: now, p });
      }
      now += MIN;
    }
    // One reading in five: neighbours a minute apart say nearly the same.
    for (const [k, v] of by)
      out.push(...samples(`${s}:${k}`, v).filter((_, i) => i % 5 === 0));
  }
  Date.now = real;
  return out;
}
// restart() forgets the session in memory; the saved seed is put back.
async function freshSession(sim, mem) {
  const saved = mem.get("pwe.sim");
  const set = globalThis.localStorage.setItem;
  const get = globalThis.localStorage.getItem;
  globalThis.localStorage.removeItem = () => {};
  globalThis.localStorage.getItem = (k) => (k === "pwe.sim" ? saved : get(k));
  sim.restart();
  globalThis.localStorage.getItem = get;
  globalThis.localStorage.setItem = set;
}

// ---------- fit: multinomial logistic regression, Adam, L2 ----------
function fit(rows, { l2 = 0.02, steps = 500 } = {}) {
  const N = FEATURES.length;
  const K = CLASSES.length;
  const q = (v, f) => v[Math.floor(f * (v.length - 1))];
  const mean = [];
  const sd = [];
  const lo = [];
  const hi = [];
  for (let i = 0; i < N; i++) {
    const v = rows.map((r) => r.x[i]).sort((a, b) => a - b);
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    mean.push(m);
    sd.push(Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1);
    lo.push(q(v, 0.002) - 1e-6);
    hi.push(q(v, 0.998) + 1e-6);
  }
  // A coin watched for two hours must not outweigh a hundred short-lived ones.
  const count = new Map();
  for (const r of rows) count.set(r.pool, (count.get(r.pool) || 0) + 1);
  const wt = rows.map((r) => 1 / Math.sqrt(count.get(r.pool)));
  const W = wt.reduce((a, b) => a + b, 0);
  const X = rows.map((r) =>
    r.x.map((v, i) => Math.max(-4, Math.min(4, (v - mean[i]) / sd[i]))),
  );
  const th = Array.from({ length: K }, () => new Float64Array(N + 1));
  const m1 = th.map((t) => t.slice());
  const m2 = th.map((t) => t.slice());
  for (let s = 1; s <= steps; s++) {
    const g = th.map((t) =>
      Float64Array.from(t, (v, i) => (i < N ? l2 * v : 0)),
    );
    for (let r = 0; r < X.length; r++) {
      const x = X[r];
      const z = th.map((t) => {
        let a = t[N];
        for (let i = 0; i < N; i++) a += t[i] * x[i];
        return a;
      });
      const top = Math.max(...z);
      const e = z.map((v) => Math.exp(v - top));
      const sum = e[0] + e[1] + e[2] + e[3];
      for (let k = 0; k < K; k++) {
        const d = ((e[k] / sum - (rows[r].y === k ? 1 : 0)) * wt[r]) / W;
        for (let i = 0; i < N; i++) g[k][i] += d * x[i];
        g[k][N] += d;
      }
    }
    for (let k = 0; k < K; k++)
      for (let i = 0; i <= N; i++) {
        m1[k][i] = 0.9 * m1[k][i] + 0.1 * g[k][i];
        m2[k][i] = 0.999 * m2[k][i] + 0.001 * g[k][i] ** 2;
        th[k][i] -=
          (0.05 * (m1[k][i] / (1 - 0.9 ** s))) /
          (Math.sqrt(m2[k][i] / (1 - 0.999 ** s)) + 1e-8);
      }
  }
  const base = Object.fromEntries(
    CLASSES.map((c, k) => [
      c,
      rows.reduce((a, r, i) => a + (r.y === k ? wt[i] : 0), 0) / W,
    ]),
  );
  return {
    mean,
    sd,
    lo,
    hi,
    w: th.map((t) => [...t.slice(0, N)]),
    b: th.map((t) => t[N]),
    base,
    skill: 1,
  };
}

// ---------- score on unseen coins ----------
const say = (rows, model) =>
  rows
    .map((r) => ({ r, f: forecast(r.p, { model, track: r.tr, now: r.at }) }))
    .filter((x) => x.f);
const pc = (v) => `${(v * 100).toFixed(1)}%`;
const mid = (v) =>
  [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? NaN;
function skillOf(scored, base) {
  let a = 0;
  let b = 0;
  for (const { r, f } of scored) {
    a += brier(f, CLASSES[r.y]);
    b += brier(base, CLASSES[r.y]);
  }
  return 1 - a / b;
}
function table(scored, key, cuts = 5) {
  const s = [...scored].sort((a, b) => a.f[key] - b.f[key]);
  const k = CLASSES.indexOf(key);
  for (let i = 0; i < cuts; i++) {
    const g = s.slice((i * s.length) / cuts, ((i + 1) * s.length) / cuts);
    if (!g.length) continue;
    const said = g.reduce((a, x) => a + x.f[key], 0) / g.length;
    const was = g.filter((x) => x.r.y === k).length / g.length;
    console.log(
      `    said ${pc(said).padStart(6)}  happened ${pc(was).padStart(6)}  (${g.length} readings, ${new Set(g.map((x) => x.r.pool)).size} coins)`,
    );
  }
}
function crossValidate(rows, folds = 5) {
  const all = [];
  let a = 0;
  let b = 0;
  for (let k = 0; k < folds; k++) {
    const model = fit(rows.filter((r) => hash(r.pool) % folds !== k));
    const test = say(
      rows.filter((r) => hash(r.pool) % folds === k),
      model,
    );
    for (const { r, f } of test) {
      a += brier(f, CLASSES[r.y]);
      b += brier(model.base, CLASSES[r.y]);
    }
    all.push(...test);
  }
  return { scored: all, skill: 1 - a / b };
}

// Which order would have served Auto best? Per five-minute round the first ten
// coins by each rule, among those Auto may buy. Move is capped at +100%.
function orders(scored) {
  const rules = {
    "as recorded (random)": (x) => hash(x.r.pool + x.r.at),
    "early stage now     ": (x) => -x.st.rank * 1e3 + x.st.score,
    "edge up-down-2rug   ": (x) => edgeOf(x.f),
    "up - rug            ": (x) => x.f.up - x.f.rug,
    "up - down - rug     ": (x) => x.f.up - x.f.down - x.f.rug,
    "up only             ": (x) => x.f.up,
    "up / (rug + down)   ": (x) => x.f.up / (x.f.rug + x.f.down + 0.02),
    "stage, then up-rug  ": (x) => -x.st.rank * 1e3 + (x.f.up - x.f.rug),
    "stage, then ratio   ": (x) =>
      -x.st.rank * 1e3 + x.f.up / (x.f.rug + x.f.down + 0.02),
  };
  const all = scored.map((x) => ({ ...x, st: stageOf(x.r.p, x.r.tr, x.r.at) }));
  const rugs = all.map((x) => x.f.rug).sort((a, b) => a - b);
  const cut = rugs[Math.floor(rugs.length * 0.8)];
  const start = all.filter((x) => ["rising", "floor"].includes(x.st.key));
  for (const [what, pool] of [
    ["just rising or off the floor", start],
    [
      "just rising or off the floor, crash chance under the cut",
      start.filter((x) => x.f.rug < cut),
    ],
    [
      "not dead or already ran",
      all.filter((x) => !x.st.out && x.st.key !== "ran"),
    ],
    [
      "same, crash chance under the cut",
      all.filter((x) => !x.st.out && x.st.key !== "ran" && x.f.rug < cut),
    ],
  ]) {
    console.log(`  order, ${what} (${pool.length} readings)`);
    const rounds = new Map();
    for (const x of pool) {
      const k = Math.floor(x.r.at / (5 * MIN));
      if (!rounds.has(k)) rounds.set(k, []);
      rounds.get(k).push(x);
    }
    for (const [n, rule] of Object.entries(rules)) {
      const g = [...rounds.values()].flatMap((r) => {
        const seen = new Set();
        return [...r]
          .sort((a, b) => rule(b) - rule(a))
          .filter((x) => !seen.has(x.r.pool) && seen.add(x.r.pool))
          .slice(0, 10);
      });
      const avg =
        g.reduce((a, x) => a + Math.min(1, x.r.move), 0) / (g.length || 1);
      console.log(
        `    ${n} up ${pc(g.filter((x) => x.r.y === 0).length / g.length).padStart(6)} · down ${pc(g.filter((x) => x.r.y === 2).length / g.length).padStart(6)} · rug ${pc(g.filter((x) => x.r.y === 3).length / g.length).padStart(6)} · average ${pc(avg).padStart(6)} (${g.length}, ${new Set(g.map((x) => x.r.pool)).size} coins)`,
      );
    }
  }
}

function report(name, rows) {
  const coins = new Set(rows.map((r) => r.pool)).size;
  const share = CLASSES.map(
    (c, k) => `${c} ${pc(rows.filter((r) => r.y === k).length / rows.length)}`,
  );
  console.log(
    `\n== ${name}: ${rows.length} readings of ${coins} coins · ${share.join(" · ")}`,
  );
  const cv = crossValidate(rows);
  console.log(`  unseen coins: skill ${pc(cv.skill)} better than the averages`);
  for (const c of ["up", "down", "rug"]) {
    console.log(`  ${c}:`);
    table(cv.scored, c);
  }
  // Later in time and new coins only: closest to real use.
  const ats = rows.map((r) => r.at).sort((a, b) => a - b);
  const cut = ats[Math.floor(ats.length * 0.6)];
  const early = rows.filter((r) => r.at + HORIZON_MS < cut);
  const known = new Set(early.map((r) => r.pool));
  const late = rows.filter((r) => r.at >= cut && !known.has(r.pool));
  let later = null;
  if (early.length > 200 && late.length > 100) {
    const m = fit(early);
    later = skillOf(say(late, m), m.base);
    console.log(
      `  later coins only: skill ${pc(later)} (${late.length} readings, ${new Set(late.map((r) => r.pool)).size} coins)`,
    );
  }
  if (arg("order")) orders(cv.scored);
  // Does the order it gives Auto pick better coins?
  const s = [...cv.scored].sort((x, y) => edgeOf(y.f) - edgeOf(x.f));
  const line = (label, g) =>
    console.log(
      `  ${label}: up ${pc(g.filter((x) => x.r.y === 0).length / g.length)} · rug ${pc(g.filter((x) => x.r.y === 3).length / g.length)} · middle move ${pc(mid(g.map((x) => x.r.move)))} (${new Set(g.map((x) => x.r.pool)).size} coins)`,
    );
  line("best tenth by forecast ", s.slice(0, s.length / 10));
  line("everything             ", s);
  line("worst tenth by forecast", s.slice(-s.length / 10));
  const rug = cv.scored.map((x) => x.f.rug).sort((a, b) => a - b);
  const model = fit(rows);
  model.skill = +Math.min(cv.skill, later ?? cv.skill).toFixed(4);
  model.rugCut = +rug[Math.floor(rug.length * 0.8)].toFixed(3);
  const risky = cv.scored.filter((x) => x.f.rug >= model.rugCut);
  line(`avoided (crash chance ${pc(model.rugCut)}+)`, risky);
  line(
    "kept",
    cv.scored.filter((x) => x.f.rug < model.rugCut),
  );
  return {
    ...model,
    coins,
    readings: rows.length,
    from: new Date(ats[0]).toISOString(),
    to: new Date(ats.at(-1)).toISOString(),
    scored: cv.scored,
  };
}

const out = {};
if (arg("real")) out.real = report("Real coins", readReal(arg("real")));
if (arg("sim"))
  out.sim = report("Simulator", await readSim(Number(arg("sim"))));
if (arg("write")) {
  const round = (v) =>
    JSON.stringify(v, (k, x) =>
      k === "scored" ? undefined : typeof x === "number" ? +x.toFixed(5) : x,
    );
  fs.writeFileSync(
    new URL("../js/forecast-model.js", import.meta.url),
    `// Written by tools/forecast-fit.mjs; don't edit by hand.\n// real: recorded Solana coins. sim: the launch simulator's own made-up coins.\n${Object.entries(
      out,
    )
      .map(([k, v]) => `export const ${k} = ${round(v)};`)
      .join("\n")}\n`,
  );
  console.log("\nwrote js/forecast-model.js");
}
