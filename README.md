# Rug Check Blink

> Rug Check Blink helps anyone check a Solana token for rug risk and share the result as a Blink, using CoinGecko onchain data.

**CoinGecko API x Superteam Earn Long Tail hackathon** | Track: **Consumer Apps**  
**Built with:** CoinGecko API (onchain), Solana Actions and Blinks, Jupiter, MetaMask Connect Solana, Next.js

| | |
|---|---|
| Live app | [rug-check-blink.vercel.app](https://rug-check-blink.vercel.app) |
| Demo video (2 min) | [https://youtu.be/zQS8HKN9YCM](https://youtu.be/zQS8HKN9YCM) |
| Repo | [github.com/Prasannaverse13/rug-check-blink](https://github.com/Prasannaverse13/rug-check-blink) |

## Screenshots

![Sign in](docs/screens/signin.png)
![Scan result](docs/screens/scan-result.png)
![Danger verdict](docs/screens/danger-scene.png)
![Blinks](docs/screens/blinks.png)

## What it does

- **Scan**: paste a token mint and get a safety score from 0 to 100 and a verdict: ok, caution or danger. Every check shows its reason.
- **Share as a Blink**: each scan has a share page `/s/{mint}`, a social image `/api/og/{mint}` and a Solana Action at `/api/actions/check/{mint}`.
- **Buy from the Blink**: the Action offers Buy buttons for set SOL amounts and a custom amount. If the token fails the check the buy is turned off and the Action says Blocked.
- History of your scans and a Blinks page with ready to share links.

Sign in is MetaMask only (MetaMask Connect Solana). The wallet signs a Sign In With Solana message and the server checks it. Every dashboard has a **Disconnect wallet** button.

## How Coingecko API is used

All CoinGecko calls run on the server in `src/lib/cg.ts`. The key never reaches the browser. The client has an in memory cache and merges duplicate requests. Pro, demo and keyless public base URLs are chosen by `COINGECKO_API_PLAN`.

Scoring is in `src/lib/rug.ts`. It uses:

| Endpoint | Used for |
|---|---|
| `/onchain/networks/solana/tokens/{mint}/info` | mint authority, freeze authority, GT Score, honeypot flag, holders, dev holding |
| `/onchain/networks/solana/tokens/{mint}` (with top pools) | liquidity, pool age, buys and sells |
| `/onchain/networks/solana/tokens/{mint}/top_holders` | top 10 share and largest holder |
| `/onchain/search/pools` and `/onchain/networks/solana/tokens/multi/{mints}` | token search box |

Points come off a score of 100 for each red flag. Below 50 or a honeypot flag is danger. Below 75 is caution. The score is this app's own calculation. It is not a CoinGecko metric.

Scores and verdicts shown in the app are this app's own calculation. They are not CoinGecko fields. CoinGecko attribution shows next to the data.

## How Solana is used

- **Solana Actions and Blinks**: `/actions.json` maps routes. `GET /api/actions/check/{mint}` returns the Action. `POST` returns a Jupiter swap transaction for the user's wallet to sign, and only if the token passed the check.
- Sign in with Sign In With Solana, checked on the server.
- Safety checks read Solana token authorities and holder data.

## Architecture

```mermaid
flowchart LR
  U["User in browser"] -->|"Sign in with MetaMask"| W["MetaMask Solana wallet"]
  U --> API["Next.js server routes"]
  API --> R["rug.ts score"]
  R -->|"token info, pools, holders"| CG["CoinGecko API"]
  R --> API
  API --> SH["Share page and image card"]
  X["X or any Blink client"] -->|"GET Action"| ACT["/api/actions/check/mint"]
  ACT --> R
  X -->|"POST Buy"| ACT
  ACT -->|"if token passed"| J["Jupiter API"]
  J -->|"unsigned swap tx"| X
  X -->|"wallet signs"| S["Solana"]
```

## Integration details

| Integration | What it does here | Where in code |
|---|---|---|
| CoinGecko API | Token info, pools and holders for the score | `src/lib/cg.ts`, `src/lib/rug.ts` |
| Solana Actions and Blinks | Share a scan as an Action. Buttons for Buy | `src/lib/actions.ts`, `src/app/actions.json/route.ts`, `src/app/api/actions/check/[mint]/route.ts` |
| Jupiter API | One quote and the unsigned swap transaction for Buy. Blocked when the verdict is danger | `src/lib/jupiter.ts`, `src/app/api/actions/check/[mint]/route.ts` |
| MetaMask Connect Solana | Sign in on the web app | `src/components/WalletProvider.tsx` |
| Share page and image | Public result page and social card | `src/app/s/[mint]/page.tsx`, `src/app/api/og/[mint]/route.tsx` |

## Proof it works
- Live app, open it in any browser: https://rug-check-blink.vercel.app
- Demo video with the real product running on live CoinGecko data: https://youtu.be/zQS8HKN9YCM
- Screenshots above are taken from the running app. Data on screen comes from the CoinGecko API, with no mocked data in the main flow.
- No real signed transaction is shown yet. See Known limits.

## Judging criteria map

| Criterion | How this project meets it |
|---|---|
| Usefulness | Anyone can check a token in seconds and send the verdict to a friend before they buy. |
| Coingecko data at work | The score is built from CoinGecko token info, pools and holders. |
| Execution | The Action refuses to build a buy for a token that failed the check. |
| Solana integration | A real Solana Action and Blink with a Jupiter transaction the wallet signs. |
| Design and demo | A clear verdict screen and a share card. Demo video link above. |

## What we built during the hackathon

This project was started on 1 Dec 2026 inside the hackathon window. All code in this repo was written from that date.

## Run it

Needs Node 20 or newer and a CoinGecko API key.

```bash
git clone https://github.com/Prasannaverse13/rug-check-blink.git
cd rug-check-blink
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

Open the app and sign in with MetaMask (the Solana account). Check types with `npm run typecheck`. Production: `npm run build && npm start`. It deploys to Vercel as a normal Next.js app. Set the same variables in the host.

## Environment variables

Copy `.env.example` to `.env.local`. Never commit `.env.local`. The `.env.example` file has no real keys.

| Variable | Purpose |
|---|---|
| `COINGECKO_API_KEY` | CoinGecko API key (server only) |
| `COINGECKO_API_PLAN` | `pro` or `demo`. Empty means the public keyless API |
| `SESSION_SECRET` | Long random string that signs the session cookie. Make one with `openssl rand -hex 32` |
| `APP_URL` | Public URL of the app. Default `http://localhost:3000`. Set it to the live URL on deploy |
| `JUPITER_API_URL` | Default `https://lite-api.jup.ag` |
| `JUPITER_API_KEY` | Optional keyed Jupiter tier |


## Known limits

- Blinks only unfurl on X and other clients that support Actions for registered domains.
- The Buy transaction was not signed with a real wallet yet.
- A good score is not a promise. Some rugs pass every check CoinGecko can see.
- MetaMask sign in was not tested by hand on this app yet.

## Data and license

Data provided by [CoinGecko API](https://www.coingecko.com/en/api). MIT license, see `LICENSE`.
