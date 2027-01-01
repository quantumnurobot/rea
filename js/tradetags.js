// 👥 Trade tags: a tag for the buyer or seller of every trade on the chart,
// with the wallet, BUY or SELL, and the dollar amount. The 2D and the 3D chart
// share this file: each works out where its candles are on screen, and the
// layer below places the tags so that none covers another. Where a crowded
// candle has no room left, its dot keeps the rest (point at it to read them).
// Public trade data, information only: nothing here buys, sells or blocks.

import { shortWallet } from "./holders.js?v=a617e5d9";
import {
  esc,
  fmtAge,
  fmtAmount,
  fmtPrice,
  fmtUsd,
  safeImageUrl,
} from "./format.js?v=a617e5d9";

export const TAG_H = 17; // height of a row of tags
const GAP = 9; // from the candle to the first row
const ROWS = 16; // rows tried on each side of a candle
const MAX = 60; // trades that get a tag

// The coin's picture on its tags: its own logo, or a badge with its first
// letter when it has none (simulated coins never have one).
export function coinPic(token) {
  const own = safeImageUrl(token?.image);
  if (own) return own;
  const letter =
    (token?.symbol || "").match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() || "?";
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#fbbf24"/><text x="10" y="15" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle" fill="#0b1414">${letter}</text></svg>`)}`;
}

// trades: [{ time (ISO or ms), kind, usd, amount, wallet, tx, id, priceUsd }]
// bars: the candles on screen, oldest first ({ time } in seconds; Renko bricks
// carry their source candle's time in src).
// wallets: false leaves the address (and name) off the tags.
// The newest trade of every candle comes first, then the second newest of each
// and so on, so one busy candle can't take all the tags. A trade with a label
// (the simulated developer's buys) shows it for a name and goes before them all.
// -> [{ ...trade, at, buy, bar (index), text }]
export function chartTrades(
  trades,
  bars,
  { max = MAX, nameOf, wallets = true } = {},
) {
  if (!bars.length) return [];
  const start = bars.map((b) => b.src ?? b.time);
  const seen = new Set();
  const out = [];
  for (const t of trades) {
    const at = typeof t.time === "number" ? t.time : Date.parse(t.time);
    if (!Number.isFinite(at) || at / 1000 < start[0]) continue;
    // The same trade can arrive from two feeds: match it by transaction.
    const id = t.tx ? `${t.tx}:${t.wallet}:${t.kind}` : t.id;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ ...t, id, at, buy: t.kind === "buy" });
  }
  out.sort((a, b) => b.at - a.at);
  let bar = bars.length - 1; // both run from new to old
  let turn = 0; // how many newer trades its candle has
  for (const t of out) {
    while (bar > 0 && start[bar] > t.at / 1000) {
      bar--;
      turn = 0;
    }
    t.bar = bar;
    t.turn = turn++;
    const who =
      t.label ||
      nameOf?.(t.wallet) ||
      (t.wallet ? shortWallet(t.wallet) : "wallet unknown");
    t.text = `${wallets || t.label ? `${who} ` : ""}${t.buy ? "BUY" : "SELL"}${t.usd > 0 ? ` ${fmtUsd(t.usd)}` : ""}`;
  }
  return out
    .sort((a, b) => !!b.label - !!a.label || a.turn - b.turn || b.at - a.at)
    .slice(0, max);
}

// spots: [{ id, x, y, buy, width }], most important first; x, y is the end of
// the candle's wick. Buys go below it and sells above, in rows.
// keep: areas to stay off. prev: id -> row it had, so tags don't jump about.
// -> per spot { left, top, row }, or null when there is no room.
export function placeTags(spots, { width, height, keep = [], prev } = {}) {
  const taken = keep.map((k) => [k.left, k.top, k.width, k.height]);
  const free = (l, t, w) =>
    l >= 0 &&
    l + w <= width &&
    t >= 0 &&
    t + TAG_H <= height &&
    !taken.some(
      ([x, y, kw, kh]) =>
        l < x + kw && x < l + w && t < y + kh && y < t + TAG_H,
    );
  return spots.map((s) => {
    const rows = Array.from({ length: ROWS }, (_, i) => i);
    const had = prev?.get(s.id);
    if (had !== undefined) rows.unshift(had);
    const mid = Math.max(0, Math.min(width - s.width, s.x - s.width / 2));
    for (const row of rows) {
      const top = s.buy
        ? s.y + GAP + row * TAG_H
        : s.y - GAP - (row + 1) * TAG_H;
      for (const left of [mid, s.x - 6, s.x - s.width + 6]) {
        if (!free(left, top, s.width)) continue;
        taken.push([left, top, s.width, TAG_H]);
        return { left, top, row };
      }
    }
    return null;
  });
}

const tagWidth = (t) =>
  Math.ceil(t.text.length * 6.3) + 12 + (t.coin ? 14 : 0) + (t.thumb ? 14 : 0);
