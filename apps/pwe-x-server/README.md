# PWE X server

Lets the PWE Terminal check X (Twitter) for each new coin. X's API costs money,
needs a secret key and is meant for servers, so the key can't sit in the web
page. This small server holds the key, asks X, and sends the terminal counts
only: no post texts and no account names.

It holds no wallet and places no trades.

## What you need

| Account                                       | Cost                                                     | What to copy           |
| --------------------------------------------- | -------------------------------------------------------- | ---------------------- |
| [X developer console](https://console.x.com/) | Pay per use, credits bought up front, no monthly minimum | the app's Bearer Token |
| [Cloudflare](https://dash.cloudflare.com/)    | Free plan should be enough for one person                | nothing, you sign in   |

Also set a spending limit in X's console. It is the hard stop; the daily limit
here is this server's own count.

## Set up

Type the keys yourself, in your own terminal. Never put them in a file, a chat
or a commit.

```sh
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 secret put X_BEARER_TOKEN
npx wrangler@4 secret put ACCESS_CODE
```

`ACCESS_CODE` is a long password you make up. Without it, anyone who finds the
server could spend your X credits.

Then open `https://<your server>.workers.dev/health` (it should say
`"ready":true`), click **𝕏 Posts** above the terminal's coin list, and enter the
server's address and your access code.

## What a check costs

X's prices in December 2026: $0.005 per count, $0.005 per post, $0.010 per
account ([X pricing](https://docs.x.com/x-api/getting-started/pricing)).

| Coin                                | Cost               |
| ----------------------------------- | ------------------ |
| Fewer than 5 posts in the last hour | about $0.005       |
| 5 posts or more (10 posts read)     | up to about $0.155 |

`DAILY_USD` in `wrangler.toml` is $2: about 400 quiet coins, or 13 busy ones. The
server assumes every account is billed, so the real bill can be lower. At the
limit it stops until midnight UTC. `SAMPLE` sets how many posts are read.

## How it reads a coin

1. Counts posts of the last 6 hours, minute by minute, with the contract
   address, the `$TICKER`, or the name next to a crypto word. Reposts are left
   out.
2. With 5 or more posts in the last hour, reads the newest ones for: different
   accounts, near-identical texts, throwaway-looking accounts (under 30 days
   old, under 10 followers, or over 100 posts a day), and posts that name the
   contract address.

A reading is kept 10 minutes, in memory. The terminal decides the flag
(`apps/pwe-terminal/js/xpulse.js`).

## Tests

`npm test` (made-up X answers; it has not been run against the real X API yet).
