// The agents talk over one event bus. Every message is also kept in a journal so a run
// can be replayed or shown in a report.
import { EventEmitter } from "node:events";
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export class Bus extends EventEmitter {
  constructor({ journalDir = "", now = () => Date.now() } = {}) {
    super();
    this.now = now;
    this.journal = [];
    this.file = "";
    if (journalDir) {
      mkdirSync(journalDir, { recursive: true });
      this.file = join(
        journalDir,
        `journal-${new Date().toISOString().slice(0, 10)}.jsonl`,
      );
    }
  }

  /** Publish a message from one agent. */
  say(agent, type, data = {}) {
    const msg = { t: this.now(), agent, type, ...data };
    this.journal.push(msg);
    if (this.journal.length > 5000) this.journal.shift();
    if (this.file) {
      try {
        appendFileSync(this.file, JSON.stringify(msg, bigintSafe) + "\n");
      } catch {
        /* journal is best-effort */
      }
    }
    this.emit(type, msg);
    this.emit("*", msg);
    return msg;
  }
}

export function bigintSafe(_k, v) {
  return typeof v === "bigint" ? v.toString() : v;
}
