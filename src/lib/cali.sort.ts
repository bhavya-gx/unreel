import type { Category, Place } from "@/lib/cali.types";

export type SortKey = "az" | "usf" | "home" | "category";

export const SORT_OPTIONS: { key: SortKey; label: string; short: string }[] = [
  { key: "az", label: "A → Z", short: "A→Z" },
  { key: "usf", label: "Closest to USF 🎓", short: "USF" },
  { key: "home", label: "Closest to home 🏠", short: "Home" },
  { key: "category", label: "By category", short: "Category" },
];

/** Parse "6–11 min", "12 min", "1h 30m – 2h", "3h 20m" into minutes (lowest of a range). */
export function driveMinutes(value: string | null | undefined): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const first = value.split(/[– - -]/)[0] ?? value;
  const hours = /(\d+(?:\.\d+)?)\s*h/i.exec(first);
  const mins = /(\d+)\s*m/i.exec(first);
  let total = 0;
  if (hours) total += parseFloat(hours[1]!) * 60;
  if (mins) total += parseInt(mins[1]!, 10);
  if (!hours && !mins) {
    const bare = /(\d+)/.exec(first);
    if (bare) total = parseInt(bare[1]!, 10);
  }
  return total || Number.POSITIVE_INFINITY;
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" });

export function sortPlaces(places: Place[], sort: SortKey, categories: Category[]): Place[] {
  const order = new Map(categories.map((c, i) => [c.key, c.sort_order ?? i]));
  const list = [...places];
  switch (sort) {
    case "usf":
      return list.sort((a, b) => driveMinutes(a.drive_usf) - driveMinutes(b.drive_usf) || byName(a, b));
    case "home":
      return list.sort((a, b) => driveMinutes(a.drive_dia) - driveMinutes(b.drive_dia) || byName(a, b));
    case "category":
      return list.sort(
        (a, b) => (order.get(a.cat) ?? 99) - (order.get(b.cat) ?? 99) || byName(a, b),
      );
    default:
      return list.sort(byName);
  }
}

/** Beyond-SF lists have no categories or anchor drive times, so distance sorts fall back sensibly. */
export function sortSimple<T extends { name: string; drive?: string | null }>(items: T[], sort: SortKey): T[] {
  const list = [...items];
  if ((sort === "usf" || sort === "home") && list.some((i) => i.drive)) {
    return list.sort((a, b) => driveMinutes(a.drive) - driveMinutes(b.drive) || byName(a, b));
  }
  return list.sort(byName);
}
