# Contributing to Unreel

Bug reports, accessibility improvements, documentation and small focused pull requests are welcome. Describe the problem, expected behavior and reproduction steps. For a wrong venue, include its public source link and a reliable correction source. Never attach private map data or credentials.

Use Node 24+, fork the repository, run `npm ci`, and follow [self-hosting](docs/self-hosting.md) for an isolated Supabase project. Use a `codex/` or other descriptive feature branch. Run `npm test`, `npm run typecheck` and `npm run build` before submitting. Explain behavior and validation in the PR; include screenshots for visible changes.

Keep secrets on the server, preserve row-level security and durable provider budgets, and keep this project's free-only defaults. New provider integrations need an explicit cost model, fail-closed configuration and tests for cross-user isolation. Do not add background scraping, bulk public Nominatim use or paid fallback behavior.

Database changes go in new forward SQL migrations. Preset changes must retain provenance; see [data guidelines](data/README.md). By contributing code you agree to license it under the project's MIT license. Dataset contributions follow the data license described there.
