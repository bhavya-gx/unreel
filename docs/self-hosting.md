# Run your own Unreel

## Prerequisites

Node 24 or later, npm, a separate Supabase project and a Google OAuth web client. Never point development fixtures at someone else's production project. AI matching is optional: the public preset map and manual place entry work without Gemini or Firecrawl keys.

## Database and authentication

1. Create your own Supabase Free project. Apply every file in `supabase/migrations/` in filename order with the Supabase CLI or SQL editor. The migration chain includes the 50 public presets; no production data export is required.
2. For CLI use, install the official Supabase CLI, sign in, set `supabase/config.toml`'s project ID to your own, then run `supabase link --project-ref YOUR_PROJECT_REF` and `supabase db push`. Check the target before applying. Local SQL/security tests use PGlite and need neither Docker nor a cloud project.
3. Configure Google OAuth in Supabase. Register the exact callback supplied by your own Supabase project in Google Cloud. Request only basic profile and email. Add your local app URL and production origin to Supabase's allowed redirect URLs, including their `/auth` routes. New registration is Google-only; SMTP is not needed.
4. Review `public.beta_settings` in your own database. The shipped beta defaults enforce 75 seats, three new reel attempts per user/day and fifteen globally/day. Keep registration closed while configuring your project; open it only after OAuth and the app work. Do not change the production project's settings to test your fork.

## Application

```sh
npm ci
cp .env.example .env
npm run dev
```

Set both browser `VITE_SUPABASE_*` and server `SUPABASE_*` values to your own project. The service-role key is server-only. Never give any secret a `VITE_` prefix. Set your own canonical URL in the landing page's metadata and replace the Unreel-specific support contact and branding before public deployment.

Leave optional provider keys empty for initial setup. Public venue search is an explicit opt-in subject to [Nominatim's policy](https://operations.osmfoundation.org/policies/nominatim/); private and bulk search are disabled. Only enable automatic reel matching after verifying the providers' free/unbilled account settings. Code quotas do not cancel a provider billing agreement.

```sh
npm test
npm run typecheck
npm run build
```

## Deploy

Import your GitHub fork into Vercel or a compatible TanStack Start host and set the environment variables from `.env.example`. Apply database migrations before deploying code that depends on them. Configure `CRON_SECRET` for the retention route; the supplied Vercel schedule runs daily. Validate Google sign-in, private map access, starter-pack import, source links and public metadata on your deployment.

Production smoke scripts under `scripts/` are historical operator tooling, not the supported onboarding path: the old email-account/upload fixtures predate the Google-only, no-new-upload beta. Use the isolated local tests and your own test account instead. Never weaken those protections to run an old fixture.
