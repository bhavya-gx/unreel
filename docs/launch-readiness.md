# Launch readiness — 2026-12-01

## Applied and verified

- Production migration `20261202000000_launch_hardening` applied and recorded in migration history. A private local application-data export was taken beforehand.
- Production server credential configured in Vercel. Anonymous table access, cross-account parent writes, shared-map private fields, cache poisoning and upload ownership were tested against the live database with disposable accounts.
- Eight database/security tests pass. Production build and TypeScript checks pass. Production dependency audit reports no vulnerabilities.
- Auth minimum password length set to 12, secure password change enabled, and sign-in/signup and token-verification limits set to 10 requests per five minutes per IP.
- Email confirmation enabled. Site URL and exact auth/reset redirects point to `https://tryunreel.vercel.app`.
- Manual venue search, confirmed pin/reel save, private map rendering and account JSON export verified in the deployed app.
- Automatic import tested with a public Instagram post: Q Specialty Coffee, 3490 California St, San Francisco. Provider response time exceeded the original short timeout; the bounded timeout and output budget were corrected, and a clear manual fallback remains available.
- Optional digest removed. The daily authenticated cron only prunes operational data; it sends no email or webhook.
- Published app API checks pass: anonymous export rejected, authenticated export complete, wrong-password deletion rejected, correct-password deletion removes the account and uploads, and the deleted session is immediately rejected.

## Current registration gate

New signup is paused in Supabase and `beta_settings.seat_cap` is temporarily `0`. Existing accounts can sign in. Do not restore the former cap of `75` or enable new signup until confirmation and password-reset delivery are tested.

Requested sender: `bhavya@bglsocials.com`. Custom SMTP is not configured. The available Resend login belongs to someone else's shared team; no domain or key was added there. Use an account controlled by the operator and a verified domain. A paid Resend upgrade is not required for the small beta; keep usage within the free allowance and do not enable paid overages.

## Before opening registration broadly

1. Configure a verified email sender in the operator's own account; test signup confirmation, resend and password reset end to end. Keep email verification enabled, then restore the seat cap and enable signups.
2. Confirm independent API restrictions and quotas in the Google, Gemini and Firecrawl accounts. Application caps are enforced, but they are not provider billing settings.
3. Configure a recoverable database and upload backup, and run a restore test. The local pre-migration application export is not a full auth/database backup; no paid backup plan was enabled.

## Release validation

Run `npm test`, `npm run build`, `npm run typecheck` and `npm audit --omit=dev --audit-level=high`. `scripts/smoke-production.mjs` provides `setup`, `verify`, `app <https-origin>` and `cleanup` modes. The app mode tests export, password reauthentication, deletion and rejection of a deleted session; it deletes only its own first disposable account. Always run cleanup afterwards.

The reel importer uses public page text and can fall back to manual venue selection when a platform or provider cannot supply a reliable match. It never promises to understand every video.
