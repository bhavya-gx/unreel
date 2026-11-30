import type { Place } from "@/lib/cali.types";
import { driveMinutes } from "@/lib/cali.sort";

export interface Filters {
  verdict: string | null;
  minRating: number | null;
  price: string | null;
  maxDrive: number | null;
  visited: "yes" | "no" | null;
}

export const EMPTY_FILTERS: Filters = {
  verdict: null,
  minRating: null,
  price: null,
  maxDrive: null,
  visited: null,
};

export function activeFilterCount(f: Filters) {
  return Object.values(f).filter((v) => v !== null).length;
}

export function priceOptions(places: Place[]) {
  return Array.from(new Set(places.map((p) => p.price).filter((p): p is string => Boolean(p)))).sort();
}

export function applyFilters(
  places: Place[],
  f: Filters,
  opts: { base: "usf" | "home"; visitedIds: number[] },
): Place[] {
  return places.filter((p) => {
    if (f.verdict && p.verdict !== f.verdict) return false;
    if (f.minRating !== null) {
      const r = parseFloat(p.rating ?? "");
      if (!Number.isFinite(r) || r < f.minRating) return false;
    }
    if (f.price && p.price !== f.price) return false;
    if (f.maxDrive !== null) {
      const mins = driveMinutes(opts.base === "usf" ? p.drive_usf : p.drive_dia);
      if (!(mins <= f.maxDrive)) return false;
    }
    if (f.visited === "yes" && !opts.visitedIds.includes(p.id)) return false;
    if (f.visited === "no" && opts.visitedIds.includes(p.id)) return false;
    return true;
  });
}

/** Stable per-day hash so the pick only changes when the date does. */
function daySeed(date = new Date()): number {
  const key = date.toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Today's rotating recommendation: prefers unvisited, strong-verdict places. */
export function todaysPick(places: Place[], visitedIds: number[]): Place | null {
  if (!places.length) return null;
  const rank = (p: Place) => (visitedIds.includes(p.id) ? 0 : 1) * 2 + (p.verdict === "go" ? 1 : 0);
  const best = Math.max(...places.map(rank));
  const pool = places.filter((p) => rank(p) === best).sort((a, b) => a.id - b.id);
  return pool[daySeed() % pool.length] ?? null;
}

export function surprisePick(places: Place[]): Place | null {
  if (!places.length) return null;
  return places[Math.floor(Math.random() * places.length)] ?? null;
}
