# PWENI43-101 tokenomics

## Supply

- **Total supply:** 43,101,000,000 PWENI (a nod to the "43-101" in the name).
- **Minted once** in the constructor. There is no mint function, so supply can
  only go down, through holders burning their own tokens.
- **No taxes or fees** on transfers. Exchanges and wallets handle plain ERC-20s
  best, and fee-on-transfer tokens are often flagged as risky.

## Allocation (proposed)

| Bucket                 | Share |         Tokens | Wallet and lock-up                                                     |
| ---------------------- | ----: | -------------: | ---------------------------------------------------------------------- |
| Liquidity pool         |   50% | 21,550,500,000 | Paired with ETH on a Base DEX; LP tokens locked for at least 12 months |
| Community and airdrops |   20% |  8,620,200,000 | Safe multisig; released in announced rounds                            |
| Team                   |   10% |  4,310,100,000 | OpenZeppelin `VestingWallet`: 6-month cliff, then 18 months linear     |
| Marketing and listings |   10% |  4,310,100,000 | Safe multisig; spend published monthly                                 |
| Reserve                |   10% |  4,310,100,000 | Safe multisig (e.g. 3-of-5); time-locked                               |

The split lives in `allocation.json` at deploy time, so it can change before
launch without touching the contract. `allocation.example.json` has these numbers.

## Why these choices

- **Big liquidity share, locked:** thin or unlocked liquidity is the most common
  sign of a rug pull, and buyers check for it.
- **Team tokens vesting on-chain:** anyone can verify the team cannot sell early.
- **Multisigs, not a single wallet:** one lost or leaked key cannot drain a bucket.
- **No admin keys:** buyers can confirm in the verified source that nobody can
  mint, freeze or tax their tokens.

## What the token does not do

PWENI pays no dividends, interest or revenue share, and it is not redeemable for
any asset. Keep it that way unless a lawyer has structured a compliant offering
(see the compliance brief): adding those features is what turns a meme token
into a security.
