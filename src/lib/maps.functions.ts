import { createServerFn } from "@tanstack/react-start";

const GATEWAY = "https://connector-gateway.lovable.dev/google_maps";

function gatewayHeaders(extra: Record<string, string> = {}) {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const mapsKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!lovableKey || !mapsKey) throw new Error("Google Maps is not connected yet.");
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": mapsKey,
    ...extra,
  };
}

async function readError(res: Response) {
  const body = await res.text();
  if (res.status === 403) {
    throw new Error(`Google Maps denied the request (403). ${body.slice(0, 200)}`);
  }
  throw new Error(`Google Maps request failed [${res.status}]: ${body.slice(0, 300)}`);
}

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
  .handler(async ({ data }): Promise<PlaceHit[]> => {
    const res = await fetch(`${GATEWAY}/places/v1/places:searchText`, {
      method: "POST",
      headers: gatewayHeaders({
        "Content-Type": "application/json",
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location",
      }),
      body: JSON.stringify({ textQuery: data.query, maxResultCount: 6 }),
    });
    if (!res.ok) await readError(res);
    const json = (await res.json()) as {
      places?: {
        id: string;
        displayName?: { text?: string };
        formattedAddress?: string;
        location?: { latitude: number; longitude: number };
      }[];
    };
    return (json.places ?? [])
      .filter((p) => p.location)
      .map((p) => ({
        id: p.id,
        name: p.displayName?.text ?? p.formattedAddress ?? "Unnamed place",
        address: p.formattedAddress ?? "",
        lat: p.location!.latitude,
        lon: p.location!.longitude,
      }));
  });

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
      const res = await fetch(`${GATEWAY}/maps/api/geocode/json?address=${encodeURIComponent(address)}`, {
        headers: gatewayHeaders(),
      });
      if (!res.ok) await readError(res);
      const json = (await res.json()) as {
        results?: { formatted_address: string; geometry: { location: { lat: number; lng: number } } }[];
      };
      const hit = json.results?.[0];
      if (hit) {
        out.push({
          input: address,
          name: address,
          address: hit.formatted_address,
          lat: hit.geometry.location.lat,
          lon: hit.geometry.location.lng,
        });
      }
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
  .handler(async ({ data }): Promise<(number | null)[]> => {
    const res = await fetch(`${GATEWAY}/routes/distanceMatrix/v2:computeRouteMatrix`, {
      method: "POST",
      headers: gatewayHeaders({
        "Content-Type": "application/json",
        "X-Goog-FieldMask": "originIndex,destinationIndex,duration,condition",
      }),
      body: JSON.stringify({
        origins: [
          { waypoint: { location: { latLng: { latitude: data.origin.lat, longitude: data.origin.lon } } } },
        ],
        destinations: data.destinations.map((d) => ({
          waypoint: { location: { latLng: { latitude: d.lat, longitude: d.lon } } },
        })),
        travelMode: "DRIVE",
      }),
    });
    if (!res.ok) await readError(res);
    const rows = (await res.json()) as {
      destinationIndex: number;
      duration?: string;
      condition?: string;
    }[];
    const out: (number | null)[] = data.destinations.map(() => null);
    for (const row of rows) {
      if (row.condition && row.condition !== "ROUTE_EXISTS") continue;
      const seconds = Number(String(row.duration ?? "").replace("s", ""));
      if (Number.isFinite(seconds)) out[row.destinationIndex] = Math.max(1, Math.round(seconds / 60));
    }
    return out;
  });
