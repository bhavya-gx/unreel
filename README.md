# Unreel

Save places from reels to your own map.

Paste an Instagram, TikTok or YouTube link. Unreel reads the caption, works out the venue, and pins it on your map with the reel attached. Rate it, add photos, keep your addresses, and share the whole map with a friend in one tap.

**Try it:** https://unreel-gamma.vercel.app (public beta, free, no card)

Open source under MIT. Started in Lovable, now a plain TanStack Start app you can run anywhere.

## Public beta

- Free to use. Seats are capped (75 by default) so the free tiers behind it hold. When it is full the sign-up page shows an "Ask for a seat" button.
- Each person gets 10 reel lookups a day, 30 across everyone. The same reel link is cached, so repeats cost nothing.
- Browser errors are logged to the project's Supabase and to Vercel logs. There is a Beta pill on every page that opens a prefilled bug report.
- Session replay (PostHog) is off unless the maintainer sets a key. If it is on, inputs are masked and the sign-in page says so.

Found a bug or a wrong place? [Open an issue](https://github.com/bhavya-gx/unreel/issues/new/choose).

## How it works

| Step | Service | Key needed |
|---|---|---|
| Read the reel page | Firecrawl (falls back to YouTube and TikTok oEmbed) | `FIRECRAWL_API_KEY` |
| Work out the venue | Gemini Flash | `GEMINI_API_KEY` |
| Resolve it to a pin | Google Places, or OpenStreetMap Nominatim when no server key | optional `GOOGLE_MAPS_API_KEY` |
| Drive times from your address | Google Routes, or OSRM when no server key | optional `GOOGLE_MAPS_API_KEY` |
| The map itself | MapLibre + OpenFreeMap (free, no key) or Google Maps JS | optional `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY`, `VITE_MAP_PROVIDER` |
| Auth, data, photos | Supabase | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` |

## Run it locally

```sh
git clone https://github.com/bhavya-gx/unreel
cd unreel
npm install
cp .env.example .env   # fill in the keys
npm run dev
```

Node 24 or newer. `npm run typecheck` and `npm run build` before a PR.

## Your own deployment

1. Create a Supabase project. Push the schema with `supabase db push --db-url <your session pooler URL>` (or run every file in `supabase/migrations/` in name order in the SQL editor). The last one (`20261130000000_public_beta.sql`) adds the seat cap, the daily caps, the reel cache and the error log, and grants the sign-up trigger to the auth role (without it sign-up fails with "Database error saving new user").
2. Supabase Authentication, Providers, Email: for a beta either turn off "Confirm email" or add your own SMTP. The built-in mailer sends about 2 emails an hour, which caps sign-ups at 2 an hour.
3. Optional: a Google Maps JavaScript API key (browser key) allowed for your domain, with `VITE_MAP_PROVIDER=google`. Leave it out and the map is OpenFreeMap, free.
4. Get a Firecrawl key and a Gemini key. Both have free tiers.
5. Deploy to Vercel: import the repo, framework "Other", add the env vars from `.env.example`. The build detects Vercel on its own.

Change the caps any time in the `beta_settings` table: `seat_cap`, `reel_daily_cap_user`, `reel_daily_cap_global`.

## What it costs to run

Nothing at beta size. Free allowances, per month: Supabase 50K monthly users, Vercel Hobby plenty, the OpenFreeMap map and OpenStreetMap geocoding are free, Firecrawl 1,000 scrapes (one per new reel), Gemini free tier. With 75 seats and the daily caps the binding limit is Firecrawl, and the cache makes repeats free. If you switch the map to Google, set a daily quota cap on the key in Cloud Console so a traffic spike cannot bill you.

## Project layout

- `src/routes/` pages: landing, `/auth`, `/map` (yours), `/m/:shareId` (shared maps)
- `src/lib/reels.functions.ts` reel to place, with caps and cache
- `src/lib/geo.server.ts` search, geocoding and drive times, Google or OpenStreetMap
- `src/lib/beta.functions.ts` seat status and client error reporting
- `src/components/BetaBar.tsx` the Beta pill, error listener, analytics hooks
- `supabase/migrations/` the whole schema

## License

MIT. See `LICENSE`.
