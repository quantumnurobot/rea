# Compliance brief: PWEMemeAuto

_A plain-language overview to prepare for a conversation with a securities and
derivatives lawyer. It is not legal advice. Rules differ by country and change;
check current guidance before launch._

## The short version

1. **Keep the token and the trading apart.** PWEMEMEAUTO is a meme token. The bot is
   software each user runs on their **own** exchange or broker account with
   their **own** API keys. Nobody pools money, and the token pays nothing.
2. **A token tied to trading profits is very likely a security.** If PWEMEMEAUTO paid
   out bot profits, funded buybacks from them, or was sold as access to a
   managed trading strategy, buyers would be expecting profit from someone
   else's work. That meets the US _Howey_ test and the similar Canadian test.
3. **Trading forex or futures for other people needs registration.** In the
   US, operating a pool that trades futures, swaps or retail forex generally
   requires registering with the CFTC and joining the NFA as a **commodity pool
   operator (CPO)**; advising others or directing their accounts for pay
   generally requires registering as a **commodity trading advisor (CTA)**.
   Retail forex has its own rules. Other countries have equivalents (for
   example the FCA in the UK, CIRO and provincial regulators in Canada,
   ESMA/national regulators in the EU, ASIC in Australia).
4. **No performance claims.** Do not publish returns, win rates, "passive
   income" or screenshots of profits for the bot, including backtest or paper
   results.

## 1. Why the token cannot share in trading results

| If PWEMEMEAUTO...                                  | Likely treatment                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| is a meme token with no rights (this PR)     | Lowest risk. SEC staff said in Feb 2025 that typical meme coins are generally not securities.     |
| pays holders a share of bot profits          | Investment contract (security); if the profits come from futures or forex, also a commodity pool. |
| uses trading profits for buybacks or burns   | Same problem: value depends on the trading operation's efforts.                                   |
| is staked to receive "yield" from trading    | Same problem, and regulators have pursued staking-yield programmes.                               |
| is required to use a managed trading service | Can make the operator a CTA/CPO and the token part of a securities offering.                      |

## 2. The bot: lower-risk and higher-risk ways to offer it

**Lower risk: software the user runs themselves.** The user downloads or
self-hosts the bot, connects their own account with their own keys, chooses
the strategy and settings, and can turn it off. The project never holds user
money or keys. This is the model the code in `bot/` follows.

Even so, a lawyer should check two things before you distribute it widely:

- Whether supplying pre-set automated strategies counts as giving trading
  advice in the places you offer it. In the US, CFTC rules include exemptions
  for advice not directed to particular accounts, but an automated system that
  places trades in a user's account can fall outside them depending on the
  facts.
- Whether charging for it changes the answer (a free, open-source tool is the
  simplest position).

**Higher risk: anything where you trade for others.** A hosted service that
holds users' keys, a shared account, a "copy my trades" product, or a fund.
These generally need CTA/CPO registration (futures, swaps, forex), investment
adviser or dealer registration (securities, and many tokens), and money
transmitter or similar licences if you hold customer funds.

## 3. Rules on what you say

- **No performance claims.** In the US, CFTC Rule 4.41 restricts how CTAs and
  CPOs present hypothetical or simulated results and requires a prescribed
  warning, and the FTC and state regulators pursue "auto-trading bot" promotions
  that promise income. The simplest rule: publish none.
- **Every marketing page** should say the bot can lose money, may not work as
  expected, and that users trade at their own risk on their own accounts.
- **Never say** the token gives access to profits, that it "earns", or that it
  is backed by a trading fund.
- **Paid promoters** must disclose that they are paid.

## 4. Market conduct

- The bot must not be used for wash trading, spoofing, or coordinated pumps of
  meme coins (including PWEMEMEAUTO itself). These are illegal in many places and
  break exchange rules.
- The project should not run the bot to trade PWEMEMEAUTO. That would look like
  market manipulation of its own token.

## 5. Platform rules

- Each exchange and broker has API terms. Some regions cannot access some
  venues or products: for example US residents cannot trade CFDs, and many
  crypto exchanges restrict US or Canadian users.
- Users should create API keys with **trade** permission only, never
  **withdraw**, and restrict keys to their own IP address where the venue
  allows.

## 6. Before launch checklist

- [ ] Website, token page and social bios say PWEMEMEAUTO is a meme token with no
      rights, no profit share and no expected return.
- [ ] The bot is described as self-run software for the user's own account.
- [ ] No performance numbers, backtest charts or profit screenshots anywhere.
- [ ] Risk warning on the bot download page and in the README.
- [ ] A securities and derivatives lawyer has reviewed the website, the token
      launch plan and the bot's distribution model for each target country.
- [ ] Decide on geographic restrictions for the website, airdrops and bot.

## Sources to read

- SEC, "Framework for 'Investment Contract' Analysis of Digital Assets" (2019)
- SEC Division of Corporation Finance, Staff Statement on Meme Coins (February 2025)
- CFTC and NFA registration pages for commodity pool operators and commodity
  trading advisors; CFTC Part 4 regulations, including Rules 4.14 and 4.41
- CFTC customer advisories on automated trading systems and crypto trading bots
- CSA Staff Notices 46-307, 46-308 and 21-327 (Canada)
