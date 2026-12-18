# PWEMemeAuto (PWEMEMEAUTO)

Two separate things live in this folder:

1. **The PWEMEMEAUTO token**: a fixed-supply ERC-20 meme token for Base, built the
   same way as `tokens/pweni43-101/`.
2. **The PWEMemeAuto bot** (`bot/`): a starter framework for automated trading
   of crypto, meme coins, forex, futures and indices **on your own account**,
   with backtesting and paper trading by default.

> The token and the bot are deliberately kept apart. Holding PWEMEMEAUTO gives no
> share of anyone's trading profits, no access to a managed account or fund,
> and no promised return. The bot does not need the token and never touches it.
> Read [docs/COMPLIANCE-BRIEF.md](docs/COMPLIANCE-BRIEF.md) before writing any
> marketing, and never publish performance claims for the bot.

## Token

| Item         | Value                                                                                |
| ------------ | ------------------------------------------------------------------------------------ |
| Name         | PWEMemeAuto                                                                          |
| Symbol       | PWEMEMEAUTO (placeholder; change it in `contracts/PWEMEMEAUTO.sol` before deploying) |
| Decimals     | 18                                                                                   |
| Total supply | 1,000,000,000, minted once at deployment (placeholder)                               |
| Chain        | Base (chain id 8453); Base Sepolia (84532) for testing                               |
| Admin keys   | None: no owner, no minting, no fees, no blacklist, no pause                          |
| Extras       | Holders can burn their own tokens; EIP-2612 `permit` for gasless approvals           |
| Not included | No staking, rewards, dividends, profit share or claim functions (a test checks this) |

See [docs/TOKENOMICS.md](docs/TOKENOMICS.md) for the proposed allocation.

### Build and test the token

Requires Node.js 22 or later.

```sh
cd tokens/pwememeauto
npm install --legacy-peer-deps
npm test
```

The compiler is the pinned `solc` 0.8.24 package from npm, so no compiler
download is needed.

### Deploy the token

1. Copy `allocation.example.json` to `allocation.json` and put in the real wallet
   addresses. Amounts are whole tokens and must add up to 1,000,000,000, or the
   deployment reverts.
2. Set environment variables (never commit them): `DEPLOYER_PRIVATE_KEY` (a
   fresh deployer wallet holding a little ETH on Base), `BASESCAN_API_KEY`, and
   optionally `BASE_RPC_URL` / `BASE_SEPOLIA_RPC_URL`.
3. Deploy to the testnet first, then verify:
   ```sh
   npm run deploy:base-sepolia
   npx hardhat verify --network baseSepolia --constructor-args scripts/args.js <address>
   ```
4. When the testnet run checks out, repeat with `npm run deploy:base`.

The contract has no owner, so once deployed nothing about it can be changed.

## Bot

See [bot/README.md](bot/README.md). Quick start (Python 3.10+, no packages
needed for backtesting and paper trading):

```sh
cd tokens/pwememeauto/bot
python -m pweautotrade synth --out sample.csv          # random-walk test data
python -m pweautotrade backtest --csv sample.csv --strategy sma_cross
python -m unittest discover -s tests -t .
```

## Documents

- [Bot guide](bot/README.md)
- [Tokenomics](docs/TOKENOMICS.md)
- [Compliance brief: trading bots, tokens and securities rules](docs/COMPLIANCE-BRIEF.md)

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
