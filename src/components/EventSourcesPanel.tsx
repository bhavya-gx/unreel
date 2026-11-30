import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  addEventSource,
  getEventSources,
  refreshEventsNow,
  removeEventSource,
  toggleEventSource,
} from "@/lib/events.functions";
import { SOURCE_KIND_META } from "@/lib/cali.types";

function ago(iso: string | null) {
  if (!iso) return "never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 1440)}d ago`;
}

export function EventSourcesPanel() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("luma");
  const [label, setLabel] = useState("");
  const [handle, setHandle] = useState("");

  const qc = useQueryClient();
  const fetchSources = useServerFn(getEventSources);
  const refresh = useServerFn(refreshEventsNow);
  const toggle = useServerFn(toggleEventSource);
  const add = useServerFn(addEventSource);
  const remove = useServerFn(removeEventSource);

  const { data } = useQuery({ queryKey: ["event-sources"], queryFn: () => fetchSources() });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["event-sources"] });
    void qc.invalidateQueries({ queryKey: ["cali-data"] });
    void qc.invalidateQueries();
  };

  const refreshMut = useMutation({
    mutationFn: () => refresh(),
    onSuccess: (r) => {
      toast.success(`Refreshed - ${r.added} new, ${r.updated} still on, ${r.skipped} skipped`);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const lastRun = data?.runs?.[0];

  return (
    <section className="mt-4 rounded-3xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">Auto-updating feed</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Runs every morning at 7:00 · last run {ago(lastRun?.created_at ?? null)}
            {lastRun ? ` · +${lastRun.items_added} new` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => refreshMut.mutate()}
            disabled={refreshMut.isPending}
            className="min-h-11 rounded-full bg-ink px-4 text-xs font-semibold text-background disabled:opacity-60"
          >
            {refreshMut.isPending ? "Checking sources…" : "Refresh now"}
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="min-h-11 rounded-full border border-border px-4 text-xs font-semibold text-ink"
          >
            Watchlist {data?.sources?.length ? `(${data.sources.length})` : ""}
          </button>
        </div>
      </div>

      {data && !data.instagramReady && (
        <p className="mt-2 rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground">
          📸 Instagram accounts are on the watchlist but paused - connect the Apify scraper to switch
          them on.
        </p>
      )}

      {open && (
        <div className="mt-3 space-y-2">
          <ul className="space-y-1.5">
            {(data?.sources ?? []).map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    {SOURCE_KIND_META[s.kind]?.emoji ?? "🌐"} {s.label}
                  </p>
                  <p className="truncate text-[0.65rem] text-muted-foreground">
                    {s.handle} · checked {ago(s.last_run_at)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    onClick={async () => {
                      await toggle({ data: { id: s.id, enabled: !s.enabled } });
                      invalidate();
                    }}
                    aria-pressed={s.enabled}
                    className={`min-h-9 rounded-full px-3 text-[0.65rem] font-semibold ${
                      s.enabled ? "bg-ink text-background" : "border border-border text-ink"
                    }`}
                  >
                    {s.enabled ? "On" : "Off"}
                  </button>
                  <button
                    onClick={async () => {
                      await remove({ data: { id: s.id } });
                      invalidate();
                    }}
                    aria-label={`Remove ${s.label}`}
                    className="min-h-9 rounded-full border border-border px-3 text-[0.65rem] font-semibold text-ink"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2 pt-1">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              aria-label="Source type"
              className="min-h-11 rounded-full border border-border bg-card px-3 text-xs font-semibold text-ink"
            >
              <option value="luma">Luma</option>
              <option value="eventbrite">Eventbrite</option>
              <option value="web">Web page</option>
              <option value="instagram">Instagram</option>
            </select>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Name"
              className="min-h-11 flex-1 rounded-full border border-border bg-card px-3.5 text-xs text-ink"
            />
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder={kind === "instagram" ? "handle" : "https://…"}
              className="min-h-11 flex-[2] rounded-full border border-border bg-card px-3.5 text-xs text-ink"
            />
            <button
              onClick={async () => {
                if (!label.trim() || !handle.trim()) return;
                try {
                  await add({
                    data: {
                      kind: kind as "luma" | "eventbrite" | "web" | "instagram",
                      label: label.trim(),
                      handle: handle.trim(),
                    },
                  });
                  setLabel("");
                  setHandle("");
                  invalidate();
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
              className="min-h-11 rounded-full bg-ink px-4 text-xs font-semibold text-background"
            >
              Add source
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
