// Creates a PWE coin on Solana devnet (practice) or mainnet (real).
//
//   node scripts/create-coin.mjs pwe3d --cluster devnet --keypair keys/deploy.json \
//        --wallets wallets.pwe3d.json --uri https://your-site/pwe3d.json
//
// wallets.<coin>.json maps each wallet in the split to a PUBLIC address:
//   { "pool": "…", "community": "…", "team": "…", "marketing": "…" }
// The keypair file is the deploy wallet (Solana CLI format). Never commit it.
// Mainnet also needs --mainnet-confirm <SYMBOL>, so it can't run by accident.
import fs from "node:fs";
import {
  address,
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getSignatureFromTransaction,
  lamports,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import { fetchMint } from "@solana-program/token-2022";
import {
  createMintInstructions,
  fmtTokens,
  loadCoin,
  mintSliceInstructions,
  mintSpace,
  revokeMintInstruction,
} from "../lib/coin.mjs";

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--"));
const opt = (n) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const cluster = opt("cluster") || "devnet";
const urls = {
  local: ["http://127.0.0.1:8899", "ws://127.0.0.1:8900"],
  devnet: ["https://api.devnet.solana.com", "wss://api.devnet.solana.com"],
  mainnet: [
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
    process.env.SOLANA_WS_URL || "wss://api.mainnet-beta.solana.com",
  ],
};
if (!urls[cluster])
  throw new Error("--cluster must be local, devnet or mainnet");
const coin = loadCoin(slug);
if (cluster === "mainnet" && opt("mainnet-confirm") !== coin.symbol)
  throw new Error(
    `Mainnet needs --mainnet-confirm ${coin.symbol}. Do the devnet run first.`,
  );
const uri = opt("uri");
if (!uri)
  throw new Error(
    "--uri is required: a public link to the coin's metadata JSON (name, symbol, image).",
  );
const wallets = JSON.parse(
  fs.readFileSync(opt("wallets") || `wallets.${slug}.json`, "utf8"),
);
for (const s of coin.split)
  if (!wallets[s.wallet])
    throw new Error(`wallets file has no "${s.wallet}" address`);

const payer = await createKeyPairSignerFromBytes(
  new Uint8Array(JSON.parse(fs.readFileSync(opt("keypair"), "utf8"))),
);
const rpc = createSolanaRpc(urls[cluster][0]);
const rpcSubscriptions = createSolanaRpcSubscriptions(urls[cluster][1]);
const sendAndConfirm = sendAndConfirmTransactionFactory({
  rpc,
  rpcSubscriptions,
});
const explorer = (sig) =>
  `https://solscan.io/tx/${sig}${cluster === "devnet" ? "?cluster=devnet" : ""}`;

async function send(label, instructions) {
  const { value: blockhash } = await rpc.getLatestBlockhash().send();
  const tx = await pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstructions(instructions, m),
    (m) => signTransactionMessageWithSigners(m),
  );
  await sendAndConfirm(tx, { commitment: "confirmed" });
  const sig = getSignatureFromTransaction(tx);
  console.log(`  ${label}: ${explorer(sig)}`);
}

console.log(
  `\nCreating ${coin.name} (${coin.symbol}) on ${cluster} from ${payer.address}`,
);
const mint = await generateKeyPairSigner();
fs.writeFileSync(
  `launch-${slug}-${cluster}.json`,
  JSON.stringify(
    {
      coin: coin.symbol,
      cluster,
      mint: mint.address,
      started: new Date().toISOString(),
    },
    null,
    2,
  ),
);
const space = mintSpace(coin, payer.address, mint.address, uri);
const rent = await rpc.getMinimumBalanceForRentExemption(space.full).send();
await send(
  "Create coin",
  createMintInstructions({
    coin,
    payer,
    mint,
    uri,
    rentLamports: lamports(rent),
    space,
  }),
);
for (const s of coin.split) {
  const { instructions } = await mintSliceInstructions({
    coin,
    payer,
    mint: mint.address,
    owner: address(wallets[s.wallet]),
    amount: s.amount,
  });
  await send(
    `${s.label} (${fmtTokens(s.amount, coin.decimals)})`,
    instructions,
  );
}
await send("Revoke mint authority", [
  revokeMintInstruction({ payer, mint: mint.address }),
]);
const m = await fetchMint(rpc, mint.address);
console.log(`\nMint address: ${mint.address}`);
console.log(
  `Supply: ${fmtTokens(m.data.supply, coin.decimals)}  Mint authority: ${m.data.mintAuthority.__option}  Freeze authority: ${m.data.freezeAuthority.__option}`,
);
console.log(
  `View: https://solscan.io/token/${mint.address}${cluster === "devnet" ? "?cluster=devnet" : ""}\n`,
);
