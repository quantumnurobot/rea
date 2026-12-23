# PWE list server

Collects PWE's live pump.fun wallet list day and night, and opens it to people
with a "Powered by PWE" license. Wallets are ranked by the terminal's own rules
(`apps/pwe-terminal/js/wallets.js`). It only reads public trades: it holds no
wallet, places no trades and sees no wallet keys.

## What you need

| Account                                                   | Plan                              | What to copy                                                         |
| --------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------- |
| [CoinGecko API](https://www.coingecko.com/en/api/pricing) | Basic, $35 a month                | API key                                                              |
| [Cloudflare](https://dash.cloudflare.com/)                | Workers Paid, $5 a month          | nothing, you sign in                                                 |
| [Whop](https://whop.com/)                                 | product with the **Software** app | product ID (`prod_...`) and an API key with only `member:basic:read` |

Before selling, ask Whop to confirm it accepts a wallet list as a product, and
have a lawyer check your terms.

## Set up

Type the keys yourself, in your own terminal. Never put them in a file, a chat
or a commit.

1. In `wrangler.toml`, fill in `WHOP_PRODUCT`, and put your own wallets in
   `EXCLUDE_WALLETS` and the PWE coins in `EXCLUDE_TOKENS`.
2. In this folder:

   ```sh
   npx wrangler@4 login
   npx wrangler@4 deploy
   npx wrangler@4 secret put COINGECKO_KEY
   npx wrangler@4 secret put WHOP_API_KEY
   ```

3. Open `https://<your server>/health`. After about 10 minutes `coins` and
   `wallets` should be going up and `problem` should be empty.
4. In `apps/pwe-terminal`, set `PWE_LIST` in `js/config.js` to the server's
   address and add that address to `connect-src` in `index.html`. The license
   box appears on the 🏅 Wallets tab after the next deploy.
5. Try it with one key of your own before anyone pays.

## How it behaves

- Reads one coin every 35 seconds and renews the coin list every 10 minutes:
  about 85,000 calls in a 31-day month. It stops at 98,000.
- Asks Whop about a key at most every 10 minutes, so a cancelled license closes
  within 10 minutes. If Whop is down, a key that worked in the last 24 hours
  keeps working.
- A key works on 2 devices (`DEVICES`). A device unused for 7 days frees its
  place. Keys are stored only as a hash.
- 20 wrong keys in a minute from one address are answered with "slow down".

A subscriber can still copy the list and share it. No server can prevent that.

## Tests

`npm test`
