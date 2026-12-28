# PWE AI camera

Lets the PWE Terminal's **📷 AI camera** show Claude a picture of the chart and
get a practice call back: buy, wait or skip, with a reason. The Anthropic API
key costs money when used, so it can't sit in the web page. This small server
holds it.

It holds no wallet, places no trades and stores no pictures. Claude gets the
picture and the timeframe, never the coin's name.

## What you need

| Account                                        | Cost                                      | What to copy         |
| ---------------------------------------------- | ----------------------------------------- | -------------------- |
| [Claude Console](https://platform.claude.com/) | Pay per use, credits bought up front      | an API key           |
| [Cloudflare](https://dash.cloudflare.com/)     | Free plan should be enough for one person | nothing, you sign in |

Also set a monthly spending limit in the Claude Console. It is the hard stop;
the daily limit here is this server's own count.

Using Claude Opus 5.6 requires Anthropic to keep API data for 30 days.

## Set up

Type the keys yourself, in your own terminal. Never put them in a file, a chat
or a commit.

```sh
npm install
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 secret put ANTHROPIC_API_KEY
npx wrangler@4 secret put ACCESS_CODE
```

`ACCESS_CODE` is a long password you make up. Without it, anyone who finds the
server could spend your credits.

Then open `https://<your server>.workers.dev/health` (it should say
`"ready":true`), click **📷 AI camera** above the chart, and enter the server's
address and your access code.

## What a look costs

About $0.01 to $0.02 on Claude Opus 5.6 (an estimate, not yet measured). The
panel shows the real cost of each look. `DAILY_USD` in `wrangler.toml` is $2:
at the limit it stops until midnight UTC. `MODEL` picks the model.

## Tests

`npm test` runs the real Anthropic library against made-up answers. It has not
been run against the real API yet.
