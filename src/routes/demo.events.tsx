import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { EVENT_CATEGORY_META, SOURCE_KIND_META, type SFEvent } from "@/lib/cali.types";
import { requestPublicEventsRefresh } from "@/lib/events.public.functions";

export const Route = createFileRoute("/demo/events")({
  head: () => ({
    meta: [
      { title: "SF events agent demo" },
      {
        name: "description",
        content: "Try the agent that reads Luma, Eventbrite and web pages and turns them into a live SF events list.",
      },
    ],
  }),
  component: EventsDemoPage,
});

type LastRun = { created_at: string; items_added: number; items_found: number };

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

function timeAgo(iso: string | null) {
  if (!iso) return "never";
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.round(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  return `${Math.round(hr / 24)} days ago`;
}

async function loadSnapshot() {
  const [{ data: events }, { data: runs }] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("status", "live")
      .order("start_date", { ascending: true, nullsFirst: false })
      .limit(60),
    supabase.from("event_ingest_runs").select("created_at, items_added, items_found").order("created_at", { ascending: false }).limit(1),
  ]);
  return { events: (events ?? []) as SFEvent[], lastRun: (runs?.[0] ?? null) as LastRun | null };
}

function EventsDemoPage() {
  const refresh = useServerFn(requestPublicEventsRefresh);
  const [events, setEvents] = useState<SFEvent[]>([]);
  const [lastRun, setLastRun] = useState<LastRun | null>(null);
  const [state, setState] = useState<"loading" | "ready">("loading");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    loadSnapshot()
      .then(({ events, lastRun }) => {
        setEvents(events);
        setLastRun(lastRun);
        setState("ready");
      })
      .catch(() => setState("ready"));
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

  const runAgent = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await refresh();
      if (result.state === "not_configured") {
        setNotice("The agent isn't wired up with API keys yet, check back soon.");
      } else if (result.state === "throttled") {
        setLastRun(result.lastRun);
        setNotice(`Already checked recently. Next check available around ${new Date(result.nextAvailableAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.`);
      } else {
        setNotice(`Done. Found ${result.found}, added ${result.added} new.`);
        const snap = await loadSnapshot();
        setEvents(snap.events);
        setLastRun(snap.lastRun);
      }
    } catch {
      setNotice("Something went wrong running the agent, try again in a bit.");
    } finally {
      setBusy(false);
    }
  };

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
        <section className="rounded-3xl border border-border bg-card p-4">
          <p className="text-sm text-ink">
            This agent reads Luma, Eventbrite and event-listing pages, works out which posts are real San Francisco
            events, and adds them below. It runs on a shared cooldown, so your click may show cached results if
            someone tested it recently.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={runAgent}
              disabled={busy}
              className="min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60"
            >
              {busy ? "Running…" : "Run the agent now"}
            </button>
            <span className="text-xs text-muted-foreground">Last checked {timeAgo(lastRun?.created_at ?? null)}</span>
          </div>
          {notice && <p className="mt-2 text-xs font-medium text-ink">{notice}</p>}
        </section>

        <div className="mt-4">
          {state === "loading" && <p className="text-sm text-muted-foreground">Loading…</p>}
          {state === "ready" && events.length === 0 && (
            <p className="text-sm text-muted-foreground">No events yet. Run the agent above to pull the first batch.</p>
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
