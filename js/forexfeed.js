// 💱 Free forex prices that need no key or account:
//  - Kraken's public API: EUR, GBP, AUD, CAD and CHF against the dollar.
//  - Hyperliquid's yen contract (xyz:JPY): Kraken's own yen market has a few
//    trades a day and is pips to yen off.
//  - NZD: Coinbase's published rate (it can sit still for minutes) and the
//    European Central Bank's one price a day from Frankfurter for the chart.
import { FINER, TF_SEC, crossCandles, inUsd, pairOf } from "./forex.js?v=10b6c9e6";
import { marketOpen } from "./sessions.js?v=10b6c9e6";

const KRAKEN = "https://api.kraken.com/0/public";
const HYPER = "https://api.hyperliquid.xyz/info";
const KRAKEN_PAIRS = ["EURUSD", "GBPUSD", "AUDUSD", "USDCAD", "USDCHF"];
const KEEP_MS = 60_000; // how long fetched candles are reused
const STALE_MS = 60_000; // older prices are not traded on
const BARS = 720;

async function getJson(url, body) {
  const r = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    ...(body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (!r.ok) throw new Error(`price feed answered ${r.status}`);
  return r.json();
}
async function kraken(path) {
  const j = await getJson(`${KRAKEN}/${path}`);
  if (j.error?.length) throw new Error(`Kraken: ${j.error[0]}`);
  return j.result;
}

// ---------- live prices ----------
const usd = { USD: 1 };
const seen = {}; // currency -> when its price was last read
function put(cur, value) {
  if (!(value > 0)) return;
  usd[cur] = value;
  seen[cur] = Date.now();
}
const readers = [
  async () => {
    const res = await kraken(`Ticker?pair=${KRAKEN_PAIRS.join(",")}`);
    // Kraken answers with its own names, such as ZEURZUSD.
    for (const [name, t] of Object.entries(res)) {
      const id = name.length === 8 ? name.replace(/Z/g, "") : name;
      const mid = (Number(t.b[0]) + Number(t.a[0])) / 2;
      if (id.endsWith("USD")) put(id.slice(0, 3), mid);
      else put(id.slice(3), 1 / mid);
    }
  },
  async () => {
    const book = await getJson(HYPER, { type: "l2Book", coin: "xyz:JPY" });
    const [bid, ask] = book.levels.map((l) => Number(l[0]?.px));
    put("JPY", 2 / (bid + ask));
  },
  async () => {
    if (Date.now() - (seen.NZD || 0) < 20_000) return;
    const j = await getJson(
      "https://api.coinbase.com/v2/exchange-rates?currency=NZD",
    );
    put("NZD", Number(j.data.rates.USD));
  },
];
// Reads every source; one that fails leaves the others working.
export async function refresh() {
  await Promise.allSettled(readers.map((read) => read()));
  return fresh();
}
// Only prices young enough to trade on.
export function fresh(now = Date.now()) {
  return Object.fromEntries(
    Object.entries(usd).filter(
      ([cur]) => cur === "USD" || now - seen[cur] < STALE_MS,
    ),
  );
}

// ---------- candles of the dollar pairs ----------
// Kraken allows about one public call a second: candles wait in line, the
// chart's before the day changes of the list.
const line = [];
let running = false;
function inLine(job, first) {
  return new Promise((ok, fail) => {
    line[first ? "unshift" : "push"]({ job, ok, fail });
    if (!running) void run();
  });
}
async function run() {
  running = true;
  for (let next; (next = line.shift()); ) {
    await next.job().then(next.ok, next.fail);
    await new Promise((r) => setTimeout(r, 1_100));
  }
  running = false;
}

const candle = (time, o, h, l, c) => ({
  time,
  open: Number(o),
  high: Number(h),
  low: Number(l),
  close: Number(c),
});
async function readLeg(id, tf, first) {
  if (id === "NZDUSD") {
    const from = new Date(Date.now() - 500 * 86400_000)
      .toISOString()
      .slice(0, 10);
    const j = await getJson(
      `https://api.frankfurter.dev/v1/${from}..?base=NZD&symbols=USD`,
    );
    let prev = null;
    return Object.entries(j.rates).map(([day, r]) => {
      const open = prev ?? r.USD;
      prev = r.USD;
      return candle(
        Date.parse(day) / 1000,
        open,
        Math.max(open, r.USD),
        Math.min(open, r.USD),
        r.USD,
      );
    });
  }
  if (id === "USDJPY") {
    const end = Date.now();
    const rows = await getJson(HYPER, {
      type: "candleSnapshot",
      req: {
        coin: "xyz:JPY",
        interval: tf,
        startTime: end - BARS * TF_SEC[tf] * 1000,
        endTime: end,
      },
    });
    return rows.map((c) => candle(c.t / 1000, c.o, c.h, c.l, c.c));
  }
  const res = await inLine(
    () => kraken(`OHLC?pair=${id}&interval=${TF_SEC[tf] / 60}`),
    first,
  );
  const key = Object.keys(res).find((k) => k !== "last");
  return res[key].map((c) => candle(c[0], c[1], c[2], c[3], c[4]));
}

// These venues trade through the weekend, the forex market doesn't.
function inMarket(time, tf) {
  if (tf === "1d") return ![0, 6].includes(new Date(time * 1000).getUTCDay());
  return marketOpen(time * 1000) || marketOpen((time + TF_SEC[tf] - 1) * 1000);
}
const kept = new Map(); // "EURUSD 5m" -> { at, rows: promise }
function leg(id, tf, first) {
  const key = `${id} ${tf}`;
  const had = kept.get(key);
  if (had && Date.now() - had.at < KEEP_MS) return had.rows;
  const rows = readLeg(id, tf, first).then((list) =>
    list.filter((c) => inMarket(c.time, tf)),
  );
  kept.set(key, { at: Date.now(), rows });
  rows.catch(() => kept.delete(key));
  return rows;
}
const legId = (cur) => (pairOf(`${cur}USD`) ? `${cur}USD` : `USD${cur}`);

export async function candles(pair, tf, first = true) {
  // Copies: the chart moves its last candle, the kept ones must not change.
  if (pair.major) return (await leg(pair.id, tf, first)).map((c) => ({ ...c }));
  const fine = pair.slow ? tf : FINER[tf];
  const [b, q] = await Promise.all(
    [pair.base, pair.quote].map(async (cur) =>
      inUsd(pairOf(legId(cur)), await leg(legId(cur), fine, first)),
    ),
  );
  // Before the shorter history starts there is only one leg.
  const from = Math.max(b[0]?.time ?? 0, q[0]?.time ?? 0);
  return crossCandles(
    b.filter((c) => c.time >= from),
    q.filter((c) => c.time >= from),
    TF_SEC[tf],
  );
}

// Dollars per unit at the last finished day, for the day change of every pair.
export async function dayBefore() {
  const out = { USD: 1 };
  const today = Math.floor(Date.now() / 86400_000) * 86400;
  await Promise.allSettled(
    ["EUR", "GBP", "AUD", "NZD", "CAD", "CHF", "JPY"].map(async (cur) => {
      const id = legId(cur);
      const rows = inUsd(pairOf(id), await leg(id, "1d", false));
      const last = rows.findLast((c) => c.time < today);
      if (last) out[cur] = last.close;
    }),
  );
  return out;
}
