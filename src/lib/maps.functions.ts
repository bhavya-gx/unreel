import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requestBudget, paidFeaturesEnabled } from "@/lib/security.server";
import { driveMinutes, geocodeOne, geoProvider, searchPlaces } from "@/lib/geo.server";

export interface PlaceHit {
  id: string;
  name: string;
  address: string;
  lat: number;
  lon: number;
}

/** Address / business search used by the "add a place" box. */
export const searchAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { query: string; purpose?: "public" | "private" }) => {
    const query = String(input?.query ?? "")
      .trim()
      .slice(0, 200);
    if (query.length < 3) throw new Error("Type at least 3 characters");
    return { query, purpose: input.purpose ?? "public" };
  })
  .handler(async ({ data, context }): Promise<PlaceHit[]> => {
    paidFeaturesEnabled();
    await requestBudget("map-search", context.userId, 15, 150);
    await requestBudget("map-search-day", context.userId, 50, 1000, 86400);
    if (data.purpose === "private" && !process.env["GOOGLE_MAPS_API_KEY"])
      throw new Error(
        "Private address lookup is not available yet. Public places can still be searched.",
      );
    return searchPlaces(data.query, 6);
  });

/** Plain geocoding, used for bulk paste-in of addresses. */
export const geocodeAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { addresses: string[] }) => {
    const addresses = (Array.isArray(input?.addresses) ? input.addresses : [])
      .map((a) => String(a).trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 25);
    if (!addresses.length) throw new Error("No addresses given");
    return { addresses };
  })
  .handler(async ({ data, context }) => {
    paidFeaturesEnabled();
    await requestBudget("bulk-geocode", context.userId, 2, 10, 3600);
    if (!process.env["GOOGLE_MAPS_API_KEY"])
      throw new Error(
        "Bulk address lookup requires private geocoding. Use public venue search instead.",
      );
    const out: { input: string; name: string; address: string; lat: number; lon: number }[] = [];
    for (const address of data.addresses) {
      const hit = await geocodeOne(address);
      if (hit)
        out.push({
          input: address,
          name: address,
          address: hit.address,
          lat: hit.lat,
          lon: hit.lon,
        });
    }
    return out;
  });

/** Real driving times from one origin to many destinations, in minutes. */
export const driveTimes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      origin: { lat: number; lon: number };
      destinations: { lat: number; lon: number }[];
    }) => {
      const destinations = (Array.isArray(input?.destinations) ? input.destinations : []).slice(
        0,
        25,
      );
      if (
        !input?.origin ||
        ![input.origin, ...destinations].every(
          (p) =>
            Number.isFinite(p.lat) &&
            Number.isFinite(p.lon) &&
            Math.abs(p.lat) <= 90 &&
            Math.abs(p.lon) <= 180,
        ) ||
        !destinations.length
      )
        throw new Error("Origin and destinations are required");
      return { origin: input.origin, destinations };
    },
  )
  .handler(async ({ data, context }): Promise<(number | null)[]> => {
    paidFeaturesEnabled();
    await requestBudget("routes", context.userId, 10, 100);
    await requestBudget("routes-day", context.userId, 50, 500, 86400);
    return driveMinutes(data.origin, data.destinations);
  });

/** Which geocoder the server is using, for the README badge and debugging. */
export const mapProvider = createServerFn({ method: "GET" }).handler(async () => geoProvider());
