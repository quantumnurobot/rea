// Practice launch on a private, in-memory Solana (LiteSVM) with simulated
// wallets and fake SOL. Nothing touches devnet or mainnet. Prices in USD use
// the live SOL price when the internet is reachable.
//
//   node scripts/practice.mjs pwe3d            (pool size: --pool-sol 2)
import { FailedTransactionMetadata, LiteSVM } from "litesvm";
import {
  appendTransactionMessageInstructions,
  createTransactionMessage,
  generateKeyPairSigner,
  lamports,
  pipe,
  setTransactionMessageFeePayerSigner,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import { getMintDecoder, getTokenDecoder } from "@solana-program/token-2022";
import {
  createMintInstructions,
  fmtTokens,
  loadCoin,
  mintSliceInstructions,
  mintSpace,
  revokeMintInstruction,
} from "../lib/coin.mjs";
import { solPriceUsd, usd, usdTiny } from "../lib/price.mjs";

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--")) || "pwe3d";
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const poolSol = Number(opt("pool-sol", "2"));
const FEE = 0.0025; // Raydium CPMM standard pool fee, 0.25%

const coin = loadCoin(slug);
const svm = new LiteSVM();
const SOL = 1_000_000_000n;

async function send(payer, instructions) {
  const tx = await pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => svm.setTransactionMessageLifetimeUsingLatestBlockhash(m),
    (m) => appendTransactionMessageInstructions(instructions, m),
    (m) => signTransactionMessageWithSigners(m),
  );
  const r = svm.sendTransaction(tx);
  svm.expireBlockhash();
  if (r instanceof FailedTransactionMetadata)
    return { ok: false, err: String(r.err()), logs: r.meta().logs() };
  return { ok: true };
}
const readMint = (address) =>
  getMintDecoder().decode(svm.getAccount(address).data);
const readBalance = (ata) =>
  getTokenDecoder().decode(svm.getAccount(ata).data).amount;

const price = await solPriceUsd();
const P = price?.usd ?? null;
const inUsd = (sol) => (P ? ` (${usd(sol * P)})` : "");

console.log(`\n=== Solana practice launch: ${coin.name} (${coin.symbol}) ===`);
console.log(
  "Private in-memory Solana, simulated wallets, fake SOL. Nothing real moves.\n",
);
if (price)
  console.log(
    `SOL price: ${usd(P)} from ${price.source}${price.live ? `, ${price.at.toLocaleString()}` : ""}\n`,
  );
else
  console.log(
    "SOL price: unavailable (offline). Set SOL_PRICE_USD=... to see USD values.\n",
  );

// Step 1. Simulated wallets
const deployer = await generateKeyPairSigner();
svm.airdrop(deployer.address, lamports(10n * SOL));
const walletNames = [...new Set(coin.split.map((s) => s.wallet))];
const wallets = {};
for (const n of walletNames) wallets[n] = await generateKeyPairSigner();
const buyerA = await generateKeyPairSigner();
const buyerB = await generateKeyPairSigner();
console.log("Step 1. Simulated wallets");
console.log(`  Deploy wallet      ${deployer.address}`);
for (const n of walletNames)
  console.log(
    `  ${(n[0].toUpperCase() + n.slice(1) + " wallet").padEnd(18)} ${wallets[n].address}`,
  );
console.log(`  Buyer A            ${buyerA.address}`);
console.log(`  Buyer B            ${buyerB.address}`);

// Step 2. Create the coin
const mint = await generateKeyPairSigner();
const uri = `https://example.com/${slug}.json`;
const space = mintSpace(coin, deployer.address, mint.address, uri);
const rent = svm.minimumBalanceForRentExemption(space.full);
const before = svm.getBalance(deployer.address);
let r = await send(
  deployer,
  createMintInstructions({
    coin,
    payer: deployer,
    mint,
    uri,
    rentLamports: lamports(rent),
    space,
  }),
);
if (!r.ok) throw new Error(`Create failed: ${r.err}\n${r.logs.join("\n")}`);
console.log(
  `\nStep 2. Create the coin (Token-2022, name and ticker stored on-chain)`,
);
console.log(`  Mint address: ${mint.address}`);

// Step 3. Send the split
console.log(
  `\nStep 3. Send the fixed supply of ${fmtTokens(coin.supplyRaw, coin.decimals)} to the split wallets`,
);
const atas = {};
for (const s of coin.split) {
  const { ata, instructions } = await mintSliceInstructions({
    coin,
    payer: deployer,
    mint: mint.address,
    owner: wallets[s.wallet].address,
    amount: s.amount,
  });
  r = await send(deployer, instructions);
  if (!r.ok) throw new Error(`Mint to ${s.label} failed: ${r.err}`);
  atas[s.wallet] = ata;
}
for (const s of coin.split)
  console.log(
    `  ${s.label.padEnd(24)} ${fmtTokens(readBalance(atas[s.wallet]), coin.decimals).padStart(16)}  (${s.percent}%)`,
  );

