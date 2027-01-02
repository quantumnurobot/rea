// 🔴 Live mode on the page: the button, the panel with his limits, the strip
// that says what is at stake, and the two desks the engine trades through.
//   real      Jupiter orders, each approved by him in his own wallet
//   rehearsal the launch simulator: the same rules, nothing real
// Off after every reload. One window at a time.
// 🤖 With the PWE Bot wallet connected (botwallet.js) nobody approves: the bot
// wallet signs by itself inside its own limits, and switching on needs FIRE
// typed each time. ⛔ KILL also pauses the bot wallet for buys.

import * as cap from "./livecap.js?v=c2509e49";
import * as mev from "./mev.js?v=c2509e49";
import * as sim from "./sim.js?v=c2509e49";
import { createLive } from "./liveengine.js?v=c2509e49";
import { executeSol, holdingsSol, quoteSol } from "./solswap.js?v=c2509e49";
import { connectSol, listSolWallets, solWallet } from "./solwallet.js?v=c2509e49";
import * as botw from "./botwallet.js?v=c2509e49";

const $ = (id) => document.getElementById(id);
const LAMPORTS = 1e9;
const toSol = (v) => Number(v || 0) / LAMPORTS;
const usingBot = () => !rehearsal && botw.isBot(solWallet.wallet);
let x = null; // ctx from main.js
let live = null;
let rehearsal = false; // this page shows the simulator
let hasLock = false;
let asked = "";

// ---------- real: Jupiter + his wallet ----------
const realDesk = () => {
  let memo = { at: 0, h: null };
  const holdings = async (maxAge = 0) => {
    if (Date.now() - memo.at > maxAge || !memo.h) {
      const h = await holdingsSol(solWallet.address);
      memo = { at: Date.now(), h };
    }
    return memo.h;
  };
  const fees = (sol) =>
    mev.solFees({ level: x.fee().level, custom: x.fee(), tradeSol: sol });
  const feeOf = (o) =>
    toSol(o.signatureFeeLamports || 5000) +
    toSol(o.prioritizationFeeLamports) +
    toSol(o.rentFeeLamports);
  return {
    balance: async () => toSol((await holdings(1500)).sol),
    held: async (token) => (await holdings(1500)).tokens[token]?.amount ?? 0n,
    async quoteBuy(p, sol) {
      const q = await quoteSol({
        side: "buy",
        token: p.token.address,
        amountIn: BigInt(Math.round(sol * LAMPORTS)),
        slippageBps: x.buyBps(p, sol),
        taker: solWallet.address,
        fees: fees(sol),
      });
      return { ...q, feeSol: feeOf(q.order) };
    },
    async quoteBack(p, raw) {
      const q = await quoteSol({
        side: "sell",
        token: p.token.address,
        amountIn: raw,
        slippageBps: x.slippageBps(),
      });
      return toSol(q.amountOut);
    },
    async buy(q, beforeSend) {
      const r = await executeSol(q, () => {}, {
        signMs: cap.LIVE.buySignMs,
        beforeSend,
      });
      memo.at = 0;
      return {
        hash: r.hash,
        spentSol: toSol(r.amountIn ?? q.amountIn),
        amountOut: r.amountOut ?? 0n, // 0: read it from the wallet
      };
    },
    async sell(t, raw, { asks, rugged, onSend }) {
      const q = await quoteSol({
        side: "sell",
        token: t.token,
        amountIn: raw,
        slippageBps: cap.sellSlippage(x.slippageBps(), asks, rugged),
        taker: solWallet.address,
        fees: fees((t.costSol * Number(raw)) / Number(t.amount)),
      });
      const feeSol = feeOf(q.order);
      const least = toSol(q.order.otherAmountThreshold ?? q.amountOut) - feeSol;
      try {
        const r = await executeSol(q, () => {}, {
          signMs: cap.LIVE.sellSignMs,
          beforeSend: () => onSend({ minSol: Math.max(0, least), feeSol }),
        });
        return {
          hash: r.hash,
          gotSol: toSol(r.amountOut ?? q.amountOut) - feeSol,
        };
      } finally {
        memo.at = 0;
      }
    },
  };
};

