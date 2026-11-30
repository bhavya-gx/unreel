import { supabase } from "@/integrations/supabase/client";

export const MEDIA_BUCKET = "place-media";

export interface JournalNote {
  id: string;
  place_id: number;
  body: string;
  created_at: string;
}

export interface JournalMedia {
  id: string;
  place_id: number;
  path: string | null;
  url: string;
  kind: string;
  caption: string | null;
  created_at: string;
  signedUrl: string;
}

export interface PlaceJournal {
  visited: boolean;
  visitedOn: string | null;
  notes: JournalNote[];
  media: JournalMedia[];
}

async function signAll(rows: Omit<JournalMedia, "signedUrl">[]): Promise<JournalMedia[]> {
  const paths = rows.map((r) => r.path).filter((p): p is string => Boolean(p));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60 * 24 * 7);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
    }
  }
  return rows.map((r) => ({ ...r, signedUrl: (r.path && signed.get(r.path)) || r.url }));
}

export async function fetchJournal(placeId: number): Promise<PlaceJournal> {
  const [visit, notes, media] = await Promise.all([
    supabase.from("place_visits").select("visited, visited_on").eq("place_id", placeId).maybeSingle(),
    supabase
      .from("place_notes")
      .select("id, place_id, body, created_at")
      .eq("place_id", placeId)
      .order("created_at", { ascending: false }),
    supabase
      .from("place_media")
      .select("id, place_id, path, url, kind, caption, created_at")
      .eq("place_id", placeId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    visited: visit.data?.visited ?? false,
    visitedOn: visit.data?.visited_on ?? null,
    notes: (notes.data ?? []) as JournalNote[],
    media: await signAll((media.data ?? []) as Omit<JournalMedia, "signedUrl">[]),
  };
}

export async function fetchVisitedIds(): Promise<number[]> {
  const { data } = await supabase.from("place_visits").select("place_id").eq("visited", true);
  return (data ?? []).map((r) => r.place_id as number);
}

export interface ActivityItem {
  id: string;
  placeId: number;
  kind: "visit" | "note" | "media";
  at: string;
  text: string | null;
  thumb: string | null;
}

/** Reverse-chronological feed of everything logged in the shared journal. */
export async function fetchRecentActivity(limit = 20): Promise<ActivityItem[]> {
  const [visits, notes, media] = await Promise.all([
    supabase
      .from("place_visits")
      .select("place_id, visited, visited_on, updated_at")
      .eq("visited", true)
      .order("updated_at", { ascending: false })
      .limit(limit),
    supabase
      .from("place_notes")
      .select("id, place_id, body, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("place_media")
      .select("id, place_id, path, url, kind, caption, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  const signedMedia = await signAll((media.data ?? []) as Omit<JournalMedia, "signedUrl">[]);

  const items: ActivityItem[] = [
    ...(visits.data ?? []).map((v) => ({
      id: `visit-${v.place_id}`,
      placeId: v.place_id as number,
      kind: "visit" as const,
      at: (v.updated_at as string) ?? new Date().toISOString(),
      text: "Marked visited",
      thumb: null,
    })),
    ...(notes.data ?? []).map((n) => ({
      id: `note-${n.id}`,
      placeId: n.place_id as number,
      kind: "note" as const,
      at: n.created_at as string,
      text: n.body as string,
      thumb: null,
    })),
    ...signedMedia.map((m) => ({
      id: `media-${m.id}`,
      placeId: m.place_id,
      kind: "media" as const,
      at: m.created_at,
      text: m.caption ?? (m.kind === "video" ? "Added a video" : "Added a photo"),
      thumb: m.kind === "video" ? null : m.signedUrl,
    })),
  ];

  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}


export async function setVisited(placeId: number, visited: boolean) {
  const { error } = await supabase.from("place_visits").upsert(
    {
      place_id: placeId,
      visited,
      visited_on: visited ? new Date().toISOString().slice(0, 10) : null,
    },
    { onConflict: "place_id" },
  );
  if (error) throw error;
}

export async function addNote(placeId: number, body: string) {
  const { error } = await supabase.from("place_notes").insert({ place_id: placeId, body });
  if (error) throw error;
}

export async function deleteNote(id: string) {
  const { error } = await supabase.from("place_notes").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadMedia(placeId: number, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${placeId}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
  if (upErr) throw upErr;

  const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  const { error } = await supabase.from("place_media").insert({
    place_id: placeId,
    path,
    url: pub.publicUrl,
    kind: file.type.startsWith("video") ? "video" : "image",
  });
  if (error) throw error;
}

export async function deleteMedia(item: JournalMedia) {
  if (item.path) await supabase.storage.from(MEDIA_BUCKET).remove([item.path]);
  const { error } = await supabase.from("place_media").delete().eq("id", item.id);
  if (error) throw error;
}
