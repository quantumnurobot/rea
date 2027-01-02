// Trade analysis card: everything behind the coin on the chart, shown before
// any auto practice buy. Why it was picked, which pros hold it (and their
// recent records), token safety, the Hummingbird checklist, and a running
// clock: time since launch, time in the current phase, and when Auto moves on.
//
// Fed by window events from main.js: pwe:select { pool }, pwe:strategy
// { pool, result, fixed }, pwe:scan { on, next, pausedUntil, mode } and
// pwe:buy { pool, reason }. The entry moment can't be predicted: the
// hummingbird only buys when price darts out of the pullback zone.

import { API } from "./config.js?v=fe97d538";
import { cachedHoldings } from "./propicks.js?v=fe97d538";
import { fmtAge, fomoSignals, loadFomo } from "./fomo.js?v=fe97d538";

// ---- pure helpers (tested) -------------------------------------------------

export function fmtDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "–";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  if (d) return `${d}d ${hh}:${mm}:${ss}`;
  return s >= 3600 ? `${hh}:${mm}:${ss}` : `${mm}:${ss}`;
}

const pct = (v) =>
  v == null || !Number.isFinite(Number(v)) ? null : Number(v);

// Jupiter Tokens v2 search item -> safety facts. Missing fields stay null.
export function safetyFromJupiter(t) {
  if (!t || typeof t !== "object") return null;
  const a = t.audit || {};
  return {
    holders: Number.isFinite(t.holderCount) ? t.holderCount : null,
    top10: pct(a.topHoldersPercentage),
    dev: pct(a.devBalancePercentage),
    devMints: Number.isFinite(a.devMints) ? a.devMints : null,
    mintOff:
      typeof a.mintAuthorityDisabled === "boolean"
        ? a.mintAuthorityDisabled
        : null,
    freezeOff:
      typeof a.freezeAuthorityDisabled === "boolean"
        ? a.freezeAuthorityDisabled
        : null,
    organic: pct(t.organicScore),
    organicLabel: t.organicScoreLabel || null,
    launchpad: t.launchpad || null,
    createdAt: t.firstPool?.createdAt || t.createdAt || null,
    verified: !!t.isVerified,
  };
}

// GeckoTerminal token info -> extra facts (holders split, GT score).
export function safetyFromGecko(json) {
  const at = json?.data?.attributes;
  if (!at) return null;
  const d = at.holders?.distribution_percentage || {};
  return {
    holders: Number.isFinite(Number(at.holders?.count))
      ? Number(at.holders.count)
      : null,
    top10: pct(d.top_10),
    gtScore: pct(at.gt_score),
  };
}

// Plain warnings from the safety facts. Each { level: "ok"|"warn"|"bad", text }.
export function safetyFlags(s, pool = {}) {
  const out = [];
  if (!s)
    return [{ level: "warn", text: "Safety data unavailable for this coin" }];
  if (s.mintOff === false)
    out.push({
      level: "bad",
      text: "Mint authority is ON: more coins can be printed",
    });
  else if (s.mintOff) out.push({ level: "ok", text: "Mint authority off" });
  if (s.freezeOff === false)
    out.push({
      level: "bad",
      text: "Freeze authority is ON: wallets can be frozen",
    });
  else if (s.freezeOff) out.push({ level: "ok", text: "Freeze authority off" });
  if (s.top10 != null)
    out.push({
      level: s.top10 > 40 ? "bad" : s.top10 > 25 ? "warn" : "ok",
      text: `Top 10 holders own ${s.top10.toFixed(1)}%`,
    });
  if (s.dev != null)
    out.push({
      level: s.dev > 10 ? "bad" : s.dev > 3 ? "warn" : "ok",
      text: `Developer holds ${s.dev.toFixed(1)}%`,
    });
  if (s.devMints != null && s.devMints > 20)
    out.push({
      level: "warn",
      text: `Developer launched ${s.devMints} coins (serial launcher)`,
    });
  if (s.holders != null)
    out.push({
      level: s.holders < 200 ? "warn" : "ok",
      text: `${s.holders.toLocaleString("en-US")} holders`,
    });
  if (s.organic != null)
    out.push({
      level: s.organic < 30 ? "warn" : "ok",
      text: `Organic activity score ${Math.round(s.organic)}${s.organicLabel ? ` (${s.organicLabel})` : ""}`,
    });
  const liq = pool.liquidity,
    cap = pool.marketCap;
  if (liq != null && cap)
    out.push({
      level: liq / cap < 0.03 ? "warn" : "ok",
      text: `Liquidity $${Math.round(liq).toLocaleString("en-US")} (${((liq / cap) * 100).toFixed(1)}% of cap)`,
    });
  return out;
}

