// ERP · Entry Response Profile: how price moves in the candles after each
// entry, averaged over every entry on the coin's own chart. The entries are
// the terminal's real signals (pullback buys and ⚡ flashes) replayed on the
// coin's real candles, or every candle as a baseline. Practice analysis only.
//
// Three paths, in % from the entry price, by candles after entry:
//   green  winners' average  (trades that close the window above entry)
//   yellow all trades' average
//   red    losers' average
// plus N, win rate, edge (average result at the window's end), the winners'
// peak and the losers' trough. "Flip" reads every entry as a short.

export const ERP_DEFAULTS = { window: 15, entries: "signals", flip: false };

// rows: candles [{time, close}], entries: [{time, side?}] (side "sell" = short)
export function entryResponse(
  rows,
  entries,
  { window = 15, flip = false } = {},
) {
  const idx = new Map(rows.map((r, i) => [r.time, i]));
  const paths = [];
  for (const e of entries) {
    const i = idx.get(e.time);
    if (i === undefined || i + 1 >= rows.length) continue;
    const px = rows[i].close;
    if (!(px > 0)) continue;
    const dir = (e.side === "sell" ? -1 : 1) * (flip ? -1 : 1);
    const p = [0];
    for (let k = 1; k <= window && i + k < rows.length; k++)
      p.push(dir * (rows[i + k].close / px - 1) * 100);
    if (p.length > 1) paths.push({ time: e.time, dir, path: p });
  }
  const end = (p) => p.path[p.path.length - 1];
  const wins = paths.filter((p) => end(p) > 0);
  const losses = paths.filter((p) => end(p) <= 0);
  const avg = (list) => {
    const out = [];
    for (let k = 0; k <= window; k++) {
      const v = list.map((p) => p.path[k]).filter((x) => x !== undefined);
      if (!v.length) break;
      out.push(v.reduce((s, x) => s + x, 0) / v.length);
    }
    return out;
  };
  const all = avg(paths);
  const win = avg(wins);
  const loss = avg(losses);
  const peakOf = (s) =>
    s.reduce((b, v, k) => (v > b.v ? { v, k } : b), { v: -Infinity, k: 0 });
  const troughOf = (s) =>
    s.reduce((b, v, k) => (v < b.v ? { v, k } : b), { v: Infinity, k: 0 });
  return {
    n: paths.length,
    wins: wins.length,
    winRate: paths.length ? wins.length / paths.length : null,
    edge: paths.length
      ? paths.reduce((s, p) => s + end(p), 0) / paths.length
      : null,
    all,
    win,
    loss,
    winPeak: win.length ? peakOf(win) : null,
    lossTrough: loss.length ? troughOf(loss) : null,
    paths,
  };
}

// Entries from the terminal's signals, or every candle as a baseline.
export function erpEntries(
  rows,
  { setups = [], flashes = [], mode = "signals" },
) {
  if (mode === "every") return rows.map((r) => ({ time: r.time, side: "buy" }));
  const out = [];
  for (const s of setups)
    if (s.signal)
      out.push({ time: s.signal.time, side: "buy", kind: "pullback" });
  for (const f of flashes)
    out.push({ time: f.time, side: f.side, kind: "flash" });
  // Signal times inside a candle are mapped to the candle that holds them.
  const times = rows.map((r) => r.time);
  return out
    .map((e) => {
      let lo = 0;
      let hi = times.length - 1;
      if (!times.length || e.time < times[0]) return null;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (times[mid] <= e.time) lo = mid;
        else hi = mid - 1;
      }
      return { ...e, time: times[lo] };
    })
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
}

