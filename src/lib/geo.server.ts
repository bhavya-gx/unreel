// Geocoding, place search and drive times with no vendor lock-in.
// Uses Google (Places, Geocoding, Routes) when GOOGLE_MAPS_API_KEY is set,
// otherwise free OpenStreetMap services: Nominatim for search and OSRM for drive times.
// The OSM services ask for a real User-Agent and at most one request per second.

const UA = "Unreel/0.1 (open source beta; https://github.com/bhavya-gx/unreel)";
// Bay Area bias for Nominatim: left,top,right,bottom. Not a hard bound.
const BAY_AREA_VIEWBOX = "-123.2,38.3,-121.5,37.0";

export interface GeoHit {
  id: string;
  name: string;
  address: string;
  lat: number;
  lon: number;
}

export function geoProvider(): "google" | "osm" {
  return process.env["GOOGLE_MAPS_API_KEY"] ? "google" : "osm";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let lastOsmCall = 0;
async function osmThrottle() {
  const wait = 1100 - (Date.now() - lastOsmCall);
  if (wait > 0) await sleep(wait);
  lastOsmCall = Date.now();
}

interface NominatimRow {
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: Record<string, string>;
}

function nominatimHit(r: NominatimRow): GeoHit {
  const a = r.address ?? {};
  const street = [a["house_number"], a["road"]].filter(Boolean).join(" ");
  const city = a["city"] ?? a["town"] ?? a["village"] ?? a["county"];
  const address = [street, city, a["state"]].filter(Boolean).join(", ") || r.display_name;
  return {
    id: `osm:${r.osm_type}:${r.osm_id}`,
    name: r.name || r.display_name.split(",")[0]!.trim(),
    address,
    lat: Number(r.lat),
    lon: Number(r.lon),
  };
}

interface GooglePlace {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
}

/** Business or address search. */
export async function searchPlaces(query: string, limit = 6): Promise<GeoHit[]> {
  const key = process.env["GOOGLE_MAPS_API_KEY"];
  if (key) {
    try {
      const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location",
        },
        body: JSON.stringify({ textQuery: query, maxResultCount: limit }),
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) throw new Error(`[${res.status}] ${(await res.text()).slice(0, 200)}`);
      const json = (await res.json()) as { places?: GooglePlace[] };
      return (json.places ?? [])
        .filter((p) => p.location)
        .map((p) => ({
          id: p.id,
          name: p.displayName?.text ?? p.formattedAddress ?? query,
          address: p.formattedAddress ?? "",
          lat: p.location!.latitude,
          lon: p.location!.longitude,
        }));
    } catch (e) {
      // A key problem (API not enabled, quota hit) must not break the lookup: fall back to the free search.
      console.error(`[geo] Google place search failed, using OpenStreetMap: ${e instanceof Error ? e.message : e}`);
    }
  }

  await osmThrottle();
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: String(limit),
    addressdetails: "1",
    viewbox: BAY_AREA_VIEWBOX,
    bounded: "0",
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { "User-Agent": UA, "Accept-Language": "en" },
  });
  if (!res.ok) throw new Error(`Place search failed [${res.status}]`);
  const rows = (await res.json()) as NominatimRow[];
  return rows.filter((r) => r.lat && r.lon).map(nominatimHit);
}

/** One address to coordinates. */
export async function geocodeOne(address: string): Promise<GeoHit | null> {
  const key = process.env["GOOGLE_MAPS_API_KEY"];
  if (key) {
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${key}`,
    );
    if (!res.ok) throw new Error(`Geocoding failed [${res.status}]`);
    const json = (await res.json()) as {
      results?: { place_id: string; formatted_address: string; geometry: { location: { lat: number; lng: number } } }[];
    };
    const hit = json.results?.[0];
    if (!hit) return null;
    return {
      id: hit.place_id,
      name: address,
      address: hit.formatted_address,
      lat: hit.geometry.location.lat,
      lon: hit.geometry.location.lng,
    };
  }
  const hits = await searchPlaces(address, 1);
  return hits[0] ? { ...hits[0], name: address } : null;
}

/** Driving minutes from one origin to many destinations. null where no route. */
export async function driveMinutes(
  origin: { lat: number; lon: number },
  destinations: { lat: number; lon: number }[],
): Promise<(number | null)[]> {
  const out: (number | null)[] = destinations.map(() => null);
  if (!destinations.length) return out;
  const key = process.env["GOOGLE_MAPS_API_KEY"];
  if (key) {
    const res = await fetch("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "originIndex,destinationIndex,duration,condition",
      },
      body: JSON.stringify({
        origins: [{ waypoint: { location: { latLng: { latitude: origin.lat, longitude: origin.lon } } } }],
        destinations: destinations.map((d) => ({
          waypoint: { location: { latLng: { latitude: d.lat, longitude: d.lon } } },
        })),
        travelMode: "DRIVE",
      }),
    });
    if (!res.ok) throw new Error(`Drive times failed [${res.status}]`);
    const rows = (await res.json()) as { destinationIndex: number; duration?: string; condition?: string }[];
    for (const row of rows) {
      if (row.condition && row.condition !== "ROUTE_EXISTS") continue;
      const seconds = Number(String(row.duration ?? "").replace("s", ""));
      if (Number.isFinite(seconds)) out[row.destinationIndex] = Math.max(1, Math.round(seconds / 60));
    }
    return out;
  }

  const coords = [origin, ...destinations].map((c) => `${c.lon},${c.lat}`).join(";");
  const res = await fetch(
    `https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`,
    { headers: { "User-Agent": UA } },
  );
  if (!res.ok) throw new Error(`Drive times failed [${res.status}]`);
  const json = (await res.json()) as { code: string; durations?: (number | null)[][] };
  if (json.code !== "Ok" || !json.durations?.[0]) return out;
  json.durations[0].slice(1).forEach((seconds, i) => {
    if (typeof seconds === "number") out[i] = Math.max(1, Math.round(seconds / 60));
  });
  return out;
}
