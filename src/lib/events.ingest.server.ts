// Server-only: reads event sources (Luma, Eventbrite, web, Instagram) and
// normalises them into rows for public.events.

type SourceRow = {
  id: string;
  kind: string;
  label: string;
  handle: string;
  enabled: boolean;
};

export type ParsedEvent = {
  name: string;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  venue: string | null;
  address: string | null;
  neighborhood: string | null;
  cost: string | null;
  category: string;
  relevance: string | null;
  url: string | null;
};

// Direct to each vendor, not through Lovable's connector gateway: keeps this
// pipeline runnable outside Lovable hosting with just the vendor's own keys.
const AI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const FIRECRAWL_URL = "https://api.firecrawl.dev/v2/scrape";
const APIFY_URL = "https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items";

function slug(input: string) {
  return input
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function dedupeKey(name: string, date: string | null, venue: string | null) {
  const n = slug(name).replace(/^(the|sf|san-francisco)-/, "");
  return [n, date ?? "nodate", slug(venue ?? "")].join("|");
}

async function readPage(url: string): Promise<string | null> {
  const firecrawlKey = process.env["FIRECRAWL_API_KEY"];
  if (!firecrawlKey) return null;

  const res = await fetch(FIRECRAWL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${firecrawlKey}`,
    },
    body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true, waitFor: 2500 }),
  });

  if (!res.ok) {
    console.error(`Firecrawl failed [${res.status}] for ${url}: ${await res.text()}`);
    return null;
  }
  const json = (await res.json()) as { markdown?: string; data?: { markdown?: string } };
  return json.markdown ?? json.data?.markdown ?? null;
}

async function readInstagram(handle: string): Promise<string | null> {
  const apifyKey = process.env["APIFY_API_KEY"];
  if (!apifyKey) return null;

  const res = await fetch(`${APIFY_URL}?timeout=120&token=${apifyKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      directUrls: [`https://www.instagram.com/${handle.replace(/^@/, "")}/`],
      resultsType: "posts",
      resultsLimit: 12,
      onlyPostsNewerThan: "7 days",
    }),
  });

  if (!res.ok) {
    console.error(`Apify failed [${res.status}] for ${handle}: ${await res.text()}`);
    return null;
  }
  const items = (await res.json()) as Array<{ caption?: string; url?: string; timestamp?: string }>;
  return items
    .map((i) => `POST ${i.url ?? ""} (${i.timestamp ?? ""})\n${i.caption ?? ""}`)
    .join("\n\n---\n\n");
}

const SYSTEM = `You extract San Francisco events from raw page text.
Rules:
- Only real events in San Francisco or the easy Bay Area. Ignore navigation, ads, cookie notices, footers, and other cities.
- start_date is required and must be ISO YYYY-MM-DD. Resolve relative labels using the given date:
  "Today" is the given date, "Tomorrow" is the next day, a bare weekday ("Saturday") is the next such weekday.
  Listing pages group events under a date or weekday heading - carry that heading down to every event
  listed beneath it until the next heading appears.
- If a listing shows a month and day without a year, pick the next occurrence on or after the given date.
- Drop any event you cannot confidently date.
- start_time is 24h "HH:MM" or null. Convert "10:00 AM" to "10:00" and "7 PM" to "19:00".
- cost is the printed price such as "$20" or "Free", or null.
- venue is the named place. address is a street address only if printed.
- category is exactly one of: conference, concert, networking, community_open, experiential.
- relevance is one short sentence on why a founder or student new to SF would care.
- url must be the specific event link when the page provides one.
- Never use em dashes. Use " - " instead.
- Return at most 15 events. If nothing qualifies, return an empty array.`;