// ---------- rehearsal: the launch simulator ----------
// A made-up wallet of 0.5 SOL. "Approve" is a button on the strip, so the
// rhythm is the same as with a real wallet.
let approve = null;
const simDesk = () => {
  const usd = sim.NATIVE.solana.usd;
  const FEE = 0.002;
  const read = () =>
    x.store.get("pwe.live.simwallet", { sol: 0.5, tokens: {} });
  const write = (w) => x.store.set("pwe.live.simwallet", w);
  const wei = (sol) => BigInt(Math.round(sol * 1e9)) * 10n ** 9n;
  const est = async (side, pool, amountIn) => {
    const p = await sim.getPool(pool);
    return sim.estimateQuote({
      side,
      priceUsd: p.priceUsd,
      liquidity: p.liquidity,
      nativeUsd: usd,
      amountIn,
    });
  };
  const ask = (ms) =>
    new Promise((ok, no) => {
      const timer = setTimeout(
        () => approve?.(false, "It wasn't approved in time"),
        ms,
      );
      approve = (yes, why = "You declined it") => {
        clearTimeout(timer);
        approve = null;
        paint();
        yes ? ok() : no(new Error(why));
      };
      paint();
    });
  return {
    balance: async () => read().sol,
    held: async (token) => BigInt(read().tokens[token] || 0),
    async quoteBuy(p, sol) {
      const q = await est("buy", p.pool, wei(sol));
      return { ...q, sol, pool: p.pool, token: p.token.address, feeSol: FEE };
    },
    async quoteBack(p, raw) {
      const q = await est("sell", p.pool, raw);
      return Number(q.amountOut) / 1e18;
    },
    async buy(q, beforeSend) {
      await ask(cap.LIVE.buySignMs);
      beforeSend();
      const f = await est("buy", q.pool, wei(q.sol));
      const w = read();
      w.sol -= q.sol + FEE;
      w.tokens[q.token] = String(f.amountOut);
      write(w);
      return { hash: "", spentSol: q.sol, amountOut: f.amountOut };
    },
    async sell(t, raw, { onSend }) {
      await ask(cap.LIVE.sellSignMs);
      const f = await est("sell", t.pool, raw);
      const gotSol = Number(f.amountOut) / 1e18 - FEE;
      onSend({ minSol: Math.max(0, gotSol), feeSol: FEE });
      const w = read();
      w.sol += gotSol;
      const left = BigInt(w.tokens[t.token] || 0) - raw;
      if (left > 0n) w.tokens[t.token] = String(left);
      else delete w.tokens[t.token];
      write(w);
      return { hash: "", gotSol };
    },
  };
};

// ---------- the page ----------
const key = () => (rehearsal ? "pwe.live.sim" : "pwe.live");
const limits = () => cap.readLimits(x.store.get("pwe.live.limits", null));

// One window only: two would ask the wallet twice for the same trade.
function lock() {
  if (hasLock) return Promise.resolve(true);
  if (!navigator.locks) return Promise.resolve(false);
  return new Promise((done) => {
    navigator.locks
      .request(key(), { ifAvailable: true }, (l) => {
        hasLock = !!l;
        done(hasLock);
        // Held for as long as this page lives.
        return l ? new Promise(() => {}) : null;
      })
      .catch(() => done(false));
  });
}

