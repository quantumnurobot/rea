# $PWE3D launch runbook (Solana, own token + Raydium)

Day 1 of the PWE launches. You run every command on your own PC and sign every
real-money step yourself. Nothing here is run for you on mainnet.

Tested on 2026-12-28 against a local Solana test validator (agave 4.5.2): the
script created the coin, sent 1.8B / 600M / 300M / 300M to the four wallets,
and revoked the mint. `spl-token display` then showed supply 3,000,000,000,
mint authority not set, freeze authority not set, name and symbol PWE3D.

## Before launch day (only you can do these)

1. **Lawyer.** A securities lawyer reads the coin page text, the metadata
   description and any post or email about the coin.
2. **Wallets.** In Phantom or Solflare (on a Ledger if you can), make four
   wallets: pool, community, team, marketing. Copy `wallets.example.json` to
   `wallets.pwe3d.json` and paste the four PUBLIC addresses. Never paste a
   seed phrase or private key anywhere.
3. **Logo and info file.** `metadata/pwe3d.png` (the hummingbird coin) and
   `metadata/pwe3d.json` are ready. Upload the PNG to a permanent host (for
   example Pinata/IPFS or Arweave), put its link in `image`, fill in your site
   and X link, then upload `pwe3d.json` the same way. That second link is your
   `--uri`. GitHub Pages is not safe for this if you make the repo private.
4. **Install** (once): Node.js 22+, the Solana CLI (agave), then in this
   folder `npm ci`.
5. **Deploy wallet:** `solana-keygen new -o keys/deploy.json`, back it up
   offline. Fund it with about 0.05 SOL (creating the coin costs about
   0.005 SOL; the rest covers fees).
6. **Pool money:** 2 SOL in the pool wallet, plus about 0.2 SOL for the
   Raydium pool fee and rent.

## Rehearsal (free)

```bash
# A: on your own PC, no internet money
solana-test-validator --reset            # leave this window open
solana -u localhost airdrop 5 $(solana-keygen pubkey keys/deploy.json)
node scripts/create-coin.mjs pwe3d --cluster local --keypair keys/deploy.json --wallets wallets.pwe3d.json --uri https://example.com/pwe3d.json

# B: devnet (free test SOL from https://faucet.solana.com)
node scripts/create-coin.mjs pwe3d --cluster devnet --keypair keys/deploy.json --wallets wallets.pwe3d.json --uri <your --uri link>
```

Open the devnet coin on Solscan (devnet) and check: supply 3,000,000,000,
mint authority none, freeze authority none, logo and name show.

## Launch day (mainnet)

1. Create the coin (the confirm word stops it from running by accident):

   ```bash
   node scripts/create-coin.mjs pwe3d --cluster mainnet --mainnet-confirm PWE3D --keypair keys/deploy.json --wallets wallets.pwe3d.json --uri <your --uri link>
   ```

   It prints the mint address and writes `launch-pwe3d-mainnet.json`.

2. **Raydium pool.** On raydium.io → Liquidity → Create → CPMM (standard
   0.25% fee), connect the pool wallet, pair 1,800,000,000 PWE3D with 2 SOL.
   At SOL $57 that is about $114 in the pool and a starting price near
   $0.0000000633.
3. **Lock the liquidity.** In Raydium's Burn & Earn, lock 100% of the LP
   position. Without this step the pool can be pulled, so do it right after
   step 2.
4. **Vest the team share.** On app.streamflow.finance, from the team wallet,
   stream the 300,000,000 team PWE3D to itself with a 90-day cliff and 12
   months of unlock, cancel and transfer turned off.
5. Send me the mint address. I run the StalkChain holder check at pool open,
   at +24 h, then daily, and add the address to the terminal's Creator tab.

## Snipers on day 1

Launch buyers often use very wide slippage. You cannot stop that on a plain
Raydium pool, so keep your own buys small, tell buyers that the dev and team
share is locked, and let the price find its level. Do not buy back in with
the pool or marketing wallets: that reads as wash trading.

## Day 2 and on

One coin per day in this order: PWEVETTERLAND, PWEDATING, PWEMEMEAUTO, then
the rest as their details land. Same steps, with the coin's own slug, symbol,
wallets file and info file.