const WAIT_TEXT = {
  scout: "waiting for a first push",
  push: "push building, waiting for the top",
  hover: "waiting for the pullback zone",
  "hover-zone": "in the zone, waiting for buyers to confirm",
  dart: "dart: practice buy signal now",
  review: "paused for review (weak scorecard)",
  skip: "skipped: price fell through the zone",
};
export const waitText = (phase) => WAIT_TEXT[phase] || "watching";

// Raydium API v3 /pools/info/mint response -> the deepest Raydium pool.
export function raydiumFromApi(json) {
  const pool = json?.data?.data?.[0];
  if (!pool) return null;
  const burn = Number(pool.burnPercent);
  const open = Number(pool.openTime);
  return {
    type: pool.type || null,
    tvl: Number.isFinite(Number(pool.tvl)) ? Number(pool.tvl) : null,
    volume24h: Number.isFinite(Number(pool.day?.volume))
      ? Number(pool.day.volume)
      : null,
    burnPct: pool.burnPercent != null && Number.isFinite(burn) ? burn : null,
    openTime: Number.isFinite(open) && open > 0 ? open * 1000 : null,
    pools: Number(json?.data?.count) || 1,
  };
}

export function raydiumFlags(r) {
  if (!r) return [];
  const out = [];
  if (r.burnPct != null)
    out.push({
      level: r.burnPct >= 95 ? "ok" : r.burnPct >= 50 ? "warn" : "bad",
      text: `Raydium LP burned ${r.burnPct.toFixed(0)}%${r.burnPct < 50 ? ": the pool can be pulled" : ""}`,
    });
  if (r.tvl != null)
    out.push({
      level: "ok",
      text: `Raydium${r.type ? ` ${r.type}` : ""} pool TVL $${Math.round(r.tvl).toLocaleString("en-US")}${
        r.volume24h != null
          ? `, 24h volume $${Math.round(r.volume24h).toLocaleString("en-US")}`
          : ""
      }`,
    });
  return out;
}

// AI Agents lines for the card: armed token or dev wallet behind this coin,
// the guard's verdict on it, and the latest agent events.
export function agentLines(agents, guard, pool, now = Date.now()) {
  if (!agents) return [];
  const out = [];
  const tok = (pool?.token?.address || "").toLowerCase();
  const ago = (t) => {
    const ms = now - (typeof t === "number" ? t : Date.parse(t));
    return Number.isFinite(ms) ? `${fmtDuration(ms)} ago` : "";
  };
  const armed = (agents.armed || []).find(
    (a) => String(a.token || "").toLowerCase() === tok,
  );
  if (armed)
    out.push({
      level: "ok",
      text: `🎯 Armed token: ${armed.why || "watched launch"}${armed.by ? ` (by ${armed.by})` : ""} ${ago(armed.at)}`.trim(),
    });
  const devs = agents.devs || [];
  if (devs.length)
    out.push({
      level: "ok",
      text: `👛 ${devs.length} armed dev wallet${devs.length > 1 ? "s" : ""}, latest ${String(devs[0].label || devs[0].wallet || "").slice(0, 24)}${
        devs[0].eth != null ? ` funded ${devs[0].eth} ETH` : ""
      } ${ago(devs[0].at)}`.trim(),
    });
  if (guard) {
    const taxes = [guard.buyTax, guard.sellTax].every((x) => x != null)
      ? ` · tax ${guard.buyTax}% buy / ${guard.sellTax}% sell`
      : "";
    out.push({
      level: guard.pass ? "ok" : "bad",
      text: `🛡 Guard ${guard.pass ? "passed" : "blocked"}${taxes}${
        !guard.pass && guard.reasons?.length
          ? `: ${guard.reasons.slice(0, 2).join("; ")}`
          : ""
      }`,
    });
  }
  for (const ev of (agents.events || []).slice(0, 3))
    out.push({
      level: "muted",
      text: `${ev.text || ev.kind} ${ago(ev.at)}`.trim(),
    });
  return out;
}

