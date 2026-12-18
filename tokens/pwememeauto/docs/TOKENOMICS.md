# PWEMemeAuto tokenomics

## Supply

- **Total supply:** 1,000,000,000 PWEMEMEAUTO. This is a placeholder; change
  `TOTAL_SUPPLY` in the contract, the tests and `allocation.example.json`
  together if you want a different number.
- **Minted once** in the constructor. There is no mint function, so supply can
  only go down, through holders burning their own tokens.
- **No taxes or fees** on transfers.

## Allocation (proposed)

| Bucket                 | Share |      Tokens | Wallet and lock-up                                                     |
| ---------------------- | ----: | ----------: | ---------------------------------------------------------------------- |
| Liquidity pool         |   50% | 500,000,000 | Paired with ETH on a Base DEX; LP tokens locked for at least 12 months |
| Community and airdrops |   20% | 200,000,000 | Safe multisig; released in announced rounds                            |
| Team                   |   10% | 100,000,000 | OpenZeppelin `VestingWallet`: 6-month cliff, then 18 months linear     |
| Marketing and listings |   10% | 100,000,000 | Safe multisig; spend published monthly                                 |
| Reserve                |   10% | 100,000,000 | Safe multisig (e.g. 3-of-5); time-locked                               |

The split lives in `allocation.json` at deploy time, so it can change before
launch without touching the contract.

## What the token does not do

PWEMEMEAUTO is not connected to the bot's trading. It does not:

- pay dividends, interest, revenue share or any part of trading profits;
- buy back or burn tokens using trading profits;
- give a claim on any fund, pooled account, company or asset;
- unlock a managed trading service run by someone else.

Each of those would tie the token's value to the efforts of a trading operation,
which is the classic sign of a security, and pooled trading of forex or futures
needs commodity-pool registration. See the compliance brief before adding any
of them.
