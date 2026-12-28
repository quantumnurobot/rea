// Display helpers. Everything that reaches innerHTML goes through esc().

export function esc(value) {
  return String(value ?? "").replace(
    /[&<>"'`]/g,
    (c) => `&#${c.charCodeAt(0)};`,
  );
}

export function safeImageUrl(url) {
  return typeof url === "string" && /^https:\/\/[^\s"'<>]+$/.test(url)
    ? url
    : "";
}

export function num(value) {
  const n = typeof value === "number" ? value : parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

export function fmtUsd(value) {
  const n = num(value);
  if (n === null) return "–";
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (abs >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(2)}`;
}

// Profit and loss is never shortened to K or M: 1635.4 -> $1,635. Under $1,000
// the cents stay, because small practice trades move by cents.
export function fmtUsdFull(value) {
  const n = num(value);
  if (n === null) return "–";
  const abs = Math.abs(n);
  const digits = abs >= 999.995 ? 0 : 2;
  const text = abs.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${n < 0 && text !== "0.00" ? "-" : ""}$${text}`;
}

export function fmtSignedUsd(value) {
  const text = fmtUsdFull(value);
  return text === "–" || text.startsWith("-") ? text : `+${text}`;
}

// Prices of meme coins can be tiny: 0.00000123 is shown as $0.0₅123.
export function fmtPrice(value) {
  const n = num(value);
  if (n === null) return "–";
  if (n === 0) return "$0";
  if (n >= 1)
    return `$${n.toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
  const s = n.toFixed(20);
  const m = s.match(/^0\.(0*)(\d{1,4})/);
  if (!m) return `$${n}`;
  const zeros = m[1].length;
  if (zeros < 4) return `$${n.toPrecision(4).replace(/0+$/, "")}`;
  const sub = String(zeros).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
  return `$0.0${sub}${m[2].replace(/0+$/, "")}`;
}

export function fmtPct(value) {
  const n = num(value);
  if (n === null) return "–";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(Math.abs(n) >= 100 ? 0 : 1)}%`;
}

export function pctClass(value) {
  const n = num(value);
  if (n === null || n === 0) return "flat";
  return n > 0 ? "up" : "down";
}

export function fmtAge(isoDate, now = Date.now()) {
  const t = Date.parse(isoDate);
  if (!Number.isFinite(t)) return "–";
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d`;
  if (s < 86400 * 365) return `${Math.floor(s / (86400 * 30))}mo`;
  return `${Math.floor(s / (86400 * 365))}y`;
}

export function shortAddr(address) {
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";
}

export function fmtAmount(text) {
  const n = num(text);
  if (n === null) return "–";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}K`;
  if (n >= 1) return n.toFixed(2);
  return n.toPrecision(3);
}
