// Builds the instructions that create a PWE coin on Solana as a Token-2022
// mint with on-chain name, ticker and logo link, a fixed supply sent to the
// split wallets, no freeze authority, and the mint authority revoked.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { none, some } from "@solana/kit";
import { getCreateAccountInstruction } from "@solana-program/system";
import {
  AuthorityType,
  TOKEN_2022_PROGRAM_ADDRESS,
  extension,
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstructionAsync,
  getInitializeMetadataPointerInstruction,
  getInitializeMintInstruction,
  getInitializeTokenMetadataInstruction,
  getMintSize,
  getMintToCheckedInstruction,
  getSetAuthorityInstruction,
  getUpdateTokenMetadataUpdateAuthorityInstruction,
} from "@solana-program/token-2022";

const here = path.dirname(fileURLToPath(import.meta.url));

export function loadCoin(slug) {
  const cfg = JSON.parse(
    fs.readFileSync(path.join(here, "..", "coins.json"), "utf8"),
  );
  const coin = cfg.coins[slug];
  if (!coin)
    throw new Error(
      `Unknown coin "${slug}". Choose one of: ${Object.keys(cfg.coins).join(", ")}`,
    );
  if (!coin.supply)
    throw new Error(
      `${coin.symbol} has no supply or split yet. Add them to coins.json first.`,
    );
  const total = coin.split.reduce((s, p) => s + p.percent, 0);
  if (total !== 100)
    throw new Error(`${coin.symbol} split adds up to ${total}%, not 100%.`);
  const decimals = cfg.decimals;
  const unit = 10n ** BigInt(decimals);
  const supplyRaw = BigInt(coin.supply) * unit;
  const split = coin.split.map((p) => ({
    ...p,
    amount: (supplyRaw * BigInt(p.percent)) / 100n,
  }));
  const rounding = supplyRaw - split.reduce((s, p) => s + p.amount, 0n);
  split[0].amount += rounding;
  return { slug, ...coin, decimals, unit, supplyRaw, split };
}

/** Step 1: create the mint with on-chain metadata and no freeze authority. */
export function mintSpace(coin, payer, mintAddress, uri) {
  const pointer = extension("MetadataPointer", {
    authority: some(payer),
    metadataAddress: some(mintAddress),
  });
  const metadata = extension("TokenMetadata", {
    updateAuthority: some(payer),
    mint: mintAddress,
    name: coin.name,
    symbol: coin.symbol,
    uri,
    additionalMetadata: new Map(),
  });
  return {
    base: BigInt(getMintSize([pointer])),
    full: BigInt(getMintSize([pointer, metadata])),
  };
}

export function createMintInstructions({
  coin,
  payer,
  mint,
  uri,
  rentLamports,
  space,
}) {
  return [
    getCreateAccountInstruction({
      payer,
      newAccount: mint,
      lamports: rentLamports,
      space: space.base,
      programAddress: TOKEN_2022_PROGRAM_ADDRESS,
    }),
    getInitializeMetadataPointerInstruction({
      mint: mint.address,
      authority: payer.address,
      metadataAddress: mint.address,
    }),
    getInitializeMintInstruction({
      mint: mint.address,
      decimals: coin.decimals,
      mintAuthority: payer.address,
      freezeAuthority: none(),
    }),
    getInitializeTokenMetadataInstruction({
      metadata: mint.address,
      updateAuthority: payer.address,
      mint: mint.address,
      mintAuthority: payer,
      name: coin.name,
      symbol: coin.symbol,
      uri,
    }),
  ];
}

/** Step 2: send one slice of the supply to a wallet. */
export async function mintSliceInstructions({
  coin,
  payer,
  mint,
  owner,
  amount,
}) {
  const [ata] = await findAssociatedTokenPda({
    owner,
    mint,
    tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
  });
  return {
    ata,
    instructions: [
      await getCreateAssociatedTokenIdempotentInstructionAsync({
        payer,
        owner,
        mint,
        tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
      }),
      getMintToCheckedInstruction({
        mint,
        token: ata,
        mintAuthority: payer,
        amount,
        decimals: coin.decimals,
      }),
    ],
  };
}

/** Step 3: nobody can ever mint more. */
export function revokeMintInstruction({ payer, mint }) {
  return getSetAuthorityInstruction({
    owned: mint,
    owner: payer,
    authorityType: AuthorityType.MintTokens,
    newAuthority: null,
  });
}

/** Optional last step, once the logo link is final: lock name, ticker and logo. */
export function lockMetadataInstruction({ payer, mint }) {
  return getUpdateTokenMetadataUpdateAuthorityInstruction({
    metadata: mint,
    updateAuthority: payer,
    newUpdateAuthority: null,
  });
}

export function fmtTokens(raw, decimals) {
  const unit = 10n ** BigInt(decimals);
  return (raw / unit).toLocaleString("en-US");
}
