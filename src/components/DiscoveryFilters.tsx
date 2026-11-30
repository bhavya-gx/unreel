import type { Place } from "@/lib/cali.types";
import { activeFilterCount, EMPTY_FILTERS, priceOptions, type Filters } from "@/lib/discovery";
import { Filter, Sparkles } from "lucide-react";
import { useState } from "react";

interface Props {
  places: Place[];
  filters: Filters;
  base: "usf" | "home";
  onChange: (f: Filters) => void;
  onBaseChange: (b: "usf" | "home") => void;
  onSurprise: () => void;
}

function Chip({
  on,
  label,
  onClick,
  activeClass = "border-ink bg-ink text-background",
  inactiveClass = "border-border bg-card text-ink",
}: {
  on: boolean;
  label: string;
  onClick: () => void;
  activeClass?: string;
  inactiveClass?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
        on ? activeClass : inactiveClass
      }`}
    >
      {label}
    </button>
  );
}

export function DiscoveryFilters({ places, filters, base, onChange, onBaseChange, onSurprise }: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onChange({ ...filters, [key]: filters[key] === value ? null : value });

  const [showMore, setShowMore] = useState(false);
  const count = activeFilterCount(filters);
  const prices = priceOptions(places);

  const baseChip = (
    <Chip
      on={false}
      label={base === "usf" ? "From USF 🎓" : "From home 🏠"}
      onClick={() => onBaseChange(base === "usf" ? "home" : "usf")}
    />
  );

  const surpriseChip = (
    <button
      type="button"
      onClick={onSurprise}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm font-semibold text-ink"
    >
      <Sparkles className="size-4" /> Surprise me
    </button>
  );

  const clearChip = count > 0 && (
    <button
      type="button"
      onClick={() => onChange(EMPTY_FILTERS)}
      className="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-muted-foreground underline"
    >
      Clear {count}
    </button>
  );

  return (
    <div className="relative">
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {/* Primary 5 — the ones people tap most */}
        <Chip on={filters.verdict === "go"} label="Worth it" onClick={() => set("verdict", "go")} />
        <Chip on={filters.minRating === 4.5} label="★ 4.5+" onClick={() => set("minRating", 4.5)} />
        <Chip
          on={filters.maxDrive === 10}
          label={`≤10 min ${base === "usf" ? "🎓" : "🏠"}`}
          onClick={() => set("maxDrive", 10)}
        />
        <Chip on={filters.visited === "no"} label="Unvisited" onClick={() => set("visited", "no")} />
        {baseChip}

        {/* More trigger */}
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          aria-expanded={showMore}
          aria-haspopup="true"
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
            showMore ? "border-ink bg-ink text-background" : "border-border bg-card text-ink"
          }`}
        >
          <Filter className="size-4" />
          More
          {count > 0 && (
            <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-current text-[10px] font-bold text-background opacity-90">
              {count}
            </span>
          )}
        </button>
      </div>

      {/* Expanded panel with the rest of the filters */}
      {showMore && (
        <div
          className="mt-2 flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm"
          role="menu"
        >
          <Chip on={filters.minRating === 4} label="★ 4.0+" onClick={() => set("minRating", 4)} />
          <Chip
            on={filters.maxDrive === 20}
            label={`≤20 min ${base === "usf" ? "🎓" : "🏠"}`}
            onClick={() => set("maxDrive", 20)}
          />
          <Chip on={filters.visited === "yes"} label="Visited" onClick={() => set("visited", "yes")} />
          {prices.map((p) => (
            <Chip key={p} on={filters.price === p} label={p} onClick={() => set("price", p)} />
          ))}
          {surpriseChip}
          {clearChip}
        </div>
      )}
    </div>
  );
}

