import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { searchPlaces } from "@/lib/geo.server";

// Direct to each vendor with its own key. No Lovable gateway.
const FIRECRAWL_URL = "https://api.firecrawl.dev/v2/scrape";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GEMINI_MODEL = process.env["GEMINI_MODEL"] || "gemini-3.6-flash";

// Used only until the beta SQL (supabase/migrations/20261130000000_public_beta.sql) is applied.
const FALLBACK_USER_CAP = 10;
const FALLBACK_GLOBAL_CAP = 30;

export interface ReelPlaceGuess {
  url: string;
  caption: string | null;
  venue: string | null;
  place: { id: string; name: string; address: string; lat: number; lon: number } | null;
  category: string;
  emoji: string;
  /** True when this answer came from the shared cache and cost nothing. */
  cached: boolean;
  /** Lookups left today for this user, null when unknown. */
  remaining: number | null;
}

type Db = SupabaseClient;
type DbError = { code?: string; message?: string };

function isMissingObject(error: DbError | null | undefined) {
  if (!error) return false;
  return (
    error.code === "42883" ||
    error.code === "42P01" ||
    error.code === "PGRST202" ||
    /does not exist|Could not find/i.test(error.message ?? "")
  );
}

/** Same reel shared twice should hit the cache: strip query and hash, lowercase host and path. */
export function reelUrlKey(url: string) {
  try {
    const u = new URL(url);
    return `${u.host}${u.pathname}`.toLowerCase().replace(/\/+$/, "");
  } catch {
    return url.trim().toLowerCase();
  }
}

async function scrape(url: string): Promise<string | null> {
  const key = process.env["FIRECRAWL_API_KEY"];
  if (!key) {
    console.warn("[reels] FIRECRAWL_API_KEY is not set, using oEmbed titles only");
    return null;
  }
  const res = await fetch(FIRECRAWL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true, waitFor: 2500 }),
  });
  if (!res.ok) {
    console.error(`[reels] Firecrawl failed [${res.status}] for ${url}: ${(await res.text()).slice(0, 300)}`);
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

type VenueGuess = { venue: string | null; city: string | null; category: string; emoji: string };

async function extractVenue(text: string): Promise<VenueGuess> {
  const fallback: VenueGuess = { venue: null, city: null, category: "other", emoji: "📍" };
  const key = process.env["GEMINI_API_KEY"];
  if (!key) {
    console.warn("[reels] GEMINI_API_KEY is not set, cannot extract the venue");
    return fallback;
  }
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: GEMINI_MODEL,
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
    console.error(`[reels] Gemini failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
    return fallback;
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = json.choices?.[0]?.message?.content ?? "";
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return fallback;
  try {
    const parsed = JSON.parse(match[0]) as Partial<VenueGuess>;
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

// Daily caps. The real counters live in Postgres (consume_reel_lookup). Until that
// function exists this falls back to per-instance memory, which is weaker but still a cap.
type Quota = { allowed: boolean; remaining: number | null; reason?: string | undefined };
const memoryCounts = new Map<string, { day: string; count: number }>();
let warnedMissingRpc = false;

function memoryConsume(userId: string): Quota {
  const day = new Date().toISOString().slice(0, 10);
  const bump = (key: string, cap: number) => {
    const cur = memoryCounts.get(key);
    const count = cur?.day === day ? cur.count : 0;
    if (count >= cap) return null;
    memoryCounts.set(key, { day, count: count + 1 });
    return cap - count - 1;
  };
  const global = bump("global", FALLBACK_GLOBAL_CAP);
  if (global === null) return { allowed: false, remaining: 0, reason: "global_cap" };
  const user = bump(`user:${userId}`, FALLBACK_USER_CAP);
  if (user === null) return { allowed: false, remaining: 0, reason: "user_cap" };
  return { allowed: true, remaining: user };
}

async function consumeQuota(db: Db, userId: string): Promise<Quota> {
  const { data, error } = await db.rpc("consume_reel_lookup");
  if (error) {
    if (isMissingObject(error)) {
      if (!warnedMissingRpc) {
        warnedMissingRpc = true;
        console.warn("[reels] consume_reel_lookup() is missing. Apply the beta SQL. Using in-memory caps.");
      }
      return memoryConsume(userId);
    }
    throw new Error(error.message);
  }
  const q = data as { allowed: boolean; remaining?: number; reason?: string };
  return { allowed: !!q.allowed, remaining: typeof q.remaining === "number" ? q.remaining : null, reason: q.reason };
}

type CachedGuess = Omit<ReelPlaceGuess, "cached" | "remaining">;

async function readCache(db: Db, key: string): Promise<CachedGuess | null> {
  const { data, error } = await db.from("reel_lookups").select("result").eq("url_key", key).maybeSingle();
  if (error) {
    if (!isMissingObject(error)) console.error("[reels] cache read failed", error.message);
    return null;
  }
  return (data?.result as CachedGuess | undefined) ?? null;
}

async function writeCache(db: Db, key: string, userId: string, result: CachedGuess) {
  const { error } = await db
    .from("reel_lookups")
    .insert({ url_key: key, url: result.url, result, created_by: userId });
  if (error && error.code !== "23505" && !isMissingObject(error)) {
    console.error("[reels] cache write failed", error.message);
  }
}

/** Reads a reel link, works out the venue it shows, and resolves it to a pin. */
export const resolveReelPlace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { url: string; cityHint?: string }) => {
    const url = String(input?.url ?? "").trim();
    if (!/^https?:\/\//i.test(url)) throw new Error("Paste a full link starting with https://");
    return { url: url.slice(0, 500), cityHint: String(input?.cityHint ?? "San Francisco").slice(0, 80) };
  })
  .handler(async ({ data, context }): Promise<ReelPlaceGuess> => {
    const db = context.supabase as unknown as Db;
    const key = reelUrlKey(data.url);

    const cached = await readCache(db, key);
    if (cached) return { ...cached, url: data.url, cached: true, remaining: null };

    const quota = await consumeQuota(db, context.userId);
    if (!quota.allowed) {
      throw new Error(
        quota.reason === "global_cap"
          ? "The beta hit today's reel limit. Try again tomorrow."
          : `You have used today's ${FALLBACK_USER_CAP} reel lookups. Back tomorrow.`,
      );
    }

    const page = await scrape(data.url);
    const caption = page ?? (await oembedTitle(data.url));
    if (!caption) {
      return { url: data.url, caption: null, venue: null, place: null, category: "other", emoji: "📍", cached: false, remaining: quota.remaining };
    }
    const guess = await extractVenue(caption);
    const place = guess.venue ? ((await searchPlaces(`${guess.venue} ${guess.city ?? data.cityHint}`, 1))[0] ?? null) : null;
    const result: CachedGuess = {
      url: data.url,
      caption: caption.slice(0, 300),
      venue: guess.venue,
      place,
      category: guess.category,
      emoji: guess.emoji,
    };
    if (result.venue || result.place) await writeCache(db, key, context.userId, result);
    return { ...result, cached: false, remaining: quota.remaining };
  });
