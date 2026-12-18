# PWE3D

PWE3D is two things that live side by side in this folder:

1. **The PWE3D 3D Studio** (`web/index.html`): Pakwone's no-install web app that turns any still
   picture or video into 3D in the browser. Motion 3D (parallax you see by dragging, moving the
   mouse or tilting the phone) needs no glasses on any screen. It also outputs side by side,
   top / bottom, red / cyan, interlaced (for lenticular or parallax-barrier screens and overlay
   films), immersive 160°, hologram and headset views, and can record the result.
2. **The PWE3D token** (`contracts/PWE3D.sol`): a fixed-supply ERC-20 meme token on **Base**
   (chain 8453), with the same contract shape as `tokens/pweni43-101/`.

There is also an optional **browser extension** (`extension/`) that adds "Open in PWE3D" to the
right-click menu of every picture and video on the web.

> PWE3D the token is a community meme token. It is **not** needed to use the 3D Studio (which is
> free), is not backed by or redeemable for any asset, and pays nothing.
> See [docs/COMPLIANCE-BRIEF.md](docs/COMPLIANCE-BRIEF.md).

## 3D Studio (web app)

`web/index.html` is a single self-contained page. Everything runs on the viewer's device: the
picture or video never leaves the browser.

- **Try it locally:** `cd web && python3 -m http.server 8080`, then open http://localhost:8080.
- **Host it:** put `web/index.html` on any static host (GitHub Pages, Netlify, Cloudflare Pages,
  your own server). It loads three.js r128 from cdnjs and fonts from Google Fonts.
- **Demo clips:** the demo videos and the Legend 5 poster point at files stored with the original
  hosted copy (`/_blob/...` paths). On a new host those buttons show a "couldn't load" message
  until the clip files are uploaded next to the page and the paths in `CLIP_BLOBS` are updated.
  Your own pictures and videos work everywhere.
- **Hand-off from the extension:** the page listens for a same-origin
  `postMessage({ type: "pwe3d:file", blob })` and opens that file exactly as if it were dropped.

## Browser extension

A Manifest V3 extension for Chrome, Edge, Brave and other Chromium browsers.

1. Host the studio (above) and note its address.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the
   `extension/` folder.
3. The options page opens: paste the studio address and click **Save**.
4. Right-click any picture or video on a web page and choose **Open in PWE3D (glasses-free 3D)**.

The extension fetches that file (which is why it asks to read all sites), opens the studio in a
new tab and hands the file over. Files over 40 MB, and streaming videos (`blob:` sources such as
YouTube), can't be fetched: save them and drop them into the studio instead. Clicking the
toolbar icon just opens the studio.

## Token

| Item         | Value                                                   |
| ------------ | ------------------------------------------------------- |
| Name         | `PWE3D`                                                 |
| Symbol       | `PWE3D` (placeholder until confirmed)                   |
| Decimals     | 18                                                      |
| Total supply | 3,000,000,000 (a nod to 3D)                             |
| Minting      | Once, in the constructor. No owner, no further minting. |
| Extras       | Burnable, EIP-2612 permit. No fees, pause or blacklist. |

### Setup

```bash
cd tokens/pwe3d
npm install --legacy-peer-deps
npx hardhat test
```

The compiler is `solc@0.8.24` from npm (solc-js), so no native compiler download is needed.

### Deploy

1. `cp allocation.example.json allocation.json` and put in the real addresses. Amounts are whole tokens and must add up to 3,000,000,000.
2. Set `DEPLOYER_PRIVATE_KEY` (and `BASESCAN_API_KEY` for verification). Never commit them.
3. Test on Base Sepolia first: `npm run deploy:base-sepolia`, then `npx hardhat verify --network baseSepolia --constructor-args scripts/args.js <address>`.
4. Mainnet: `npm run deploy:base`, then verify the same way with `--network base`.

See [docs/TOKENOMICS.md](docs/TOKENOMICS.md) and [docs/LAUNCH-PLAN.md](docs/LAUNCH-PLAN.md).

## Practice run (simulated wallets)

Rehearse the whole launch on a private, throwaway chain with simulated wallets
and fake ETH. Nothing touches Base:

```bash
npm install
npx hardhat run scripts/practice.js
```

It deploys the coin with the split in `allocation.example.json`, adds a pool
(5 ETH by default, change it with `PRACTICE_POOL_ETH`), burns the LP tokens and
checks the liquidity can't be pulled, puts the team tokens in a 90-day-cliff,
12-month vesting wallet, and makes a few practice trades. The simulated wallet
addresses are saved to `practice-wallets.json`. They are Hardhat's public test
accounts, so never send real funds to them. `contracts/practice/` is for this
rehearsal only and is never deployed.
