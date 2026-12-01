import { parseReelUrl, safeReelEmbed } from "./reel-url";
import { removePlace } from "./account.functions";
import { supabase } from "@/integrations/supabase/client";

export interface UserMap {
  id: string;
  user_id: string;
  title: string;
  share_id: string;
  visibility: string;
}

export interface UserPlace {
  id: string;
  map_id: string;
  name: string;
  emoji: string;
  category: string;
  address: string;
  lat: number | null;
  lon: number | null;
  note: string | null;
  rating: number | null;
  review: string | null;
  verdict: string;
  visited: boolean;
  visited_on: string | null;
  position: number;
  source_place_id: number | null;
}

export interface HomeBase {
  id: string;
  label: string;
  address: string;
  lat: number;
  lon: number;
  is_active: boolean;
}

export interface PlaceMedia {
  id: string;
  place_id: string;
  path: string;
  kind: string;
  caption: string | null;
}

export interface PlaceReel {
  id: string;
  place_id: string;
  url: string;
  provider: string;
  title: string | null;
}

export const CATEGORIES = [
  { key: "food", label: "Food", color: "#FF2D78" },
  { key: "drinks", label: "Drinks", color: "#7A5CFF" },
  { key: "activity", label: "Activities", color: "#00B37E" },
  { key: "shopping", label: "Shopping", color: "#FF8A00" },
  { key: "nature", label: "Nature", color: "#0EA5E9" },
  { key: "other", label: "Other", color: "#6B7280" },
];

export function categoryColor(key: string) {
  return CATEGORIES.find((c) => c.key === key)?.color ?? "#6B7280";
}

