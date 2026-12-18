# PWE3D tokenomics (draft)

Total supply: **3,000,000,000 PWE3D**, all minted at deployment. The split below is the example in `allocation.example.json`; change it before launch.

| Bucket                                | Share | Tokens        |
| ------------------------------------- | ----- | ------------- |
| Liquidity pool                        | 60%   | 1,800,000,000 |
| Community and airdrops                | 20%   | 600,000,000   |
| Team (lock with a third-party locker) | 10%   | 300,000,000   |
| Marketing and listings                | 10%   | 300,000,000   |

- No tax on transfers, no owner keys, no mint function: the contract cannot be changed after deployment.
- Lock or burn the liquidity-pool LP tokens and lock the team share, and publish the lock links, so buyers can check them.
- Any burn is permanent and reduces `totalSupply`.
- The 3D Studio stays free and works without the token. Holding PWE3D unlocks nothing in the app.
