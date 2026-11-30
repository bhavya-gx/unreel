# Notes for coding agents

- TanStack Start (React 19, Vite) with Supabase for auth and data. Server functions live in `src/lib/*.functions.ts` and only run on the server; keep secrets out of anything without `.server` or `.functions` in the name.
- The build config comes from `@lovable.dev/vite-tanstack-config` (the project started in Lovable). Do not add Vite plugins it already provides, see `vite.config.ts`.
- Geocoding, search and drive times go through `src/lib/geo.server.ts`. Google when `GOOGLE_MAPS_API_KEY` is set, OpenStreetMap otherwise. Keep both paths working.
- Reel lookups are capped and cached in Postgres (`supabase/migrations/20261130000000_public_beta.sql`). The code must keep working when that SQL has not been applied.
- `npm run typecheck` and `npm run build` must pass before a PR. Node 24 or newer.
