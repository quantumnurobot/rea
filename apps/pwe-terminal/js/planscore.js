// 🏁 Points for the trade plan (Eugenius, 2026-12-29: "create a point system of
// large notification on the plan of keep or get rid off selection on the plan").
// Six parts add up to 100 points:
//
//   reward     20  what the targets pay against what the stop risks
//   costs      15  what is left after fees and the trade's own price move
//   price      20  is the entry still there, or has the price left without you
//   strategy   15  does the strategy in use say BUY now
//   crowd      15  the five checks (crowdcheck.js)
//   safety     15  the rug gate's findings and the forecast's crash chance
//
// A part that can't be read gives no points and isn't counted: the total is out
// of what was read, and under MIN_READ there is no verdict at all.
// Some things settle it whatever the points: the plan doesn't pay after costs,
// the price is at the stop loss, the rug gate failed the coin, it had a rug alarm,
// or the forecast gives it an even chance of a crash.
// Pure functions, unit tested. A reading of now, not a forecast or advice.

export const PARTS = {
  reward: { max: 20, icon: "⚖️", name: "Reward vs risk" },
  costs: { max: 15, icon: "💸", name: "Pays after costs" },
  price: { max: 20, icon: "📍", name: "Price vs entry" },
  strategy: { max: 15, icon: "🧭", name: "Strategy" },
  crowd: { max: 15, icon: "🧠", name: "Crowd" },
  safety: { max: 15, icon: "🛡", name: "Safety" },
};
export const KEEP_AT = 60; // points out of 100
export const BAND = 4; // a verdict changes only this far past the line
export const MIN_READ = 60; // of the 100 points, how many must be readable
export const CRASH_MOST = 0.5; // the forecast's crash chance that settles it
export const MOST_BAD = 30; // the most a plan with a deal-breaker can have

const clamp = (v) => Math.max(0, Math.min(1, v));
const signed = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;

// Each part -> { share: 0-1 or null when it can't be read, why }
function reward({ check }) {
  if (!check || (check.ok && !(check.reward > 0)))
    return { share: null, why: "no stop and targets to compare" };
  if (!check.ok) return { share: 0, why: check.why };
  return {
    share: clamp((check.reward - 0.5) / 2), // 0.5x: none, 2.5x: all
    why: `the targets pay ${check.reward.toFixed(1)}x what the stop risks`,
  };
}
function costs({ check }) {
  if (!Number.isFinite(check?.gainPct))
    return check?.ok === false
      ? { share: 0, why: check.why }
      : { share: null, why: "no targets to check" };
  return {
    share: clamp(check.gainPct / (4 * Math.max(1, check.costPct))),
    why: `${signed(check.gainPct)} if all targets are reached, costs about ${check.costPct.toFixed(1)}%`,
  };
}
function price({ px, entry, stop, tp1, held }) {
  if (!(px > 0 && entry > 0)) return { share: null, why: "no price yet" };
  const away = (px / entry - 1) * 100;
  if (px <= entry) {
    if (!(stop > 0 && stop < entry))
      return { share: null, why: "no stop loss to compare with" };
    return {
      share: clamp((px - stop) / (entry - stop)),
      why:
        px <= stop
          ? "at or under the stop loss"
          : `${signed(away)} from the entry, stop at ${signed((stop / entry - 1) * 100)}`,
    };
  }
  if (held) return { share: 1, why: `${signed(away)} above your entry` };
  if (!(tp1 > entry)) return { share: null, why: "no target to compare with" };
  return {
    share: clamp((tp1 - px) / (tp1 - entry)),
    why:
      px >= tp1
        ? "already past target 1, too late for this entry"
        : `${signed(away)} above the entry already`,
  };
}
// strategy: fakecheck.js meetsStrategy(), null when it wasn't asked.
function strategy({ strategy: s, held }) {
  if (held) return { share: null, why: "only read before a buy" };
  if (!s || s.ok === null) return { share: null, why: "can't be read yet" };
  return s.ok
    ? { share: 1, why: "says BUY on the newest candles" }
    : { share: 0, why: s.why || "no buy" };
}
const CROWD = { good: 1, weak: 0.5, bad: 0 };
function crowd({ crowd: list = [] }) {
  const read = list.filter((q) => q.state in CROWD);
  if (!read.length) return { share: null, why: "nothing read yet" };
  const n = (k) => read.filter((q) => q.state === k).length;
  return {
    share: read.reduce((t, q) => t + CROWD[q.state], 0) / read.length,
    why: `${n("good")} good, ${n("weak")} so-so, ${n("bad")} bad`,
  };
}
// rug: { fails: [], known } from the rug gate. crash: chance 0-1.
function safety({ rug, crash }) {
  if (rug?.fails?.length) return { share: 0, why: rug.fails[0] };
  const risk = Number.isFinite(crash);
  if (!rug?.known && !risk) return { share: null, why: "not checked yet" };
  return {
    share: risk ? clamp(1 - crash * 2) : 1, // half or more: no points
    why: [
      rug?.known && "rug gate found nothing",
      risk && `${Math.round(crash * 100)}% crash chance in 10 minutes`,
    ]
      .filter(Boolean)
      .join(", "),
  };
}
const READ = { reward, costs, price, strategy, crowd, safety };

