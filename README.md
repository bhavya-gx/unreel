# Unreel

Save places from reels to your own map.

Paste a public Instagram, TikTok or YouTube link. Unreel uses available page text to suggest a venue. Confirm or correct the place before saving it with the original reel. Maps start private; sharing exposes only place names, addresses, pins and reel links.

**Try it:** https://tryunreel.vercel.app (public beta, free, no card)

Open source under MIT. Started in Lovable, now a plain TanStack Start app you can run anywhere.

## Public beta

- Seats are capped at 75. Database settings control daily reel allowances (currently 3 per user and 15 globally). The UI displays the actual configured allowance and reset time. Failed new attempts count; cache hits do not.
- Costly server functions require a verified user and durable database quotas. Missing security configuration fails closed. Manual editing and saved places remain available.
- Private support is at `/support`; account export, deletion and contact preferences are at `/settings`. `/privacy` and `/terms` describe processing and limits.
- Error collection stores broad categories and scrubbed routes. Session replay and third-party analytics are disabled.
- Shared links are revocable and rotatable, unindexed, and served without referrers or public caching. They do not expose notes, reviews, visits, uploads or home bases.

## How it works

| Step | Service | Key needed |
|---|---|---|
| Read the reel page | Firecrawl (falls back to YouTube and TikTok oEmbed) | `FIRECRAWL_API_KEY` |
| Work out the venue | Gemini Flash | `GEMINI_API_KEY` |
| Resolve it to a pin | Google Places, or OpenStreetMap Nominatim when no server key | `GOOGLE_MAPS_API_KEY` or explicit public fallback |
| Drive times from your address | Google Routes; public OSRM only with explicit opt-in | `GOOGLE_MAPS_API_KEY` or explicit public fallback |
| The map itself | MapLibre + OpenFreeMap (free, no key) or Google Maps JS | optional `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY`, `VITE_MAP_PROVIDER` |
| Auth, data, photos | Supabase | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY` |

## Run it locally

```sh
git clone https://github.com/bhavya-gx/unreel
cd unreel
npm install
cp .env.example .env   # fill in the keys
npm run dev
```

Node 24 or newer. `npm run typecheck` and `npm run build` before a PR.

## Deployment

1. Apply all SQL migrations in filename order, including `20261202000000_launch_hardening.sql`. Test with `npm test` first. The new migration and `SUPABASE_SERVICE_ROLE_KEY` are required for server budgets, narrow sharing, deletion, support and retention.
2. Configure verified custom SMTP and keep email confirmation enabled. Set Site URL to your production origin and allow exact `/auth` and `/reset-password` redirect URLs. Set the Supabase password minimum to 12 characters and review auth rate limits. Optional Turnstile requires both the frontend site key and Supabase CAPTCHA secret.
3. Set server-side Supabase and lookup-provider environment variables from `.env.example`. Never prefix secret keys with `VITE_`. Restrict Google browser keys to the intended APIs and domains. Set independent provider-side budgets/quotas.
4. Run `npm ci --ignore-scripts`, `npm test`, `npm run build`, `npm run typecheck`, and `npm audit --omit=dev --audit-level=high`. CI runs these checks.
5. Deploy to Vercel without promoting first (`vercel deploy --prod --skip-domain`), verify account flows and headers, then promote the verified deployment.

Public Nominatim is an explicit opt-in (`ALLOW_PUBLIC_NOMINATIM=true`) for public venue names only. It uses a durable seven-day cache and globally spaced requests. Private home-address search requires Google; bulk address lookup is disabled on the public fallback. The public OSRM demo is off by default. Configure an appropriate private routing service before enabling routes containing private coordinates.

## Operations

- `DISABLE_PAID_FEATURES=true` pauses lookups and routes. Database app limits cap search and route usage per minute and per day; these do not replace provider-side quotas.
- Vercel runs `/api/public/hooks/data-retention` daily using `CRON_SECRET` to prune retained operational data. Check cron failures in Vercel. There is no digest or email/webhook delivery from this job; auth emails are configured separately in Supabase.
- Feedback and private support requests are available to the operator in Supabase. Review `support_requests` regularly until notification delivery is configured.
- Enable provider database backups and perform a restore test before broad promotion. The repository schema and code are versioned; user data and uploads need separate backups. A local pre-migration application export is not a full database disaster-recovery backup.
- Roll forward with a corrective migration if a release fails. Do not restore the old permissive sharing/cache policies. A Vercel rollback to old code will not restore compatibility with the new sharing API.
- `scripts/smoke-production.mjs setup|verify|app|cleanup` performs an explicit integration check using two disposable accounts. The `app` mode also takes the HTTPS deployment origin and deletes its own first test account. Supply only the intended project's server credential. Always run cleanup. Never commit `.env*` files or backups.

See [launch readiness](docs/launch-readiness.md) for the current registration gate and the remaining operator configuration.

Provider plans and allowances can change. Verify current quotas and billing controls in each provider dashboard; do not assume a free tier prevents charges.

## Project layout

- `src/routes/` pages: landing, `/auth`, `/map` (yours), `/m/:shareId` (shared maps)
- `src/lib/reels.functions.ts` reel to place, with caps and cache
- `src/lib/geo.server.ts` search, geocoding and drive times, Google or OpenStreetMap
- `src/lib/beta.functions.ts` seat status and client error reporting
- `src/components/BetaBar.tsx` the Beta pill, error listener, analytics hooks
- `supabase/migrations/` the whole schema

## License

MIT. See `LICENSE`.
