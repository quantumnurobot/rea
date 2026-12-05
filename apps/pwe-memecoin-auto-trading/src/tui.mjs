// Keyboard terminal UI (ANSI). No dependencies.
import readline from "node:readline";
import { fmtUsd, fmtAge, fmtPct } from "./util.mjs";

const ESC = "\x1b[";
const c = {
  reset: `${ESC}0m`,
  bold: `${ESC}1m`,
  dim: `${ESC}2m`,
  inv: `${ESC}7m`,
  green: `${ESC}38;5;42m`,
  yellow: `${ESC}38;5;220m`,
  orange: `${ESC}38;5;208m`,
  red: `${ESC}38;5;196m`,
  cyan: `${ESC}38;5;45m`,
  violet: `${ESC}38;5;141m`,
  grey: `${ESC}38;5;245m`,
  gold: `${ESC}38;5;178m`,
};
const GRADE_COLOR = {
  LOW: c.green,
  MED: c.yellow,
  HIGH: c.orange,
  EXTREME: c.red,
};
const KIND_COLOR = {
  buy: c.cyan,
  win: c.green,
  loss: c.red,
  risk: c.red,
  reject: c.orange,
  migrate: c.violet,
  jev: c.gold,
  scout: c.grey,
  tracker: c.violet,
  order: c.cyan,
  eugenius: c.gold,
};

const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
export function fit(s, w) {
  const vis = strip(s).length;
  if (vis <= w) return s + " ".repeat(w - vis);
  // cut on visible characters, keeping escape codes
  let out = "";
  let n = 0;
  for (let i = 0; i < s.length && n < w - 1; i++) {
    if (s[i] === "\x1b") {
      const j = s.indexOf("m", i);
      out += s.slice(i, j + 1);
      i = j;
    } else {
      out += s[i];
      n++;
    }
  }
  return `${out}…${c.reset}`;
}

const COLS = [
  ["newPairs", "NEW PAIRS"],
  ["finalStretch", "FINAL STRETCH"],
  ["migrated", "MIGRATED"],
];

