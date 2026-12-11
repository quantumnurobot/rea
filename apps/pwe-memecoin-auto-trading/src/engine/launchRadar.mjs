// LAUNCH RADAR: every new memecoin launch, from every launchpad, read in its first minutes.
//
// How fast terminals do it: they do not poll lists. They stream the launchpad programs'
// "create" instructions (Pump.fun create / create_v2, Raydium LaunchLab and the pads built
// on it such as Bonk, Meteora DBC pads) over a WebSocket or Yellowstone gRPC, so a coin is
// seen in the same second it is minted. Then they decide in seconds with a short, fixed
// checklist instead of a long research pass. The radar does the same:
//   1. SEE IT FIRST   new coins arrive from the desk feed every tick, and in live mode from
//                     PumpPortal's free WebSocket (new Pump.fun and Bonk launches + migrations).
//   2. FAST READ      a 0-100 score from the checks a launch shows in its first 1-3 minutes:
//                     dev's past launches, bundles, dev / top-10 / same-funder holdings,
//                     smart wallets buying, buy pressure, curve speed, socials, name copies.
//   3. HARD NO        any red flag (a dev who rugged, heavy bundles, one funder holding a lot)
//                     drops the coin to RED whatever the score.
//   4. RING THE SIGN  an A grade inside the first 3 minutes lights the 🔔 NEW LAUNCH sign
//                     and sends one notification. Paper only: the radar never trades.

const WINDOW_SEC = 180; // a launch is "new" for 3 minutes
const KEEP = 120; // launches kept on the board

export const PADS = [
  "pump.fun",
  "LaunchLab",
  "Bonk",
  "Meteora",
  "Raydium",
  "Moonshot",
  "Bags",
  "Believe",
  "Jup Studio",
  "other",
];

/** Normalise a launchpad name or DexScreener dexId to one of PADS. */
export function padOf(x) {
  const s = String(x ?? "").toLowerCase();
  if (!s) return "other";
  if (s.includes("pump")) return "pump.fun";
  if (s.includes("bonk")) return "Bonk";
  if (s.includes("launchlab")) return "LaunchLab";
  if (s.includes("meteora") || s.includes("dbc")) return "Meteora";
  if (s.includes("raydium")) return "Raydium";
  if (s.includes("moonshot")) return "Moonshot";
  if (s.includes("bags")) return "Bags";
  if (s.includes("believe") || s.includes("launchcoin")) return "Believe";
  if (s.includes("jup")) return "Jup Studio";
  return "other";
}

/**
 * The fast read: score a launch from what it shows in its first minutes.
 * Unknown values (null) neither add nor subtract, but they are listed as unknown.
 */
export function fastRead(tok, ageSec) {
  const checks = [];
  const red = [];
  let score = 40;
  const add = (ok, pts, label) => {
    checks.push({ ok, label });
    score += ok ? pts : -pts;
  };
  const h = tok.dev?.history;
  if (h) {
    const rate = h.launches ? h.migrated / h.launches : 0;
    const rugRate = h.launches ? h.rugged / h.launches : 0;
    // one old rug in a long record is a warning; a habit of rugging is a hard no
    if (h.rugged >= 3 || rugRate >= 0.2) red.push(`dev rugged ${h.rugged} of ${h.launches} coins`);
    else if (h.rugged > 0) add(false, 8, `dev rugged ${h.rugged} before`);
    add(rate >= 0.15, 10, `dev ${h.migrated}/${h.launches} past coins migrated`);
  }
  if (tok.bundlePct != null) {
    if (tok.bundlePct >= 30) red.push(`bundles hold ${tok.bundlePct}%`);
    add(tok.bundlePct < 12, 8, `bundles ${tok.bundlePct}%`);
  }
  if (tok.devPct != null) add(tok.devPct < 6, 6, `dev holds ${tok.devPct}%`);
  if (tok.top10Pct != null) add(tok.top10Pct < 30, 6, `top 10 hold ${tok.top10Pct}%`);
  if (tok.sameFunderPct != null) {
    if (tok.sameFunderPct >= 25) red.push(`one funder holds ${tok.sameFunderPct}%`);
    add(tok.sameFunderPct < 10, 6, `same funder ${tok.sameFunderPct}%`);
  }
  const smart = new Set((tok.smartBuys ?? []).map((b) => b.wallet)).size;
  add(smart >= 1, 6 + Math.min(12, smart * 4), `${smart} smart wallet${smart === 1 ? "" : "s"} bought`);
  const ratio = (tok.buys5m ?? 0) / Math.max(1, tok.sells5m ?? 0);
  add(ratio >= 1.5, 8, `buys/sells ${ratio.toFixed(1)}`);
  const speed = ageSec > 0 ? ((tok.curvePct ?? 0) / ageSec) * 60 : 0; // curve % per minute
  if (tok.stage !== "migrated") add(speed >= 8, 10, `curve +${speed.toFixed(0)}%/min`);
  const soc = tok.socials ?? {};
  add(Boolean(soc.x || soc.telegram || soc.website), 4, soc.x || soc.telegram || soc.website ? "has socials" : "no socials");
  if (tok.priorDeploys != null) add(tok.priorDeploys === 0, 5, tok.priorDeploys ? `name used ${tok.priorDeploys}x before` : "original name");
  if (tok.devSold) red.push("dev sold");
  if (tok.rugged) red.push("rugged");
  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = red.length ? "RED" : score >= 75 ? "A" : score >= 58 ? "B" : "C";
  return { score, grade, red, checks, smart, ratio, speed };
}

export class LaunchRadar {
  constructor({ live = false } = {}) {
    this.live = live;
    this.seen = new Map(); // tokenId -> launch
    this.order = []; // newest first
    this.alerts = []; // A-grade rings
    this.sign = null; // { t, tokenId, symbol, pad, score }
    this.external = 0; // launches heard from the live WebSocket
    this.source = live ? "DexScreener + PumpPortal WebSocket" : "simulator";
    this.on = true;
  }