export function categoryLabel(key: string) {
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

/** The signed-in person's map, created on signup by the database. */
export async function fetchMyMap(): Promise<UserMap | null> {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return null;
  const { data, error } = await supabase
    .from("user_maps")
    .select("*")
    .eq("user_id", uid)
    .maybeSingle();
  if (error) throw error;
  if (data) return data as UserMap;
  const created = await supabase.from("user_maps").insert({ user_id: uid }).select("*").single();
  if (created.error) throw created.error;
  return created.data as UserMap;
}

export async function updateMap(id: string, patch: Partial<Pick<UserMap, "title" | "visibility">>) {
  const { error } = await supabase.from("user_maps").update(patch).eq("id", id);
  if (error) throw error;
}

export async function fetchPlaces(mapId: string): Promise<UserPlace[]> {
  const { data, error } = await supabase
    .from("user_places")
    .select("*")
    .eq("map_id", mapId)
    .order("position")
    .order("name");
  if (error) throw error;
  return (data ?? []) as UserPlace[];
}

export async function addPlace(input: {
  mapId: string;
  name: string;
  address: string;
  lat?: number | null;
  lon?: number | null;
  emoji?: string;
  category?: string;
  note?: string;
}) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("user_places")
    .insert({
      user_id: uid,
      map_id: input.mapId,
      name: input.name,
      address: input.address,
      lat: input.lat ?? null,
      lon: input.lon ?? null,
      emoji: input.emoji ?? "📍",
      category: input.category ?? "other",
      note: input.note ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as UserPlace;
}

export async function updatePlace(id: string, patch: Partial<UserPlace>) {
  const { error } = await supabase.from("user_places").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deletePlace(id: string) {
  await removePlace({ data: { id } });
}

export async function importStarterPack(): Promise<number> {
  const { data, error } = await supabase.rpc("import_starter_pack");
  if (error) throw error;
  return (data as number) ?? 0;
}

export async function claimLegacyContent() {
  const { data, error } = await supabase.rpc("claim_legacy_content");
  if (error) throw error;
  return data as { places: number; media: number; home_bases: number };
}

/* Home bases */

export async function fetchHomeBases(): Promise<HomeBase[]> {
  const { data, error } = await supabase
    .from("user_home_bases")
    .select("id,label,address,lat,lon,is_active")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as HomeBase[];
}

export async function addHomeBase(input: {
  label: string;
  address: string;
  lat: number;
  lon: number;
}) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error("Not signed in");
  const existing = await fetchHomeBases();
  const { error } = await supabase
    .from("user_home_bases")
    .insert({ ...input, user_id: uid, is_active: existing.length === 0 });
  if (error) throw error;
}

export async function setActiveHomeBase(id: string) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error("Not signed in");
  await supabase.from("user_home_bases").update({ is_active: false }).eq("user_id", uid);
  const { error } = await supabase.from("user_home_bases").update({ is_active: true }).eq("id", id);
  if (error) throw error;
}

export async function updateHomeBase(
  id: string,
  patch: Partial<Pick<HomeBase, "label" | "address" | "lat" | "lon">>,
) {
  const { error } = await supabase
    .from("user_home_bases")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteHomeBase(id: string) {
  const { error } = await supabase.from("user_home_bases").delete().eq("id", id);
  if (error) throw error;
}

/* Media */

export async function fetchMedia(placeIds: string[]): Promise<PlaceMedia[]> {
  if (!placeIds.length) return [];
  const { data, error } = await supabase
    .from("user_place_media")
    .select("id,place_id,path,kind,caption")
    .in("place_id", placeIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PlaceMedia[];
}

export async function uploadMedia(placeId: string, file: File) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error("Not signed in");
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
  };
  const ext = extensions[file.type];
  if (!ext || file.size === 0 || file.size > 10 * 1024 * 1024)
    throw new Error("Choose a JPG, PNG, WebP, MP4 or WebM file under 10 MB.");
  const path = `${uid}/${placeId}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage
    .from("place-media")
    .upload(path, file, { contentType: file.type });
  if (up.error) throw up.error;
  const kind = file.type.startsWith("video") ? "video" : "image";
  const { error } = await supabase
    .from("user_place_media")
    .insert({ user_id: uid, place_id: placeId, path, kind });
  if (error) {
    await supabase.storage.from("place-media").remove([path]);
    throw error;
  }
}

export async function deleteMedia(item: PlaceMedia) {
  const removed = await supabase.storage.from("place-media").remove([item.path]);
  if (removed.error) throw new Error("Could not remove the file. Please try again.");
  const { error } = await supabase.from("user_place_media").delete().eq("id", item.id);
  if (error) throw error;
}

export async function signedUrl(path: string) {
  const { data } = await supabase.storage.from("place-media").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/* Reels */

export function reelProvider(url: string) {
  return parseReelUrl(url).provider;
}
export function reelEmbedUrl(url: string, _provider?: string) {
  return safeReelEmbed(url);
}

export async function fetchReels(placeIds: string[]): Promise<PlaceReel[]> {
  if (!placeIds.length) return [];
  const { data, error } = await supabase
    .from("user_place_reels")
    .select("id,place_id,url,provider,title")
    .in("place_id", placeIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PlaceReel[];
}

export async function addReel(placeId: string, url: string, title?: string) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { error } = await supabase.from("user_place_reels").insert({
    user_id: uid,
    place_id: placeId,
    url: parseReelUrl(url).url,
    provider: reelProvider(url),
    title: title ?? null,
  });
  if (error) throw error;
}

export async function deleteReel(id: string) {
  const { error } = await supabase.from("user_place_reels").delete().eq("id", id);
  if (error) throw error;
}

export async function savePlaceWithReel(input: {
  requestId: string;
  mapId: string;
  name: string;
  address: string;
  lat: number;
  lon: number;
  emoji: string;
  category: string;
  url: string;
}) {
  const link = parseReelUrl(input.url);
  const { data, error } = await (supabase as any).rpc("save_place_with_reel", {
    p_request_id: input.requestId,
    p_map_id: input.mapId,
    p_name: input.name,
    p_address: input.address,
    p_lat: input.lat,
    p_lon: input.lon,
    p_emoji: input.emoji,
    p_category: input.category,
    p_url: link.url,
    p_provider: link.provider,
  });
  if (error) throw new Error("Could not save. Please retry; this will not create a duplicate.");
  return data;
}