// Rug gate verdict (pwe:rug) -> card lines: the verdict first, then every
// failed check, unknown check and passed check.
export function rugLines(rug, alarm) {
  const out = [];
  if (alarm) out.push({ level: "bad", text: `🚨 Rug-watch sold: ${alarm}` });
  if (!rug) return out;
  const secs = Number.isFinite(rug.ms)
    ? ` in ${(rug.ms / 1000).toFixed(1)} s`
    : "";
  // sources: a list of names, or { name: "ok" | error } from the gate.
  const src = Array.isArray(rug.sources)
    ? rug.sources
    : Object.entries(rug.sources || {})
        .filter(([, v]) => v === "ok")
        .map(([k]) => k);
  out.push({
    level: rug.pass ? "ok" : "bad",
    text: `${rug.pass ? "✅ Rug gate passed" : "⛔ Rug gate blocked"}${secs}${
      src.length ? ` (${src.join(", ")})` : ""
    }`,
  });
  // 🛟 What the backup Solana check answered that the main one couldn't.
  if (rug.backup?.length) {
    const by = new Map();
    for (const b of rug.backup)
      by.set(b.from, [...(by.get(b.from) || []), b.what]);
    out.push({
      level: "muted",
      text: `🛟 Backup check filled in: ${[...by]
        .map(([from, what]) => `${what.join(", ")} (${from})`)
        .join("; ")}`,
    });
  }
  for (const f of rug.fails || []) out.push({ level: "bad", text: `⛔ ${f}` });
  for (const u of rug.unknown || [])
    out.push({ level: "warn", text: `❔ ${u}` });
  for (const o of rug.ok || []) out.push({ level: "ok", text: `✅ ${o}` });
  return out;
}

// ---- data ------------------------------------------------------------------

const safetyCache = new Map();
const RAYDIUM = "https://api-v3.raydium.io";

async function fetchSafety(mint, chain) {
  const key = `${chain}:${mint}`;
  const hit = safetyCache.get(key);
  if (hit && Date.now() - hit.at < 120_000) return hit.v;
  const v = { jup: null, gecko: null, errors: [] };
  const jobs = [];
  if (chain === "solana")
    jobs.push(
      fetch(`${API.jupiter}/tokens/v2/search?query=${encodeURIComponent(mint)}`)
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(`Jupiter ${r.status}`)),
        )
        .then((j) => {
          const item = (Array.isArray(j) ? j : []).find((x) => x?.id === mint);
          v.jup = safetyFromJupiter(item);
        })
        .catch((e) => v.errors.push(e.message)),
    );
  jobs.push(
    fetch(`${API.gecko}/networks/${chain}/tokens/${mint}/info`, {
      headers: { Accept: "application/json" },
    })
      .then((r) =>
        r.ok
          ? r.json()
          : Promise.reject(new Error(`GeckoTerminal ${r.status}`)),
      )
      .then((j) => (v.gecko = safetyFromGecko(j)))
      .catch((e) => v.errors.push(e.message)),
  );
  if (chain === "solana")
    jobs.push(
      fetch(
        `${RAYDIUM}/pools/info/mint?mint1=${encodeURIComponent(mint)}&poolType=all&poolSortField=liquidity&sortType=desc&pageSize=1&page=1`,
      )
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(`Raydium ${r.status}`)),
        )
        .then((j) => (v.raydium = raydiumFromApi(j)))
        .catch((e) => v.errors.push(e.message)),
    );
  await Promise.all(jobs);
  safetyCache.set(key, { at: Date.now(), v });
  return v;
}

// ---- view ------------------------------------------------------------------

const S = {
  pool: null,
  chain: "base",
  selectedAt: 0,
  phase: null,
  phaseAt: 0,
  result: null,
  scan: null,
  safety: null,
  held: null,
  bought: null,
  agents: null,
  rugAlarm: null,
  guard: null,
};

const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const short = (a) => (a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "");
const el = (id) =>
  typeof document === "undefined" ? null : document.getElementById(id);

function launchedAt() {
  const t = S.safety?.jup?.createdAt || S.pool?.createdAt;
  const ms = t ? Date.parse(t) : NaN;
  return Number.isFinite(ms) ? ms : null;
}