  /** A launch heard from the live WebSocket before the price feed has it. */
  hear(ev, now) {
    if (!ev?.mint || this.seen.has(ev.mint)) return;
    this.external++;
    const l = {
      tokenId: ev.mint,
      symbol: String(ev.symbol ?? "?").slice(0, 12),
      name: ev.name ?? ev.symbol,
      pad: padOf(ev.pool ?? "pump"),
      t0: now,
      creator: ev.creator ?? null,
      devBuySol: ev.devBuySol ?? null,
      onDesk: false,
      read: { score: 0, grade: "…", red: [], checks: [{ ok: true, label: "just minted · waiting for first trades" }] },
    };
    this.seen.set(l.tokenId, l);
    this.order.unshift(l.tokenId);
    this.trim();
  }

  /** Read every coin on the desk once per tick. Returns the coins that rang the sign. */
  observe(tokens, now) {
    const rang = [];
    if (!this.on) return rang;
    for (const tok of tokens.values()) {
      let l = this.seen.get(tok.id);
      const age = now - (tok.createdAt ?? now);
      if (!l) {
        if (age > WINDOW_SEC) continue; // only true new launches
        l = { tokenId: tok.id, t0: tok.createdAt ?? now, rang: false };
        this.seen.set(tok.id, l);
        this.order.unshift(tok.id);
      }
      l.symbol = tok.symbol;
      l.name = tok.name;
      l.pad = padOf(tok.launchpad ?? tok.dexId ?? (tok.source === "sim" ? "pump.fun" : ""));
      l.onDesk = true;
      l.stage = tok.stage;
      l.mcapUsd = tok.mcapUsd;
      l.curvePct = tok.curvePct;
      l.change = tok.history?.length > 1 && tok.history[0].price
        ? ((tok.priceUsd - tok.history[0].price) / tok.history[0].price) * 100
        : 0;
      if (age <= WINDOW_SEC || !l.read) l.read = fastRead(tok, Math.max(1, age));
      if (!l.rang && l.read.grade === "A" && age <= WINDOW_SEC && age >= 10) {
        l.rang = true;
        l.rangAt = now;
        this.sign = { t: now, tokenId: tok.id, symbol: tok.symbol, pad: l.pad, score: l.read.score };
        this.alerts.unshift({ ...this.sign, why: l.read.checks.filter((c) => c.ok).map((c) => c.label).slice(0, 4) });
        this.alerts.length = Math.min(this.alerts.length, 30);
        rang.push(l);
      }
    }
    this.trim();
    return rang;
  }

  trim() {
    while (this.order.length > KEEP) this.seen.delete(this.order.pop());
  }

  view(now) {
    const list = this.order.map((id) => this.seen.get(id)).filter(Boolean);
    const pads = {};
    for (const l of list) if (now - l.t0 <= 600) pads[l.pad] = (pads[l.pad] ?? 0) + 1;
    return {
      on: this.on,
      source: this.source,
      heard: this.external,
      sign: this.sign ? { ...this.sign, ageSec: now - this.sign.t } : null,
      pads,
      alerts: this.alerts.slice(0, 12).map((a) => ({ ...a, ageSec: now - a.t })),
      launches: list.slice(0, 60).map((l) => ({
        tokenId: l.tokenId,
        symbol: l.symbol,
        name: l.name,
        pad: l.pad,
        ageSec: now - l.t0,
        onDesk: l.onDesk,
        stage: l.stage ?? "new",
        mcapUsd: l.mcapUsd ?? null,
        curvePct: l.curvePct ?? null,
        change: l.change ?? 0,
        rang: Boolean(l.rang),
        devBuySol: l.devBuySol ?? null,
        score: l.read?.score ?? 0,
        grade: l.read?.grade ?? "…",
        red: l.read?.red ?? [],
        checks: l.read?.checks ?? [],
      })),
    };
  }
}

/**
 * Live only: PumpPortal's free data WebSocket (no key). It pushes every new Pump.fun and
 * Bonk launch the moment it is minted, and every migration. Read-only: we never send
 * trades over it. Reconnects with a back-off if the socket drops.
 */
export function connectPumpPortal(onLaunch, { url = "wss://pumpportal.fun/api/data", log = () => {} } = {}) {
  if (typeof WebSocket !== "function") {
    log("Launch Radar: this Node has no WebSocket; live launches come from DexScreener only.");
    return { close() {} };
  }
  let ws = null;
  let wait = 2000;
  let closed = false;
  const open = () => {
    if (closed) return;
    ws = new WebSocket(url);
    ws.onopen = () => {
      wait = 2000;
      ws.send(JSON.stringify({ method: "subscribeNewToken" }));
      ws.send(JSON.stringify({ method: "subscribeMigration" }));
      log("Launch Radar: PumpPortal WebSocket connected (new launches + migrations).");
    };
    ws.onmessage = (m) => {
      let d;
      try {
        d = JSON.parse(String(m.data));
      } catch {
        return;
      }
      if (d?.txType === "create" && d.mint)
        onLaunch({
          mint: d.mint,
          symbol: d.symbol,
          name: d.name,
          pool: d.pool ?? "pump",
          creator: d.traderPublicKey,
          devBuySol: typeof d.solAmount === "number" ? d.solAmount : null,
        });
    };
    ws.onclose = () => {
      if (closed) return;
      setTimeout(open, wait);
      wait = Math.min(60000, wait * 2);
    };
    ws.onerror = () => {};
  };
  open();
  return {
    close() {
      closed = true;
      try {
        ws?.close();
      } catch {}
    },
  };
}
