# PWE-Lithium_vetterland (PWELI)

A fixed-supply ERC-20 meme token for **Base** (chain 8453), the companion to
`tokens/pweni43-101/`. Same toolchain, same contract shape.

> PWELI is a community meme token. It is **not** backed by, redeemable for, or
> a claim on any lithium resource, mineral property, company or other asset,
> and it pays nothing. See [docs/COMPLIANCE-BRIEF.md](docs/COMPLIANCE-BRIEF.md).

| Item         | Value                                                   |
| ------------ | ------------------------------------------------------- |
| Name         | `PWE-Lithium_vetterland`                                |
| Symbol       | `PWELI` (placeholder until confirmed)                   |
| Decimals     | 18                                                      |
| Total supply | 6,941,000,000 (a nod to lithium's atomic weight, 6.941) |
| Minting      | Once, in the constructor. No owner, no further minting. |
| Extras       | Burnable, EIP-2612 permit. No fees, pause or blacklist. |

## Setup

```bash
cd tokens/pwe-lithium-vetterland
npm install --legacy-peer-deps
npx hardhat test
```

The compiler is `solc@0.8.24` from npm (solc-js), so no native compiler download is needed.

## Deploy

1. `cp allocation.example.json allocation.json` and put in the real addresses. Amounts are whole tokens and must add up to 6,941,000,000.
2. Set `DEPLOYER_PRIVATE_KEY` (and `BASESCAN_API_KEY` for verification). Never commit them.
3. Test on Base Sepolia first: `npm run deploy:base-sepolia`, then `npx hardhat verify --network baseSepolia --constructor-args scripts/args.js <address>`.
4. Mainnet: `npm run deploy:base`, then verify the same way with `--network base`.

See [docs/TOKENOMICS.md](docs/TOKENOMICS.md) and [docs/LAUNCH-PLAN.md](docs/LAUNCH-PLAN.md).
