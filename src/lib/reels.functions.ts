import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const FIRECRAWL_GATEWAY = "https://connector-gateway.lovable.dev/firecrawl/v2";
const MAPS_GATEWAY = "https://connector-gateway.lovable.dev/google_maps";

export interface ReelPlaceGuess {
  url: string;
  caption: string | null;
  venue: string | null;
  place: { id: string; name: string; address: string; lat: number; lon: number } | null;
  category: string;
  emoji: string;
}

async function scrape(url: string): Promise<string | null> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const firecrawlKey = process.env["FIRECRAWL_API_KEY"];
  if (!lovableKey || !firecrawlKey) return null;
  const res = await fetch(`${FIRECRAWL_GATEWAY}/scrape`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": firecrawlKey,
    },
    body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true, waitFor: 2500 }),
  });
  if (!res.ok) {
    console.error(`Firecrawl failed [${res.status}] for ${url}: ${(await res.text()).slice(0, 300)}`);
    return null;
  }
  const json = (await res.json()) as { data?: { markdown?: string } };
  const md = json.data?.markdown?.trim();
  return md ? md.slice(0, 4000) : null;
}

async function oembedTitle(url: string): Promise<string | null> {
  const lower = url.toLowerCase();
  let endpoint: string | null = null;
  if (lower.includes("youtube.") || lower.includes("youtu.be"))
    endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`;
  if (lower.includes("tiktok.")) endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
  if (!endpoint) return null;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const json = (await res.json()) as { title?: string; author_name?: string };
    return [json.title, json.author_name].filter(Boolean).join(" - ") || null;
  } catch {
    return null;
  }
}

async function extractVenue(text: string): Promise<{ venue: string | null; city: string | null; category: string; emoji: string }> {
  const key = process.env["LOVABLE_API_KEY"];
  const fallback = { venue: null, city: null, category: "other", emoji: "📍" };
  if (!key) return fallback;
  const res = await fetch(AI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content:
            "You read social video captions and page text and identify the single real-world venue being shown. " +
            'Reply with strict JSON only: {"venue": string|null, "city": string|null, "category": one of food|drinks|activity|shopping|nature|other, "emoji": one emoji}. ' +
            "venue must be a searchable business or landmark name, not a person or a hashtag. Use null when unsure.",
        },
        { role: "user", content: text.slice(0, 4000) },
      ],
    }),
  });
  if (!res.ok) {
    console.error(`AI extract failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
    return fallback;
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = json.choices?.[0]?.message?.content ?? "";
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return fallback;
  try {
    const parsed = JSON.parse(match[0]) as Partial<{ venue: string; city: string; category: string; emoji: string }>;
    return {
      venue: parsed.venue?.trim() || null,
      city: parsed.city?.trim() || null,
      category: parsed.category ?? "other",
      emoji: parsed.emoji ?? "📍",
    };
  } catch {
    return fallback;
  }
}

async function findPlace(query: string) {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const mapsKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!lovableKey || !mapsKey) return null;
  const res = await fetch(`${MAPS_GATEWAY}/places/v1/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": mapsKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location",
    },
    body: JSON.stringify({ textQuery: query, maxResultCount: 1 }),
  });
  if (!res.ok) {
    console.error(`Places search failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
    return null;
  }
  const json = (await res.json()) as {
    places?: {
      id: string;
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude: number; longitude: number };
    }[];
  };
  const hit = json.places?.[0];
  if (!hit?.location) return null;
  return {
    id: hit.id,
    name: hit.displayName?.text ?? hit.formattedAddress ?? query,
    address: hit.formattedAddress ?? "",
    lat: hit.location.latitude,
    lon: hit.location.longitude,
  };
}

/** Reads a reel link, works out the venue it shows, and resolves it on Google Maps. */
export const resolveReelPlace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { url: string; cityHint?: string }) => {
    const url = String(input?.url ?? "").trim();
    if (!/^https?:\/\//i.test(url)) throw new Error("Paste a full link starting with https://");
    return { url: url.slice(0, 500), cityHint: String(input?.cityHint ?? "San Francisco").slice(0, 80) };
  })
  .handler(async ({ data }): Promise<ReelPlaceGuess> => {
    const page = await scrape(data.url);
    const caption = page ?? (await oembedTitle(data.url));
    if (!caption) {
      return { url: data.url, caption: null, venue: null, place: null, category: "other", emoji: "📍" };
    }
    const guess = await extractVenue(caption);
    const place = guess.venue ? await findPlace(`${guess.venue} ${guess.city ?? data.cityHint}`) : null;
    return {
      url: data.url,
      caption: caption.slice(0, 300),
      venue: guess.venue,
      place,
      category: guess.category,
      emoji: guess.emoji,
    };
  });
