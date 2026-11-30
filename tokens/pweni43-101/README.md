# PWENI43-101 (PWENI)

A fixed-supply ERC-20 meme token for the Base network.

|              |                                                                            |
| ------------ | -------------------------------------------------------------------------- |
| Name         | PWENI43-101                                                                |
| Symbol       | PWENI                                                                      |
| Decimals     | 18                                                                         |
| Total supply | 43,101,000,000, minted once at deployment                                  |
| Chain        | Base (chain id 8453); Base Sepolia (84532) for testing                     |
| Admin keys   | None: no owner, no minting, no fees, no blacklist, no pause                |
| Extras       | Holders can burn their own tokens; EIP-2612 `permit` for gasless approvals |

PWENI is a community meme token. It is not backed by, and gives no claim on, any
mineral, oil, gas, hydrogen or other asset. Read
[docs/COMPLIANCE-BRIEF.md](docs/COMPLIANCE-BRIEF.md) before writing any marketing.

## Documents

- [Tokenomics](docs/TOKENOMICS.md)
- [Launch plan](docs/LAUNCH-PLAN.md)
- [Compliance brief: NI 43-101 and securities rules](docs/COMPLIANCE-BRIEF.md)

## Build and test

Requires Node.js 22 or later.

```sh
cd tokens/pweni43-101
npm install --legacy-peer-deps
npm test
```

The compiler is the pinned `solc` 0.8.24 package from npm, so no compiler download is needed.

## Deploy

1. Copy `allocation.example.json` to `allocation.json` and put in the real wallet
   addresses. Amounts are whole tokens and must add up to 43,101,000,000, or the
   deployment reverts.
2. Set environment variables (never commit them):
   - `DEPLOYER_PRIVATE_KEY`: a fresh deployer wallet holding a little ETH on Base
   - `BASESCAN_API_KEY`: for source verification
   - optional `BASE_RPC_URL` / `BASE_SEPOLIA_RPC_URL`
3. Deploy to the testnet first:
   ```sh
   npm run deploy:base-sepolia
   npx hardhat verify --network baseSepolia --constructor-args scripts/args.js <address>
   ```
4. When the testnet run checks out, repeat with `npm run deploy:base`.

The contract has no owner, so once deployed nothing about it can be changed.
