// 🔴 PumpPortal live data: new pump.fun launches as they happen (free, no
// key). It also streams trades, but only to API keys with a funded wallet;
// without one it answers with a notice, and noTrades is set.
// PumpPortal asks for one connection per user; every subscription shares it.
// Docs: https://pumpportal.fun (Data API). Data only: nothing is traded here.

export const PUMP_WS = "wss://pumpportal.fun/api/data";

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// One PumpPortal message -> { kind: "new" | "trade", ... } or null.
export function parsePump(msg, solUsd = null, now = Date.now()) {
  if (!msg || typeof msg !== "object" || !msg.mint) return null;
  const mcSol = num(msg.marketCapSol);
  const base = {
    mint: String(msg.mint),
    symbol: msg.symbol ? String(msg.symbol) : "",
    name: msg.name ? String(msg.name) : "",
    trader: msg.traderPublicKey ? String(msg.traderPublicKey) : "",
    tx: msg.signature ? String(msg.signature) : "",
    mcSol,
    mcUsd: mcSol != null && solUsd > 0 ? mcSol * solUsd : null,
    pool: msg.pool ? String(msg.pool) : "pump",
    at: now,
  };
  if (msg.txType === "create")
    return {
      kind: "new",
      ...base,
      devBuySol: num(msg.solAmount),
      devBuyTokens: num(msg.initialBuy),
      uri: msg.uri ? String(msg.uri) : "",
    };
  if (msg.txType === "buy" || msg.txType === "sell") {
    const sol = num(msg.solAmount);
    const tokens = num(msg.tokenAmount);
    const usd = sol != null && solUsd > 0 ? sol * solUsd : null;
    return {
      kind: "trade",
      ...base,
      side: msg.txType,
      sol,
      tokens,
      usd,
      priceUsd: usd != null && tokens > 0 ? usd / tokens : null,
    };
  }
  return null;
}

// A PumpPortal trade in the terminal's own trade shape (as api.trades gives).
export function toTerminalTrade(t) {
  return {
    id: `pp-${t.tx || `${t.mint}-${t.at}-${t.trader}`}`,
    time: new Date(t.at).toISOString(),
    kind: t.side,
    usd: t.usd ?? 0,
    amount: t.tokens ?? 0,
    wallet: t.trader,
    tx: t.tx,
    priceUsd: t.priceUsd,
    live: true,
  };
}

// PumpPortal's "trades need a funded key" notice.
export const isNoTrades = (m) =>
  !m?.mint && /subscribeTokenTrade.*API key/i.test(m?.message || "");

// A buyer burst read from a DEX Screener pair's 5-minute counts, or null.
// buyers is null: the counts don't say how many wallets bought.
export function slowBurst(p, { minBuys = 15, ratio = 1.5 } = {}) {
  const buys = p?.txns?.m5?.buys || 0;
  const sells = p?.txns?.m5?.sells || 0;
  return buys >= minBuys && buys >= sells * ratio
    ? { buys, sells, buyers: null, mcUsd: p.marketCap ?? null }
    : null;
}

// The one shared connection, with resubscribe on reconnect.
export class PumpLive {
  constructor({ onNew, onTrade, onState, onNoTrades } = {}) {
    this.onNew = onNew || (() => {});
    this.onTrade = onTrade || (() => {});
    this.onState = onState || (() => {});
    this.onNoTrades = onNoTrades || (() => {});
    this.noTrades = false;
    this.ws = null;
    this.want = false;
    this.newOn = false;
    this.tokens = new Set();
    this.retry = 0;
    this.timer = null;
    this.solUsd = null;
    this.state = "off";
  }
  setState(s) {
    this.state = s;
    this.onState(s);
  }
  start() {
    this.want = true;
    if (this.ws && this.ws.readyState <= 1) return;
    clearTimeout(this.timer);
    let ws;
    try {
      ws = new WebSocket(PUMP_WS);
    } catch {
      return this.later();
    }
    this.ws = ws;
    this.setState("connecting");
    ws.onopen = () => {
      this.retry = 0;
      this.setState("live");
      if (this.newOn) this.send({ method: "subscribeNewToken" });
      if (this.tokens.size && !this.noTrades)
        this.send({ method: "subscribeTokenTrade", keys: [...this.tokens] });
    };
    ws.onmessage = (e) => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!this.noTrades && isNoTrades(m)) {
        this.noTrades = true;
        this.onNoTrades();
      }
      const p = parsePump(m, this.solUsd);
      if (!p) return;
      if (p.kind === "new") this.onNew(p);
      else if (this.tokens.has(p.mint)) this.onTrade(p);
    };
    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      if (this.want) this.later();
      else this.setState("off");
    };
    ws.onerror = () => ws.close();
  }
  later() {
    this.setState("retrying");
    const ms = Math.min(30_000, 1000 * 2 ** this.retry++);
    this.timer = setTimeout(() => this.want && this.start(), ms);
  }
  stop() {
    this.want = false;
    clearTimeout(this.timer);
    this.ws?.close();
    this.ws = null;
    this.setState("off");
  }
  send(o) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o));
  }
  watchNew(on) {
    if (on === this.newOn) return;
    this.newOn = on;
    this.send({ method: on ? "subscribeNewToken" : "unsubscribeNewToken" });
  }
  // Follow exactly these mints' trades (the coin on screen, open positions).
  watchTokens(mints) {
    const next = new Set(mints.filter(Boolean));
    const add = [...next].filter((m) => !this.tokens.has(m));
    const drop = [...this.tokens].filter((m) => !next.has(m));
    this.tokens = next;
    if (this.noTrades) return;
    if (drop.length) this.send({ method: "unsubscribeTokenTrade", keys: drop });
    if (add.length) this.send({ method: "subscribeTokenTrade", keys: add });
  }
}
