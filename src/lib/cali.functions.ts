import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { CaliData } from "./cali.types";

export const getCaliData = createServerFn({ method: "GET" }).handler(
  async (): Promise<CaliData> => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const supabase = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input: RequestInfo | URL, init?: RequestInit) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
            h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    const [categories, anchors, places, dayTrips, vintageMarkets, hiddenBars, exclusions, events] =
      await Promise.all([
        supabase.from("categories").select("key,label,color,sort_order").order("sort_order"),
        Promise.resolve({ data: [], error: null }),
        supabase.from("places").select("*").eq("featured", true).order("id"),
        supabase.from("day_trips").select("*").order("id"),
        supabase.from("vintage_markets").select("*").order("id"),
        supabase.from("hidden_bars").select("*").order("id"),
        supabase.from("exclusions").select("*").order("id"),
        supabase
          .from("events")
          .select("*")
          .eq("status", "live")
          .order("start_date", { nullsFirst: false })
          .order("name"),
      ]);

    const first = [
      categories,
      anchors,
      places,
      dayTrips,
      vintageMarkets,
      hiddenBars,
      exclusions,
      events,
    ].find((r) => r.error);
    if (first?.error) throw new Error(first.error.message);

    return {
      categories: (categories.data ?? []) as CaliData["categories"],
      anchors: (anchors.data ?? []) as CaliData["anchors"],
      places: (places.data ?? []) as CaliData["places"],
      dayTrips: (dayTrips.data ?? []) as CaliData["dayTrips"],
      vintageMarkets: (vintageMarkets.data ?? []) as CaliData["vintageMarkets"],
      hiddenBars: (hiddenBars.data ?? []) as CaliData["hiddenBars"],
      exclusions: (exclusions.data ?? []) as CaliData["exclusions"],
      events: (events.data ?? []) as CaliData["events"],
    };
  },
);
