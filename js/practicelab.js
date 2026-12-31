// 🧪 Practice lab: the 12 practices of practices.js in one table, run side by
// side on one clock, with every finished round kept. Simulated only: it reads
// no market, holds no wallet and can't place an order.

import {
  BASIS,
  FEW,
  LENGTHS_MIN,
  PRACTICES,
  ROLES,
  STEP_S,
  check,
  read,
  record,
  results,
  stepsIn,
  tally,
  toCsv,
  verdictText,
} from "./practices.js?v=289f7384";
import {
  SPEEDS,
  clock,
  endsAt,
  nextRound,
  setSpeed,
  startRun,
} from "./practiceclock.js?v=289f7384";
import { esc, fmtSignedUsd, fmtUsdFull } from "./format.js?v=289f7384";

const RUN = "pwe.practices.run";
const LOG = "pwe.practices.log";
const CFG = "pwe.practices.cfg";
export const KEEP = 100 * PRACTICES.length; // rows: the last 100 rounds
const BUDGET_MS = 25; // work per tick when catching up

const mmss = (s) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const plain = (v) =>
  Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(Math.abs(v) >= 10 ? 1 : 2);
export function show(v, unit) {
  if (v === null || !Number.isFinite(v)) return "–";
  if (unit === "usd") return fmtUsdFull(v);
  if (unit === "usd±") return fmtSignedUsd(v);
  if (unit === "pct±") return `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  if (unit === "pct") return `${v.toFixed(1)}%`;
  if (unit === "min") return `${v.toFixed(1)} min`;
  return plain(v);
}
const READING = {
  right: "✅ The reading was right",
  missed: "🔍 A real difference was missed",
  fooled: "⚠️ Chance fooled this reading",
};

// store: { get, set }. button: the top bar's button, which shows the time left.
export function initPracticeLab(root, { store, button, now = Date.now }) {
  const $ = (id) => root.querySelector(`#pl-${id}`);
  const cfg = {
    minutes: 15,
    loop: true,
    speed: 1,
    role: "all",
    ...store.get(CFG, {}),
  };
  if (!LENGTHS_MIN.includes(cfg.minutes)) cfg.minutes = 15;
  if (!SPEEDS.includes(cfg.speed)) cfg.speed = 1;
  let run = store.get(RUN, null);
  let log = store.get(LOG, []);
  let openId = "";
  let shown = null; // the finished round left on screen after a stop
  let rows = {}; // id -> results so far
  let rowsSeed = null;
  let painted = "";

  const saveCfg = () => store.set(CFG, cfg);
  const saveRun = () => store.set(RUN, run);

  // Steps that every practice has finished.
  const made = () => Math.min(...PRACTICES.map((p) => rows[p.id]?.length || 0));

  // Adds the results due by now, a few milliseconds of work at a time.
  // True once every practice is up to date.
  function fill(seed, steps) {
    if (rowsSeed !== seed) {
      rows = Object.fromEntries(PRACTICES.map((p) => [p.id, []]));
      rowsSeed = seed;
    }
    const t0 = performance.now();
    // Step by step, so all 12 always hold about the same number of results.
    for (let k = made(); k < steps; k++)
      for (const p of PRACTICES) {
        if (rows[p.id].length > k) continue;
        if (performance.now() - t0 > BUDGET_MS) return false;
        rows[p.id].push(...results(p, seed, k, k + 1));
      }
    return true;
  }

  function finish() {
    log = store.get(LOG, []);
    const at = endsAt(run);
    // Another open tab may have kept this round already.
    if (!log.some((x) => x.seed === run.seed && x.minutes === run.minutes)) {
      log = [
        ...log,
        ...PRACTICES.map((p) =>
          record(p, run.seed, run.minutes, rows[p.id], at),
        ),
      ].slice(-KEEP);
      try {
        store.set(LOG, log);
      } catch {
        // The browser's storage is full: keep the newer half.
        log = log.slice(
          -Math.ceil(log.length / PRACTICES.length / 2) * PRACTICES.length,
        );
        store.set(LOG, log);
      }
    }
    shown = { ...run };
    run = nextRound(run, now());
    saveRun();
  }

  function tick() {
    // Another tab may have started, stopped or finished it.
    run = store.get(RUN, null);
    if (run) {
      shown = null;
      const c = clock(run, now());
      const ready = fill(run.seed, Math.floor(c.elapsed / STEP_S));
      if (c.done && ready) finish();
    }
    button.classList.toggle("on", !!run);
    const label = run
      ? `🧪 Practices ${mmss(clock(run, now()).left)}`
      : "🧪 Practices";
    if (button.textContent !== label) button.textContent = label;
    if (!root.hidden) paint();
  }

  // ---------- screen ----------
  const chosen = () =>
    PRACTICES.filter((p) => cfg.role === "all" || p.role === cfg.role);

  function detail(p, r) {
    const t = tally(p, log);
    const last = log
      .filter((x) => x.id === p.id)
      .slice(-5)
      .reverse();
    const nums = p.extra
      .map(
        (e, i) =>
          `<tr><td>${esc(e.label)}</td>${r.arms.map((a) => `<td>${show(a.extra[i], e.unit)}</td>`).join("")}</tr>`,
      )
      .join("");
    const wins = p.arms.map((a, i) => `${esc(a)} led ${t.wins[i]}`).join(", ");
    return `<div class="pl-detail">
      <p>${esc(p.how)}</p>
      <div class="pl-scroll"><table class="wd-table"><thead><tr><th>Data</th>${p.arms.map((a) => `<th>${esc(a)}</th>`).join("")}</tr></thead><tbody>
        <tr><td>${esc(p.metric)}</td>${r.arms.map((a) => `<td>${show(a.mean, p.unit)}</td>`).join("")}</tr>${nums}
      </tbody></table></div>
      ${
        t.rounds
          ? `<p><b>${t.rounds} finished round${t.rounds === 1 ? "" : "s"}</b>, ${t.results.toLocaleString("en-US")} results per choice: ${wins}, too close ${t.close}.${t.checked ? ` The reading was right in ${t.right} of ${t.checked}.` : ""}</p>
        <ul class="pl-last">${last
          .map(
            (x) =>
              `<li>${esc(new Date(x.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))} · ${x.minutes} min · ${esc(x.verdict)}${x.truth ? ` · hidden answer: ${esc(x.truth)}. ${READING[x.check]}` : ""}</li>`,
          )
          .join("")}</ul>`
          : `<p class="muted">No finished round yet.</p>`
      }</div>`;
  }

  function row(p) {
    const mine = rows[p.id] || [];
    const r = read(p, mine);
    const lead = r.state === "clear" ? r.lead : [];
    const max = Math.max(1e-9, ...r.arms.map((a) => Math.abs(a.mean || 0)));
    const arms = r.arms
      .map(
        (a, i) =>
          `<li class="${lead.includes(i) ? "lead" : ""}"><span>${esc(a.label)}</span><i class="${a.mean < 0 ? "neg" : ""}" style="--w:${((Math.abs(a.mean || 0) / max) * 100).toFixed(1)}%"></i><b>${show(a.mean, p.unit)}</b></li>`,
      )
      .join("");
    const done = shown && mine.length ? check(p, shown.seed, r) : null;
    const on = openId === p.id;
    return `<tbody data-id="${p.id}"><tr>
      <td><small class="pl-role ${p.role}">${ROLES[p.role]}</small><button type="button" class="pl-name" data-open="${p.id}" aria-expanded="${on}">${esc(p.name)} <span aria-hidden="true">${on ? "▾" : "▸"}</span></button></td>
      <td data-h="Category"><b>${esc(p.category)}</b> <small>${BASIS[p.basis]}</small></td>
      <td data-h="Data to observe">${esc(p.observe)}</td>
      <td><small>${esc(p.metric)}, ${p.better === "low" ? "lower" : "higher"} is better</small><ul class="pl-arms">${arms}</ul></td>
      <td data-h="Reading"><span class="pl-verdict ${r.state}">${mine.length || run ? esc(verdictText(p, r)) : "Not started"}</span>${done ? `<small>Hidden answer: ${esc(done.truth)}. ${READING[done.result]}</small>` : ""}</td>
    </tr>${on ? `<tr class="pl-open"><td colspan="5">${detail(p, r)}</td></tr>` : ""}</tbody>`;
  }

  function paint(force = false) {
    const c = run ? clock(run, now()) : null;
    const n = made();
    const minutes = run?.minutes ?? cfg.minutes;
    for (const b of root.querySelectorAll("[data-pl]")) {
      const [k, v] = b.dataset.pl.split(":");
      const on = String(k === "minutes" ? minutes : cfg[k]) === v;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
      if (k === "minutes") b.disabled = !!run;
    }
    $("go").textContent = run ? "■ Stop" : "▶ Start";
    $("bar").style.width =
      `${c ? (c.elapsed / c.total) * 100 : shown ? 100 : 0}%`;
    $("time").textContent = c
      ? `Round ${run.round} · ${mmss(c.elapsed)} of ${mmss(c.total)} · ${n} of ${stepsIn(minutes)} results per choice`
      : shown
        ? `Round ${shown.round} finished and saved · ${n} results per choice`
        : `${stepsIn(minutes)} results per choice in ${minutes} minutes`;
    const rounds = log.length / PRACTICES.length;
    $("saved").textContent = rounds
      ? `${rounds} finished round${rounds === 1 ? "" : "s"} saved in this browser${log.length >= KEEP ? " (the last 100 are kept)" : ""}`
      : "Finished rounds are saved in this browser";
    $("csv").disabled = $("clear").disabled = !log.length;
    // The table only changes with new results: a redraw would drop the focus.
    const key = [
      rowsSeed,
      PRACTICES.map((p) => rows[p.id]?.length || 0),
      cfg.role,
      openId,
      log.length,
      !!run,
      shown?.seed,
    ].join();
    if (!force && key === painted) return;
    painted = key;
    const focus = document.activeElement?.dataset?.open;
    const table = $("table");
    for (const b of table.querySelectorAll("tbody")) b.remove();
    table.insertAdjacentHTML("beforeend", chosen().map(row).join(""));
    if (focus) table.querySelector(`[data-open="${focus}"]`)?.focus();
  }

  // ---------- controls ----------
  function start() {
    run = startRun({
      minutes: cfg.minutes,
      loop: cfg.loop,
      speed: cfg.speed,
      seed: Math.floor(Math.random() * 2 ** 32),
      now: now(),
    });
    shown = null;
    saveRun();
    tick();
  }
  function stop() {
    // An unfinished round is not kept: it would mix short and full rounds.
    run = null;
    rows = {};
    rowsSeed = null;
    saveRun();
    tick();
  }

  root.addEventListener("click", (e) => {
    if (e.target === root) return close();
    const o = e.target.closest("[data-open]");
    if (o) {
      openId = openId === o.dataset.open ? "" : o.dataset.open;
      return paint();
    }
    const b = e.target.closest("[data-pl]");
    if (!b) return;
    const [k, v] = b.dataset.pl.split(":");
    cfg[k] = k === "role" ? v : k === "loop" ? v === "true" : Number(v);
    saveCfg();
    if (run && k === "speed") run = setSpeed(run, cfg.speed, now());
    if (run && k === "loop") run.loop = cfg.loop;
    if (run) saveRun();
    paint();
  });
  $("go").addEventListener("click", () => (run ? stop() : start()));
  $("csv").addEventListener("click", () => {
    const url = URL.createObjectURL(
      new Blob([toCsv(log)], { type: "text/csv" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "pwe-practice-results.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
  // Two clicks, so a slip can't delete the record.
  let armed = 0;
  $("clear").addEventListener("click", () => {
    if (!armed) {
      $("clear").textContent = "Click again to delete";
      armed = setTimeout(() => {
        armed = 0;
        $("clear").textContent = "Delete results";
      }, 4000);
      return;
    }
    clearTimeout(armed);
    armed = 0;
    $("clear").textContent = "Delete results";
    log = [];
    store.set(LOG, log);
    paint(true);
  });
  $("close").addEventListener("click", () => close());
  // While it is open the page's trading hotkeys rest.
  window.addEventListener(
    "keydown",
    (e) => {
      if (root.hidden) return;
      if (e.key === "Escape") close();
      e.stopPropagation();
    },
    true,
  );
  button.addEventListener("click", () => open());

  let opener = null;
  function open() {
    opener = document.activeElement;
    root.hidden = false;
    log = store.get(LOG, []);
    paint(true);
    $("close").focus();
  }
  function close() {
    root.hidden = true;
    opener?.focus?.();
  }
  $("few").textContent = String(FEW);
  setInterval(tick, 250);
  tick();
  return { open, close, tick };
}
