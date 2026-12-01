import { adminDb, vendorFetch, readVendorJson } from "@/lib/security.server";
// Free beta: no Google Maps or routing requests, even when old keys remain in env.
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

export function geoProvider(): "osm" {
  return "osm";
}

async function osmThrottle() {
  if (process.env["ALLOW_PUBLIC_NOMINATIM"] !== "true")
    throw new Error("Public place search is being configured. Please try later.");
  const slot = await adminDb.rpc("reserve_osm_slot");
  if (slot.error) throw new Error("Search is busy. Please try again shortly.");
  if (slot.data > 0) await new Promise((resolve) => setTimeout(resolve, slot.data));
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

/** User-submitted public venue search only. No autocomplete or bulk/private queries. */
export async function searchPlaces(query: string, limit = 6): Promise<GeoHit[]> {
  const cacheKey = `${limit}:${query.trim().toLowerCase()}`;
  const cached = await adminDb
    .from("geocode_cache")
    .select("result")
    .eq("key", cacheKey)
    .gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString())
    .maybeSingle();
  if (cached.error) throw new Error("Place search is temporarily unavailable.");
  if (cached.data) return cached.data.result as GeoHit[];
  await osmThrottle();
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: String(limit),
    addressdetails: "1",
    viewbox: BAY_AREA_VIEWBOX,
    bounded: "0",
  });
  const res = await vendorFetch(`${process.env["NOMINATIM_SEARCH_URL"] || "https://nominatim.openstreetmap.org/search"}?${params}`, {
    headers: { "User-Agent": UA, "Accept-Language": "en" },
  });
  if (!res.ok) throw new Error(`Place search failed [${res.status}]`);
  const rows = (await readVendorJson(res)) as NominatimRow[];
  const hits = rows.filter((r) => r.lat && r.lon).map(nominatimHit);
  await adminDb
    .from("geocode_cache")
    .upsert({ key: cacheKey, result: hits, created_at: new Date().toISOString() });
  return hits;
}

/** Private addresses, bulk geocoding and route matrices are unavailable in the free beta. */
export async function geocodeOne(_address: string): Promise<GeoHit | null> {
  throw new Error("Bulk address lookup is unavailable. Search for one public venue at a time.");
}
export async function driveMinutes(
  _origin: { lat: number; lon: number },
  _destinations: { lat: number; lon: number }[],
): Promise<(number | null)[]> {
  throw new Error("Driving estimates are unavailable. Open the place in Maps for directions.");
}
