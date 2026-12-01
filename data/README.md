# San Francisco starter pack

`presets.json` contains 50 editorial place records in seven categories: Food 8, Coffee & treats 8, Art & culture 8, Activities 7, Nature 7, Shops & markets 6, Nightlife 6.

Each record includes a named venue/branch, public address, map pin, original public Instagram source and creator, venue/authority information link, original summary, visit guidance, review date and coordinate provenance. Pins marked `venue area` identify a building or outdoor area, not a surveyed entrance. Hours, prices, availability and events can change. Historical offers are not current promises. Where a source names a multi-location business without specifying a branch, the selected branch is disclosed in the note.

Source captions were read and ambiguous identity/location details checked against the linked operator or public authority. Raw saved-folder exports, account details, downloaded social media and full captions are not included. Public post links do not grant permission to redistribute creators' videos or photos. Ratings and review counts are deliberately omitted rather than invented.

Coordinates are sourced from © OpenStreetMap contributors and the City and County of San Francisco's [Enterprise Addressing System](https://data.sfgov.org/d/ramy-di5m). See each `coordinate_source_url`. This is a stored starter pack; browsing and importing it makes no AI, scraping or geocoding request.

## Updating the pack

1. Verify the source post and venue/authority details; avoid private addresses and expired attractions.
2. Update `presets.json`, preserving IDs for the same places. Do not repurpose an ID for a new venue.
3. For the initial unreleased migration, run `node scripts/render-preset-migration.mjs`. After release, make a new forward migration instead of changing applied migrations.
4. Run `npm test`, `npm run typecheck` and `npm run build`.

The migration retires legacy places from the public landing selection without removing existing personal copies. Importing the pack twice does not duplicate its places or original source links and does not replace a user's personal notes.

## Data license

The curated database is made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) to preserve the share-alike terms of its OpenStreetMap-derived coordinates. Attribute **Unreel; © OpenStreetMap contributors; City and County of San Francisco**. See [OpenStreetMap attribution requirements](https://www.openstreetmap.org/copyright). The application's source code remains MIT-licensed. Linked third-party content, names and trademarks retain their respective rights.