// Draws the profile on a canvas (devicePixelRatio aware).
export function drawErp(canvas, r, { tfLabel = "", window = 15 } = {}) {
  const dpr = window_dpr();
  const w = canvas.clientWidth || 600;
  const h = canvas.clientHeight || 260;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#061010";
  g.fillRect(0, 0, w, h);
  const pad = { l: 46, r: 14, t: 26, b: 24 };
  const series = [r.win, r.all, r.loss].filter((s) => s.length);
  g.font = "12px ui-monospace, monospace";
  if (!series.length) {
    g.fillStyle = "#8aa";
    g.fillText(
      "No entries with candles after them yet on this coin.",
      pad.l,
      h / 2,
    );
    return;
  }
  const vals = series.flat();
  let lo = Math.min(0, ...vals);
  let hi = Math.max(0, ...vals);
  const span = hi - lo || 1;
  lo -= span * 0.1;
  hi += span * 0.12;
  const X = (k) => pad.l + (k / window) * (w - pad.l - pad.r);
  const Y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (h - pad.t - pad.b);
  // grid + axis labels
  g.strokeStyle = "#132322";
  g.fillStyle = "#6f8f8c";
  g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4;
    g.beginPath();
    g.moveTo(pad.l, Y(v));
    g.lineTo(w - pad.r, Y(v));
    g.stroke();
    g.fillText(`${v >= 0 ? "+" : ""}${v.toFixed(1)}%`, 2, Y(v) + 4);
  }
  for (let k = 0; k <= window; k += Math.max(1, Math.round(window / 5))) {
    const m = /^(\d+)([smhd])$/.exec(tfLabel);
    g.fillText(m ? `${k * Number(m[1])}${m[2]}` : `${k}`, X(k) - 8, h - 6);
  }
  // zero line + entry line
  g.strokeStyle = "#2dd4bf55";
  g.beginPath();
  g.moveTo(pad.l, Y(0));
  g.lineTo(w - pad.r, Y(0));
  g.stroke();
  g.setLineDash([4, 4]);
  g.strokeStyle = "#cfe";
  g.beginPath();
  g.moveTo(X(0), pad.t);
  g.lineTo(X(0), h - pad.b);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#cfe";
  g.fillText("entry", X(0) + 4, h - pad.b - 4);
  // band between the winners' and losers' paths
  if (r.win.length && r.loss.length) {
    g.fillStyle = "rgba(45,212,191,0.08)";
    g.beginPath();
    r.win.forEach((v, k) => (k ? g.lineTo(X(k), Y(v)) : g.moveTo(X(k), Y(v))));
    for (let k = r.loss.length - 1; k >= 0; k--) g.lineTo(X(k), Y(r.loss[k]));
    g.closePath();
    g.fill();
  }
  const line = (s, color, width) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    s.forEach((v, k) => (k ? g.lineTo(X(k), Y(v)) : g.moveTo(X(k), Y(v))));
    g.stroke();
  };
  line(r.loss, "#f2545b", 2);
  line(r.all, "#f5c542", 2.5);
  line(r.win, "#22e39a", 2.5);
  g.lineWidth = 1;
  const mark = (pt, color, text, above) => {
    if (!pt || !Number.isFinite(pt.v)) return;
    g.fillStyle = color;
    g.beginPath();
    g.arc(X(pt.k), Y(pt.v), 4, 0, Math.PI * 2);
    g.fill();
    const tx = Math.min(X(pt.k) + 6, w - pad.r - g.measureText(text).width);
    g.fillText(text, tx, Y(pt.v) + (above ? -8 : 16));
  };
  mark(
    r.winPeak,
    "#22e39a",
    `WIN PEAK +${r.winPeak?.v.toFixed(1)}% @ ${r.winPeak?.k}`,
    true,
  );
  mark(
    r.lossTrough,
    "#f2545b",
    `LOSS TROUGH ${r.lossTrough?.v.toFixed(1)}% @ ${r.lossTrough?.k}`,
    false,
  );
  // header
  g.fillStyle = "#cfe";
  g.font = "bold 12px ui-monospace, monospace";
  g.fillText(
    `N ${r.n} · WR ${r.winRate == null ? "–" : Math.round(r.winRate * 100) + "%"} · EDGE ${r.edge == null ? "–" : (r.edge >= 0 ? "+" : "") + r.edge.toFixed(2) + "%"}`,
    pad.l,
    16,
  );
}
const window_dpr = () =>
  typeof globalThis.devicePixelRatio === "number"
    ? globalThis.devicePixelRatio
    : 1;