// Step 4. Lock the supply
r = await send(deployer, [
  revokeMintInstruction({ payer: deployer, mint: mint.address }),
]);
if (!r.ok) throw new Error(`Revoke failed: ${r.err}`);
const m = readMint(mint.address);
const extra = await mintSliceInstructions({
  coin,
  payer: deployer,
  mint: mint.address,
  owner: deployer.address,
  amount: 1n,
});
const tryMint = await send(deployer, extra.instructions);
const cost = Number(before - svm.getBalance(deployer.address)) / Number(SOL);
console.log("\nStep 4. Lock the supply");
console.log(
  `  Mint authority:   ${m.mintAuthority.__option === "None" ? "none (revoked)" : "STILL SET"}`,
);
console.log(
  `  Freeze authority: ${m.freezeAuthority.__option === "None" ? "none (nobody can freeze wallets)" : "SET"}`,
);
console.log(
  `  Deploy wallet tries to mint 1 more token: ${tryMint.ok ? "ALLOWED (bad)" : "refused (good)"}`,
);
console.log(`  Total supply on-chain: ${fmtTokens(m.supply, coin.decimals)}`);
console.log(
  `  Cost of steps 2-4: ${cost.toFixed(4)} SOL${inUsd(cost)} (mostly refundable account rent)`,
);

// Step 5. Pool (math only: Raydium is not available in the private chain)
const poolTokens =
  Number(coin.split.find((s) => s.wallet === "pool").amount) /
  Number(coin.unit);
let reserveSol = poolSol;
let reserveTok = poolTokens;
const supply = Number(coin.supplyRaw) / Number(coin.unit);
const priceSol = () => reserveSol / reserveTok;
console.log(
  `\nStep 5. Raydium pool: ${poolTokens.toLocaleString("en-US")} tokens + ${poolSol} SOL${inUsd(poolSol)}  [pool math only]`,
);
console.log(
  `  Starting price: ${priceSol().toExponential(4)} SOL${P ? ` = ${usdTiny(priceSol() * P)}` : ""} per token`,
);
console.log(
  `  Market cap at start (whole supply): ${(priceSol() * supply).toFixed(2)} SOL${inUsd(priceSol() * supply)}`,
);
console.log(
  "  On launch day: burn the LP tokens (Raydium 'Burn & Earn') so the liquidity can never be pulled.",
);

// Step 6. Practice trades with USD profit and loss
const buy = (sol) => {
  const out = (sol * (1 - FEE) * reserveTok) / (reserveSol + sol * (1 - FEE));
  reserveSol += sol;
  reserveTok -= out;
  return out;
};
const sell = (tok) => {
  const out = (tok * (1 - FEE) * reserveSol) / (reserveTok + tok * (1 - FEE));
  reserveTok += tok;
  reserveSol -= out;
  return out;
};
console.log("\nStep 6. Practice trades (fee 0.25%)");
const aSpent = 0.5;
const aGot = buy(aSpent);
console.log(
  `  Buyer A buys with ${aSpent} SOL${inUsd(aSpent)} -> ${Math.round(aGot).toLocaleString("en-US")} tokens`,
);
const bSpent = 1;
const bGot = buy(bSpent);
console.log(
  `  Buyer B buys with ${bSpent} SOL${inUsd(bSpent)} -> ${Math.round(bGot).toLocaleString("en-US")} tokens`,
);
const aBack = sell(aGot / 2);
console.log(`  Buyer A sells half -> ${aBack.toFixed(4)} SOL${inUsd(aBack)}`);
const aLeftValue = (aGot / 2) * priceSol();
const bValue = bGot * priceSol();
const pnl = (spent, back, holdingSol) => back + holdingSol - spent;
const show = (name, spent, back, hold) => {
  const p = pnl(spent, back, hold);
  return `  ${name.padEnd(8)} spent ${spent} SOL, now ${(back + hold).toFixed(4)} SOL  ->  ${p >= 0 ? "+" : ""}${p.toFixed(4)} SOL${P ? `  (${p >= 0 ? "+" : ""}${usd(p * P)})` : ""}`;
};
console.log(
  "\n  Profit and loss if each sold everything at the current price (before slippage):",
);
console.log(show("Buyer A", aSpent, aBack, aLeftValue));
console.log(show("Buyer B", bSpent, 0, bValue));
console.log(
  `  Price now: ${usdTiny(priceSol() * (P ?? 1))}${P ? "" : " SOL"} per token. Pool holds ${reserveSol.toFixed(4)} SOL${inUsd(reserveSol)}.`,
);

// Step 7. Team vesting value
const team = coin.split.find((s) => s.wallet === "team");
const teamTokens = Number(team.amount) / Number(coin.unit);
console.log(
  "\nStep 7. Team tokens: lock in a public vesting stream (Streamflow), 90-day cliff, 12-month unlock",
);
for (const d of [0, 90, 180, 365]) {
  const unlocked = d < 90 ? 0 : teamTokens * Math.min(d / 365, 1);
  console.log(
    `  Day ${String(d).padStart(3)}: unlocked ${Math.round(unlocked).toLocaleString("en-US").padStart(14)} tokens, worth ${P ? usd(unlocked * priceSol() * P) : (unlocked * priceSol()).toFixed(4) + " SOL"} at today's pool price`,
  );
}
console.log(
  "\nPractice run finished. Nothing here touched a real network. USD figures are illustrations, not forecasts.\n",
);
