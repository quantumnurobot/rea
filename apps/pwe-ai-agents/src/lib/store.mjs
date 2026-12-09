// Small JSON state file: positions, spend, armed wallets. Survives restarts.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { bigintSafe } from "./bus.mjs";

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.file = dir ? join(dir, "state.json") : "";
    this.state = {
      positions: [], // open + closed
      armedWallets: [], // dev wallets the funding tracker armed
      armedTokens: [], // token addresses we expect to launch
      day: "",
      spentTodayEth: 0,
      realizedTodayEth: 0,
    };
    if (this.file && existsSync(this.file)) {
      try {
        Object.assign(this.state, JSON.parse(readFileSync(this.file, "utf8")));
      } catch {
        /* start fresh if the file is damaged */
      }
    }
  }

  rollDay(now = new Date()) {
    const day = now.toISOString().slice(0, 10);
    if (this.state.day !== day) {
      this.state.day = day;
      this.state.spentTodayEth = 0;
      this.state.realizedTodayEth = 0;
    }
  }

  save() {
    if (!this.file) return;
    mkdirSync(this.dir, { recursive: true });
    const tmp = this.file + ".tmp";
    writeFileSync(tmp, JSON.stringify(this.state, bigintSafe, 2));
    renameSync(tmp, this.file);
  }

  open() {
    return this.state.positions.filter((p) => p.status === "open");
  }
}