export function render(snap, ui, width = 140, height = 45) {
  const W = Math.max(100, width);
  const L = [];
  const pnlCol = snap.pnlSol >= 0 ? c.green : c.red;
  L.push(
    fit(
      `${c.inv}${c.bold} PWE MEMECOIN AUTO TRADING ${c.reset}${c.gold} Pak Won E ${c.reset}│ ${c.bold}${snap.mode}${c.reset} │ feed ${snap.feed.toUpperCase()}${ui.paused ? ` ${c.orange}PAUSED${c.reset}` : ""} │ ` +
        `equity ${c.bold}${snap.equitySol.toFixed(3)} SOL${c.reset} ${pnlCol}(${snap.pnlSol >= 0 ? "+" : ""}${snap.pnlSol.toFixed(3)})${c.reset} │ cash ${snap.cashSol.toFixed(3)} │ ` +
        `${snap.trades} trades · ${snap.winRate}% win │ AUTO ${snap.halted ? `${c.red}HALTED` : snap.auto ? `${c.green}ON` : `${c.grey}OFF`}${c.reset} │ ` +
        `preset ${snap.preset.name} ${snap.preset.amountSol} SOL/${snap.preset.slippagePct}%${ui.speed ? ` │ ${ui.speed}x` : ""}`,
      W,
    ),
  );
  L.push(`${c.dim}${"─".repeat(W)}${c.reset}`);

  // Pulse
  const cw = Math.floor((W - 2) / 3);
  const rowsN = Math.max(4, Math.min(12, height - 30));
  const headers = COLS.map(([k, label], i) => {
    const active = ui.focus === i;
    return fit(
      `${active ? c.inv : c.bold} ${label} (${snap.pulse[k].length}) ${c.reset}${c.grey} age  mcap   liq  vol5m B/S ★ risk${c.reset}`,
      cw,
    );
  });
  L.push(headers.join(" "));
  for (let r = 0; r < rowsN; r++) {
    const cells = COLS.map(([k], i) => {
      const row = snap.pulse[k][r];
      if (!row) return " ".repeat(cw);
      const sel = ui.focus === i && ui.row === r;
      const g = GRADE_COLOR[row.grade] ?? "";
      const line =
        `${sel ? "▶" : " "}${row.held ? `${c.cyan}●${c.reset}` : " "}${c.bold}${row.symbol.slice(0, 8).padEnd(8)}${c.reset}` +
        `${fmtAge(row.ageSec).padStart(4)} ${fmtUsd(row.mcapUsd).padStart(7)} ${fmtUsd(row.liquidityUsd).padStart(6)} ${fmtUsd(row.volume5mUsd).padStart(6)} ` +
        `${(row.buys5m / Math.max(1, row.sells5m)).toFixed(1).padStart(4)} ${row.smart ? `${c.violet}★${row.smart}${c.reset}` : "  "} ${g}${row.grade === "EXTREME" ? "EXT" : row.grade}${c.reset}` +
        (k === "finalStretch"
          ? ` ${c.grey}${row.curvePct.toFixed(0)}%${c.reset}`
          : "");
      return fit(sel ? `${c.inv}${strip(line)}${c.reset}` : line, cw);
    });
    L.push(cells.join(" "));
  }
  L.push(`${c.dim}${"─".repeat(W)}${c.reset}`);

  // Positions + JEV side by side
  const lw = Math.floor(W * 0.58);
  const rw = W - lw - 1;
  const left = [
    `${ui.focus === 3 ? c.inv : c.bold} POSITIONS (${snap.positions.length}) ${c.reset}${c.grey}  sym        strategy               hold   PnL      peak    value      ERP${c.reset}`,
  ];
  snap.positions.slice(0, 7).forEach((p, i) => {
    const sel = ui.focus === 3 && ui.row === i;
    const pc = p.pnlPct >= 0 ? c.green : c.red;
    const erpC =
      p.erp === "WINNER-LIKE"
        ? c.green
        : p.erp === "LOSER-LIKE"
          ? c.red
          : c.grey;
    const line = `${sel ? "▶" : " "} ${c.bold}${p.symbol.padEnd(10)}${c.reset} ${(p.managed ? `JEV·${p.strategy}` : p.strategy).slice(0, 22).padEnd(22)} ${fmtAge(p.holdSec).padStart(4)} ${pc}${fmtPct(p.pnlPct).padStart(8)}${c.reset} ${fmtPct(p.peakPct).padStart(7)} ${p.valueSol.toFixed(3).padStart(7)} SOL ${erpC}${p.erp}${c.reset}`;
    left.push(sel ? `${c.inv}${strip(line)}${c.reset}` : line);
  });
  if (snap.orders.length) {
    left.push(`${c.bold} OPEN ORDERS${c.reset}`);
    for (const o of snap.orders.slice(0, 3)) {
      left.push(
        `  #${o.id} ${o.kind} ${o.side} ${o.symbol}${o.kind === "limit" ? ` @ ${o.triggerPrice.toExponential(2)}` : " on migration"} · ${o.amountSol || ""}${o.amountSol ? " SOL" : ""}`,
      );
    }
  }
  const right = [
    `${c.bold} JEV · STRATEGIES ${c.reset}${c.grey}        state    n   win%   PnL SOL${c.reset}`,
  ];
  for (const s of snap.strategies) {
    const sc =
      s.state === "LOCKED"
        ? c.green
        : s.state === "BLOCKED"
          ? c.red
          : s.state === "ARMED"
            ? c.cyan
            : c.grey;
    right.push(
      ` ${s.name.padEnd(23)} ${sc}${s.state.padEnd(8)}${c.reset}${String(s.n).padStart(3)} ${s.winRate.toFixed(0).padStart(5)}% ${(s.pnlSol >= 0 ? "+" : "") + s.pnlSol.toFixed(3)}`,
    );
  }
  const fired = Object.entries(snap.erp.fired)
    .map(([k, v]) => `${k} ${v}`)
    .join(" · ");
  right.push(
    `${c.bold} TRADE ERP ${c.reset}${c.grey}${fired || "no exits yet"}${c.reset}`,
  );
  const sig = snap.erp.sig;
  right.push(
    sig?.peak
      ? ` ${c.green}win peak ${fmtPct(sig.peak.pct)} @ ${sig.peak.sec}s${c.reset} ${c.red}trough ${fmtPct(sig.trough?.pct ?? 0)}${c.reset} ${c.cyan}Δ ${fmtPct(sig.edge ?? 0)}${c.reset}`
      : ` ${c.grey}learning the win signature…${c.reset}`,
  );
  right.push(
    ` ${c.grey}rules ${Object.entries(snap.erp.rules)
      .map(([k, v]) => `${k}:${v ? "on" : "off"}`)
      .join(" ")}${c.reset}`,
  );
  right.push(`${c.bold} TRACKER ${c.reset}`);
  for (const t of snap.tracker.slice(0, 2))
    right.push(
      ` ${c.violet}${t.wallet}${c.reset} bought ${t.symbol} ${fmtUsd(t.usd)}`,
    );
  const n = Math.max(left.length, right.length);
  for (let i = 0; i < n; i++)
    L.push(
      `${fit(left[i] ?? "", lw)}${c.dim}│${c.reset}${fit(right[i] ?? "", rw)}`,
    );
  L.push(`${c.dim}${"─".repeat(W)}${c.reset}`);

  // Eugenius
  L.push(
    `${c.gold}${c.bold} EUGENIUS ${c.reset}${ui.message ? `  ${c.cyan}${ui.message}${c.reset}` : ""}`,
  );
  const room = Math.max(3, height - L.length - 2);
  for (const e of snap.log.slice(0, room))
    L.push(fit(` ${KIND_COLOR[e.kind] ?? ""}${e.text}${c.reset}`, W));
  L.push(
    fit(
      `${c.grey} ←→/tab column · ↑↓ row · ${c.reset}b${c.grey} buy · ${c.reset}s${c.grey} sell · ${c.reset}h${c.grey} sell half · ${c.reset}l${c.grey} limit · ${c.reset}m${c.grey} migration sniper · ${c.reset}a${c.grey} auto · ${c.reset}1-3${c.grey} preset · ${c.reset}o${c.grey} optimizer · ${c.reset}p${c.grey} pause · ${c.reset}+/-${c.grey} speed · ${c.reset}q${c.grey} quit · PAPER ONLY${c.reset}`,
      W,
    ),
  );
  return L.slice(0, height).join("\n");
}

