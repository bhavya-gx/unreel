import { useQueryClient } from "@tanstack/react-query";
import type { Place } from "@/lib/cali.types";
import { verdictMeta } from "@/lib/cali.types";
import { addStop } from "@/lib/itinerary";

interface Props {
  place: Place | null;
  color: string;
  base: "usf" | "home";
  onSelect: (id: number) => void;
}

export function TodaysPick({ place, color, base, onSelect }: Props) {
  const qc = useQueryClient();
  if (!place) return null;
  const drive = base === "usf" ? place.drive_usf : place.drive_dia;

  return (
    <section
      aria-label="Today's pick"
      className="mt-3 flex items-center gap-3 rounded-3xl border border-border bg-card p-3"
      style={{ borderColor: `${color}55` }}
    >
      <span
        className="grid size-12 shrink-0 place-items-center rounded-2xl text-2xl"
        style={{ backgroundColor: `${color}1f` }}
      >
        {place.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">Today's pick</p>
        <p className="truncate text-sm font-semibold text-ink">{place.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[drive ? `🚗 ${drive}` : null, verdictMeta(place.verdict).label, place.consensus]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5">
        <button
          onClick={() => onSelect(place.id)}
          className="min-h-9 rounded-full px-3 text-xs font-semibold text-background"
          style={{ backgroundColor: color }}
        >
          Open
        </button>
        <button
          onClick={async () => {
            await addStop(place.id);
            qc.invalidateQueries({ queryKey: ["stops"] });
          }}
          className="min-h-9 rounded-full border border-border px-3 text-xs font-semibold text-ink"
        >
          + Plan
        </button>
      </div>
    </section>
  );
}
