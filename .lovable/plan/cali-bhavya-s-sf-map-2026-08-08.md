# Cali 🌴 — Bhavya's SF Map

A single-page, density-first exploration map for San Francisco, built from the fact-checked dataset you provided. White background, near-black ink, four candy-bright category colors, Poppins.

## Backend

Enable Lovable Cloud and store the researched data in the database so places can be edited later without a code change.

Tables (all public read-only, no login required):
- `places` — the 20 SF pins: category, emoji, name, lat/lon, address, rating, reviews, consensus, when, verdict, note, price, drive_usf, drive_dia
- `categories` — 4 keys with label + hex color
- `anchors` — USF and Diamond St with lat/lon
- `day_trips`, `vintage_markets`, `hidden_bars` — the Beyond SF card lists
- `exclusions` — the "cut from the map" strings, ordered

All rows seeded verbatim from the JSON in the same migration. Nothing invented, no ratings altered.

## Page layout (top to bottom)

1. **Compact header** — "Cali 🌴", one line of subtext with the sourcing date and the two anchor addresses. No hero.
2. **Category filter chips** — Food & Drink, Activities & Wellness, Bars & Nightlife, Bookstore/Browse, plus "All". Filters pins and list together.
3. **Map** — MapLibre GL with a free navigation-style raster/vector basemap (cream land, blue water, green parks, street grid, real SF street labels). Auto-fits to the bounds of the visible pins, not the whole city.
   - Destination pins: teardrop shape (round head + point), filled with the category color, emoji inside.
   - Anchor pins: USF 🎓 and Brother's place 🏠 — dark charcoal, slightly larger, distinct outline so they never read as destinations.
   - Map renders client-side only (loaded after hydration) so server rendering stays clean.
4. **Detail card** — clicking a pin or a list row slides it in: bottom sheet on mobile, right side panel on desktop. Snappy transform-based animation.
   Contents: emoji + name, rating + review count, full address, consensus line, two drive-time chips (From USF / From Diamond St), "When to go", the note, and a verdict badge — Worth it (green), Explore (blue), Confirm first (amber).
5. **Compact place list** — scrollable rows (emoji, name, rating), filtered by the active chips, tap to open the same detail card.
6. **Beyond SF** — three card-grid sections, not on the map:
   - Day Trips (Under 4 Hours) — 3 cards with drive-time range
   - Top 8 Vintage Markets — 8 cards, schedule shown prominently since most are monthly
   - Top 4 Hidden Bars — 4 cards with location city
   Each card carries the same verdict badge and note treatment.
7. **Cut from the map** — a plain, readable list of all 9 exclusion reasons. Visible section, collapsed by default only if it gets too long; not hidden away.

## Design specifics

- Poppins via a font link in the root; geometric-sans fallback.
- Tokens in `src/styles.css`: near-black ink, white surface, four category colors (#FF2D78, #FFB300, #8A4FE0, #FF7A29), three verdict colors.
- Tight vertical rhythm — map visible within the first screen on mobile.

## Technical notes

- MapLibre GL JS loaded lazily inside a client-only boundary, with the map component in its own module so nothing browser-only enters the server graph.
- Data read through a public server function using the publishable key with narrow anon SELECT policies; loaded via the route loader + TanStack Query.
- Route: `/` (replaces the placeholder index), with its own title/description/OG metadata.
- No AI-added places. If anything ever gets added outside the dataset it will carry an explicit "unverified" flag.
