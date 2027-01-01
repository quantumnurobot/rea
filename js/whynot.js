// 🤖 Why Auto isn't buying, in one line beside the Auto button (Eugenius,
// 2026-12-31: "I just want to be sure that it is firing"). main.js works out
// the one thing in the way (autoBlock); this turns it into the words on screen.
// Resting on the line shows nothing (no tooltip), as he asked for labels.

// tone: "off" (Auto is off), "stuck" (it can't buy until this changes),
// "wait" (nothing is in the way; it says what Auto waits for).
export function whyLine(block, autoOn) {
  if (!autoOn)
    return { text: "🤖 Auto is off, so nothing is bought", tone: "off" };
  const text =
    String(block?.text || "").trim() ||
    "waiting for a coin that passes the checks";
  return block?.stuck
    ? { text: `⛔ Not buying: ${text}`, tone: "stuck" }
    : { text: `✅ Auto is on, ${text}`, tone: "wait" };
}

// Real launches under Begin: what it waits for, with the Live pump.fun feed
// named when it can't help (DEX Screener alone is about a minute late).
export function beginWait({ maxMin, sol, feedOn, feedState, lastSkip }) {
  let text = `waiting for a real launch under ${maxMin} minutes old that passes the checks. That can take a long time`;
  if (sol && !feedOn)
    text += `. The Live pump.fun feed is off, so new launches arrive about a minute late`;
  else if (sol && feedState && feedState !== "live")
    text += `. The Live pump.fun feed is ${feedState === "retrying" ? "reconnecting" : "not connected yet"}, so new launches arrive about a minute late`;
  if (lastSkip) text += `. Last skip: ${lastSkip}`;
  return text;
}

// 📋 Real prices (Terminal offer) mode turns Begin off and buys its own way.
export function offerWait(last) {
  const base =
    "📋 Real prices mode is on, so 🏁 Begin is off. Auto only buys trending coins, or coins that moved to a DEX in the last day with $10k+ in the pool";
  return last ? `${base}. Last: ${last}` : base;
}