export function selectedTokenId(snap, ui) {
  if (ui.focus === 3) return snap.positions[ui.row]?.tokenId ?? null;
  const k = COLS[ui.focus]?.[0];
  return snap.pulse[k]?.[ui.row]?.id ?? null;
}

/** Run the interactive terminal. `step()` advances the desk; resolves when the user quits. */
export function runTui(
  desk,
  { step, intervalMs = 1000, speed = null, onSpeed = () => {} },
) {
  const out = process.stdout;
  const ui = { focus: 0, row: 0, paused: false, message: "", speed };
  let snap = desk.snapshot();
  const draw = () => {
    snap = desk.snapshot();
    out.write(
      `${ESC}H${ESC}2J${render(snap, ui, out.columns ?? 140, out.rows ?? 45)}`,
    );
  };
  out.write(`${ESC}?1049h${ESC}?25l`);
  readline.emitKeypressEvents(process.stdin);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);

  return new Promise((resolve) => {
    let busy = false;
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        if (!ui.paused) await step();
      } finally {
        busy = false;
      }
      draw();
    }, intervalMs);

    const quit = () => {
      clearInterval(timer);
      if (process.stdin.isTTY) process.stdin.setRawMode(false);
      process.stdin.pause();
      out.write(`${ESC}?25h${ESC}?1049l`);
      resolve();
    };

    process.stdin.on("keypress", (str, key = {}) => {
      const listLen =
        ui.focus === 3
          ? snap.positions.length
          : (snap.pulse[COLS[ui.focus][0]]?.length ?? 0);
      const id = selectedTokenId(snap, ui);
      const name = key.name ?? str;
      if ((key.ctrl && name === "c") || name === "q") return quit();
      if (name === "right" || name === "tab") {
        ui.focus = (ui.focus + 1) % 4;
        ui.row = 0;
      } else if (name === "left") {
        ui.focus = (ui.focus + 3) % 4;
        ui.row = 0;
      } else if (name === "down" || name === "j")
        ui.row = Math.min(Math.max(0, listLen - 1), ui.row + 1);
      else if (name === "up" || name === "k") ui.row = Math.max(0, ui.row - 1);
      else if (name === "b" && id)
        ui.message = desk.quickBuy(id).ok
          ? "Bought (paper)."
          : "Buy rejected — see Eugenius.";
      else if (name === "s" && id)
        ui.message = desk.sell(id).ok ? "Sold (paper)." : "Nothing to sell.";
      else if (name === "h" && id)
        ui.message = desk.sell(id, 0.5).ok
          ? "Sold half (paper)."
          : "Nothing to sell.";
      else if (name === "l" && id)
        ui.message = desk.limitBuy(id) ? "Limit order placed." : "";
      else if (name === "m" && id)
        ui.message = desk.sniper(
          id,
          desk.broker.positions.has(id) ? "sell" : "buy",
        )
          ? "Migration sniper set."
          : "Sniper not set.";
      else if (name === "a")
        ui.message = `Auto ${desk.toggleAuto() ? "ON" : "OFF"}.`;
      else if (["1", "2", "3"].includes(str))
        ui.message = `Preset ${desk.cfg.presets[desk.setPreset(Number(str) - 1)].name}.`;
      else if (name === "o") {
        desk.jev.maybeOptimize(
          desk.broker.closed.filter((t) => t.managed),
          true,
        );
        ui.message = "Optimizer ran.";
      } else if (name === "p") ui.paused = !ui.paused;
      else if ((str === "+" || str === "=") && ui.speed)
        ui.speed = onSpeed(Math.min(20, ui.speed * 2));
      else if (str === "-" && ui.speed)
        ui.speed = onSpeed(Math.max(1, ui.speed / 2));
      draw();
    });
    draw();
  });
}
