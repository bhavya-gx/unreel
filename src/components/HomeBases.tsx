import { toast } from "sonner";
import { deleteHomeBase, type HomeBase } from "@/lib/user-map";

/** Keep legacy private data accessible and removable without sending addresses to public search. */
export function HomeBases({ bases, onChanged }: { bases: HomeBase[]; onChanged: () => void }) {
  if (!bases.length) return null;
  return (
    <section className="rounded-3xl border border-border bg-card p-3">
      <h2 className="text-sm font-semibold">Saved home bases</h2>
      <p className="mt-2 text-xs text-muted-foreground">
        Private address search and driving estimates are unavailable in the free beta. Your existing
        home bases remain private and can be removed here.
      </p>
      <ul className="mt-2 divide-y">
        {bases.map((base) => (
          <li key={base.id} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{base.label}</p>
              <p className="truncate text-xs">{base.address}</p>
            </div>
            <button
              className="min-h-11 rounded-full border px-3 text-sm"
              aria-label={`Remove ${base.label}`}
              onClick={async () => {
                try {
                  await deleteHomeBase(base.id);
                  onChanged();
                } catch {
                  toast.error("Could not remove this home base. Try again.");
                }
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
