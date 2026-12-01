import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { searchAddresses, type PlaceHit } from "@/lib/maps.functions";
import { addPlace, CATEGORIES } from "@/lib/user-map";

export function AddPlaceBar({ mapId, onAdded }: { mapId: string; onAdded: () => void }) {
  const search = useServerFn(searchAddresses);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState("other");

  const runSearch = async () => {
    if (query.trim().length < 3) return;
    setBusy(true);
    try {
      setHits(await search({ data: { query } }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Search failed");
    } finally {
      setBusy(false);
    }
  };

  const pick = async (hit: PlaceHit) => {
    try {
      await addPlace({
        mapId,
        name: hit.name,
        address: hit.address,
        lat: hit.lat,
        lon: hit.lon,
        category,
      });
      setQuery("");
      setHits([]);
      onAdded();
      toast.success(`${hit.name} added`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add that place");
    }
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-3">
      <div className="flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          placeholder="Add a public venue"
          aria-label="Search for a public venue"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Category for new places"
          className="min-h-11 rounded-full border border-border bg-background px-3 text-sm font-semibold text-ink"
        >
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          onClick={runSearch}
          disabled={busy}
          className="min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60"
        >
          {busy ? "…" : "Search"}
        </button>
      </div>

      {hits.length > 0 && (
        <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                onClick={() => pick(h)}
                className="flex min-h-14 w-full flex-col justify-center px-3 py-2 text-left hover:bg-muted"
              >
                <span className="text-sm font-semibold text-ink">{h.name}</span>
                <span className="truncate text-xs text-muted-foreground">{h.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-2 text-xs text-muted-foreground">
        Search public venues by name and city. Do not enter a private home address. Search data ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          OpenStreetMap contributors
        </a>
        .
      </p>
    </div>
  );
}
