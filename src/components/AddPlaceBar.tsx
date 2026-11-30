import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { geocodeAddresses, searchAddresses, type PlaceHit } from "@/lib/maps.functions";
import { addPlace, CATEGORIES } from "@/lib/user-map";

export function AddPlaceBar({ mapId, onAdded }: { mapId: string; onAdded: () => void }) {
  const search = useServerFn(searchAddresses);
  const geocode = useServerFn(geocodeAddresses);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulk, setBulk] = useState("");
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

  const addBulk = async () => {
    const lines = bulk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    setBusy(true);
    try {
      const results = await geocode({ data: { addresses: lines } });
      for (const r of results) {
        await addPlace({ mapId, name: r.name, address: r.address, lat: r.lat, lon: r.lon, category });
      }
      setBulk("");
      setBulkOpen(false);
      onAdded();
      toast.success(`${results.length} of ${lines.length} added`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add those addresses");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-3">
      <div className="flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          placeholder="Add a place or address"
          aria-label="Search for a place or address"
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
        <button
          onClick={() => setBulkOpen((v) => !v)}
          className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          {bulkOpen ? "Close" : "Paste many"}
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

      {bulkOpen && (
        <div className="mt-2">
          <textarea
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
            rows={5}
            placeholder={"One address per line\n123 Main St, San Francisco\nFerry Building, SF"}
            className="w-full rounded-2xl border border-border bg-background p-3 text-sm text-ink"
          />
          <button
            onClick={addBulk}
            disabled={busy}
            className="mt-2 min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60"
          >
            {busy ? "Adding…" : "Add all"}
          </button>
        </div>
      )}
    </div>
  );
}
