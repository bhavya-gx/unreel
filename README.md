# Unreel

Save places from reels to your own map.

Paste a public Instagram, TikTok or YouTube link. Unreel uses available page text to suggest a venue. Confirm or correct the place before saving it with the original reel. Maps start private; sharing exposes only place names, addresses, pins and reel links.

**Try it:** https://tryunreel.vercel.app (public beta, free, no card)

Open source under MIT. Started in Lovable, now a plain TanStack Start app you can run anywhere.

## Curated SF starter pack

50 places across seven balanced categories, with original Instagram links, creator credit, verified address sources and visit notes. Browsing and importing presets uses stored data and no AI or scraping credits. See [the dataset and provenance](data/README.md).

## Public beta

- Seats are capped at 75 once registration is opened. Database settings control daily reel allowances (currently 3 per user and 15 globally). The UI displays the actual configured allowance and reset time. Failed new attempts count; cache hits do not.
- Automatic lookups require a verified user and durable database quotas. Missing security configuration fails closed. Manual editing and saved places remain available.
- Private support is at `/support`; account export, deletion and contact preferences are at `/settings`. `/privacy` and `/terms` describe processing and limits.
- Error collection stores broad categories and scrubbed routes. Session replay and third-party analytics are disabled.
- Shared links are revocable and rotatable, unindexed, and served without referrers or public caching. They do not expose notes, reviews, visits, uploads or home bases.

## How it works

| Step | Service | Key needed |
|---|---|---|
| Read the reel page | Firecrawl (falls back to YouTube and TikTok oEmbed) | `FIRECRAWL_API_KEY` |
| Work out the venue | Gemini Flash | `GEMINI_API_KEY` |
| Resolve it to a pin | Public venue search through cached/throttled Nominatim | `ALLOW_PUBLIC_NOMINATIM=true` |
| Google sign-in | Supabase OAuth, basic profile/email only | Web OAuth client configured in Supabase |
| The map itself | MapLibre + OpenFreeMap | None |
| Auth, data, existing uploads | Supabase | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY` |

## Run it locally

```sh
git clone https://github.com/bhavya-gx/unreel
cd unreel
npm ci
cp .env.example .env   # fill in the keys
npm run dev
```

Node 24 or newer. Follow the complete [self-hosting guide](docs/self-hosting.md) to configure your own database and Google login. See [contributing](CONTRIBUTING.md), [security reporting](SECURITY.md) and [credits](NOTICE.md).

## Deployment

1. Apply all SQL migrations in filename order, including `20261203000000_free_beta.sql`. Test with `npm test` first. The new migration and `SUPABASE_SERVICE_ROLE_KEY` are required for server budgets, narrow sharing, deletion, support and retention.
2. Configure Google OAuth in Supabase with only basic profile/email access, the app origin, and the exact Supabase callback URL. Keep email confirmation enabled; existing password users can sign in but new registration is Google-only at the database. No SMTP service is needed. Site URL and allowed `/auth` return URL must match production.
3. Set server-side variables from `.env.example`. Keep Vercel Hobby, Supabase Free, an unbilled Gemini project and Firecrawl Free with Smart Upgrade off. Only set each `*_FREE_TIER_VERIFIED=true` after checking the corresponding key's account. Never add a card, enable billing, auto-recharge or paid fallback. Secrets never use a `VITE_` prefix.
4. Run `npm ci --ignore-scripts`, `npm test`, `npm run build`, `npm run typecheck`, and `npm audit --omit=dev --audit-level=high`. CI runs these checks.
5. Deploy to Vercel without promoting first (`vercel deploy --prod --skip-domain`), verify account flows and headers, then promote the verified deployment.

Public Nominatim is an explicit opt-in (`ALLOW_PUBLIC_NOMINATIM=true`) for user-submitted public venue names only. Follow its [usage policy](https://operations.osmfoundation.org/policies/nominatim/): maximum one request per second across the app, attribution, caching, no autocomplete or bulk geocoding, no confidential data. Unreel uses a durable seven-day cache and global spacing. `NOMINATIM_SEARCH_URL` can switch to another unbilled endpoint without a client update. Private address search, driving estimates, bulk import and new uploads are disabled. Existing home bases/uploads remain private and removable.

## Operations

- `DISABLE_PAID_FEATURES=true` pauses automatic lookups. Durable limits enforce 3 new attempts/user/day and 15/app/day (at most 465 in 31 days), plus 1 new workflow per 90-second window. Public venue search permits 30/user/day and 300/app/day, 10/user/minute and 30/app/minute. Provider free limits may stop requests earlier. Failures count, no paid fallback or automatic retry.
- Vercel runs `/api/public/hooks/data-retention` daily using `CRON_SECRET` to prune retained operational data. Check cron failures in Vercel. There is no digest or email/webhook delivery from this job; Google login needs no app confirmation or password-reset email.
- Feedback and private support requests are available to the operator in Supabase. Review `support_requests` regularly until notification delivery is configured.
- Arrange a free, recoverable backup and perform a restore test before broad promotion; do not enable paid backups. The repository schema and code are versioned; user data and uploads need separate backups. A local pre-migration application export is not a full database disaster-recovery backup.
- Roll forward with a corrective migration if a release fails. Do not restore the old permissive sharing/cache policies. A Vercel rollback to old code will not restore compatibility with the new sharing API.
- Run `npm test` for isolated database/security checks. Historical production smoke fixtures predate the Google-only/no-new-upload beta and are not supported setup instructions. Never commit environment secrets or backups.

See [launch readiness](docs/launch-readiness.md) for the current registration gate and the remaining operator configuration.

Free plans may stop service when limits are exhausted. Application caps alone cannot guarantee $0 on a paid account: keep all provider accounts unbilled/free and do not enable upgrades.

## Project layout

- `src/routes/` pages: landing, `/auth`, `/map` (yours), `/m/:shareId` (shared maps)
- `src/lib/reels.functions.ts` reel to place, with caps and cache
- `src/lib/geo.server.ts` public venue search via cached, globally throttled OpenStreetMap
- `src/lib/beta.functions.ts` seat status and client error reporting
- `src/components/BetaBar.tsx` the Beta pill, error listener, analytics hooks
- `supabase/migrations/` the whole schema

## License

Code: [MIT](LICENSE). Curated database: [ODbL with source attribution](data/README.md). Third-party fonts and media retain their own terms; see [NOTICE](NOTICE.md).
