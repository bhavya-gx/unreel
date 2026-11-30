/** Geocoding for event venues via OpenStreetMap Nominatim (no key, 1 request/second). */

type Row = { id: string; name: string; venue: string | null; address: string | null; neighborhood: string | null };

function queryFor(row: Row) {
  const parts = [row.address, row.venue, row.neighborhood].filter(Boolean);
  if (!parts.length) return null;
  return `${parts.join(", ")}, San Francisco, CA`;
}

async function lookup(q: string): Promise<{ lat: number; lon: number } | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", q);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");
  // Bay Area viewbox keeps stray matches out.
  url.searchParams.set("viewbox", "-122.60,37.95,-121.80,37.20");
  url.searchParams.set("bounded", "1");

  const res = await fetch(url, {
    headers: { "User-Agent": "sf-finder.lovable.app event geocoder", Accept: "application/json" },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as Array<{ lat: string; lon: string }>;
  const hit = json[0];
  if (!hit) return null;
  const lat = Number(hit.lat);
  const lon = Number(hit.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
}

/** Fills coordinates for events that do not have them yet. Returns how many were resolved. */
export async function geocodePendingEvents(limit = 25) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("events")
    .select("id, name, venue, address, neighborhood")
    .is("lat", null)
    .is("geocoded_at", null)
    .neq("status", "discarded")
    .limit(limit);

  const rows = (data ?? []) as Row[];
  let resolved = 0;

  for (const row of rows) {
    const q = queryFor(row);
    let hit: { lat: number; lon: number } | null = null;
    if (q) {
      try {
        hit = await lookup(q);
      } catch {
        hit = null;
      }
      // Nominatim asks for at most one request per second.
      await new Promise((r) => setTimeout(r, 1100));
    }
    if (hit) resolved += 1;
    await supabaseAdmin
      .from("events")
      .update({ lat: hit?.lat ?? null, lon: hit?.lon ?? null, geocoded_at: new Date().toISOString() })
      .eq("id", row.id);
  }

  return { checked: rows.length, resolved };
}
