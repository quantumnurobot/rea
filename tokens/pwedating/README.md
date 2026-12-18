# PWEDating (PWEDATING)

A fixed-supply ERC-20 community token for **Base** (chain 8453), the dating-app
sibling of `tokens/pweni43-101/` and `tokens/pwe-lithium-vetterland/`. Same
toolchain, same contract shape.

## Purpose

PWEDating is a dating app concept built around trust: verified profiles first,
and later an **optional, opt-in Brain Fingerprinting session** that two
matched people can choose to take together. The design is in
[docs/APP-CONCEPT.md](docs/APP-CONCEPT.md). The token is the app's community
token. It is not needed to use the app, unlocks no feature, and stores no
personal or brain data.

> PWEDating is a joint venture with Dr. Lawrence A. Farwell, the neuroscientist
> who invented Brain Fingerprinting, a P300-based EEG method. "Brain
> Fingerprinting" is Dr. Farwell's trademark, used under the joint venture. The
> token is not endorsed by any government agency. See
> [docs/COMPLIANCE-BRIEF.md](docs/COMPLIANCE-BRIEF.md).

| Item         | Value                                                   |
| ------------ | ------------------------------------------------------- |
| Name         | `PWEDating`                                             |
| Symbol       | `PWEDATING`                                             |
| Decimals     | 18                                                      |
| Total supply | 300,000,000 (a nod to the P300 brain wave)              |
| Minting      | Once, in the constructor. No owner, no further minting. |
| Extras       | Burnable, EIP-2612 permit. No fees, pause or blacklist. |

## Setup

```bash
cd tokens/pwedating
npm install --legacy-peer-deps
npx hardhat test
```

The compiler is `solc@0.8.24` from npm (solc-js), so no native compiler download is needed.

## Deploy

1. `cp allocation.example.json allocation.json` and put in the real addresses. Amounts are whole tokens and must add up to 300,000,000.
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
