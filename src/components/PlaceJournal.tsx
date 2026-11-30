import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { backupMemory } from "@/lib/verify.functions";
import { Camera, Check, Loader2, Trash2 } from "lucide-react";

import {
  addNote,
  deleteMedia,
  deleteNote,
  fetchJournal,
  setVisited,
  uploadMedia,
  type JournalMedia,
} from "@/lib/journal";

export function PlaceJournal({ placeId, color }: { placeId: number; color: string }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["journal", placeId],
    queryFn: () => fetchJournal(placeId),
  });

  const backup = useServerFn(backupMemory);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["journal", placeId] });
    void qc.invalidateQueries({ queryKey: ["visited"] });
    // Memory base: snapshot notes, media and visits after every change so nothing is ever lost.
    void backup({ data: { reason: "auto" } })
      .then(() => qc.invalidateQueries({ queryKey: ["verification"] }))
      .catch(() => undefined);
  };

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong");

  const visitMut = useMutation({
    mutationFn: (next: boolean) => setVisited(placeId, next),
    onSuccess: refresh,
    onError: fail,
  });
  const noteMut = useMutation({
    mutationFn: (body: string) => addNote(placeId, body),
    onSuccess: () => {
      setDraft("");
      refresh();
    },
    onError: fail,
  });
  const noteDelMut = useMutation({ mutationFn: deleteNote, onSuccess: refresh, onError: fail });
  const mediaMut = useMutation({
    mutationFn: async (files: FileList) => {
      for (const file of Array.from(files)) await uploadMedia(placeId, file);
    },
    onSuccess: refresh,
    onError: fail,
  });
  const mediaDelMut = useMutation({
    mutationFn: (item: JournalMedia) => deleteMedia(item),
    onSuccess: refresh,
    onError: fail,
  });

  const visited = data?.visited ?? false;

  return (
    <section className="mt-5 rounded-2xl border border-border p-4">
      <h3 className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">My journal</h3>

      <button
        onClick={() => visitMut.mutate(!visited)}
        disabled={visitMut.isPending}
        className={`mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-colors ${
          visited ? "text-background" : "border border-border text-ink"
        }`}
        style={visited ? { backgroundColor: color } : undefined}
      >
        {visitMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        {visited ? `Visited${data?.visitedOn ? ` on ${data.visitedOn}` : ""}` : "Mark as visited"}
      </button>

      <div className="mt-4">
        <label htmlFor={`journal-note-${placeId}`} className="sr-only">
          Your note about this place
        </label>
        <textarea
          id={`journal-note-${placeId}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="What did you think? Best dish, vibe, who you went with..."
          className="w-full resize-y rounded-2xl border border-border bg-card p-3 text-sm text-ink outline-none focus:border-ink"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            onClick={() => draft.trim() && noteMut.mutate(draft.trim())}
            disabled={!draft.trim() || noteMut.isPending}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-2xl bg-ink px-4 text-sm font-semibold text-background disabled:opacity-40"
          >
            {noteMut.isPending ? <Loader2 className="size-4 animate-spin" /> : "Save note"}
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={mediaMut.isPending}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border px-4 text-sm font-semibold text-ink disabled:opacity-40"
          >
            {mediaMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
            Add media
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files?.length) mediaMut.mutate(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-verdict-confirm">
          {error}
        </p>
      )}
      {isLoading && (
        <div className="mt-4 space-y-2" role="status" aria-live="polite" aria-busy="true">
          <span className="sr-only">Loading your journal</span>
          <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-16 w-full animate-pulse rounded-2xl bg-muted" />
        </div>
      )}

      {!!data?.media.length && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {data.media.map((m) => (
            <div key={m.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-muted">
              {m.kind === "video" ? (
                <video src={m.signedUrl} controls playsInline className="size-full object-cover" />
              ) : (
                <img src={m.signedUrl} alt="Photo taken at this place" loading="lazy" className="size-full object-cover" />
              )}
              <button
                onClick={() => mediaDelMut.mutate(m)}
                aria-label="Delete media"
                className="absolute top-1 right-1 grid size-11 place-items-center rounded-full bg-ink/60 text-background"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!!data?.notes.length && (
        <ul className="mt-4 space-y-2">
          {data.notes.map((n) => (
            <li key={n.id} className="rounded-2xl bg-muted p-3">
              <p className="text-sm whitespace-pre-wrap text-ink">{n.body}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[0.7rem] text-muted-foreground">
                  {new Date(n.created_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => noteDelMut.mutate(n.id)}
                  aria-label="Delete note"
                  className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-ink"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
