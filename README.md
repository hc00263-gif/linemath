# LineMath

LineMath is a web app with free sports betting math calculators and sports and odds tools, built with Next.js (App Router), React, TypeScript and Tailwind CSS. It is for information and education only. No betting outcome is guaranteed.

## Main sections

- **Calculators:** 20 tools, including odds conversion, payouts, parlays, round robins, teasers, implied probability, break-even, spread to moneyline, no-vig, vig, expected value, Kelly criterion, closing line value, arbitrage, hedging, bonus bets, profit boosts, fantasy points, snake draft picks and a bet tracker stored in the browser. Six can be embedded on other sites from `/embed/<tool>`.
- **Odds, props and news:** odds comparison across sportsbooks (`/best-odds`), championship futures (`/futures`), a player prop checker (`/prop-checker`), prop cheat sheets and records (`/props/...`) and a sports news feed (`/news`) with optional push alerts.
- **Guides and games:** betting math guides (`/guides`), odds explainers (`/odds`), a daily math puzzle (`/daily`), a quiz (`/quiz`) and a free weekly pick'em with private leagues (`/pickem`).
- **Lookups:** calendar (`/calendar`), matches (`/matches`) and players (`/players`).
- **Information pages:** about, responsible gambling, advertising disclosure, terms and privacy.

### Demo data

- The games on the calendar and match pages are demo data, not real schedules or scores (see `usingMockGames` in `src/lib/sports/index.ts`).
- Player search and player pages use API-Sports data for NFL and NBA when `API_SPORTS_KEY` is set. Otherwise, and for NHL and MLB, they use demo data.

## Run it locally

You need Node.js 22 and pnpm (CI uses these).

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

| Command | What it does |
| --- | --- |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm test` | Run the tests once |
| `pnpm test:watch` | Run the tests in watch mode |
| `pnpm build` | Create a production build |
| `pnpm start` | Serve the production build |
| `pnpm stats` | Print usage counts from the live site (needs `STATS_KEY` in `.env.local`) |

## Main folders

| Folder | Contents |
| --- | --- |
| `src/app/` | Pages (`(site)/`), embeddable widgets (`embed/`), API routes (`api/`), share images (`og/`), sitemap and robots |
| `src/components/` | React components |
| `src/lib/` | Calculator math, data loading and storage, and tests |
| `src/content/` | JSON content files |
| `src/hooks/` | React hooks |
| `public/` | Static files, including the service worker (`sw.js`) |
| `scripts/` | The usage stats script |
| `.github/workflows/` | CI and the backup scheduled ingest |

## Environment variables

Keep values out of the repository. For local use, put them in `.env.local`.

| Name | Used for |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Address of the Upstash Redis database that holds odds, news, prop, pick'em, alert and usage data, and rate limits |
| `UPSTASH_REDIS_REST_TOKEN` | Access token for that database |
| `VAPID_PUBLIC_KEY` | Server-side public key for Web Push notifications |
| `VAPID_PRIVATE_KEY` | Server-side private key for Web Push notifications |
| `VAPID_SUBJECT` | Contact subject sent with Web Push notifications |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public key the browser uses to sign up for notifications |
| `OPENROUTER_API_KEY` | Sorting news headlines and writing short summaries through OpenRouter |
| `NEWS_INGEST_SECRET` | Authorizing the scheduled ingest and prop build endpoints, and pick'em admin actions |
| `QSTASH_CURRENT_SIGNING_KEY` | Verifying signed scheduled requests from Upstash QStash |
| `QSTASH_NEXT_SIGNING_KEY` | The next QStash signing key, used when keys are rotated |
| `API_SPORTS_KEY` | NFL and NBA player data from API-Sports |
| `STATS_KEY` | Authorizing `GET /api/usage`, used by `pnpm stats` |

## Deploying

**Pushing or merging to `main` runs CI and can update the live site.** Work on a branch.