export function init(ctx) {
  x = ctx;
  rehearsal = x.isSim();
  live = createLive({
    now: () => Date.now(),
    load: () => x.store.get(key(), null),
    save: (b) => x.store.set(key(), b),
    limits,
    ctx: () => ({
      ...x.ctx(),
      connected: rehearsal || solWallet.connected,
      address: rehearsal ? "rehearsal" : solWallet.address,
      onChain: rehearsal || x.ctx().onChain,
      ...botCtx(),
    }),
    auto: usingBot,
    bookKey: x.bookKey,
    twin: x.twin,
    marks: x.marks,
    alarm: x.alarm,
    solUsd: rehearsal ? async () => sim.NATIVE.solana.usd : x.solUsd,
    desk: rehearsal ? simDesk() : realDesk(),
    say: (text, kind) =>
      x.notify(rehearsal ? `${text} (rehearsal, not real)` : text, kind),
    fail: (err) => console.warn("live:", err),
    onStop: () => x.setAuto(false),
    onChange: paint,
  });

  $("live-btn").addEventListener("click", () => {
    $("live-panel").hidden = !$("live-panel").hidden;
    paint();
  });
  $("live-close").addEventListener("click", () => {
    $("live-panel").hidden = true;
  });
  $("live-ack").addEventListener("change", paint);
  $("live-on").addEventListener("click", switchOn);
  $("live-off").addEventListener("click", () =>
    live.off("you switched it off"),
  );
  for (const b of document.querySelectorAll("[data-livekill]"))
    b.addEventListener("click", kill);
  initBotBox();
  $("live-yes").addEventListener("click", () => approve?.(true));
  $("live-no").addEventListener("click", () => approve?.(false));
  for (const k of Object.keys(cap.LIMITS))
    $(`live-${k}`).addEventListener("change", () => {
      if (!live.view().on)
        x.store.set(
          "pwe.live.limits",
          cap.readLimits({ ...limits(), [k]: $(`live-${k}`).value || null }),
        );
      paint();
    });
  $("live-wallets").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-livewallet]");
    if (!b) return;
    try {
      await connectSol(listSolWallets()[Number(b.dataset.livewallet)]);
    } catch (err) {
      x.toast(err.message || "Could not connect", "error");
    }
    paint();
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-livesell]");
    if (b) live.sellNow(b.dataset.livesell);
  });
  // Not main.js's every(): that one rests while the tab is hidden, and live
  // exits must not. (Browsers still slow hidden tabs down.)
  setInterval(async () => {
    const open = Object.keys(live.view().book.open).length;
    if (open && !hasLock) await lock();
    if (hasLock) await live.tick();
  }, 2_000);
  setInterval(paint, 5_000);
  paint();
}

async function switchOn() {
  const b = $("live-on");
  b.disabled = true;
  try {
    if (!(await lock()))
      return show(["Live mode is already in use in another window"]);
    const bot = usingBot();
    // 🤖 Never by accident: FIRE is typed each time it is switched on.
    if (bot && $("live-fire").value.trim().toUpperCase() !== "FIRE")
      return show(["Type FIRE in the box to let the bot wallet fire by itself"]);
    const no = await live.arm();
    if (no.length) return show(no);
    $("live-ack").checked = false;
    $("live-fire").value = "";
    const lim = limits();
    x.notify(
      rehearsal
        ? "🔴 Live REHEARSAL is on: same rules, nothing real"
        : bot
          ? `🤖 LIVE AUTO-FIRE is ON: Auto's buys, sells and closes now fire from the bot wallet with no pop-up, up to ${lim.perTrade} SOL a trade and ${lim.dailySpend} SOL a day`
          : `🔴 LIVE is ON: Auto's buys now also ask your wallet for real SOL, up to ${lim.perTrade} SOL each`,
      "signal",
    );
  } finally {
    paint();
  }
}
const show = (list) => {
  asked = list.join(" · ");
  paint();
};

export function kill() {
  if (!live) return;
  approve?.(false, "Live was killed");
  // 🤖 The bot wallet itself refuses buys from now on, even if this page
  // misbehaves; sells and "Send all back" still go. Unpause is by hand.
  if (botw.bot.key) botw.pause(true);
  live.kill();
}

// ---------- 🤖 the bot wallet box ----------
function botCtx() {
  if (!usingBot()) return { bot: false };
  const s = botw.settings();
  return { bot: true, botMain: s.main, botPaused: s.paused };
}

