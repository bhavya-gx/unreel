import { createServerFn } from "@tanstack/react-start";

// Shared across every visitor, not per-visitor: no matter how many people hit
// the public demo, the paid Firecrawl/Apify/AI pipeline runs at most once per
// window. Keeps the bill flat regardless of demo traffic.
const COOLDOWN_MS = 45 * 60 * 1000;

type LastRun = { created_at: string; items_added: number; items_found: number };

export type PublicRefreshResult =
  | { state: "not_configured" }
  | { state: "throttled"; nextAvailableAt: string; lastRun: LastRun }
  | { state: "ran"; found: number; added: number; updated: number; skipped: number };

/** Public, unauthenticated: lets the demo page trigger a fresh scrape, rate-limited globally. */
export const requestPublicEventsRefresh = createServerFn({ method: "POST" }).handler(
  async (): Promise<PublicRefreshResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let lastRun: LastRun | null = null;
    try {
      const { data } = await supabaseAdmin
        .from("event_ingest_runs")
        .select("created_at, items_added, items_found")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      lastRun = data;
    } catch {
      return { state: "not_configured" };
    }

    if (lastRun) {
      const elapsed = Date.now() - new Date(lastRun.created_at).getTime();
      if (elapsed < COOLDOWN_MS) {
        return {
          state: "throttled",
          nextAvailableAt: new Date(new Date(lastRun.created_at).getTime() + COOLDOWN_MS).toISOString(),
          lastRun,
        };
      }
    }

    try {
      const { runIngest } = await import("@/lib/events.ingest.server");
      const { found, added, updated, skipped } = await runIngest("public_demo");
      const { geocodePendingEvents } = await import("@/lib/events.geo.server");
      await geocodePendingEvents(15).catch(() => null);
      return { state: "ran", found, added, updated, skipped };
    } catch {
      // Missing keys, or a source failed outright. Never leak internal error
      // text (source URLs, API error bodies) to an unauthenticated visitor.
      return { state: "not_configured" };
    }
  },
);
