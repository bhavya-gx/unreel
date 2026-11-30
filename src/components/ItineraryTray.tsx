import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, ArrowUp, ArrowDown, Wand2, Copy, Check } from "lucide-react";
import type { Anchor, Place } from "@/lib/cali.types";
import {
  clearPlan,
  fetchStops,
  googleMapsDirUrl,
  legs,
  optimizeOrder,
  planText,
  removeStop,
  saveOrder,
} from "@/lib/itinerary";

interface Props {
  places: Place[];
  anchors: Anchor[];
  base: "usf" | "home";
  onSelect: (id: number) => void;
}

export function ItineraryTray({ places, anchors, base, onSelect }: Props) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const { data: stops } = useQuery({ queryKey: ["stops"], queryFn: fetchStops });

  const start = useMemo(
    () => anchors.find((a) => (base === "usf" ? a.key === "usf" : a.key !== "usf")) ?? null,
    [anchors, base],
  );

  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const ordered = (stops ?? []).filter((s) => byId.has(s.place_id));
  const orderedPlaces = ordered.map((s) => byId.get(s.place_id)!);
  const routeLegs = legs(orderedPlaces, start);
  const total = routeLegs.reduce((n, l) => n + l.minutes, 0);

  const refresh = () => qc.invalidateQueries({ queryKey: ["stops"] });

  const move = async (index: number, dir: -1 | 1) => {
    const next = [...ordered];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    await saveOrder(next.map((s) => s.id));
    refresh();
  };

  const optimize = async () => {
    await saveOrder(optimizeOrder(ordered, places, start).map((s) => s.id));
    refresh();
  };

  const copy = async () => {
    await navigator.clipboard.writeText(planText(orderedPlaces, start));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!ordered.length) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto w-full max-w-4xl px-4 py-2 sm:px-6 xl:max-w-6xl 2xl:max-w-7xl">
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
        >
          <span className="text-sm font-semibold text-ink">
            Today's plan · {ordered.length} stop{ordered.length === 1 ? "" : "s"}
            {total ? ` · ~${total} min driving` : ""}
          </span>
          <span className="text-xs font-semibold text-muted-foreground">{open ? "Hide" : "Show"}</span>
        </button>

        {open && (
          <>
            <ol className="mt-1 max-h-52 space-y-1 overflow-y-auto overscroll-contain">
              {ordered.map((s, i) => {
                const p = byId.get(s.place_id)!;
                return (
                  <li key={s.id} className="flex items-center gap-2 rounded-2xl bg-muted px-2 py-1.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-xs font-bold text-ink">
                      {i + 1}
                    </span>
                    <button onClick={() => onSelect(p.id)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {p.emoji} {p.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {routeLegs[i] ? `~${routeLegs[i]!.minutes} min from ${routeLegs[i]!.from}` : p.addr}
                      </span>
                    </button>
                    <button onClick={() => move(i, -1)} aria-label={`Move ${p.name} up`} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-card">
                      <ArrowUp className="size-4" />
                    </button>
                    <button onClick={() => move(i, 1)} aria-label={`Move ${p.name} down`} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-card">
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await removeStop(s.id);
                        refresh();
                      }}
                      aria-label={`Remove ${p.name} from the plan`}
                      className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-card"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-2 flex flex-wrap gap-2 pb-2">
              <button
                onClick={optimize}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-semibold text-ink"
              >
                <Wand2 className="size-4" /> Optimize order
              </button>
              <a
                href={googleMapsDirUrl(orderedPlaces, start)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-full bg-ink px-3.5 text-sm font-semibold text-background"
              >
                Open route in Google Maps
              </a>
              <button
                onClick={copy}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-semibold text-ink"
              >
                {copied ? <Check className="size-4 text-verdict-go" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy plan"}
              </button>
              <button
                onClick={async () => {
                  await clearPlan();
                  refresh();
                }}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-sm font-semibold text-muted-foreground"
              >
                Clear
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
