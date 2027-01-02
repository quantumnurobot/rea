// 👨‍💻 The developer wallets' panel (js/devcopy.js has the rules).
// x = { store, esc, notify, toast, signedUsd, isSim, autoOn, openPnl, isPweCoin }

import * as paper from "./paper.js?v=fe97d538";
import * as dc from "./devcopy.js?v=fe97d538";

let x;
let wallets = [];
let core;
const $ = (id) => document.getElementById(id);
const cls = (v) => (v > 0 ? "up" : v < 0 ? "down" : "");

export function init(deps) {
  x = deps;
  wallets = dc.readWallets(x.store.get("pwe.devcopy", null));
  core = dc.createDevCopy({
    paper,
    wallets: () => wallets,
    blocked: x.isPweCoin,
    note: (text, pnl) =>
      x.notify(
        `👨‍💻 ${text}${Number.isFinite(pnl) ? ` ${x.signedUsd(pnl)}` : ""} (practice)`,
        "review",
      ),
  });
  paper.onTrade((ev) => {
    core.onTrade(ev);
    if (ev.side !== "buy") paint();
  });
  const box = $("devcopy");
  box.open = x.store.get("pwe.devcopy.open", false);
  box.addEventListener("toggle", () => {
    x.store.set("pwe.devcopy.open", box.open);
    paint();
  });
  $("devcopy-list").addEventListener("change", onChange);
  paintForms();
  paint();
}

function onChange(e) {
  const el = e.target.closest("[data-dc]");
  if (!el) return;
  const id = Number(el.closest("[data-dcw]").dataset.dcw);
  const k = el.dataset.dc;
  if (k === "address") {
    const no = dc.addressProblem(el.value);
    if (no) {
      paintForms(); // takes the text off the screen too
      return x.toast(no, "error");
    }
  }
  const v = k === "on" ? el.checked : k === "usd" ? Number(el.value) : el.value;
  wallets = dc.readWallets(
    wallets.map((w) => (w.id === id ? { ...w, [k]: v } : w)),
  );
  x.store.set("pwe.devcopy", wallets);
  paintForms();
  paint();
}

// Drawn only on a change, so typing in a field is never interrupted.
function paintForms() {
  $("devcopy-list").innerHTML = wallets
    .map((w) => {
      const site = w.address.startsWith("0x")
        ? `https://basescan.org/address/${w.address}`
        : `https://solscan.io/account/${w.address}`;
      return `<div class="dc-wallet" data-dcw="${w.id}">
        <label class="dc-on"><input type="checkbox" data-dc="on" ${w.on ? "checked" : ""} /> Copy Auto's buys</label>
        <label>Name <input data-dc="name" maxlength="30" value="${x.esc(w.name)}" /></label>
        <label>$ a trade <input data-dc="usd" type="number" min="${dc.USD_MIN}" max="${dc.USD_MAX}" step="5" value="${w.usd}" /></label>
        <label>Public address (optional label) <input data-dc="address" autocomplete="off" spellcheck="false" placeholder="Solana or Base address" value="${x.esc(w.address)}" /></label>
        ${w.address ? `<a href="${x.esc(site)}" target="_blank" rel="noopener noreferrer">See this address on the chain ↗</a>` : ""}
        <div class="dc-result" data-dcr="${w.id}"></div>
      </div>`;
    })
    .join("");
}

export function paint() {
  const rows = core.rows(x.isSim(), x.openPnl);
  const sum = (f) => rows.reduce((a, r) => a + f(r), 0);
  const on = rows.filter((r) => r.on).length;
  const pnl = sum((r) => r.pnl);
  $("devcopy-sum").innerHTML =
    `${on ? `${on} copying Auto` : "copying is off"} · ${sum((r) => r.open.length)} open · ${sum((r) => r.trades)} closed, ${sum((r) => r.wins)} won · <b class="${cls(pnl)}">${x.signedUsd(pnl)}</b>${on && !x.autoOn() ? " · <b>Auto is off: nothing to copy</b>" : ""}`;
  if (!$("devcopy").open) return;
  for (const r of rows) {
    const line = (o, text) =>
      `<li><span>${text} ${x.esc(o.symbol)}</span><b class="${cls(o.pnl)}">${o.pnl === null ? "–" : x.signedUsd(o.pnl)}</b></li>`;
    document.querySelector(`[data-dcr="${r.id}"]`).innerHTML =
      `<b class="${cls(r.pnl)}">${x.signedUsd(r.pnl)}</b> · ${r.trades ? `${r.wins} of ${r.trades} won` : "no closed trades"}<ul>${
        r.open.map((o) => line(o, "In")).join("") +
        r.closed
          .slice(0, 5)
          .map((c) => line({ symbol: c.symbol, pnl: c.pnlUsd }, "Sold"))
          .join("")
      }</ul>`;
  }
}

export function tick() {
  core.sweep(x.isSim());
  paint();
}
export const expect = () => core.expect();
export function followBuy(token, why) {
  core.followBuy(token, why);
  paint();
}