function initBotBox() {
  botw.onBotChange(paint);
  const act = async (fn) => {
    try {
      await fn();
    } catch (err) {
      x.toast(err.message || "The bot wallet could not do that", "error");
    }
    paint();
  };
  $("bot-make").addEventListener("click", () =>
    act(async () => {
      const a = await botw.makeBot();
      x.toast(`🤖 Bot wallet made: ${a.slice(0, 4)}…${a.slice(-4)}`, "success");
    }),
  );
  $("bot-connect").addEventListener("click", () =>
    act(async () => {
      const w = listSolWallets().find((w) => botw.isBot(w));
      if (!w) throw new Error("Make the bot wallet first");
      await connectSol(w);
    }),
  );
  $("bot-copy").addEventListener("click", () =>
    act(async () => {
      await navigator.clipboard.writeText(botw.bot.address);
      x.toast("Bot wallet address copied", "success");
    }),
  );
  $("bot-main-save").addEventListener("click", () =>
    act(async () => {
      if (live.view().on) throw new Error("Switch live off to change this");
      botw.setMain($("bot-main").value);
      x.toast("Main wallet saved", "success");
    }),
  );
  $("bot-unpause").addEventListener("click", () =>
    act(async () => {
      if (live.view().on) throw new Error("Switch live off first");
      botw.pause(false);
      x.toast("Bot wallet unpaused", "success");
    }),
  );
  $("bot-back").addEventListener("click", () =>
    act(async () => {
      if (live.view().on) throw new Error("Switch live off first");
      const r = await botw.sendAllBack();
      x.toast(`Sent ${r.sol} SOL back to your main wallet`, "success");
      botBal = { at: 0, sol: null };
    }),
  );
}

let botBal = { at: 0, sol: null };
function paintBot() {
  const { esc } = x;
  const box = $("bot-box");
  box.hidden = rehearsal;
  if (rehearsal) return;
  const has = !!botw.bot.key;
  const s = botw.settings();
  const on = usingBot();
  if (has && Date.now() - botBal.at > 30_000) {
    botBal.at = Date.now();
    botw
      .balanceSol()
      .then((v) => {
        botBal.sol = v;
        paint();
      })
      .catch(() => {});
  }
  const short = (a) => `${a.slice(0, 4)}…${a.slice(-4)}`;
  $("bot-state").innerHTML = !botw.canMake()
    ? "This browser can't make a bot wallet."
    : !has
      ? "No bot wallet in this browser yet."
      : `<b>${esc(short(botw.bot.address))}</b>${botBal.sol == null ? "" : ` · ${esc(cap.sol(botBal.sol))}`}${on ? " · <b>connected, fires by itself</b>" : ""}${s.paused ? ' · <b class="down">paused by the kill switch</b>' : ""} · today ${s.signs} signed, ${esc(cap.sol(s.spent))} spent`;
  $("bot-make").hidden = has || !botw.canMake();
  $("bot-connect").hidden = !has || on;
  $("bot-copy").hidden = !has;
  $("bot-back").hidden = !has;
  $("bot-back").disabled = !s.main;
  $("bot-unpause").hidden = !s.paused;
  $("bot-fire-row").hidden = !on;
  const m = $("bot-main");
  if (document.activeElement !== m) m.value = s.main;
  m.disabled = live.view().on;
}
export const isOn = () => !!live?.view().on;
export const isRehearsal = () => rehearsal;
export const status = () => live?.view();
export const refresh = () => paint();
// Auto's practice buy of `p` went through; `ratio` = its share of a full size.
export const follow = (p, ratio) =>
  isOn() && !!p.sim === rehearsal && (p.chain || "solana") === "solana"
    ? live.buy(p, ratio)
    : null;

