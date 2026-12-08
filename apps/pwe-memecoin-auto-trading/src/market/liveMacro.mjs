// Live cross-market data for the PAKWONE Code doors (live mode only).
//
//   BTC, SOL      Coinbase public spot prices, every 30 s (no key)
//   DXY, EURUSD,  Alpha Vantage with the user's own free key (ALPHAVANTAGE_KEY, kept on
//   SPX, NDX      the user's computer). The free tier allows 25 calls a day, so the four
//                 markets refresh every 4 hours (24 calls a day), 13 s apart. They are
//                 shown as the DAY change against the previous close.
//                 US dollar = UUP ETF, S&P 500 = SPY, Nasdaq 100 = QQQ (proxies).
//
// Informational only: these feed the PAKWONE market mood for paper memecoin decisions.
// Nothing here gives a forex or index buy/sell call.

const CRYPTO = [
  ["BTC", "BTC-USD"],
  ["SOL", "SOL-USD"],
];
const AV = [
  { id: "DXY", fn: "GLOBAL_QUOTE", symbol: "UUP", proxy: "UUP ETF" },
  { id: "EURUSD", fn: "FX_DAILY", from: "EUR", to: "USD", proxy: null },
  { id: "SPX", fn: "GLOBAL_QUOTE", symbol: "SPY", proxy: "SPY ETF" },
  { id: "NDX", fn: "GLOBAL_QUOTE", symbol: "QQQ", proxy: "QQQ ETF" },
];
const DAY = 86_400;

export class LiveMacro {
  constructor({
    avKey = "",
    fetchImpl = globalThis.fetch,
    now = () => Date.now() / 1000,
    cryptoEveryMs = 30_000,
    avEveryMs = 4 * 3600_000,
    avGapMs = 13_000,
  } = {}) {
    this.avKey = avKey;
    this.fetch = fetchImpl;
    this.now = now;
    this.cryptoEveryMs = cryptoEveryMs;
    this.avEveryMs = avEveryMs;
    this.avGapMs = avGapMs;
    this.series = {};
    this.state = {
      crypto: { source: "Coinbase", asOf: null, error: "" },
      av: {
        source: "Alpha Vantage",
        keySet: Boolean(avKey),
        asOf: null,
        error: avKey
          ? ""
          : "no Alpha Vantage key: dollar, EUR/USD and indices not connected",
        callsToday: 0,
        day: null,
        limitPerDay: 25,
      },
    };
    this.timers = [];
  }

  async cryptoOnce() {
    try {
      for (const [id, pair] of CRYPTO) {
        const r = await this.fetch(
          `https://api.coinbase.com/v2/prices/${pair}/spot`,
          {
            headers: { accept: "application/json" },
          },
        );
        if (!r.ok) throw new Error(`Coinbase HTTP ${r.status}`);
        const p = Number((await r.json())?.data?.amount);
        if (!(p > 0)) throw new Error("Coinbase sent no price");
        const t = this.now();
        const s = (this.series[id] ??= []);
        s.push({ t, p });
        while (s.length > 2 && s[0].t < t - 900) s.shift();
      }
      this.state.crypto.asOf = this.now();
      this.state.crypto.error = "";
    } catch (e) {
      this.state.crypto.error = String(e.message ?? e);
    }
  }

  countCall() {
    const day = new Date().toISOString().slice(0, 10);
    if (this.state.av.day !== day) {
      this.state.av.day = day;
      this.state.av.callsToday = 0;
    }
    if (this.state.av.callsToday >= this.state.av.limitPerDay) return false;
    this.state.av.callsToday++;
    return true;
  }

  async avOne(a) {
    const q =
      a.fn === "GLOBAL_QUOTE"
        ? `function=GLOBAL_QUOTE&symbol=${a.symbol}`
        : `function=FX_DAILY&from_symbol=${a.from}&to_symbol=${a.to}&outputsize=compact`;
    const r = await this.fetch(
      `https://www.alphavantage.co/query?${q}&apikey=${encodeURIComponent(this.avKey)}`,
    );
    if (!r.ok) throw new Error(`Alpha Vantage HTTP ${r.status}`);
    const d = await r.json();
    // check for the limit / error replies before reading the series
    const msg = d?.Note ?? d?.Information ?? d?.["Error Message"];
    if (msg) throw new Error(String(msg).slice(0, 160));
    let price, prev;
    if (a.fn === "GLOBAL_QUOTE") {
      const g = d?.["Global Quote"] ?? {};
      price = Number(g["05. price"]);
      prev = Number(g["08. previous close"]);
    } else {
      const ts = d?.["Time Series FX (Daily)"] ?? {};
      const days = Object.keys(ts).sort().reverse();
      price = Number(ts[days[0]]?.["4. close"]);
      prev = Number(ts[days[1]]?.["4. close"]);
    }
    if (!(price > 0) || !(prev > 0))
      throw new Error(`no ${a.id} price in the reply`);
    const t = this.now();
    // two points: previous close a day back, and now -> the doors read the day change
    this.series[a.id] = [
      { t: t - DAY, p: prev },
      { t, p: price },
    ];
  }

  async avOnce(sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
    if (!this.avKey) return;
    for (const [i, a] of AV.entries()) {
      if (!this.countCall()) {
        this.state.av.error =
          "Alpha Vantage free limit (25 calls today) reached; next refresh tomorrow";
        return;
      }
      try {
        await this.avOne(a);
        this.state.av.error = "";
        this.state.av.asOf = this.now();
      } catch (e) {
        this.state.av.error = String(e.message ?? e);
        return; // a limit or key error: stop this round, keep the last good numbers
      }
      if (i < AV.length - 1) await sleep(this.avGapMs);
    }
  }

  start() {
    this.cryptoOnce();
    this.avOnce();
    this.timers.push(setInterval(() => this.cryptoOnce(), this.cryptoEveryMs));
    this.timers.push(setInterval(() => this.avOnce(), this.avEveryMs));
    for (const t of this.timers) t.unref?.();
    return this;
  }

  stop() {
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
  }

  snapshot() {
    return this.series;
  }

  info() {
    return {
      simulated: false,
      crypto: this.state.crypto,
      av: { ...this.state.av },
      proxies: Object.fromEntries(
        AV.filter((a) => a.proxy).map((a) => [a.id, a.proxy]),
      ),
      note: "Informational market data for the PAKWONE mood. Dollar, EUR/USD and indices are the day change vs the previous close; not a forex or index trade signal.",
    };
  }
}