export async function extractEvents(rawText: string, sourceLabel: string): Promise<ParsedEvent[]> {
  const geminiKey = process.env["GEMINI_API_KEY"];
  if (!geminiKey || !rawText.trim()) return [];

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const weekday = now.toLocaleDateString("en-US", { weekday: "long", timeZone: "America/Los_Angeles" });
  const res = await fetch(AI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${geminiKey}` },
    body: JSON.stringify({
      model: "gemini-3.6-flash",
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Today is ${weekday}, ${today} in San Francisco. Source: ${sourceLabel}.\nReturn json with an "events" array.\n\n${rawText.slice(0, 60000)}`,
        },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    console.error(`AI extraction failed [${res.status}]: ${await res.text()}`);
    return [];
  }

  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = json.choices?.[0]?.message?.content ?? "{}";
  try {
    const parsed = JSON.parse(content) as { events?: ParsedEvent[] };
    return Array.isArray(parsed.events) ? parsed.events.slice(0, 15) : [];
  } catch {
    console.error("AI returned non-JSON content");
    return [];
  }
}

export async function runIngest(trigger: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: sources } = await supabaseAdmin
    .from("event_sources")
    .select("*")
    .eq("enabled", true);

  const details: Array<Record<string, unknown>> = [];
  let found = 0;
  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const source of (sources ?? []) as SourceRow[]) {
    let raw: string | null = null;
    try {
      raw =
        source.kind === "instagram"
          ? await readInstagram(source.handle)
          : await readPage(source.handle);
    } catch (err) {
      details.push({ source: source.label, error: String(err) });
      continue;
    }

    if (!raw) {
      details.push({
        source: source.label,
        skipped: source.kind === "instagram" ? "Instagram scraper not connected" : "no content",
      });
      continue;
    }

    const parsed = await extractEvents(raw, source.label);
    found += parsed.length;

    for (const ev of parsed) {
      if (!ev.name) continue;
      const isInstagram = source.kind === "instagram";
      // Dateless finds from calendar pages are noise; Instagram captions get reviewed instead.
      if (!ev.start_date && !isInstagram) {
        skipped += 1;
        continue;
      }
      const key = dedupeKey(ev.name, ev.start_date, ev.venue);

      const { data: existing } = await supabaseAdmin
        .from("events")
        .select("id, curated")
        .eq("dedupe_key", key)
        .maybeSingle();

      if (existing) {
        if (existing.curated) {
          skipped += 1;
          continue;
        }
        await supabaseAdmin
          .from("events")
          .update({ last_seen_at: new Date().toISOString() })
          .eq("id", existing.id);
        updated += 1;
        continue;
      }

      const { error } = await supabaseAdmin.from("events").insert({
        id: `${source.kind}-${key}`.slice(0, 120),
        type: "event",
        category: ev.category || "networking",
        name: ev.name,
        start_date: ev.start_date,
        end_date: ev.end_date,
        start_time: ev.start_time,
        date_type: ev.start_date ? "fixed" : "recurring",
        venue: ev.venue,
        address: ev.address,
        neighborhood: ev.neighborhood,
        cost: ev.cost,
        price: ev.cost,
        f1_friendly: "yes",
        url: ev.url ?? source.handle,
        source: source.label,
        confidence: isInstagram ? "verify" : "medium",
        relevance: ev.relevance,
        source_kind: source.kind,
        source_ref: source.handle,
        source_post_url: ev.url,
        // Undated finds and Instagram captions land in the review queue, not the calendar.
        status: isInstagram || !ev.start_date ? "pending_review" : "live",
        curated: false,
        dedupe_key: key,
      });

      if (error) {
        skipped += 1;
        details.push({ source: source.label, error: error.message });
      } else {
        added += 1;
      }
    }

    details.push({ source: source.label, parsed: parsed.length });
    await supabaseAdmin
      .from("event_sources")
      .update({ last_run_at: new Date().toISOString() })
      .eq("id", source.id);
  }

  await supabaseAdmin.from("event_ingest_runs").insert({
    trigger,
    status: details.some((d) => d["error"]) ? "partial" : "ok",
    items_found: found,
    items_added: added,
    items_updated: updated,
    items_skipped: skipped,
    details: details as unknown as never,
  });

  return { found, added, updated, skipped, details };
}