function renderClock() {
  const box = el("tc-clock");
  if (!box || !S.pool) return;
  const now = Date.now();
  const launch = launchedAt();
  const rows = [
    `<div><small>🕒 Since launch</small><b>${launch ? fmtDuration(now - launch) : "unknown"}</b></div>`,
    `<div><small>⏱ ${esc(S.phase ? waitText(S.phase) : "loading the chart")}</small><b>${fmtDuration(now - (S.phaseAt || S.selectedAt))}</b></div>`,
  ];
  if (S.scan?.on) {
    const until = Math.max(S.scan.next || 0, S.scan.pausedUntil || 0);
    rows.push(
      `<div><small>🔎 Auto moves on in</small><b>${until > now ? fmtDuration(until - now) : "now"}</b></div>`,
    );
  }
  if (S.bought)
    rows.push(
      `<div><small>🐦 Practice bought</small><b>${fmtDuration(now - S.bought)} ago</b></div>`,
    );
  box.innerHTML = rows.join("");
}

function render() {
  const card = el("trade-card");
  if (!card) return;
  const p = S.pool;
  card.hidden = !p;
  if (!p) return;
  const pick = p.proPick;
  const sym = esc(p.token?.symbol || "?");
  el("tc-title").textContent = `🧾 Trade analysis · ${p.token?.symbol || "?"}`;
  el("tc-source").textContent = pick
    ? `⭐ Pro pick ${pick.score}/100`
    : S.scan?.on
      ? "🔎 Strategy scan"
      : "Opened by you";

  // Why picked.
  const why = [];
  if (pick) why.push(...pick.reasons);
  else if (S.scan?.on)
    why.push(
      `In the screener with $${Math.round(p.liquidity || 0).toLocaleString("en-US")} liquidity and rising 5-minute price`,
    );
  else why.push("You opened this coin");
  el("tc-why").innerHTML = why.map((w) => `<li>${esc(w)}</li>`).join("");

  // Pros.
  const mint = p.token?.address;
  const held = S.held?.holdings?.get(mint) || [];
  if (S.chain !== "solana")
    el("tc-pros").innerHTML =
      `<li class="muted">Pro wallets are tracked on Solana only</li>`;
  else if (!S.held)
    el("tc-pros").innerHTML = `<li class="muted">Checking pro wallets…</li>`;
  else if (!held.length)
    el("tc-pros").innerHTML =
      `<li class="muted">No tracked pro wallet holds ${sym} right now</li>`;
  else
    el("tc-pros").innerHTML = held
      .map((h) => {
        const pro = { record: h.record };
        return `<li><b>${esc(h.name)}</b> ${h.fresh ? "🆕 just bought" : "holds"} · wallet <code>${esc(short(h.wallet))}</code>${
          pro?.record
            ? `<br><small class="muted">Record: ${esc(pro.record)}</small>`
            : ""
        }</li>`;
      })
      .join("");

  // Safety.
  const sf = S.safety;
  const merged = sf
    ? {
        ...(sf.gecko || {}),
        ...Object.fromEntries(
          Object.entries(sf.jup || {}).filter(([, v]) => v != null),
        ),
      }
    : null;
  const rugNow = rugByPool.get(p.pool) || null;
  const rugHtml = rugLines(rugNow, S.rugAlarm)
    .map((l) => `<li class="${l.level}">${esc(l.text)}</li>`)
    .join("");
  let flags = sf
    ? [
        ...safetyFlags(sf.jup || sf.gecko ? merged : null, p),
        ...raydiumFlags(sf.raydium),
      ]
    : null;
  // The main data is missing but the 🛟 backup check answered: say so
  // instead of a bare "unavailable".
  if (flags && !(sf.jup || sf.gecko) && rugNow?.backup?.length)
    flags = flags.map((f) =>
      f.text === "Safety data unavailable for this coin"
        ? {
            level: "warn",
            text: "Main safety data unavailable for this coin: the backup check above answered instead",
          }
        : f,
    );
  el("tc-safety").innerHTML =
    rugHtml +
    (!flags
      ? `<li class="muted">Loading holders and authorities…</li>`
      : flags
          .map(
            (f) =>
              `<li class="${f.level}">${f.level === "ok" ? "✅" : f.level === "warn" ? "⚠️" : "⛔"} ${esc(f.text)}</li>`,
          )
          .join("") +
        `<li class="muted small">Snipers and bundlers: not available in the browser. Ask Claude to run a StalkChain check on ${sym}.</li>`);

  // AI Agents (Base snipe mode).
  const abox = el("tc-agents");
  if (abox) {
    const lines = agentLines(S.agents, S.guard, p);
    el("tc-agents-h").hidden = abox.hidden = !lines.length;
    abox.innerHTML = lines
      .map((l) => `<li class="${l.level}">${esc(l.text)}</li>`)
      .join("");
  }

  // FOMO.
  const fbox = el("tc-fomo");
  if (fbox) {
    const fs = S.chain === "solana" ? fomoSignals(S.fomo, mint) : null;
    fbox.innerHTML = !S.fomo
      ? `<li class="muted">No FOMO snapshot loaded</li>`
      : S.chain !== "solana"
        ? `<li class="muted">FOMO signals are tracked on Solana only</li>`
        : fs && (fs.board || fs.entry)
          ? fs.reasons.map((x) => `<li>🔥 ${esc(x)}</li>`).join("")
          : `<li class="muted">Not on the FOMO trending board or in group buys (snapshot ${esc(fmtAge(Date.now() - Date.parse(S.fomo.fetchedAt)))})</li>`;
  }

  // Strategy.
  const r = S.result;
  const icon = { done: "✅", wait: "⏳", fail: "❌", todo: "○" };
  if (!r)
    el("tc-strat").innerHTML =
      `<p class="muted small">Hummingbird Hover isn't running on this coin yet.</p>`;
  else {
    const done = r.steps.filter((s) => s.state === "done").length;
    el("tc-strat").innerHTML =
      `<p><b>${esc(r.title)}</b> · ${done}/${r.steps.length} steps done</p><ol class="tc-steps">${r.steps
        .map(
          (s) =>
            `<li class="${s.state}">${icon[s.state] || "○"} ${esc(s.label)}${s.note ? ` <small>· ${esc(s.note)}</small>` : ""}</li>`,
        )
        .join("")}</ol>`;
  }
  renderClock();
}

