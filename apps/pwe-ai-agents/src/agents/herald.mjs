// Herald: tells you what the team is doing, in the console and (optionally) on Telegram
// through your own bot (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID).
import { getJson } from "../lib/http.mjs";

const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "?");

export function describe(m) {
  switch (m.type) {
    case "launch":
      return m.watched
        ? `🎯 WATCHED launch ${short(m.launch.token)} on ${m.launch.dex} (${m.watched})`
        : null;
    case "candidate":
      return `🔎 checking ${short(m.launch.token)} on ${m.launch.dex} (${m.why})`;
    case "approved":
      return `✅ passed checks ${short(m.launch.token)} · buy tax ${fmt(m.verdict.buyTax)} · sell tax ${fmt(m.verdict.sellTax)}${m.verdict.notes.length ? " · note: " + m.verdict.notes.join(", ") : ""}`;
    case "rejected":
      return `⛔ rejected ${short(m.launch.token)}: ${(m.verdict.reasons.length ? m.verdict.reasons : m.verdict.unknown).join("; ")}`;
    case "bought":
      return `🟢 [${m.position.mode}${m.position.executor === "gmgn" ? " · GMGN" : ""}] BUY ${short(m.position.token)} for ${m.position.costEth} ETH via ${m.position.via}${m.position.buyTx ? " · tx " + m.position.buyTx : ""}${m.position.gmgnExits ? " · " + gmgnExitText(m.position.gmgnExits, m.position.mode) : ""}`;
    case "sold":
      return `🔴 [${m.position.mode}] SELL ${short(m.position.token)} · ${m.position.exitReason} · PnL ${m.position.pnlEth >= 0 ? "+" : ""}${m.position.pnlEth.toFixed(5)} ETH`;
    case "skipped":
      return `⏸ skipped ${short(m.token)}: ${m.why}`;
    case "armed-wallet":
      return `🧭 armed dev wallet ${m.address} (${m.why})`;
    case "armed-token":
      return `🧭 armed token ${m.token} (${m.why})`;
    case "warn":
    case "error":
      return `⚠️ ${m.agent}: ${m.text}`;
    case "info":
      return `ℹ️ ${m.agent}: ${m.text}`;
    default:
      return null;
  }
}

function gmgnExitText(orders, mode) {
  const part = (o) =>
    o.order_type === "profit_stop"
      ? `TP +${o.price_scale}%`
      : o.order_type === "loss_stop"
        ? `SL -${o.price_scale}%`
        : `trail ${o.drawdown_rate}% after +${o.price_scale}%`;
  return `${mode === "LIVE" ? "GMGN orders set" : "GMGN orders (practice)"}: ${orders.map(part).join(", ")}`;
}

const fmt = (x) => (x === undefined ? "?" : `${x.toFixed(1)}%`);
const PUSH = new Set([
  "approved",
  "bought",
  "sold",
  "armed-wallet",
  "armed-token",
  "error",
]);

export class Herald {
  constructor({ bus, cfg, log = console.log, fetchJson = getJson }) {
    Object.assign(this, { cfg, log, fetchJson });
    bus.on("*", (m) => this.onMessage(m));
  }

  onMessage(m) {
    const line = describe(m);
    if (!line) return;
    this.log(`${new Date(m.t).toISOString().slice(11, 19)} ${line}`);
    if (PUSH.has(m.type) && this.cfg.telegramToken && this.cfg.telegramChat)
      this.fetchJson(
        `https://api.telegram.org/bot${this.cfg.telegramToken}/sendMessage`,
        {
          method: "POST",
          body: {
            chat_id: this.cfg.telegramChat,
            text: `PWE AI Agents\n${line}`,
            disable_web_page_preview: true,
          },
        },
      ).catch(() => {});
  }
}
