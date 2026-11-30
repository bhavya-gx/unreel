import { supabase } from "@/integrations/supabase/client";
import type { Anchor, Place } from "@/lib/cali.types";

export interface Stop {
  id: string;
  place_id: number;
  position: number;
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function fetchStops(): Promise<Stop[]> {
  const { data, error } = await supabase
    .from("itinerary_stops")
    .select("id, place_id, position")
    .eq("plan_day", today())
    .order("position");
  if (error) throw error;
  return (data ?? []) as Stop[];
}

export async function addStop(placeId: number) {
  const stops = await fetchStops();
  if (stops.some((s) => s.place_id === placeId)) return;
  const { error } = await supabase
    .from("itinerary_stops")
    .insert({ place_id: placeId, plan_day: today(), position: stops.length });
  if (error) throw error;
}

export async function removeStop(id: string) {
  const { error } = await supabase.from("itinerary_stops").delete().eq("id", id);
  if (error) throw error;
}

export async function clearPlan() {
  const { error } = await supabase.from("itinerary_stops").delete().eq("plan_day", today());
  if (error) throw error;
}

export async function saveOrder(ids: string[]) {
  await Promise.all(
    ids.map((id, i) => supabase.from("itinerary_stops").update({ position: i }).eq("id", id)),
  );
}

/** Great-circle distance in km. */
export function haversine(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough city-driving estimate: ~23 km/h door to door plus a small buffer. */
export function driveEstimateMin(km: number) {
  return Math.max(3, Math.round((km / 23) * 60 + 3));
}

/** Nearest-neighbour ordering starting from the chosen anchor. */
export function optimizeOrder(stops: Stop[], places: Place[], start: Anchor | null): Stop[] {
  const byId = new Map(places.map((p) => [p.id, p]));
  const pool = stops.filter((s) => byId.has(s.place_id));
  const out: Stop[] = [];
  let cur: { lat: number; lon: number } | null = start ? { lat: start.lat, lon: start.lon } : null;
  while (pool.length) {
    let best = 0;
    if (cur) {
      let bestD = Infinity;
      pool.forEach((s, i) => {
        const p = byId.get(s.place_id)!;
        const d = haversine(cur!, p);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
    }
    const [picked] = pool.splice(best, 1);
    out.push(picked!);
    const p = byId.get(picked!.place_id)!;
    cur = { lat: p.lat, lon: p.lon };
  }
  return out;
}

export interface Leg {
  from: string;
  to: string;
  minutes: number;
}

export function legs(orderedPlaces: Place[], start: Anchor | null): Leg[] {
  const out: Leg[] = [];
  let prev: { name: string; lat: number; lon: number } | null = start
    ? { name: start.label, lat: start.lat, lon: start.lon }
    : null;
  for (const p of orderedPlaces) {
    if (prev) out.push({ from: prev.name, to: p.name, minutes: driveEstimateMin(haversine(prev, p)) });
    prev = { name: p.name, lat: p.lat, lon: p.lon };
  }
  return out;
}

export function googleMapsDirUrl(orderedPlaces: Place[], start: Anchor | null): string {
  if (!orderedPlaces.length) return "https://www.google.com/maps";
  const q = (p: Place) => `${p.name}, ${p.addr}`;
  const destination = q(orderedPlaces[orderedPlaces.length - 1]!);
  const waypoints = orderedPlaces.slice(0, -1).map(q);
  const params = new URLSearchParams({ api: "1", destination, travelmode: "driving" });
  if (start) params.set("origin", start.address);
  if (waypoints.length) params.set("waypoints", waypoints.join("|"));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function googleMapsPlaceUrl(place: Place) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.addr}`)}`;
}

export function googleMapsFromAnchorUrl(place: Place, anchor: Anchor) {
  const params = new URLSearchParams({
    api: "1",
    origin: anchor.address,
    destination: `${place.name}, ${place.addr}`,
    travelmode: "driving",
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function planText(orderedPlaces: Place[], start: Anchor | null) {
  const head = start ? `Start: ${start.label} - ${start.address}` : "Today's plan";
  return [head, ...orderedPlaces.map((p, i) => `${i + 1}. ${p.emoji} ${p.name} - ${p.addr}`)].join("\n");
}
