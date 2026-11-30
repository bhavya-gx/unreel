# Auto-updating events feed: Luma + Eventbrite + Instagram

Goal: the Events section refreshes itself every morning instead of being a snapshot you paste in.

## Reality check on the sources

- **Instagram has no public search API.** Meta only lets an app read its own business account. To read other accounts (sf.parties, cerebralvalley, venue accounts) an app needs a scraper service. That is what Apify is for, and it needs your own Apify account (free tier covers a daily run over ~15 accounts).
- **Luma and Eventbrite no longer expose public discovery APIs** either. Luma's `/ai-sf`, `/genai-sf`, `/sfoai` pages and Eventbrite's SF search pages are public web pages, so the reliable route is to read those pages with Firecrawl (the built-in web-reading connector) rather than an API key.

So "always updated" means: one scheduled job per morning that reads those pages and accounts, hands the raw text to AI, and writes clean event rows into your database.

## How it will work

```text
Daily 7:00 AM
   |
   +-- Firecrawl reads Luma calendars (ai-sf, genai-sf, sfoai, bayareafoundersclub)
   +-- Firecrawl reads Eventbrite SF search + Funcheap street-fair guides
   +-- Apify reads posts from your watched Instagram accounts + hashtags
   |
   v
AI turns each item into { name, date, time, venue, address, cost, category, why it matters }
   |
   v
Deduplicate against existing events -> insert new, update changed, expire past
   |
   v
Events section shows fresh list + "Updated 2 hours ago"
```

## What you get in the app

- **Auto-refresh badge** on the Events header: "Updated today at 7:04 AM", with a manual "Refresh now" button.
- **Source label** on every card: Luma, Eventbrite, Instagram, or Added by you. Instagram cards link back to the post.
- **New this week** filter, so you can see only what appeared since your last visit.
- **Review queue** for Instagram finds. Captions are messy, so AI-parsed Instagram events land as "needs review" with a one-tap Keep or Discard, instead of polluting the main list with garbage. Luma and Eventbrite items go straight in.
- **Watchlist screen** where you add or remove the Instagram accounts and hashtags being watched, plus the Luma calendar URLs, without needing me.
- Your hand-curated entries (the 37 already in there) are never overwritten by the scraper.

## Setup you need to do once

1. Connect **Firecrawl** (one click, managed by Lovable, no key needed).
2. Connect **Apify** and paste an Apify API token (free account at apify.com). If you skip this, everything still works minus Instagram.
3. Publish the app so the daily job has a stable URL to call.

## Technical section

- New tables: `event_sources` (kind, handle/url, enabled, last_run_at), `event_ingest_runs` (audit log: source, items found, added, skipped, errors), plus new columns on `events`: `source_kind`, `source_ref`, `source_post_url`, `status` (`live` | `pending_review` | `discarded`), `first_seen_at`, `last_seen_at`, `curated` (protects your manual rows).
- New public server route `src/routes/api/public/hooks/refresh-events.ts` (POST). Reads each enabled source, calls Firecrawl `scrape`/`search` (gateway mode) and the Apify Instagram Scraper actor, then runs one Lovable AI Gateway call per batch with a strict JSON schema to normalize into event fields. Guards: `apikey` header check, per-run item cap, and a hard timeout so one dead source cannot stall the run.
- Deduplication key: normalized name + start date + venue, with fuzzy match on name so "AI Code & Coffee" and "SF AI Code and Coffee" collapse. Existing rows are updated, not duplicated; rows whose `end_date` has passed move out of the default view.
- Scheduling via `pg_cron` + `pg_net` calling the published `/api/public/hooks/refresh-events` URL daily at 07:00 America/Los_Angeles, authenticated with the project publishable key.
- Frontend: `EventsSection` gains source badges, the "New this week" chip, and a last-updated line fed by the latest `event_ingest_runs` row; a small `EventReviewQueue` component handles pending Instagram items; a `SourcesPanel` manages the watchlist. All copy stays em-dash free.
- Only public post data is read, and nothing is reposted, so this stays within normal scraping etiquette. Instagram can rate-limit heavy scraping, hence one run per day and a capped account list.

## Not included

- Buying tickets or RSVPing from inside the app.
- Reading private or follower-only Instagram accounts.
- Real-time push notifications for new events (can be added later).
