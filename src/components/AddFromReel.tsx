import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { resolveReelPlace, type ReelPlaceGuess } from "@/lib/reels.functions";
import { searchAddresses } from "@/lib/maps.functions";
import { addPlace, addReel } from "@/lib/user-map";
import { track } from "@/lib/track";
import OsmMapView from "@/components/OsmMapView";
import { sendFeedback } from "@/components/FeedbackWidget";

const GOOGLE_KEY = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined;
// Same rule as the main map: VITE_MAP_PROVIDER=osm means free OpenFreeMap everywhere, Google only when it is allowed.
const USE_GOOGLE = !!GOOGLE_KEY && import.meta.env["VITE_MAP_PROVIDER"] !== "osm";

export function AddFromReel({ mapId, onAdded }: { mapId: string; onAdded: () => void }) {
  const resolve = useServerFn(resolveReelPlace);
  const search = useServerFn(searchAddresses);
  const [url, setUrl] = useState(() => {
    try {
      const v = sessionStorage.getItem("unreel-pending-link");
      if (v) sessionStorage.removeItem("unreel-pending-link");
      return v ?? "";
    } catch {
      return "";
    }
  });
  const [busy, setBusy] = useState(false);
  const [guess, setGuess] = useState<ReelPlaceGuess | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [manual, setManual] = useState("");

  const reset = () => {
    setGuess(null);
    setUrl("");
    setName("");
    setAddress("");
    setCoords(null);
    setManual("");
  };

  const look = async () => {
    if (!url.trim()) return;
    setBusy(true);
    try {
      const g = await resolve({ data: { url: url.trim() } });
      setGuess(g);
      track("reel_lookup", { found: !!(g.place || g.venue), host: (url.match(/https?:\/\/([^/]+)/i)?.[1] ?? "").slice(0, 60) });
      setName(g.place?.name ?? g.venue ?? "");
      setAddress(g.place?.address ?? "");
      setCoords(g.place ? { lat: g.place.lat, lon: g.place.lon } : null);
    } catch (e) {
      track("reel_lookup_failed");
      toast.error(e instanceof Error ? e.message : "Could not read that link");
    } finally {
      setBusy(false);
    }
  };

  const lookUpManually = async () => {
    if (manual.trim().length < 3) return;
    setBusy(true);
    try {
      const hits = await search({ data: { query: manual.trim() } });
      const hit = hits[0];
      if (!hit) throw new Error("No match for that place");
      setName(hit.name);
      setAddress(hit.address);
      setCoords({ lat: hit.lat, lon: hit.lon });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not find that place");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!guess || !name.trim()) return;
    setBusy(true);
    try {
      const place = await addPlace({
        mapId,
        name: name.trim(),
        address: address.trim(),
        lat: coords?.lat ?? null,
        lon: coords?.lon ?? null,
        emoji: guess.emoji,
        category: guess.category,
      });
      await addReel(place.id, guess.url, guess.caption ?? undefined);
      track("place_saved", { from: "reel" });
      toast.success(`${name.trim()} added with the reel`, {
        description: "Did we find the right spot?",
        duration: 9000,
        action: { label: "Yes", onClick: () => void sendFeedback({ kind: "right_place", rating: 5, context: { place: name.trim() } }).catch(() => undefined) },
        cancel: { label: "No", onClick: () => void sendFeedback({ kind: "wrong_place", rating: 1, context: { place: name.trim(), url: guess.url } }).catch(() => undefined) },
      });
      reset();
      onAdded();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save that place");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-3">
      <h2 className="text-sm font-semibold text-ink">Add from a reel</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Paste an Instagram, TikTok or YouTube link and we will find the place in it.
      </p>
      <div className="mt-2 flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && look()}
          placeholder="https://instagram.com/reel/…"
          aria-label="Reel link"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
        />
        <button
          onClick={look}
          disabled={busy}
          className="min-h-11 shrink-0 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60"
        >
          {busy ? "Reading…" : "Find place"}
        </button>
      </div>

      {guess && (
        <div className="mt-3 grid gap-2 rounded-2xl border border-border p-3">
          {!guess.venue && !coords && (
            <p className="text-xs text-muted-foreground">
              We could not work out the location from that link. Type the venue name and we will look it up.
            </p>
          )}

          <div className="flex gap-2">
            <input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && lookUpManually()}
              placeholder="Venue name or address"
              aria-label="Search for the venue"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
            />
            <button
              onClick={lookUpManually}
              disabled={busy}
              className="min-h-11 shrink-0 rounded-full border border-border px-4 text-sm font-semibold text-ink disabled:opacity-60"
            >
              Look up
            </button>
          </div>

          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 rounded-2xl border border-border bg-background px-3 text-sm text-ink"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
            Address
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="min-h-11 rounded-2xl border border-border bg-background px-3 text-sm text-ink"
            />
          </label>

          {coords && USE_GOOGLE && (
            <img
              src={`https://maps.googleapis.com/maps/api/staticmap?center=${coords.lat},${coords.lon}&zoom=15&size=560x180&scale=2&markers=color:0xFF2D78%7C${coords.lat},${coords.lon}&key=${GOOGLE_KEY}`}
              alt={`Map preview for ${name}`}
              loading="lazy"
              className="h-24 w-full rounded-2xl object-cover"
            />
          )}
          {coords && !USE_GOOGLE && (
            <div className="h-32 w-full overflow-hidden rounded-2xl border border-border" aria-label={`Map preview for ${name}`}>
              <OsmMapView
                pins={[{ id: "preview", lat: coords.lat, lon: coords.lon, emoji: guess?.emoji ?? "📍", name, color: "#FF2D78" }]}
              />
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={busy || !name.trim()}
              className="min-h-11 flex-1 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60"
            >
              Save place with reel
            </button>
            <button onClick={reset} className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