function onSelect(e) {
  const p = e.detail?.pool || null;
  const same = p && S.pool && p.pool === S.pool.pool;
  S.pool = p;
  if (!same) {
    S.selectedAt = Date.now();
    S.phase = null;
    S.phaseAt = 0;
    S.result = null;
    S.safety = null;
    S.bought = null;
    S.rugAlarm = null;
  }
  S.chain =
    p?.chain ||
    (p?.token?.address && !p.token.address.startsWith("0x")
      ? "solana"
      : "base");
  render();
  if (!p || same) return;
  const mint = p.token?.address;
  loadFomo().then((f) => ((S.fomo = f), render()));
  fetchSafety(mint, S.chain).then((v) => {
    if (S.pool?.token?.address === mint) ((S.safety = v), render());
  });
  if (S.chain === "solana")
    cachedHoldings()
      .then((h) => ((S.held = h), render()))
      .catch(() => {});
}

function onStrategy(e) {
  const { pool, result } = e.detail || {};
  if (!pool || pool.pool !== S.pool?.pool) return;
  S.result = result || null;
  const ph = result?.phase || null;
  if (ph !== S.phase) ((S.phase = ph), (S.phaseAt = Date.now()));
  render();
}

function onScan(e) {
  S.scan = e.detail || null;
}

function onAgents(e) {
  const d = e.detail || {};
  S.agents = d;
  if (d.pool && d.pool.pool === S.pool?.pool) S.guard = d.guard || null;
  render();
}

const rugByPool = new Map();
function onRug(e) {
  const d = e.detail || {};
  if (d.alarm) {
    if (
      String(d.token || "").toLowerCase() ===
      String(S.pool?.token?.address || "").toLowerCase()
    )
      S.rugAlarm = d.alarm;
  } else if (d.pool) {
    rugByPool.set(d.pool.pool, d);
    if (rugByPool.size > 200) rugByPool.delete(rugByPool.keys().next().value);
  }
  render();
}

function onBuy(e) {
  if (e.detail?.pool?.pool === S.pool?.pool)
    ((S.bought = Date.now()), render());
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  window.addEventListener("pwe:select", onSelect);
  window.addEventListener("pwe:strategy", onStrategy);
  window.addEventListener("pwe:scan", onScan);
  window.addEventListener("pwe:buy", onBuy);
  window.addEventListener("pwe:agents", onAgents);
  window.addEventListener("pwe:rug", onRug);
  setInterval(renderClock, 1000);
}
