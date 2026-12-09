// Launch Scout: listens to the Base DEX factories and reports every new ETH pool.
// A launch becomes a "candidate" (sent to the Safety Guard) when its token is on a watch
// list or was armed by the Funding Tracker, or for every launch when SCOUT_ALL=true.
import { getAddress } from "viem";
import { SOURCES, decodeLaunch } from "../lib/launch.mjs";

export class LaunchScout {
  constructor({ bus, cfg, client, store }) {
    Object.assign(this, { bus, cfg, client, store });
    this.unwatch = [];
    this.seen = new Set();
  }

  watched(token) {
    const t = getAddress(token);
    if (this.cfg.watchTokens.includes(t)) return "watch list";
    if (this.store.state.armedTokens.some((a) => a.token === t))
      return "armed by funding tracker";
    return "";
  }

  /** Handle one decoded launch (also used by tests and by the replay command). */
  onLaunch(launch) {
    const key = `${launch.token}:${launch.pool}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    const why = this.watched(launch.token);
    this.bus.say("scout", "launch", { launch, watched: why });
    if (this.cfg.excludeTokens.includes(launch.token)) return;
    if (why || this.cfg.scoutAll)
      this.bus.say("scout", "candidate", {
        launch,
        priority: Boolean(why),
        why: why || "SCOUT_ALL",
      });
  }

  start() {
    for (const name of this.cfg.sources) {
      const src = SOURCES[name];
      if (!src) {
        this.bus.say("scout", "warn", {
          text: `unknown source "${name}" skipped`,
        });
        continue;
      }
      const stop = this.client.watchEvent({
        address: src.address,
        event: src.event,
        onLogs: (logs) => {
          for (const log of logs) {
            const l = decodeLaunch(name, log);
            if (l) this.onLaunch(l);
          }
        },
        onError: (e) =>
          this.bus.say("scout", "warn", {
            text: `${name}: ${e.shortMessage ?? e.message}`,
          }),
      });
      this.unwatch.push(stop);
    }
    this.bus.say("scout", "info", {
      text: `watching ${this.cfg.sources.join(", ")}`,
    });
  }

  stop() {
    this.unwatch.forEach((u) => u());
    this.unwatch = [];
  }
}