function dealBreaker({ check, px, stop, rugged, rug, crash }) {
  if (rugged) return "This coin had a rug alarm";
  if (rug?.fails?.length) return `The rug gate failed it: ${rug.fails[0]}`;
  if (crash >= CRASH_MOST)
    return `${Math.round(crash * 100)}% chance of a crash in the next 10 minutes`;
  if (check?.ok === false) return `The plan isn't worth it: ${check.why}`;
  if (px > 0 && stop > 0 && px <= stop) return "The price is at the stop loss";
  return "";
}

// input: { check (planorder.js), px, entry, stop, tp1, held, strategy, crowd,
// rug, crash, rugged }. was: the verdict shown until now, so it doesn't flip
// back and forth around the line.
// -> { points 0-100 or null, verdict "keep" | "drop" | "", why, read, parts }
export function scorePlan(input, was = "") {
  const parts = Object.entries(PARTS).map(([key, m]) => {
    const { share, why } = READ[key](input);
    return {
      key,
      ...m,
      why,
      points: share === null ? null : Math.round(share * m.max),
    };
  });
  const seen = parts.filter((p) => p.points !== null);
  const read = seen.reduce((t, p) => t + p.max, 0);
  const got = seen.reduce((t, p) => t + p.points, 0);
  const no = dealBreaker(input);
  if (!no && read < MIN_READ)
    return { points: null, verdict: "", why: "still reading", read, parts };
  let points = read ? Math.round((got / read) * 100) : 0;
  if (no) points = Math.min(points, MOST_BAD);
  const line = KEEP_AT + (was === "keep" ? -BAND : was === "drop" ? BAND : 0);
  const verdict = !no && points >= line ? "keep" : "drop";
  // Say what carries a KEEP, or what costs a GET RID OF the most.
  const best = [...seen].sort((a, b) => b.points / b.max - a.points / a.max)[0];
  const worst = [...seen].sort(
    (a, b) => b.max - b.points - (a.max - a.points),
  )[0];
  const top = verdict === "keep" ? best : worst;
  return {
    points,
    verdict,
    why:
      no ||
      (top
        ? `${verdict === "keep" ? "Strongest" : "Weakest"} part, ${top.name.toLowerCase()}: ${top.why}`
        : ""),
    read,
    parts,
  };
}

// The coins whose plan he got rid of: { address: when }. Newest `most` kept.
export function addDrop(drops, address, now, most = 200) {
  return Object.fromEntries(
    Object.entries({ ...drops, [address]: now })
      .sort((a, b) => b[1] - a[1])
      .slice(0, most),
  );
}
