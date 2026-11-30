# Six upgrades: itinerary, discovery, routes, timeline, export, rotating pick

## 1. Build an itinerary
- A "Plan" tray at the bottom of the page: tap the + on any pin row, map popup or place sheet to add it to today's plan.
- The tray shows the chosen stops in order, with drag-to-reorder and remove, plus a start point selector (USF or home).
- "Optimize order" reorders the stops with a nearest-neighbour pass over the pin coordinates and shows estimated drive time between stops and a rough total for the day.
- The plan is saved to the shared journal store so it survives refresh and is visible to anyone with the link.

## 2. Smart discovery filters
Adds a filter row beside the existing category chips:
- Verdict (Worth it / Explore / Confirm first)
- Rating threshold (4.0+, 4.5+)
- Price band
- Drive time from the selected home base (under 10 / 20 / 30 min)
- Visited state (unvisited only / visited only)
- "Surprise me" button that picks one place matching current filters and opens it.
Filters compose with the existing sort and the count updates live.

## 3. Show routes on the map
- When a plan has two or more stops, draw a numbered route line across them on the map, coloured by leg.
- Selecting a single place draws a straight-line connector from the active home base with the drive time label.
- Toggle in the map controls to hide/show the route.
Note: this draws geodesic connector lines from the stored coordinates, not turn-by-turn road geometry (no routing provider is connected). Real road polylines would need a maps routing key.

## 4. Recent timeline
A "Recently" section under the lists: a reverse-chronological feed of journal activity - places marked visited, notes written, photos and videos added - each with its thumbnail, date and a tap-through to that place.

## 5. Export to Google Maps
- Per place: "Open in Google Maps" and "Directions from USF / from home".
- Per itinerary: "Open route in Google Maps" building a directions URL with origin, ordered waypoints and destination, so the whole day opens in the Google Maps app.
- Also a "Copy plan" button that copies a plain-text list of stops with addresses.

## 6. Rotating recommendation
A compact "Today's pick" card at the top: one place chosen daily by a date-seeded rotation so it is stable for the whole day and different tomorrow, biased toward unvisited places with a strong verdict. Shows emoji, name, one-line consensus and drive time, with buttons to open it or add it to the plan.

## Technical notes
- New table `itinerary_stops` (place id, position, plan day, timestamps) with the same anonymous shared access as the existing journal tables, plus grants and RLS.
- New `src/lib/itinerary.ts` for stop CRUD and ordering; extend `src/lib/journal.ts` with a combined recent-activity query for the timeline.
- New components: `ItineraryTray.tsx`, `DiscoveryFilters.tsx`, `RecentTimeline.tsx`, `TodaysPick.tsx`; route layer and toggle added inside `CaliMap.tsx`.
- Filter and pick logic lives in `src/lib/cali.sort.ts` alongside the existing `driveMinutes` parser; distances for optimisation reuse haversine from `verify.server.ts` logic.
- Google Maps export builds `https://www.google.com/maps/dir/?api=1` URLs from stored addresses/coordinates - no API key needed.
- Itinerary changes hook into the existing auto-backup so plans are snapshotted with notes and media.