function paint() {
  if (!live) return;
  const v = live.view();
  const { esc } = x;
  const lim = v.limits;
  const open = Object.values(v.book.open);
  const name = rehearsal ? "Live rehearsal" : "Live";
  $("live-btn").querySelector("b").textContent = v.on ? "ON" : "OFF";
  $("live-btn").classList.toggle("on", v.on);
  document.body.classList.toggle("live-on", v.on && !rehearsal);

  // The strip: shown while live is on, or while live trades are open.
  const bar = $("live-bar");
  bar.hidden = !v.on && !open.length;
  bar.classList.toggle("rehearsal", rehearsal);
  $("live-state").textContent = v.on
    ? rehearsal
      ? "🔴 LIVE REHEARSAL · nothing real"
      : v.auto
        ? "🤖 LIVE AUTO-FIRE · real SOL, no pop-ups"
        : "🔴 LIVE · real SOL"
    : `${name} is off · ${open.length} trade${open.length === 1 ? "" : "s"} still open`;
  $("live-text").textContent =
    `Max ${lim.perTrade} SOL a trade · spent today ${cap.sol(v.book.spent || 0)} of ${lim.dailySpend} · lost today ${cap.sol(v.book.lost)} of ${lim.dailyLoss} · at risk ${cap.sol(cap.atRisk(v.book))}`;
  const away = open.some(
    (t) => t.wallet !== (rehearsal ? "rehearsal" : solWallet.address),
  );
  $("live-ask").hidden = !v.asking && !away;
  $("live-ask").textContent = v.asking
    ? v.auto
      ? `🤖 Firing ${v.asking} from the bot wallet`
      : `👉 Approve ${v.asking}${rehearsal ? "" : " in your wallet"}`
    : "⚠ Connect the wallet that holds these trades: nothing can sell them now";
  $("live-yes").hidden = $("live-no").hidden = !approve;
  $("live-kill").hidden = !v.on;
  $("live-open").innerHTML = open
    .map((t) => {
      const up =
        t.px > 0 && t.entryPx > 0 ? (t.px / t.entryPx - 1) * 100 : null;
      const text =
        t.state === "asking"
          ? "waiting for you"
          : t.state !== "open"
            ? "checking the buy"
            : t.selling
              ? "checking the sell"
              : t.exit
                ? `SELL DUE: ${t.exit}`
                : up === null
                  ? "no price"
                  : `${up >= 0 ? "+" : "−"}${Math.abs(up).toFixed(1)}%`;
      return `<span class="${t.exit ? "due" : ""}"><b>${esc(t.symbol)}</b> ${esc(cap.sol(t.costSol))} · ${esc(text)} <button type="button" class="btn small-btn" data-livesell="${esc(t.token)}"${v.busy || t.state !== "open" ? " disabled" : ""}>Sell</button></span>`;
    })
    .join("");

  if ($("live-panel").hidden) return;
  paintBot();
  $("live-title").textContent = rehearsal
    ? "🔴 Live mode rehearsal (simulator)"
    : "🔴 Live mode (real SOL)";
  for (const [k, l] of Object.entries(cap.LIMITS)) {
    const el = $(`live-${k}`);
    el.min = l.min;
    el.max = l.max;
    el.disabled = v.on;
    if (document.activeElement !== el) el.value = lim[k];
  }
  const list = rehearsal ? [] : listSolWallets();
  $("live-wallets").innerHTML = rehearsal
    ? "Made-up wallet, 0.5 SOL to start"
    : solWallet.connected
      ? `Connected: <b>${esc(solWallet.address.slice(0, 4))}…${esc(solWallet.address.slice(-4))}</b>`
      : list.length
        ? list
            .map(
              (w, i) =>
                `<button type="button" class="btn small-btn" data-livewallet="${i}">Connect ${esc(w.name)}</button>`,
            )
            .join(" ")
        : "No Solana wallet found in this browser. Install Phantom, then reload.";
  const c = x.ctx();
  const no = cap.notReady(
    {
      ...c,
      onChain: rehearsal || c.onChain,
      connected: rehearsal || solWallet.connected,
      stopped: v.book.stopped,
      ...botCtx(),
    },
    lim,
  );
  if (!no.length && !v.on && asked) no.push(asked);
  $("live-no-list").innerHTML = v.on
    ? ""
    : no.map((t) => `<li>${esc(t)}</li>`).join("");
  $("live-on").hidden = v.on;
  $("live-off").hidden = !v.on;
  $("live-on").disabled = !$("live-ack").checked || no.some((t) => t !== asked);
  if (v.on) asked = "";
  $("live-log").innerHTML =
    v.book.log
      .slice(0, 12)
      .map(
        (r) =>
          `<li>${esc(new Date(r.at).toLocaleTimeString())} ${r.side === "buy" ? "Bought" : "Sold"} <b>${esc(r.symbol)}</b> ${esc(cap.sol(r.sol))}${r.pnl == null ? "" : ` <span class="${r.pnl >= 0 ? "up" : "down"}">${r.pnl >= 0 ? "+" : "−"}${esc(cap.sol(Math.abs(r.pnl)))}</span>`}${r.hash ? ` <a href="https://solscan.io/tx/${esc(r.hash)}" target="_blank" rel="noopener">tx</a>` : ""}${r.why ? ` <span class="muted">${esc(r.why)}</span>` : ""}</li>`,
      )
      .join("") || `<li class="muted">No live trades yet</li>`;
}
