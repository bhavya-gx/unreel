import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { searchAddresses } from "@/lib/maps.functions";
import {
  addHomeBase,
  deleteHomeBase,
  setActiveHomeBase,
  updateHomeBase,
  type HomeBase,
} from "@/lib/user-map";

export function HomeBases({ bases, onChanged }: { bases: HomeBase[]; onChanged: () => void }) {
  const search = useServerFn(searchAddresses);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  const clear = () => {
    setLabel("");
    setQuery("");
    setOpen(false);
    setEditing(null);
  };

  const startEdit = (b: HomeBase) => {
    setEditing(b.id);
    setOpen(false);
    setLabel(b.label);
    setQuery(b.address);
  };

  const save = async () => {
    if (query.trim().length < 3) {
      toast.error("Type an address first");
      return;
    }
    setBusy(true);
    try {
      const hits = await search({ data: { query: query.trim(), purpose: "private" } });
      const hit = hits[0];
      if (!hit) throw new Error("No match for that address");
      if (editing) {
        await updateHomeBase(editing, {
          label: label.trim() || hit.name,
          address: hit.address,
          lat: hit.lat,
          lon: hit.lon,
        });
        toast.success("Address updated");
      } else {
        await addHomeBase({
          label: label.trim() || hit.name,
          address: hit.address,
          lat: hit.lat,
          lon: hit.lon,
        });
        toast.success("Address saved");
      }
      clear();
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save that address");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b: HomeBase) => {
    try {
      await deleteHomeBase(b.id);
      if (editing === b.id) clear();
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove that address");
    }
  };

  const formOpen = open || editing !== null;

  return (
    <section className="rounded-3xl border border-border bg-card p-3">
      <div className="flex items-center gap-2">
        <h2 className="mr-auto text-sm font-semibold text-ink">Your addresses</h2>
        <button
          onClick={() => (formOpen ? clear() : setOpen(true))}
          className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          {formOpen ? "Close" : "Add"}
        </button>
      </div>

      {bases.length > 0 && (
        <ul className="mt-2 grid gap-2">
          {bases.map((b) => (
            <li key={b.id} className="flex items-center gap-2 rounded-2xl border border-border px-3 py-2">
              <button
                onClick={() => setActiveHomeBase(b.id).then(onChanged)}
                aria-pressed={b.is_active}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block truncate text-sm font-semibold text-ink">
                  {b.is_active ? "🏠 " : ""}
                  {b.label}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{b.address}</span>
              </button>
              <button
                onClick={() => startEdit(b)}
                aria-label={`Change ${b.label}`}
                className="min-h-11 shrink-0 rounded-full border border-border px-3 text-xs font-semibold text-ink"
              >
                Change
              </button>
              <button
                onClick={() => remove(b)}
                aria-label={`Remove ${b.label}`}
                className="grid size-11 shrink-0 place-items-center rounded-full border border-border text-ink"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {formOpen && (
        <div className="mt-2 grid gap-2">
          <p className="text-xs text-muted-foreground">
            {editing ? "Change this address. Driving times update everywhere." : "Add an address to see driving times."}
          </p>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Name it (Home, Work, School)"
            className="min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !busy) save();
            }}
            placeholder="Address"
            className="min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
          />
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={busy}
              className="min-h-11 flex-1 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60"
            >
              {busy ? "Saving…" : editing ? "Update address" : "Save address"}
            </button>
            {editing && (
              <button
                onClick={clear}
                className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {!bases.length && !formOpen && (
        <p className="mt-2 text-xs text-muted-foreground">Add one to see driving times to every place.</p>
      )}
    </section>
  );
}
