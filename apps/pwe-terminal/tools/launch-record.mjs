// Records real new Solana launches from Jupiter's free lists, for
// tools/launch-replay.mjs. Coins with 4+ traders are followed for 8 minutes.
// node tools/launch-record.mjs <out.jsonl> <minutes>
// Behind a proxy: NODE_USE_ENV_PROXY=1 node …
import fs from "node:fs";
import { RECENT_URL } from "../js/launchrace.js";
import { API } from "../js/config.js";

const [file, minutes] = process.argv.slice(2);
const end = Date.now() + Number(minutes) * 60_000;
const out = fs.createWriteStream(file, { flags: "a" });
const put = (o) => out.write(`${JSON.stringify(o)}\n`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// About one request a second and host is what the free limit allows.
function lane() {
  let last = 0;
  return async (url) => {
    await sleep(Math.max(0, last + 1100 - Date.now()));
    last = Date.now();
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (res.ok) return await res.json();
      put({ t: Date.now(), err: res.status });
    } catch {
      put({ t: Date.now(), err: 0 });
    }
    await sleep(4000);
    return null;
  };
}
const seen = new Set();
const follow = new Map(); // mint -> launch time

async function lists() {
  const get = lane();
  while (Date.now() < end) {
    const list = await get(RECENT_URL);
    if (!list) continue;
    const t = Date.now();
    const rows = list.map((x) => {
      const s = x.stats5m || {};
      const at = Date.parse(x.firstPool?.createdAt || x.createdAt);
      if (!seen.has(x.id)) {
        seen.add(x.id);
        put({ n: x.id, s: x.symbol, at, t, lp: x.launchpad });
      }
      const [buys, sells, traders] = [
        s.numBuys || 0,
        s.numSells || 0,
        s.numTraders || 0,
      ];
      if (traders >= 4 && buys > sells && !follow.has(x.id))
        follow.set(x.id, at);
      return [
        x.id,
        x.usdPrice || 0,
        x.liquidity || 0,
        buys,
        sells,
        traders,
        s.buyVolume || 0,
        s.sellVolume || 0,
        x.audit?.devMints ?? -1,
      ];
    });
    put({ t, r: rows });
  }
}
async function prices() {
  const get = lane();
  for (let turn = 0; Date.now() < end; turn++) {
    for (const [m, at] of follow)
      if (Date.now() - at > 8 * 60_000) follow.delete(m);
    const ids = [...follow.keys()];
    if (!ids.length) {
      await sleep(1000);
      continue;
    }
    const page = turn % Math.ceil(ids.length / 50);
    const part = ids.slice(page * 50, page * 50 + 50);
    const j = await get(`${API.jupiter}/price/v3?ids=${part.join(",")}`);
    if (j)
      put({
        t: Date.now(),
        p: Object.entries(j)
          .filter(([, v]) => v?.usdPrice > 0)
          .map(([m, v]) => [m, v.usdPrice, Math.round(v.liquidity || 0)]),
      });
  }
}
await Promise.all([lists(), prices()]);
out.end();
