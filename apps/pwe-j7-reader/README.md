# PWE J7 reader

Lets the PWE Terminal use your J7 Tracker feed. J7's login can also launch, buy
and sell on J7, and J7 has no read-only version of it, so it can't sit in a web
page. This small server holds the login, listens to the post feed, and sends the
terminal counts only: no post texts and no account names.

It has no code that trades. It knows two J7 addresses, the login renewal and the
feed, and can send the feed three fixed messages. A test checks that.

**Use a J7 account with no money in its wallets.** The code can't trade, but the
login it stores could if it leaked.

## Set up

1. **J7 account.** Accounts come from J7's Discord server
   ([j7tracker.io/about](https://j7tracker.io/about)). Leave its wallets empty.
2. **Cloudflare.** Sign in at [dash.cloudflare.com](https://dash.cloudflare.com/),
   open **Workers & Pages**, create an application from this GitHub repository,
   and set:

   | Setting        | Value                                     |
   | -------------- | ----------------------------------------- |
   | Name           | `pwe-j7-reader` (must match exactly)      |
   | Branch         | the one that holds this folder            |
   | Root directory | `apps/pwe-j7-reader`                      |
   | Deploy command | `npx wrangler deploy` (already filled in) |

3. **Secrets.** In the new Worker: **Settings**, then **Variables and Secrets**.
   Add both with the type **Secret**. Never put them in a file, a chat or a
   commit.

   | Name          | Value                                                     |
   | ------------- | --------------------------------------------------------- |
   | `ACCESS_CODE` | a long password you make up; the terminal asks for it     |
   | `J7_LOGIN`    | the J7 login cookie `__Host-j7_rt`, copied as shown below |

4. **Terminal.** Open **📡 Signals**, enter the Worker's
   `https://….workers.dev` address and the access code, and press **Connect J7**.

### Copying the J7 login

Use a private (incognito) window, so no other tab shares this login. J7 swaps the
cookie on every renewal, and a shared one ends for both.

1. In the private window, sign in at `https://j7tracker.io`.
2. In the same tab, go to `https://core.j7tracker.io`. An error page is fine.
3. Press F12, open **Application**, then **Cookies**, then
   `https://core.j7tracker.io`.
4. Copy the value of `__Host-j7_rt` straight into the `J7_LOGIN` secret.
5. Close the private window without logging out. Logging out may end the login.

## What the terminal shows

| State                         | Meaning                                           |
| ----------------------------- | ------------------------------------------------- |
| active                        | a real J7 post came in on the open connection     |
| connected · no post yet       | signed in, nothing received so far                |
| login ended                   | copy a new login into `J7_LOGIN`                  |
| refused, too many connections | J7 turned the connection down; it retries slowly  |
| stopped                       | you pressed **Stop reader**; it stays off till on |

**Stop reader** closes the J7 connection on the server. To end the login itself,
log out on J7 or delete the Worker.

## Limits

- Cloudflare's free plan allows 13,000 GB-s of running time a day. One reader
  connected all day uses about 10,800 (128 MB × 24 h), so run only one.
- Posts are remembered for six hours, in memory. A restart starts from J7's
  backlog of up to 100 posts.
- J7 asks scripts to use their own login and allows a handful of connections per
  account.

## Tests

`npm test`. It was also run in Cloudflare's local runtime against a real
Socket.IO v4 server standing in for J7. It has not been run against J7 itself.
