import { useQuery } from "@tanstack/react-query";
import { fetchRecentActivity } from "@/lib/journal";
import type { Place } from "@/lib/cali.types";

const ICON = { visit: "✓", note: "📝", media: "📸" } as const;

function when(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function RecentTimeline({ places, onSelect }: { places: Place[]; onSelect: (id: number) => void }) {
  const { data } = useQuery({ queryKey: ["recent-activity"], queryFn: () => fetchRecentActivity(20) });
  const byId = new Map(places.map((p) => [p.id, p]));
  const items = (data ?? []).filter((i) => byId.has(i.placeId));

  if (!items.length) return null;

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold tracking-tight text-ink">Recently</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">Everything logged in the shared journal</p>
      <ol className="mt-3 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
        {items.map((item) => {
          const p = byId.get(item.placeId)!;
          return (
            <li key={item.id}>
              <button
                onClick={() => onSelect(p.id)}
                className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted sm:px-4"
              >
                {item.thumb ? (
                  <img
                    src={item.thumb}
                    alt={`Photo from ${p.name}`}
                    loading="lazy"
                    className="size-10 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-base">
                    {ICON[item.kind]}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {p.emoji} {p.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{item.text}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{when(item.at)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