const describe = (t) =>
  `${t.text} · ${fmtAmount(t.amount)} coins${t.priceUsd > 0 ? ` at ${fmtPrice(t.priceUsd)}` : ""} · ${fmtAge(new Date(t.at).toISOString())} ago`;

// The tags on one chart. set() gives it the trades, place() puts them on
// screen, move() only follows the candles (the 3D chart turns every frame).
export class TagLayer {
  constructor(el) {
    this.el = el;
    // A logo that won't load leaves the tag without a broken picture.
    el.addEventListener("error", (e) => (e.target.hidden = true), true);
    this.tags = [];
    this.nodes = new Map(); // id -> element
    this.dots = new Map(); // "bar:side" -> element
    this.off = new Map(); // id -> { dx, dy, row } from the candle
  }

  // link(t) -> URL or "" for a tag that opens nothing.
  set(tags, link = () => "") {
    this.tags = tags;
    const ids = new Set(tags.map((t) => t.id));
    for (const [id, n] of this.nodes)
      if (!ids.has(id)) {
        n.remove();
        this.nodes.delete(id);
        this.off.delete(id);
      }
    for (const t of tags) {
      let n = this.nodes.get(t.id);
      if (!n) {
        n = document.createElement("a");
        n.target = "_blank";
        n.rel = "noopener";
        this.nodes.set(t.id, n);
        this.el.append(n);
      }
      const html = `${t.coin ? `<img class="coin" src="${esc(t.coin)}" alt="" />` : ""}${t.thumb ? `<img src="${esc(t.thumb)}" alt="" />` : ""}<span>${esc(t.text)}</span><i></i>`;
      if (n.dataset.html !== html) {
        n.dataset.html = html;
        n.innerHTML = html;
        n.className = `trade-tag ${t.buy ? "buy" : "sell"}`;
        n.style.width = `${tagWidth(t)}px`;
        const url = link(t);
        if (url) n.href = url;
        if (t.thumb) n.dataset.holder = t.wallet;
        else delete n.dataset.holder;
      }
      n.title = `${describe(t)}${t.thumb ? ". Top holder, click for the profile" : n.href ? ". Click to open it in the explorer" : ""}`;
    }
  }

  // at(t) -> { x, y } of the candle's end on screen, or null when it's off it.
  place(at, box) {
    const on = [];
    for (const t of this.tags) {
      const p = at(t);
      if (p && p.x >= 0 && p.x <= box.width && p.y >= 0 && p.y <= box.height)
        on.push({ t, id: t.id, buy: t.buy, width: tagWidth(t), ...p });
    }
    const prev = new Map([...this.off].map(([id, o]) => [id, o.row]));
    const spots = placeTags(on, { ...box, prev });
    this.off.clear();
    const groups = new Map(); // one dot per candle and side
    on.forEach((s, i) => {
      const k = `${s.t.bar}:${s.buy ? "buy" : "sell"}`;
      if (!groups.has(k)) groups.set(k, { t: s.t, list: [], hidden: 0 });
      const g = groups.get(k);
      g.list.push(s.t);
      const p = spots[i];
      if (p)
        this.off.set(s.id, { dx: p.left - s.x, dy: p.top - s.y, row: p.row });
      else g.hidden++;
    });
    for (const [k, n] of this.dots)
      if (!groups.has(k)) {
        n.remove();
        this.dots.delete(k);
      }
    for (const [k, g] of groups) {
      let n = this.dots.get(k);
      if (!n) {
        n = document.createElement("b");
        this.dots.set(k, n);
        this.el.append(n);
      }
      n.t = g.t;
      n.className = `trade-dot ${g.t.buy ? "buy" : "sell"}${g.hidden ? " more" : ""}`;
      n.title = g.list.map(describe).join("\n");
    }
    this.shown = this.off.size;
    this.total = on.length;
    this.move(at);
  }

  move(at) {
    for (const t of this.tags) {
      const n = this.nodes.get(t.id);
      const o = this.off.get(t.id);
      const p = o && at(t);
      n.hidden = !p;
      if (!p) continue;
      n.style.transform = `translate(${(p.x + o.dx).toFixed(1)}px,${(p.y + o.dy).toFixed(1)}px)`;
      // The line from the tag back to its candle.
      const line = n.lastElementChild.style;
      line.left = `${-o.dx}px`;
      line.height = `${Math.max(0, t.buy ? o.dy : -o.dy - TAG_H + 1)}px`;
    }
    for (const n of this.dots.values()) {
      const p = at(n.t);
      n.hidden = !p;
      if (p) n.style.transform = `translate(${p.x - 4}px,${p.y - 4}px)`;
    }
  }

  clear() {
    this.el.textContent = "";
    this.tags = [];
    for (const m of [this.nodes, this.dots, this.off]) m.clear();
    this.shown = this.total = 0;
  }
}
