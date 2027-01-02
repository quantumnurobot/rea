// One look: a picture of the chart in, what Claude reads and calls out.
// Only the picture and the timeframe are sent. The coin's name is left out on
// purpose: anyone can name a coin, so a name could carry instructions.

export const MODEL = "claude-opus-5-6";

// Dollars per million tokens, December 2026. A model not listed here (or a
// fallback) is counted at the highest price, so the daily limit errs low.
const PRICES = {
  "claude-opus-5-6": [4, 20],
  "claude-sonnet-5-6": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
const DEAREST = [10, 50];

export function costOf(model, usage) {
  const [i, o] = PRICES[model] || DEAREST;
  return (
    ((usage?.input_tokens || 0) * i + (usage?.output_tokens || 0) * o) / 1e6
  );
}

const SYSTEM = `You read one picture of a meme coin's candle chart for a practice trading screen. No real money is involved and nothing you say places a trade.

The picture: teal candles closed up, red candles closed down, time runs left to right, the price scale is on the right, the yellow line is the EMA 34, and the boxed number on the right is the current price.

The trader's plan, buys only, never shorts:
- Wave 0: price was under the EMA and a candle closes above it. This is a buy.
- Wave 1: the run up from there. Its top is a sell, so it is too late to buy.
- Wave 2: the pullback after wave 1. A buy only once it has ended: price holds above wave 0's low and a candle closes back up.
- Wave 3: the second run up. Its top is a sell.

Answer with:
- price: the boxed current price, as a number
- ema: whether the newest candle closed above or below the yellow line
- wave: the wave the newest candle is in, or "none"
- call: "buy" only at the start of wave 0 or the end of wave 2; "skip" when the coin has collapsed, is flat, or can't be read; otherwise "wait"
- reason: one plain sentence of at most 20 words, naming what in the picture decided it

Report what the picture shows. When it is unclear, say wait.`;

const SCHEMA = {
  type: "object",
  properties: {
    price: { type: "number" },
    ema: { type: "string", enum: ["above", "below"] },
    wave: { type: "string", enum: ["0", "1", "2", "3", "none"] },
    call: { type: "string", enum: ["buy", "wait", "skip"] },
    reason: { type: "string" },
  },
  required: ["price", "ema", "wave", "call", "reason"],
  additionalProperties: false,
};

function base64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// Checked again here: nothing but these five fields leaves the server.
export function readAnswer(text) {
  let a;
  try {
    a = JSON.parse(text);
  } catch {
    return null;
  }
  const ok =
    Number.isFinite(a?.price) &&
    typeof a.reason === "string" &&
    ["ema", "wave", "call"].every((k) =>
      SCHEMA.properties[k].enum.includes(a[k]),
    );
  if (!ok) return null;
  const { price, ema, wave, call, reason } = a;
  return { price, ema, wave, call, reason: reason.slice(0, 240) };
}

// -> { answer | null, usd }
export async function look(client, { model, jpeg, tf }) {
  const res = await client.beta.messages.create({
    model,
    max_tokens: 4000,
    // If a safety check wrongly declines a chart, another model answers.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: {
      effort: "low", // quick answers: the coins move in seconds
      format: { type: "json_schema", schema: SCHEMA },
    },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: base64(jpeg),
            },
          },
          { type: "text", text: `Each candle is ${tf}. Read this chart.` },
        ],
      },
    ],
  });
  const text = res.content.findLast((b) => b.type === "text")?.text;
  return {
    answer: res.stop_reason === "end_turn" ? readAnswer(text) : null,
    usd: costOf(res.model, res.usage),
  };
}
