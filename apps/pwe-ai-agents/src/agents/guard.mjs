// Safety Guard: checks a candidate before any ETH moves. Honeypot simulation
// (honeypot.is), contract risk flags (GoPlus) and pool liquidity on-chain. Brand-new
// tokens are often not indexed yet, so it retries for CHECK_WINDOW_SEC before deciding.
import { getAddress } from "viem";
import { API, BASE } from "../config.mjs";
import { ERC20 } from "../lib/abi.mjs";
import { getJson } from "../lib/http.mjs";
import { readGoPlus, readHoneypot, verdict } from "../lib/safety.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class SafetyGuard {
  constructor({ bus, cfg, client, fetchJson = getJson, sleepFn = sleep }) {
    Object.assign(this, { bus, cfg, client, fetchJson, sleepFn });
    this.busy = new Set();
    bus.on("candidate", (m) =>
      this.review(m.launch, m).catch((e) =>
        bus.say("guard", "warn", { text: e.message }),
      ),
    );
  }

  async liquidityEth(launch, hp) {
    // V2 / V3 / Aerodrome pools hold their WETH: read it directly.
    if (launch.source !== "univ4" && launch.pool) {
      try {
        const wei = await this.client.readContract({
          address: BASE.weth,
          abi: ERC20,
          functionName: "balanceOf",
          args: [launch.pool],
        });
        return Number(wei) / 1e18;
      } catch {
        /* fall through */
      }
    }
    // Otherwise use honeypot.is's view of the pair's WETH reserve.
    const p = hp?.raw?.pair;
    if (p?.pair?.token0 && p.reserves0 !== undefined) {
      const wethIs0 = getAddress(p.pair.token0) === getAddress(BASE.weth);
      return Number(wethIs0 ? p.reserves0 : p.reserves1) / 1e18;
    }
    return undefined;
  }

  async runChecks(launch) {
    const t = this.cfg.checkTimeoutMs;
    const [hpR, gpR] = await Promise.all([
      this.fetchJson(`${API.honeypot}?address=${launch.token}&chainID=8453`, {
        timeoutMs: t,
      }),
      this.fetchJson(`${API.goplus}?contract_addresses=${launch.token}`, {
        timeoutMs: t,
      }),
    ]);
    const honeypot = { ...readHoneypot(hpR.json), raw: hpR.json };
    const goplus = readGoPlus(gpR.json, launch.token);
    const liquidityEth = await this.liquidityEth(launch, honeypot);
    return {
      honeypot,
      goplus,
      liquidityEth,
      excluded: this.cfg.excludeTokens.includes(launch.token),
    };
  }

  async review(launch, meta = {}) {
    if (this.busy.has(launch.token)) return null;
    this.busy.add(launch.token);
    try {
      const deadline = Date.now() + (this.cfg.checkWindowSec ?? 15) * 1000;
      let v;
      for (;;) {
        const checks = await this.runChecks(launch);
        v = verdict(checks, this.cfg);
        // Stop when it passed, failed outright, or we ran out of time.
        if (v.pass || v.reasons.length || Date.now() >= deadline) break;
        await this.sleepFn(2000);
      }
      this.bus.say("guard", v.pass ? "approved" : "rejected", {
        launch,
        verdict: v,
        priority: meta.priority,
      });
      return v;
    } finally {
      this.busy.delete(launch.token);
    }
  }
}
