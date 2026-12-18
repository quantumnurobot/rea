# PWEDATING tokenomics (draft)

Total supply: **300,000,000 PWEDATING**, all minted at deployment. The split below is the example in `allocation.example.json`; change it before launch.

| Bucket                                | Share | Tokens      |
| ------------------------------------- | ----- | ----------- |
| Liquidity pool                        | 60%   | 180,000,000 |
| Community and airdrops                | 20%   | 60,000,000  |
| Team (lock with a third-party locker) | 10%   | 30,000,000  |
| Marketing and listings                | 10%   | 30,000,000  |

- No tax on transfers, no owner keys, no mint function: the contract cannot be changed after deployment.
- Lock or burn the liquidity-pool LP tokens and lock the team share, and publish the lock links, so buyers can check them.
- Any burn is permanent and reduces `totalSupply`.
