// 🔺 Links to Axiom (axiom.trade), a Solana trading site. A link only: nothing
// is sent to Axiom, no wallet is connected and Auto never uses it.
const SOL_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

// Axiom's pair page when the pool is known, else its page for the coin.
// Null when there is nothing real to open (Base, simulated or bad address).
export function axiomUrl({ chain, pool, token, sim = false }) {
  if (sim || chain !== "solana") return null;
  if (SOL_ADDRESS.test(pool || ""))
    return `https://axiom.trade/meme/${pool}?chain=sol`;
  if (SOL_ADDRESS.test(token || ""))
    return `https://axiom.trade/t/${token}?chain=sol`;
  return null;
}
