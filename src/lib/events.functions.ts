import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type EventSource = {
  id: string;
  kind: string;
  label: string;
  handle: string;
  enabled: boolean;
  last_run_at: string | null;
};

export type IngestRun = {
  id: string;
  trigger: string;
  status: string;
  items_found: number;
  items_added: number;
  items_updated: number;
  items_skipped: number;
  created_at: string;
};

export const getEventSources = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [sources, runs] = await Promise.all([
    supabaseAdmin.from("event_sources").select("*").order("kind"),
    supabaseAdmin
      .from("event_ingest_runs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);
  return {
    sources: (sources.data ?? []) as EventSource[],
    runs: (runs.data ?? []) as IngestRun[],
    instagramReady: Boolean(process.env["APIFY_API_KEY"]),
  };
});

export const refreshEventsNow = createServerFn({ method: "POST" }).handler(async () => {
  const { runIngest } = await import("@/lib/events.ingest.server");
  const result = await runIngest("manual");
  const { geocodePendingEvents } = await import("@/lib/events.geo.server");
  const geo = await geocodePendingEvents(20);
  return {
    found: result.found,
    added: result.added,
    updated: result.updated,
    skipped: result.skipped,
    geocoded: geo.resolved,
  };
});

export const geocodeEvents = createServerFn({ method: "POST" }).handler(async () => {
  const { geocodePendingEvents } = await import("@/lib/events.geo.server");
  return geocodePendingEvents(30);
});

export const toggleEventSource = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ id: z.string(), enabled: z.boolean() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("event_sources").update({ enabled: data.enabled }).eq("id", data.id);
    return { ok: true };
  });

export const addEventSource = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        kind: z.enum(["luma", "eventbrite", "web", "instagram"]),
        label: z.string().min(1).max(80),
        handle: z.string().min(1).max(300),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("event_sources").insert(data);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removeEventSource = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ id: z.string() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("event_sources").delete().eq("id", data.id);
    return { ok: true };
  });

export const reviewEvent = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ id: z.string(), decision: z.enum(["approve", "discard"]) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("events")
      .update(
        data.decision === "approve"
          ? { status: "live", curated: true }
          : { status: "discarded" },
      )
      .eq("id", data.id);
    return { ok: true };
  });
