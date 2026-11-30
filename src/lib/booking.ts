import type { Place } from "@/lib/cali.types";

export interface BookingAction {
  label: string;
  href: string;
  primary?: boolean;
}

const q = (s: string) => encodeURIComponent(s);

/**
 * "Smart" booking: pick the booking surfaces that actually make sense for the
 * category instead of dumping every link on every place.
 */
export function bookingActions(place: Place): BookingAction[] {
  const term = `${place.name} ${place.addr}`;
  const table: BookingAction[] = [
    { label: "Reserve on OpenTable", href: `https://www.opentable.com/s?term=${q(place.name)}&covers=2`, primary: true },
    { label: "Find it on Resy", href: `https://resy.com/cities/san-francisco-ca?query=${q(place.name)}` },
  ];

  switch (place.cat) {
    case "food":
      return table;
    case "bar":
      return [
        { label: "Book a table", href: `https://www.opentable.com/s?term=${q(place.name)}&covers=2`, primary: true },
        { label: "Check tonight's hours", href: `https://www.google.com/search?q=${q(`${term} hours tonight`)}` },
      ];
    case "act":
      return [
        { label: "Book tickets", href: `https://www.google.com/search?q=${q(`${place.name} tickets book online`)}`, primary: true },
        { label: "See today's availability", href: `https://www.google.com/search?q=${q(`${term} opening hours today`)}` },
      ];
    case "shop":
      return [
        { label: "Check hours", href: `https://www.google.com/search?q=${q(`${term} opening hours`)}`, primary: true },
      ];
    default:
      return table;
  }
}

/** A short, human suggestion for when to book, derived from the place's own notes. */
export function bookingHint(place: Place): string {
  if (place.when) return place.when;
  if (place.cat === "food") return "Weeknights are easiest - weekends book out days ahead";
  if (place.cat === "bar") return "Go after 7pm; earlier if you want a seat";
  return "Check hours before heading over";
}
