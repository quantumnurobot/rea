# PWENI43-101 launch plan (Base)

## Phase 0: before writing any marketing

- [ ] Read the [compliance brief](COMPLIANCE-BRIEF.md) and decide the structure
      (pure meme token, or a lawyer-led asset offering).
- [ ] Talk to a securities lawyer in each country where you will market the token
      (at least the US and Canada).
- [ ] Decide which countries you will exclude from the website and airdrops.

## Phase 1: wallets and test launch (week 1)

- [ ] Create a fresh deployer wallet and Safe multisigs (safe.global) for the
      community, marketing and reserve buckets.
- [ ] Deploy an OpenZeppelin `VestingWallet` for the team allocation.
- [ ] Fill in `allocation.json` with those addresses.
- [ ] Deploy to Base Sepolia, verify the source on BaseScan, test transfers,
      burns and a test liquidity pool.

## Phase 2: review (weeks 2 to 3)

- [ ] Get an independent smart-contract review. The contract is small and uses
      audited OpenZeppelin code, so a short review is enough.
- [ ] Prepare the website, token page and social accounts using the marketing
      rules below.

## Phase 3: mainnet launch (week 4)

- [ ] Deploy to Base mainnet and verify the source on BaseScan.
- [ ] Add liquidity on a Base DEX (for example Aerodrome or Uniswap) and lock the
      LP tokens with a public locker.
- [ ] Publish the contract address, the multisig and vesting addresses and the
      LP lock link in one place.
- [ ] Submit token info and logo to BaseScan, CoinGecko and CoinMarketCap.

## Phase 4: after launch

- [ ] Run community airdrops in announced rounds from the community multisig.
- [ ] Publish a monthly report of marketing and reserve spending.

## Marketing rules

Do:

- Call PWENI a community meme token with no intrinsic value.
- Say plainly that it is not backed by and does not represent any asset.
- Link the verified contract, the LP lock and the vesting contract.

Don't:

- Mention a dollar valuation of oil, gold, white hydrogen or any mineral
  property, or say the token is "backed by", "tied to" or "worth" such assets.
- Call it a bank instrument, a security, an investment, or say it will rise in price.
- Promise buybacks, staking yields, revenue sharing or redemption for assets.
- Pay influencers without requiring them to disclose that they are paid.
