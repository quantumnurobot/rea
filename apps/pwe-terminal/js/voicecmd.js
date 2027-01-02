// 🎙 Voice control: what a spoken sentence asks the terminal to do. Pure
// parser; main.js owns the microphone (browser speech recognition) and acts.
// Trades by voice are practice only: main.js refuses them on a real wallet.

const NUM = {
  one: 1,
  a: 1,
  an: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  ten: 10,
  fifteen: 15,
  thirty: 30,
};
const UNIT = [
  [/^sec(ond)?s?$/, "s"],
  [/^min(ute)?s?$/, "m"],
  [/^h(ou)?rs?$|^hours?$/, "h"],
  [/^days?$/, "d"],
];

// "5 minute", "five minutes", "1 hour", "30 second", "5m", "4h"
export function spokenTf(text) {
  const t = String(text || "").toLowerCase();
  const short = t.match(/\b(\d+)\s?([smhd])\b/);
  if (short) return `${short[1]}${short[2]}`;
  const m = t.match(
    /\b(\d+|one|a|an|two|three|four|five|ten|fifteen|thirty)[\s-]+(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)\b/,
  );
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM[m[1]];
  const u = UNIT.find(([re]) => re.test(m[2]))?.[1];
  return n && u ? `${n}${u}` : null;
}

export const HELP =
  'Say: "open top pick", "open <coin>", "five minute chart", "start auto" / "stop auto", "buy" / "sell" / "short" (practice), "full page", "3D", "skydive", "strategy elliott", "white background", "help". Or press / and type it.';

// Returns { kind, ... } or { kind: "unknown" }.
export function parse(text, { tfs = [], coins = [] } = {}) {
  const t = String(text || "")
    .toLowerCase()
    .replace(/[.,!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return { kind: "unknown" };
  const has = (re) => re.test(t);
  if (has(/\bhelp\b|what can (i|you) say/)) return { kind: "help" };
  if (has(/\b(start|turn on|switch on)\b.*\bauto\b|\bauto (on|start)\b/))
    return { kind: "auto", on: true };
  if (has(/\b(stop|turn off|switch off|pause)\b.*\bauto\b|\bauto off\b/))
    return { kind: "auto", on: false };
  if (has(/\btop pick\b|\bbest (coin|pick)\b|\bnumber one\b/))
    return { kind: "toppick" };
  if (has(/\bsky ?dive\b|\bfree ?fall\b/)) return { kind: "skydive" };
  if (has(/\b(exit|close|leave) (the )?full ?(page|screen)\b/))
    return { kind: "full", on: false };
  if (has(/\bfull ?(page|screen)\b|\bchart only\b/))
    return { kind: "full", on: true };
  if (has(/\b3 ?d\b|\bthree d\b/)) return { kind: "view", view: "3d" };
  if (has(/\b2 ?d\b|\btwo d\b|\bcandles?\b view/))
    return { kind: "view", view: "candles" };
  const bg = t.match(/\b(dark|black|white|light|grey|gray)\b.*\bbackground\b/);
  if (bg)
    return {
      kind: "bg",
      bg: /white|light/.test(bg[1])
        ? "white"
        : /grey|gray/.test(bg[1])
          ? "grey"
          : "dark",
    };
  const st = t.match(
    /\bstrateg(y|ies)\b.*\b(hummingbird|elliott|elliot|wave|breakout|atr|custom)\b/,
  );
  if (st)
    return {
      kind: "strategy",
      key: /humming/.test(st[2])
        ? "hummingbird"
        : /ell|wave/.test(st[2])
          ? "elliott"
          : /break|atr/.test(st[2])
            ? "breakout"
            : "custom",
    };
  if (has(/\bcover\b/)) return { kind: "cover" };
  if (has(/\bshort\b/)) return { kind: "short" };
  if (has(/\bsell\b/)) return { kind: "sell" };
  if (has(/\bbuy\b/)) return { kind: "buy" };
  const tf = spokenTf(t);
  if (tf)
    return tfs.includes(tf)
      ? { kind: "tf", tf }
      : { kind: "unknown", why: `no ${tf} chart` };
  // "open frog", "show me sutoad", or just a coin's name.
  const word = t.replace(/^(open|show( me)?|go to|switch to|load)\s+/, "");
  const squash = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const w = squash(word);
  if (w.length >= 2) {
    const hit = coins
      .filter((c) => {
        const s = squash(c.symbol);
        const n = squash(c.name);
        return (
          s === w ||
          n === w ||
          (w.length >= 3 && (s.startsWith(w) || n.startsWith(w)))
        );
      })
      .sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0))[0];
    if (hit) return { kind: "coin", pool: hit.pool, symbol: hit.symbol };
  }
  return { kind: "unknown" };
}
