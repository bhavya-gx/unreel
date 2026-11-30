import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  DATE_TYPE_META,
  EVENT_CATEGORY_META,
  SOURCE_KIND_META,
  type Anchor,
  type SFEvent,
} from "@/lib/cali.types";
import { reviewEvent } from "@/lib/events.functions";
import { EventSourcesPanel } from "@/components/EventSourcesPanel";
import { fetchRsvps, setRsvpStep, RSVP_STEPS, stepsDone, type Rsvp } from "@/lib/events.rsvp";
import { downloadIcs, googleCalendarUrl } from "@/lib/events.calendar";
import { haversine, driveEstimateMin } from "@/lib/itinerary";

const WINDOW_START = "2026-08-14";
const WINDOW_END = "2026-09-14";

function fmt(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y!, (m ?? 1) - 1, day ?? 1)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function dateLabel(e: SFEvent) {
  if (!e.start_date) return DATE_TYPE_META[e.date_type]?.label ?? "Check calendar";
  if (e.end_date && e.end_date !== e.start_date) return `${fmt(e.start_date)} to ${fmt(e.end_date)}`;
  return fmt(e.start_date);
}

function timeLabel(t: string) {
  const [h, m] = t.split(":").map(Number);
  const hour = h ?? 0;
  const suffix = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return m ? `${h12}:${String(m).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
}

function inWindow(e: SFEvent) {
  if (!e.start_date) return false;
  return e.start_date >= WINDOW_START && e.start_date <= WINDOW_END;
}

function isNew(e: SFEvent) {
  return Date.now() - new Date(e.first_seen_at ?? 0).getTime() < 7 * 24 * 3600 * 1000;
}

type Tab = "all" | "window" | "new" | "planned" | string;

export function EventsSection({
  events: allEvents,
  anchor,
}: {
  events: SFEvent[];
  anchor: Anchor | null;
}) {
  const [tab, setTab] = useState<Tab>("all");
  const qc = useQueryClient();
  const review = useServerFn(reviewEvent);

  const { data: rsvps } = useQuery({ queryKey: ["event-rsvps"], queryFn: fetchRsvps });
  const rsvpBy = useMemo(() => {
    const m = new Map<string, Rsvp>();
    (rsvps ?? []).forEach((r) => m.set(r.event_id, r));
    return m;
  }, [rsvps]);

  const toggleStep = async (e: SFEvent, step: (typeof RSVP_STEPS)[number]["key"], value: boolean) => {
    await setRsvpStep(e.id, step, value);
    void qc.invalidateQueries({ queryKey: ["event-rsvps"] });
  };

  const travel = (e: SFEvent) => {
    if (!anchor || e.lat == null || e.lon == null) return null;
    return driveEstimateMin(haversine({ lat: anchor.lat, lon: anchor.lon }, { lat: e.lat, lon: e.lon }));
  };

  const directionsUrl = (e: SFEvent) => {
    const dest = `${e.venue ?? e.name}, ${e.address ?? ""} San Francisco, CA`.replace(/\s+/g, " ").trim();
    const u = new URL("https://www.google.com/maps/dir/");
    u.searchParams.set("api", "1");
    u.searchParams.set("destination", dest);
    if (anchor) u.searchParams.set("origin", anchor.address);
    u.searchParams.set("travelmode", "driving");
    return u.toString();
  };


  // Auto-found events that have already passed drop off; hand-picked entries always stay.
  const todayISO = new Date().toISOString().slice(0, 10);
  const events = useMemo(
    () =>
      allEvents.filter(
        (e) =>
          e.status !== "pending_review" &&
          (e.curated || !e.start_date || (e.end_date ?? e.start_date) >= todayISO),
      ),
    [allEvents, todayISO],
  );
  const pending = useMemo(
    () => allEvents.filter((e) => e.status === "pending_review"),
    [allEvents],
  );

  const cats = useMemo(() => {
    const keys = Array.from(new Set(events.map((e) => e.category)));
    return keys.map((k) => ({ key: k, ...(EVENT_CATEGORY_META[k] ?? { label: k, emoji: "📌" }) }));
  }, [events]);

  const shown = useMemo(() => {
    const list =
      tab === "all"
        ? events
        : tab === "window"
          ? events.filter(inWindow)
          : tab === "new"
            ? events.filter(isNew)
            : tab === "planned"
              ? events.filter((e) => stepsDone(rsvpBy.get(e.id)) > 0)
              : events.filter((e) => e.category === tab);
    return [...list].sort((a, b) => {
      if (a.start_date && b.start_date) return a.start_date.localeCompare(b.start_date);
      if (a.start_date) return -1;
      if (b.start_date) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [events, tab, rsvpBy]);

  if (!allEvents.length) return null;

  const chip = (key: Tab, label: string) => (
    <button
      key={key}
      onClick={() => setTab(key)}
      aria-pressed={tab === key}
      className={`min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
        tab === key ? "border-ink bg-ink text-background" : "border-border bg-card text-ink"
      }`}
    >
      {label}
    </button>
  );

  const decide = async (id: string, decision: "approve" | "discard") => {
    await review({ data: { id, decision } });
    toast.success(decision === "approve" ? "Added to the calendar" : "Discarded");
    void qc.invalidateQueries();
  };

  const newCount = events.filter(isNew).length;
  const plannedCount = events.filter((e) => stepsDone(rsvpBy.get(e.id)) > 0).length;

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold tracking-tight text-ink">Events &amp; experiences</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        Auto-refreshed each morning - concerts, conferences, AI meetups, free street fairs and
        evergreen spots
      </p>

      <EventSourcesPanel />

      {pending.length > 0 && (
        <div className="mt-4 rounded-3xl border border-verdict-confirm/40 bg-verdict-confirm/8 p-4">
          <h3 className="text-sm font-semibold text-ink">
            Needs a look ({pending.length}) - found on Instagram
          </h3>
          <ul className="mt-2 space-y-2">
            {pending.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{e.name}</p>
                  <p className="truncate text-[0.65rem] text-muted-foreground">
                    {[e.start_date ?? "no date", e.venue].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {e.source_post_url && (
                    <a
                      href={e.source_post_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center rounded-full border border-border px-3 text-[0.65rem] font-semibold text-ink"
                    >
                      Post
                    </a>
                  )}
                  <button
                    onClick={() => void decide(e.id, "approve")}
                    className="min-h-9 rounded-full bg-ink px-3 text-[0.65rem] font-semibold text-background"
                  >
                    Keep
                  </button>
                  <button
                    onClick={() => void decide(e.id, "discard")}
                    className="min-h-9 rounded-full border border-border px-3 text-[0.65rem] font-semibold text-ink"
                  >
                    Drop
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {chip("all", `All ${events.length}`)}
        {chip("window", `In window ${events.filter(inWindow).length}`)}
        {plannedCount > 0 && chip("planned", `📝 My list ${plannedCount}`)}
        {newCount > 0 && chip("new", `✨ New this week ${newCount}`)}
        {cats.map((c) => chip(c.key, `${c.emoji} ${c.label}`))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <button
          onClick={() => {
            const dated = shown.filter((e) => e.start_date);
            if (!dated.length) {
              toast.error("Nothing dated to export here");
              return;
            }
            downloadIcs(dated, `sf-events-${tab}`);
            toast.success(`${dated.length} events exported to calendar`);
          }}
          className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-ink"
        >
          📆 Export these to calendar
        </button>
        {plannedCount > 0 && (
          <button
            onClick={() => {
              const mine = events.filter((e) => e.start_date && stepsDone(rsvpBy.get(e.id)) > 0);
              downloadIcs(mine, "sf-my-events");
              toast.success(`${mine.length} saved events exported`);
            }}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-ink"
          >
            📝 Export my list
          </button>
        )}
      </div>


      <p className="sr-only" aria-live="polite">{`${shown.length} entries`}</p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((e) => {
          const meta = DATE_TYPE_META[e.date_type] ?? DATE_TYPE_META["evergreen"]!;
          return (
            <li key={e.id} className="rounded-3xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold leading-snug text-ink">
                  {EVENT_CATEGORY_META[e.category]?.emoji ?? "📌"} {e.name}
                </h3>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${meta.className}`}>
                  {meta.label}
                </span>
              </div>

              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.65rem] font-semibold text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5">
                  {SOURCE_KIND_META[e.source_kind]?.emoji ?? "🌐"}{" "}
                  {SOURCE_KIND_META[e.source_kind]?.label ?? e.source_kind}
                </span>
                {isNew(e) && (
                  <span className="rounded-full bg-verdict-go/12 px-2 py-0.5 text-verdict-go">
                    ✨ new
                  </span>
                )}
              </p>


              <p className="mt-1.5 text-xs font-semibold text-ink">
                🗓️ {dateLabel(e)}
                {e.start_time && <span className="ml-1.5">· {timeLabel(e.start_time)}</span>}
                {inWindow(e) && <span className="ml-2 font-normal text-verdict-go">in window</span>}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                📍 {[e.venue, e.neighborhood].filter(Boolean).join(" · ")}
              </p>
              {e.address && <p className="text-xs text-muted-foreground">{e.address}</p>}
              {travel(e) !== null && anchor && (
                <p className="mt-0.5 text-xs font-semibold text-ink">
                  🚗 ~{travel(e)} min from {anchor.label}
                </p>
              )}
              {(e.cost ?? e.price) && (
                <p className="mt-0.5 text-xs text-muted-foreground">💸 {e.cost ?? e.price}</p>
              )}
              {e.relevance && <p className="mt-2 text-xs leading-relaxed text-ink/80">{e.relevance}</p>}
              {e.notes && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{e.notes}</p>}

              <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={`RSVP checklist for ${e.name}`}>
                {RSVP_STEPS.map((s) => {
                  const on = Boolean(rsvpBy.get(e.id)?.[s.key]);
                  return (
                    <button
                      key={s.key}
                      onClick={() => void toggleStep(e, s.key, !on)}
                      aria-pressed={on}
                      className={`inline-flex min-h-9 items-center rounded-full border px-3 text-[0.7rem] font-semibold transition ${
                        on
                          ? "border-transparent bg-verdict-go text-white"
                          : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      {on ? "✓" : s.emoji} {s.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {e.url && (
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-xs font-semibold text-ink"
                  >
                    Open {e.source ? `· ${e.source}` : "link"}
                  </a>
                )}
                {(e.address || e.venue) && (
                  <a
                    href={directionsUrl(e)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-xs font-semibold text-ink"
                  >
                    Directions{anchor ? ` from ${anchor.label}` : ""}
                  </a>
                )}
                {e.start_date && (
                  <>
                    <a
                      href={googleCalendarUrl(e) ?? "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-xs font-semibold text-ink"
                    >
                      📅 Google Cal
                    </a>
                    <button
                      onClick={() => downloadIcs([e], e.name.slice(0, 40))}
                      className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-xs font-semibold text-ink"
                    >
                      ⬇️ .ics
                    </button>
                  </>
                )}
              </div>

            </li>
          );
        })}
      </ul>
    </section>
  );
}
