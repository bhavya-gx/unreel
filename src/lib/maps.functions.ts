import { createServerFn } from "@tanstack/react-start";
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
  .inputValidator((input: { query: string }) => {
    const query = String(input?.query ?? "").trim().slice(0, 200);
    if (query.length < 3) throw new Error("Type at least 3 characters");
    return { query };
  })
  .handler(async ({ data }): Promise<PlaceHit[]> => searchPlaces(data.query, 6));

/** Plain geocoding, used for bulk paste-in of addresses. */
export const geocodeAddresses = createServerFn({ method: "POST" })
  .inputValidator((input: { addresses: string[] }) => {
    const addresses = (input?.addresses ?? [])
      .map((a) => String(a).trim())
      .filter(Boolean)
      .slice(0, 25);
    if (!addresses.length) throw new Error("No addresses given");
    return { addresses };
  })
  .handler(async ({ data }) => {
    const out: { input: string; name: string; address: string; lat: number; lon: number }[] = [];
    for (const address of data.addresses) {
      const hit = await geocodeOne(address);
      if (hit) out.push({ input: address, name: address, address: hit.address, lat: hit.lat, lon: hit.lon });
    }
    return out;
  });

/** Real driving times from one origin to many destinations, in minutes. */
export const driveTimes = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { origin: { lat: number; lon: number }; destinations: { lat: number; lon: number }[] }) => {
      const destinations = (input?.destinations ?? []).slice(0, 25);
      if (!input?.origin || !destinations.length) throw new Error("Origin and destinations are required");
      return { origin: input.origin, destinations };
    },
  )
  .handler(async ({ data }): Promise<(number | null)[]> => driveMinutes(data.origin, data.destinations));

/** Which geocoder the server is using, for the README badge and debugging. */
export const mapProvider = createServerFn({ method: "GET" }).handler(async () => geoProvider());
