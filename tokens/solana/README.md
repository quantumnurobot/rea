# PWE coins on Solana

Each PWE coin is a Token-2022 mint with its name, ticker and logo link stored
on-chain. The full fixed supply is sent once to the split wallets in
`coins.json`. There is no freeze authority, and the mint authority is revoked
right after, so nobody can ever create more. No transfer fees or hooks are used.

## Practice run (no real money)

```bash
npm install
node scripts/practice.mjs pwe3d --pool-sol 2
```

This runs on a private in-memory Solana (LiteSVM) with simulated wallets and
fake SOL. It creates the coin, sends the split, revokes the mint authority and
proves that minting more is refused. It then works out the Raydium pool
price, a few practice trades and team vesting. The USD figures use the live SOL
price from Coinbase, CoinGecko or Jupiter (set `SOL_PRICE_USD` to work offline).
Raydium itself isn't in the private chain, so the pool part is math only.

## Real launch

1. Make a deploy wallet: `solana-keygen new -o keys/deploy.json` (keep it
   offline, never commit or share it). Fund it with about 0.05 SOL.
2. Put the public addresses for each slice in `wallets.<coin>.json`, for
   example `{ "pool": "…", "community": "…", "team": "…", "marketing": "…" }`.
3. Upload the logo and a metadata JSON (`name`, `symbol`, `description`,
   `image`) to a permanent host, and use its link as `--uri`.
4. Optional dress rehearsal on your own PC with a local test validator
   (`solana-test-validator`, then `--cluster local`). See
   [LAUNCH-PWE3D.md](LAUNCH-PWE3D.md) for the exact launch-day commands.
5. Devnet first (free test SOL from https://faucet.solana.com):

   ```bash
   node scripts/create-coin.mjs pwe3d --cluster devnet --keypair keys/deploy.json --uri https://…/pwe3d.json
   ```

6. Mainnet, once the devnet coin looks right on Solscan:

   ```bash
   node scripts/create-coin.mjs pwe3d --cluster mainnet --mainnet-confirm PWE3D --keypair keys/deploy.json --uri https://…/pwe3d.json
   ```

7. From the pool wallet, create a Raydium CPMM pool (coin + SOL), then burn
   the LP tokens with Raydium's Burn & Earn so the liquidity can't be pulled.
8. From the team wallet, lock the team share in a public Streamflow vesting
   stream (for example a 90-day cliff, then 12 months).

The five coins without a supply in `coins.json` (PWEBFP, PWEFXAUTO, PWESNMR,
PWELOCK, PWEVVUE) need their details before they can be created.
