import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EVENT_CATEGORY_META, SOURCE_KIND_META, type SFEvent } from "@/lib/cali.types";

export const Route = createFileRoute("/demo/events")({
  head: () => ({
    meta: [
      { title: "SF events agent demo" },
      {
        name: "description",
        content: "Explore reviewed event suggestions and check details with the organizer.",
      },
    ],
  }),
  component: EventsDemoPage,
});

function fmtDate(d: string | null) {
  if (!d) return "No date found";
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y!, (m ?? 1) - 1, day ?? 1)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

async function loadSnapshot() {
 const { data, error } = await supabase.from("events").select("*").eq("status","live").order("start_date",{ascending:true,nullsFirst:false}).limit(60);
 if(error) throw new Error("Could not load events.");
 return { events:(data??[]) as SFEvent[] };
}

function EventsDemoPage() {
  const [events, setEvents] = useState<SFEvent[]>([]);
  const [state, setState] = useState<"loading" | "ready">("loading");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    loadSnapshot()
      .then(({ events }) => {
        setEvents(events);
        setState("ready");
      })
      .catch(() => {setState("ready");setNotice("Could not load events. Please refresh the page.");});
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, SFEvent[]>();
    for (const e of events) {
      const key = e.start_date ?? "undated";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    }
    return [...map.entries()].sort(([a], [b]) => (a === "undated" ? 1 : b === "undated" ? -1 : a.localeCompare(b)));
  }, [events]);

  return (
    <main className="min-h-screen bg-background pb-16">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <h1 className="mr-auto truncate text-lg font-bold text-ink">SF events agent</h1>
          <Link to="/auth" className="grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background">
            Make your own map
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 pt-4">
        <section className="rounded-2xl border p-4"><h1 className="text-xl font-bold">SF event picks</h1><p className="mt-2 text-sm">Reviewed suggestions from the Unreel team. Check dates, availability and prices with the organizer. Updates are managed by the team.</p>{notice && <p role="status">{notice}</p>}</section>

        <div className="mt-4">
          {state === "loading" && <p className="text-sm text-muted-foreground">Loading…</p>}
          {state === "ready" && events.length === 0 && (
            <p className="text-sm text-muted-foreground">No reviewed events yet. Check back later.</p>
          )}
          {grouped.map(([date, list]) => (
            <div key={date} className="mt-4">
              <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{fmtDate(date === "undated" ? null : date)}</h2>
              <div className="mt-2 grid gap-2">
                {list.map((e) => {
                  const cat = EVENT_CATEGORY_META[e.category] ?? { label: e.category, emoji: "📍" };
                  const src = SOURCE_KIND_META[e.source_kind ?? "web"] ?? { label: e.source_kind ?? "Web", emoji: "🌐" };
                  return (
                    <a
                      key={e.id}
                      href={e.url ?? undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-2xl border border-border bg-card p-3 hover:border-ink/30"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-lg leading-none">{cat.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{e.name}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {[e.venue, e.cost].filter(Boolean).join(" · ") || "Details on source page"}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                          {src.emoji} {src.label}
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
