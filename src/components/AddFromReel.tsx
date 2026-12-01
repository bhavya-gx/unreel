import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { resolveReelPlace, reelQuota, type ReelPlaceGuess } from "@/lib/reels.functions";
import { searchAddresses, type PlaceHit } from "@/lib/maps.functions";
import { savePlaceWithReel } from "@/lib/user-map";
import { parseReelUrl } from "@/lib/reel-url";
import { track } from "@/lib/track";
import OsmMapView from "@/components/OsmMapView";

export function AddFromReel({ mapId, onAdded }: { mapId: string; onAdded: () => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const operation = useRef(crypto.randomUUID());
  const [guess, setGuess] = useState<ReelPlaceGuess | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [manual, setManual] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [quota, setQuota] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  function refreshQuota() {
    void reelQuota()
      .then((q) =>
        setQuota(
          `${q.remaining} of ${q.user_limit} new lookups left today. Resets at ${new Date(q.resets_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Cached links are free; unsuccessful attempts count.`,
        ),
      )
      .catch(() =>
        setQuota(
          "New lookups are temporarily unavailable. You can still search and save a place manually.",
        ),
      );
  }
  useEffect(() => {
    try {
      setUrl(sessionStorage.getItem("unreel-pending-link") ?? "");
    } catch {}
    refreshQuota();
  }, []);
  function reset() {
    setGuess(null);
    setUrl("");
    setName("");
    setAddress("");
    setCoords(null);
    setManual("");
    setHits([]);
    setConfirmed(false);
    operation.current = crypto.randomUUID();
    try {
      sessionStorage.removeItem("unreel-pending-link");
    } catch {}
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Please try again.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function choose(hit: PlaceHit) {
    setName(hit.name);
    setAddress(hit.address);
    setCoords({ lat: hit.lat, lon: hit.lon });
    setConfirmed(false);
    setHits([]);
  }
  async function look() {
    await run(async () => {
      const link = parseReelUrl(url);
      setGuess(null);
      setCoords(null);
      setConfirmed(false);
      operation.current = crypto.randomUUID();
      try {
        const g = await resolveReelPlace({ data: { url: link.url } });
        setGuess(g);
        setName(g.place?.name ?? g.venue ?? "");
        setAddress(g.place?.address ?? "");
        setCoords(g.place ? { lat: g.place.lat, lon: g.place.lon } : null);
        track("reel_lookup", { found: !!g.place });
      } finally {
        refreshQuota();
      }
    });
  }
  async function manualStart() {
    await run(async () => {
      const link = parseReelUrl(url);
      setGuess({
        url: link.url,
        venue: null,
        remaining: null,
        category: "other",
        emoji: "📍",
        caption: null,
        place: null,
        cached: false,
      });
      setName("");
      setAddress("");
      setCoords(null);
      setConfirmed(false);
      operation.current = crypto.randomUUID();
    });
  }
  async function search() {
    await run(async () => {
      const found = await searchAddresses({ data: { query: manual } });
      setHits(found);
      if (!found.length) toast.info("No matches. Try the venue name and city.");
    });
  }
  async function save() {
    if (!guess || !coords || !confirmed) return;
    await run(async () => {
      await savePlaceWithReel({
        requestId: operation.current,
        mapId,
        name: name.trim(),
        address: address.trim(),
        ...coords,
        emoji: guess.emoji,
        category: guess.category,
        url: guess.url,
      });
      track("place_saved", { from: "reel" });
      toast.success("Place and reel saved");
      reset();
      onAdded();
    });
  }
  return (
    <section className="rounded-3xl border border-border bg-card p-3">
      <h2 className="text-sm font-semibold">Add from a reel</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Paste a public Instagram, TikTok or YouTube link. We use its available page text to suggest
        a place; check the match before saving.
      </p>
      <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        {quota}
      </p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void look();
        }}
      >
        <input
          disabled={busy}
          value={url}
          maxLength={2048}
          onChange={(e) => {
            setUrl(e.target.value);
            setGuess(null);
          }}
          placeholder="https://instagram.com/reel/…"
          aria-label="Reel link"
          className="min-h-11 min-w-0 flex-1 rounded-full border bg-background px-3 text-sm"
          required
        />
        <button
          disabled={busy || !url.trim()}
          className="min-h-11 rounded-full bg-ink px-4 text-sm text-background disabled:opacity-50"
        >
          {busy ? "Working…" : "Find place"}
        </button>
      </form>
      <button
        disabled={busy || !url.trim()}
        className="min-h-11 text-xs underline disabled:opacity-50"
        onClick={manualStart}
      >
        Choose the place myself (no reel lookup used)
      </button>
      {guess && (
        <div className="mt-2 grid gap-3 rounded-2xl border p-3">
          <p className="text-xs">
            {coords
              ? "Suggested match. Check the venue, address and pin."
              : (guess.notice ?? "Choose a place below to attach this reel.")}
          </p>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void search();
            }}
          >
            <input
              value={manual}
              maxLength={200}
              minLength={3}
              required
              onChange={(e) => setManual(e.target.value)}
              placeholder="Venue name and city"
              aria-label="Search for the venue"
              className="min-h-11 min-w-0 flex-1 rounded border bg-background px-2 text-sm"
            />
            <button disabled={busy} className="min-h-11 px-2 text-sm underline">
              Search
            </button>
          </form>
          {!!hits.length && (
            <ul className="grid gap-2" aria-label="Matching places">
              {hits.map((h) => (
                <li key={h.id}>
                  <button
                    className="min-h-11 w-full rounded border p-2 text-left text-sm"
                    onClick={() => choose(h)}
                  >
                    {h.name}
                    <span className="block text-xs text-muted-foreground">{h.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="grid gap-1 text-xs">
            Name
            <input
              maxLength={200}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setConfirmed(false);
              }}
              className="min-h-11 rounded border bg-background px-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs">
            Address
            <input
              maxLength={500}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setCoords(null);
                setConfirmed(false);
              }}
              className="min-h-11 rounded border bg-background px-2 text-sm"
            />
          </label>
          {!coords && (
            <p className="text-xs">Search and select the address to set a verified pin.</p>
          )}
          {coords && (
            <div className="h-32 overflow-hidden rounded-xl">
              <OsmMapView
                pins={[{ id: "preview", ...coords, emoji: guess.emoji, name, color: "#FF2D78" }]}
              />
            </div>
          )}
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={!coords}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            This is the right place and pin.
          </label>
          <button
            disabled={busy || !coords || !confirmed || !name.trim() || !address.trim()}
            onClick={save}
            className="min-h-11 rounded-full bg-ink text-sm text-background disabled:opacity-50"
          >
            Save place with reel
          </button>
          <button disabled={busy} onClick={reset} className="min-h-11 text-sm">
            Cancel
          </button>
        </div>
      )}
    </section>
  );
}
