import type { SFEvent } from "@/lib/cali.types";

function esc(v: string) {
  return v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function stamp(date: string, time: string | null) {
  const compact = date.replace(/-/g, "");
  if (!time) return { value: compact, allDay: true };
  const [h, m] = time.split(":");
  return { value: `${compact}T${(h ?? "09").padStart(2, "0")}${(m ?? "00").padStart(2, "0")}00`, allDay: false };
}

function addDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

function addHours(value: string, hours: number) {
  const y = value.slice(0, 4);
  const mo = value.slice(4, 6);
  const d = value.slice(6, 8);
  const h = value.slice(9, 11);
  const mi = value.slice(11, 13);
  const dt = new Date(Date.UTC(+y, +mo - 1, +d, +h + hours, +mi));
  return `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, "0")}${String(
    dt.getUTCDate(),
  ).padStart(2, "0")}T${String(dt.getUTCHours()).padStart(2, "0")}${String(dt.getUTCMinutes()).padStart(
    2,
    "0",
  )}00`;
}

function vevent(e: SFEvent) {
  if (!e.start_date) return null;
  const start = stamp(e.start_date, e.start_time);
  const lines = [
    "BEGIN:VEVENT",
    `UID:${e.id}@sf-finder.lovable.app`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `SUMMARY:${esc(e.name)}`,
  ];

  if (start.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${start.value}`);
    lines.push(`DTEND;VALUE=DATE:${addDay(e.end_date ?? e.start_date)}`);
  } else {
    // Times on the page are local San Francisco times.
    lines.push(`DTSTART;TZID=America/Los_Angeles:${start.value}`);
    lines.push(`DTEND;TZID=America/Los_Angeles:${addHours(start.value, 2)}`);
  }

  const location = [e.venue, e.address, e.neighborhood].filter(Boolean).join(", ");
  if (location) lines.push(`LOCATION:${esc(location)}`);

  const desc = [e.relevance, e.notes, e.cost ?? e.price, e.url].filter(Boolean).join("\n");
  if (desc) lines.push(`DESCRIPTION:${esc(desc)}`);
  if (e.url) lines.push(`URL:${e.url}`);

  lines.push("END:VEVENT");
  return lines.join("\r\n");
}

export function buildIcs(events: SFEvent[]) {
  const body = events.map(vevent).filter(Boolean).join("\r\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SF//Events//EN", "CALSCALE:GREGORIAN", body, "END:VCALENDAR"]
    .filter(Boolean)
    .join("\r\n");
}

export function downloadIcs(events: SFEvent[], filename: string) {
  const blob = new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** One-click add for a single event in Google Calendar. */
export function googleCalendarUrl(e: SFEvent) {
  if (!e.start_date) return null;
  const start = stamp(e.start_date, e.start_time);
  const dates = start.allDay
    ? `${start.value}/${addDay(e.end_date ?? e.start_date)}`
    : `${start.value}/${addHours(start.value, 2)}`;
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", e.name);
  u.searchParams.set("dates", dates);
  u.searchParams.set("ctz", "America/Los_Angeles");
  const location = [e.venue, e.address, e.neighborhood].filter(Boolean).join(", ");
  if (location) u.searchParams.set("location", `${location}, San Francisco, CA`);
  const details = [e.relevance, e.notes, e.url].filter(Boolean).join("\n");
  if (details) u.searchParams.set("details", details);
  return u.toString();
}
