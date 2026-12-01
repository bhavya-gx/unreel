# Notes for coding agents

- TanStack Start (React 19, Vite) with Supabase for auth and data. Server functions live in `src/lib/*.functions.ts` and only run on the server; keep secrets out of anything without `.server` or `.functions` in the name.
- The build config comes from `@lovable.dev/vite-tanstack-config` (the project started in Lovable). Do not add Vite plugins it already provides, see `vite.config.ts`.
- Geocoding, search and drive times go through `src/lib/geo.server.ts`. The user explicitly selected free-only operation: public venue search uses cached/rate-limited OpenStreetMap; never restore billable Google APIs, private/bulk search or route matrices.
- Reel lookups are capped and cached in Postgres. Apply the beta and launch-hardening migrations before deployment. Paid lookups and private-data operations must fail closed if security configuration is missing; never replace durable caps with process-local counters.
- `npm run typecheck` and `npm run build` must pass before a PR. Node 24 or newer.
