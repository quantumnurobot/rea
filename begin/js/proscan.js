// Registers "Pro picks" as an Auto scan source (see js/scansources.js).
// Candidates are coins the tracked pro wallets hold or just bought, plus
// screener coins that fit their on-chain entry rules (js/propicks.js).
// Every pick still runs the full Hummingbird Hover check before any
// practice buy. Practice wallet only.

import { registerScanSource } from "./scansources.js?v=begin1218";
import { proPicks } from "./propicks.js?v=begin1218";

const TTL_MS = 60_000;
let cache = { at: 0, key: "", picks: [] };
let inflight = null;

function show(text) {
  const el =
    typeof document !== "undefined" && document.getElementById("pro-why");
  if (el) el.textContent = text;
}

async function list(ctx) {
  if (ctx.isSim) {
    show("Pro picks needs live data: using the simulator list");
    return ctx.pools || [];
  }
  if (ctx.chain !== "solana") {
    show("Pro picks follows Solana wallets: switch the chain to Solana");
    return [];
  }
  const key = (ctx.pools || []).map((p) => p.pool).join(",");
  if (Date.now() - cache.at > TTL_MS || cache.key !== key) {
    inflight ||= proPicks(ctx.pools || [])
      .then((r) => {
        cache = { at: Date.now(), key, picks: r.picks };
        const top = r.picks[0];
        show(
          top
            ? `⭐ ${top.pair.token.symbol} ${top.score}/100: ${top.reasons.join(" · ")}${r.errors.length ? ` (${r.errors[0]})` : ""}`
            : `No pro pick right now${r.errors.length ? ` (${r.errors[0]})` : ""}`,
        );
      })
      .finally(() => (inflight = null));
    await inflight;
  }
  return cache.picks.map((x) => Object.assign(x.pair, { proPick: x }));
}

registerScanSource("pro", "Pro picks (Orangie / Cupsey wallets)", list);
