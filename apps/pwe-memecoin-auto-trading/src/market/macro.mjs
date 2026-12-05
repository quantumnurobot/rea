// Cross-market context for the PAKWONE Code method: the US dollar, forex, indices and
// the crypto majors. The simulator moves them together through one hidden risk-on /
// risk-off factor, and memecoins feel the same factor, so the doors mean something in
// sim. In live mode there is no free feed for these here, so they report "not connected".
import { rng } from "../util.mjs";

export const MACRO_ASSETS = [
  {
    id: "DXY",
    name: "US Dollar Index",
    kind: "forex",
    beta: -0.35,
    sigma: 0.00004,
  },
  { id: "EURUSD", name: "EUR/USD", kind: "forex", beta: 0.3, sigma: 0.00004 },
  { id: "SPX", name: "S&P 500", kind: "index", beta: 0.5, sigma: 0.00007 },
  { id: "NDX", name: "Nasdaq 100", kind: "index", beta: 0.7, sigma: 0.0001 },
  { id: "BTC", name: "Bitcoin", kind: "crypto", beta: 1.2, sigma: 0.0004 },
  { id: "SOL", name: "Solana", kind: "crypto", beta: 1.6, sigma: 0.0006 },
];
const START = {
  DXY: 104.2,
  EURUSD: 1.085,
  SPX: 6050,
  NDX: 21400,
  BTC: 98000,
  SOL: 150,
};

export class MacroSim {
  constructor(seed = 42) {
    this.r = rng(seed * 7 + 3);
    this.risk = 0; // hidden risk-on (+) / risk-off (-) factor
    this.t = 0;
    this.series = Object.fromEntries(
      MACRO_ASSETS.map((a) => [a.id, [{ t: 0, p: START[a.id] }]]),
    );
  }

  step(t) {
    this.t = t;
    this.risk = 0.996 * this.risk + 0.06 * this.r.normal();
    for (const a of MACRO_ASSETS) {
      const s = this.series[a.id];
      const last = s[s.length - 1].p;
      const ret = a.beta * this.risk * 0.00012 + a.sigma * this.r.normal();
      s.push({ t, p: last * Math.exp(ret) });
      while (s.length > 2 && s[0].t < t - 900) s.shift();
    }
  }

  /** Normalised risk factor for the meme simulator (about -1..1). */
  riskTilt() {
    return Math.max(-1.5, Math.min(1.5, this.risk / 0.6));
  }

  snapshot() {
    return Object.fromEntries(
      MACRO_ASSETS.map((a) => [a.id, this.series[a.id]]),
    );
  }
}
