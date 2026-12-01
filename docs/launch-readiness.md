# Launch readiness — free beta, 2026-12-01

## Verified service plans

- Vercel team `b-97da`: Hobby, active, no payment method, AI auto-reload off.
- Supabase organization Bi Labs: Free. No paid backups or add-ons enabled.
- Gemini key in project `gen-lang-client-0940554431`: Free tier. Google Cloud's linked-account page confirms “This project has no billing account.” A bounded Gemini 3.6 Flash request returned HTTP 200. No billing account/card was added or changed.
- Firecrawl personal team owned by `4goelbhavya@gmail.com`: Free, 1,000 credits/month, no payment method, Smart Upgrade off. A basic-proxy Instagram page request returned HTTP 200.
- Production Vercel environment now uses these verified keys with both free-tier verification gates enabled. Keys are server-only. Application limits cannot protect an account someone later upgrades; do not enable billing, Smart Upgrade, auto-recharge or paid fallback.

## App and database controls

- Production migrations `20261202000000_launch_hardening` and `20261203000000_free_beta` applied and recorded.
- New accounts require Google at the database trigger. Existing password accounts remain usable. Google uses basic profile/email, the app origin and the exact Supabase callback. No Resend/SMTP/digest is required.
- Google OAuth client is published for external users. The provider is enabled in Supabase; nonce checks and email requirements remain enabled.
- The new auth screen uses PKCE and live provider configuration, handles cancellation, and offers existing password login. Password reset mail is clearly marked unavailable.
- Account deletion accepts a correct current password or a verified Google identity with OAuth authentication within five minutes. Refreshing a token does not satisfy the freshness check. Returning from Google never deletes automatically; the user must type DELETE.
- No Google Maps, Places, Geocoding, Routes or Apify request path remains. Map rendering uses MapLibre/OpenFreeMap. Bulk event ingestion is closed.
- Public venue search uses explicit submission, a seven-day cache, global 1.1-second spacing, 10/user/minute, 30/app/minute, 30/user/day and 300/app/day. No private-address or bulk queries. Attribution and provider policy are linked.
- New automatic reel attempts have durable caps of 3/user/day and 15/app/day, plus one workflow per 90-second window. At most 465 new workflows in 31 days; failures count, cached results do not. Other uses of the same provider accounts may exhaust their free allowances earlier.
- New uploads are denied by a restrictive storage policy and removed from the UI. Existing private uploads and home bases remain readable, exportable and removable.
- Existing owner isolation, private map sharing/revocation, narrow share fields, data export, retention and security headers remain in place.

## Release checks

Eleven local tests pass, including Google-only signup, blocked uploads, cross-account ownership, revoked shares, transactional saves, provider verification gates and OAuth freshness. TypeScript, production build and GitHub checks pass. Free-provider probes returned HTTP 200.

The public deployment completed Google login for the existing owner and PKCE re-verification back to Account settings. Public venue search returned the Ferry Building. A transaction rolled back after verifying that a synthetic Google user creates its private map and beta profile; the Auth role has execute permission on both signup functions. No synthetic account remains. This is not an end-to-end test with a new person's Google identity.

Registration is open with `beta_settings.seat_cap=75` and Supabase signup enabled. Email confirmation stays on; anonymous signup and manual identity linking stay off. The public link is https://tryunreel.vercel.app/. Older deployment URLs require Vercel authentication. Removed the Google Maps server/browser/tracking environment variables from production; historical credentials were not revoked because they may be shared with other projects, but current code has no Google Maps request path.

## Operator limits

Free allowances can stop requests or hosting. This beta does not promise continuous availability or a match for every reel. Nominatim has less venue coverage than Google; users must confirm the result. Arrange a free recoverable data backup and restore test before broad promotion; the existing private pre-migration application export is not a complete Auth/database/storage backup.

Before running the legacy `scripts/smoke-production.mjs` suite, update its email-only account creation and upload expectations for this migration; those historical assumptions no longer apply. Do not weaken the registration/storage guards to run it.
