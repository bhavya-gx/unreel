# Editable addresses + reel links that find the place for you

Two additions to the signed-in map.

## 1. Addresses you can change anytime

Today you can add an address or delete it, but not fix a typo or rename it.

- Each saved address gets an "Edit" action: change the name (Home, Work, School) and re-search the address with suggestions, then save.
- Renaming keeps it as your active address if it already was.
- Adding stays as it is today; deleting stays one tap.

## 2. Paste an Instagram reel, get the place

A "Add from a reel" box at the top of your map:

- Paste an Instagram (or TikTok/YouTube) link.
- The app reads the post's caption, tags and location, works out which venue it is, and looks the address up on Google Maps.
- You get a confirmation card: place name, address, a mini map preview, a category and emoji guess. You can correct the name or address before saving.
- Saving drops the pin on your map and attaches the reel to that place, so it plays inside the place's details.
- If no location can be worked out, the card says so and lets you type the venue name yourself; the reel still gets attached once you pick a place.
- Reels can still be pasted onto an existing place exactly as they are now.

## Technical notes

- `HomeBases` gains an edit mode: reuses `searchAddresses` for suggestions and a new `updateHomeBase` in `src/lib/user-map.ts` (owner-scoped update on `user_home_bases`, no schema change needed).
- New `src/lib/reels.functions.ts` server fn `resolveReelPlace` behind `requireSupabaseAuth`:
  1. Firecrawl scrape of the reel URL (existing `FIRECRAWL_API_KEY`) for caption/location text; falls back to oEmbed title when scraping is blocked.
  2. Lovable AI (`google/gemini-3-flash`) extracts `{ venue, city, hint }` as structured JSON.
  3. Google Places text search through the existing Maps connector (`searchAddresses`) resolves name, address, lat/lon.
  Returns a candidate, never writes; the client confirms.
- New `src/components/AddFromReel.tsx` renders the paste box and the confirm card; on confirm it calls existing `addPlace` then `addReel`, then `onAdded`.
- `user_place_reels` already stores url/provider/title, so no migration for reels. Optional: store the resolved caption in `title`.
- Failure modes surface as toasts; private accounts or removed posts return "could not read that link".
