# PWEVetterland (PWEVETTERLAND)

A fixed-supply ERC-20 meme token for **Base** (chain 8453), the companion to
`tokens/pweni43-101/`. Same toolchain, same contract shape.

## Purpose

**Vetterland** is a project to raise funds for housing for military veterans.
The longer-term plan is to support it with a lithium property, once that
property's in-ground lithium is documented in an NI 43-101 technical report.
No such report has been supplied yet, so this token makes no lithium resource,
value or backing claim. How the token's sale proceeds would reach veterans'
housing is not yet decided; see the charitable fundraising section of the
compliance brief before launch.

> PWEVETTERLAND is a community meme token. It is **not** backed by, redeemable for, or
> a claim on any lithium resource, mineral property, company or other asset,
> and it pays nothing. See [docs/COMPLIANCE-BRIEF.md](docs/COMPLIANCE-BRIEF.md).

| Item         | Value                                                   |
| ------------ | ------------------------------------------------------- |
| Name         | `PWEVetterland`                                         |
| Symbol       | `PWEVETTERLAND` (placeholder until confirmed)           |
| Decimals     | 18                                                      |
| Total supply | 6,941,000,000 (a nod to lithium's atomic weight, 6.941) |
| Minting      | Once, in the constructor. No owner, no further minting. |
| Extras       | Burnable, EIP-2612 permit. No fees, pause or blacklist. |

## Setup

```bash
cd tokens/pwevetterland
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

## Practice run (simulated wallets)

Rehearse the whole launch on a private, throwaway chain with simulated wallets
and fake ETH. Nothing touches Base:

```bash
npm install
npx hardhat run scripts/practice.js
```

It deploys the coin with the split in `allocation.example.json`, adds a pool
(5 ETH by default, change it with `PRACTICE_POOL_ETH`), burns the LP tokens and
checks the liquidity can't be pulled, puts the team tokens in a 90-day-cliff,
12-month vesting wallet, and makes a few practice trades. The simulated wallet
addresses are saved to `practice-wallets.json`. They are Hardhat's public test
accounts, so never send real funds to them. `contracts/practice/` is for this
rehearsal only and is never deployed.
