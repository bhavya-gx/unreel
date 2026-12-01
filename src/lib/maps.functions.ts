import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requestBudget } from "@/lib/security.server";
import { geoProvider, searchPlaces } from "@/lib/geo.server";

export interface PlaceHit {
  id: string;
  name: string;
  address: string;
  lat: number;
  lon: number;
}
export const searchAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { query: string; purpose?: "public" | "private" }) => {
    const query = String(input?.query ?? "")
      .trim()
      .slice(0, 200);
    if (query.length < 3) throw new Error("Type at least 3 characters");
    if (input.purpose && input.purpose !== "public")
      throw new Error("Private address lookup is unavailable. Search for a public venue instead.");
    return { query };
  })
  .handler(async ({ data, context }): Promise<PlaceHit[]> => {
    await requestBudget("map-search", context.userId, 10, 30);
    await requestBudget("map-search-day", context.userId, 30, 300, 86400);
    return searchPlaces(data.query, 6);
  });

// Retain closed endpoints for older tabs; never call a paid provider.
export const geocodeAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<never> => {
    throw new Error("Bulk lookup is unavailable. Search for one public venue at a time.");
  });
export const driveTimes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<never> => {
    throw new Error("Driving estimates are unavailable. Open the place in Maps for directions.");
  });
export const mapProvider = createServerFn({ method: "GET" }).handler(async () => geoProvider());
