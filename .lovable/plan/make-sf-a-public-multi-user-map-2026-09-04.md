# Make SF 📍 a public, multi-user map

Turn the current single-person map into an app anyone can sign up for, fill with their own addresses, ratings, photos and reels, and share read-only with friends.

## Sign in

- Google sign-in plus email/password.
- A public landing page explains the app and shows a sample of the SF suggestions; everything personal sits behind sign-in.
- First run after signing up: a choice screen - "Start empty" or "Start with the SF suggestion pack" (copies the curated places into their own map, fully editable).

## What each person can add

- **Places by address**: type an address, pick from Google address suggestions, and it drops a pin. Add name, emoji, category, notes.
- **Bulk add**: paste several addresses at once (one per line) and add them all in one go.
- **Home bases**: each person sets their own home bases (home, work, school). Drive times shown throughout are calculated from their own bases, not anyone else's.
- **Ratings and reviews**: personal star rating, a short review, and a verdict.
- **Photos and videos**: upload from phone or camera, stored privately to that account.
- **Reels**: paste an Instagram/TikTok/YouTube link on a place; it shows as a playable card with thumbnail. Places from the suggestion pack can come with pre-loaded reels.

## Sharing

- Every person gets a share link for their whole map, plus per-place links.
- The share link opens a clean read-only view - places, ratings, photos, reels - no sign-in needed, nothing editable.
- A "Share" button that opens the phone's native share sheet, so iMessage is one tap, with a nice preview card (title, place count, cover photo).
- Each person can toggle their map between private and shareable, and turn sharing off again at any time.

## Google Maps

Switch the map from the current open-source map to real Google Maps: Google base map, Google address autocomplete when adding places, real driving times and directions instead of the current straight-line estimates, and "Open in Google Maps" that hands off the whole day plan.

## Removing your personal data

Your current content is moved into your own signed-in account rather than deleted:

- USF room address and the Diamond St home base become your private home bases.
- Your notes, photos, visit checkmarks, day plans and event RSVPs move under your account.
- The curated SF places, day trips, markets, bars and the events calendar stay as the shared suggestion pack everyone can start from.
- Nothing personal of yours appears to a new visitor.

## Technical notes

- **Auth**: Lovable Cloud email + Google (managed social login). Protected app under an `_authenticated` route subtree; public landing, auth page, and `/m/$shareId` share view stay public and SSR-rendered for link previews.
- **Schema**: new `profiles`, `user_maps` (share_id, visibility), `user_places`, `user_home_bases`, `user_place_media`, `user_place_reels`, `user_place_reviews`. All owner-scoped RLS on `auth.uid()` plus a narrow anon SELECT path for maps whose visibility is `shared`, with explicit GRANTs. Existing curated tables stay public-read.
- **Migration of existing data**: one-time migration assigns current `place_visits`, `place_notes`, `place_media`, `itinerary_stops`, `event_rsvps` and the two anchors to your user id and removes the anonymous "anyone can manage" policies from those tables.
- **Starter pack**: a server function copies curated `places` rows into `user_places` for accounts that pick the SF pack.
- **Google Maps**: connect the Google Maps Platform connector. Browser key loads Maps JS + Places autocomplete; server functions call Geocoding and Routes through the connector gateway with per-request caching so drive times are computed once per pair. Note the managed key only works on lovable.app URLs - a custom domain later needs your own Google key.
- **Storage**: per-user folders in the media bucket, signed URLs; public share view serves signed URLs generated server-side.
- **Reels**: store URL + provider; render oEmbed/iframe embeds, no scraping.
