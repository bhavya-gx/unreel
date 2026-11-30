import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  addReel,
  categoryColor,
  CATEGORIES,
  deleteMedia,
  deletePlace,
  deleteReel,
  fetchMedia,
  fetchReels,
  reelEmbedUrl,
  signedUrl,
  updatePlace,
  uploadMedia,
  type PlaceMedia,
  type PlaceReel,
  type UserPlace,
} from "@/lib/user-map";

const VERDICTS = [
  { key: "go", label: "Worth it" },
  { key: "explore", label: "Explore" },
  { key: "confirm", label: "Confirm first" },
];

export function UserPlaceSheet({
  place,
  driveMinutes,
  onClose,
  onChanged,
}: {
  place: UserPlace | null;
  driveMinutes?: number | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [media, setMedia] = useState<PlaceMedia[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [reels, setReels] = useState<PlaceReel[]>([]);
  const [reelUrl, setReelUrl] = useState("");
  const [note, setNote] = useState("");
  const [review, setReview] = useState("");
  const fileInput = useRef<HTMLInputElement | null>(null);

  const load = async (id: string) => {
    const [m, r] = await Promise.all([fetchMedia([id]), fetchReels([id])]);
    setMedia(m);
    setReels(r);
    const entries = await Promise.all(m.map(async (item) => [item.id, (await signedUrl(item.path)) ?? ""] as const));
    setUrls(Object.fromEntries(entries));
  };

  useEffect(() => {
    if (!place) return;
    setNote(place.note ?? "");
    setReview(place.review ?? "");
    load(place.id);
  }, [place?.id]);

  if (!place) return null;

  const save = async (patch: Partial<UserPlace>) => {
    try {
      await updatePlace(place.id, patch);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  };

  const share = async () => {
    const text = `${place.emoji} ${place.name}\n${place.address}`;
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) await navigator.share({ title: place.name, text, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast.success("Copied");
    }
  };

  return (
    <aside
      className="fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] overflow-y-auto rounded-t-3xl border border-border bg-card p-4 shadow-2xl md:inset-y-0 md:right-0 md:left-auto md:w-[26rem] md:max-h-none md:rounded-none md:rounded-l-3xl"
      aria-label={`${place.name} details`}
    >
      <div className="flex items-start gap-3">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-2xl text-xl"
          style={{ backgroundColor: `${categoryColor(place.category)}1f` }}
        >
          {place.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-ink">{place.name}</h2>
          <p className="truncate text-xs text-muted-foreground">{place.address}</p>
          {driveMinutes != null && <p className="mt-0.5 text-xs text-muted-foreground">🚗 {driveMinutes} min drive</p>}
        </div>
        <button onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full border border-border text-ink">
          ✕
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => save({ visited: !place.visited, visited_on: place.visited ? null : new Date().toISOString().slice(0, 10) })}
          aria-pressed={place.visited}
          className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${
            place.visited ? "border-ink bg-ink text-background" : "border-border text-ink"
          }`}
        >
          {place.visited ? "✓ Visited" : "Mark visited"}
        </button>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.address}`)}`}
          target="_blank"
          rel="noreferrer"
          className="grid min-h-11 place-items-center rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          Open in Maps
        </a>
        <button onClick={share} className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink">
          Share
        </button>
      </div>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Category
          <select
            value={place.category}
            onChange={(e) => save({ category: e.target.value })}
            className="min-h-11 rounded-2xl border border-border bg-background px-3 text-sm font-semibold text-ink"
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Your rating
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => save({ rating: place.rating === n ? null : n })}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                className="grid size-11 place-items-center text-xl"
              >
                {(place.rating ?? 0) >= n ? "★" : "☆"}
              </button>
            ))}
          </div>
        </div>

        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Verdict
          <select
            value={place.verdict}
            onChange={(e) => save({ verdict: e.target.value })}
            className="min-h-11 rounded-2xl border border-border bg-background px-3 text-sm font-semibold text-ink"
          >
            {VERDICTS.map((v) => (
              <option key={v.key} value={v.key}>
                {v.label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Your review
          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
            onBlur={() => review !== (place.review ?? "") && save({ review })}
            rows={3}
            placeholder="What was it like?"
            className="rounded-2xl border border-border bg-background p-3 text-sm text-ink"
          />
        </label>

        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Private note
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => note !== (place.note ?? "") && save({ note })}
            rows={2}
            className="rounded-2xl border border-border bg-background p-3 text-sm text-ink"
          />
        </label>
      </div>

      <section className="mt-5">
        <h3 className="text-sm font-semibold text-ink">Photos and videos</h3>
        <input
          ref={fileInput}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              await uploadMedia(place.id, file);
              await load(place.id);
              toast.success("Uploaded");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Upload failed");
            }
            e.target.value = "";
          }}
        />
        <button
          onClick={() => fileInput.current?.click()}
          className="mt-2 min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          Add photo or video
        </button>
        {media.length > 0 && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            {media.map((m) => (
              <div key={m.id} className="relative overflow-hidden rounded-2xl border border-border">
                {m.kind === "video" ? (
                  <video src={urls[m.id]} controls className="h-24 w-full object-cover" />
                ) : (
                  <img src={urls[m.id]} alt={m.caption ?? place.name} className="h-24 w-full object-cover" />
                )}
                <button
                  onClick={async () => {
                    await deleteMedia(m);
                    load(place.id);
                  }}
                  aria-label="Delete"
                  className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-background/90 text-xs"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-5">
        <h3 className="text-sm font-semibold text-ink">Reels</h3>
        <div className="mt-2 flex gap-2">
          <input
            value={reelUrl}
            onChange={(e) => setReelUrl(e.target.value)}
            placeholder="Paste a reel link"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
          />
          <button
            onClick={async () => {
              if (!reelUrl.trim()) return;
              try {
                await addReel(place.id, reelUrl.trim());
                setReelUrl("");
                load(place.id);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Could not add that link");
              }
            }}
            className="min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background"
          >
            Add
          </button>
        </div>
        <ul className="mt-2 grid gap-2">
          {reels.map((r) => {
            const embed = reelEmbedUrl(r.url, r.provider);
            return (
              <li key={r.id} className="overflow-hidden rounded-2xl border border-border">
                {embed ? (
                  <iframe src={embed} title={r.title ?? r.url} className="h-64 w-full" allowFullScreen loading="lazy" />
                ) : (
                  <a href={r.url} target="_blank" rel="noreferrer" className="block truncate p-3 text-sm text-ink">
                    {r.url}
                  </a>
                )}
                <button
                  onClick={async () => {
                    await deleteReel(r.id);
                    load(place.id);
                  }}
                  className="min-h-11 w-full border-t border-border text-xs font-semibold text-muted-foreground"
                >
                  Remove reel
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <button
        onClick={async () => {
          if (!confirm(`Remove ${place.name} from your map?`)) return;
          await deletePlace(place.id);
          onClose();
          onChanged();
        }}
        className="mt-6 min-h-11 w-full rounded-full border border-border text-sm font-semibold text-muted-foreground"
      >
        Delete this place
      </button>
    </aside>
  );
}
