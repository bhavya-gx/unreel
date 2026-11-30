import { t as supabase } from "./client-CoUB5AdU.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/user-map-Dk9UXXSc.js
var CATEGORIES = [
	{
		key: "food",
		label: "Food",
		color: "#FF2D78"
	},
	{
		key: "drinks",
		label: "Drinks",
		color: "#7A5CFF"
	},
	{
		key: "activity",
		label: "Activities",
		color: "#00B37E"
	},
	{
		key: "shopping",
		label: "Shopping",
		color: "#FF8A00"
	},
	{
		key: "nature",
		label: "Nature",
		color: "#0EA5E9"
	},
	{
		key: "other",
		label: "Other",
		color: "#6B7280"
	}
];
function categoryColor(key) {
	return CATEGORIES.find((c) => c.key === key)?.color ?? "#6B7280";
}
/** The signed-in person's map, created on signup by the database. */
async function fetchMyMap() {
	const { data: auth } = await supabase.auth.getUser();
	const uid = auth.user?.id;
	if (!uid) return null;
	const { data, error } = await supabase.from("user_maps").select("*").eq("user_id", uid).maybeSingle();
	if (error) throw error;
	if (data) return data;
	const created = await supabase.from("user_maps").insert({ user_id: uid }).select("*").single();
	if (created.error) throw created.error;
	return created.data;
}
async function updateMap(id, patch) {
	const { error } = await supabase.from("user_maps").update(patch).eq("id", id);
	if (error) throw error;
}
async function fetchPlaces(mapId) {
	const { data, error } = await supabase.from("user_places").select("*").eq("map_id", mapId).order("position").order("name");
	if (error) throw error;
	return data ?? [];
}
async function addPlace(input) {
	const { data: auth } = await supabase.auth.getUser();
	const uid = auth.user?.id;
	if (!uid) throw new Error("Not signed in");
	const { data, error } = await supabase.from("user_places").insert({
		user_id: uid,
		map_id: input.mapId,
		name: input.name,
		address: input.address,
		lat: input.lat ?? null,
		lon: input.lon ?? null,
		emoji: input.emoji ?? "📍",
		category: input.category ?? "other",
		note: input.note ?? null
	}).select("*").single();
	if (error) throw error;
	return data;
}
async function updatePlace(id, patch) {
	const { error } = await supabase.from("user_places").update(patch).eq("id", id);
	if (error) throw error;
}
async function deletePlace(id) {
	const { error } = await supabase.from("user_places").delete().eq("id", id);
	if (error) throw error;
}
async function importStarterPack() {
	const { data, error } = await supabase.rpc("import_starter_pack");
	if (error) throw error;
	return data ?? 0;
}
async function fetchHomeBases() {
	const { data, error } = await supabase.from("user_home_bases").select("id,label,address,lat,lon,is_active").order("created_at");
	if (error) throw error;
	return data ?? [];
}
async function addHomeBase(input) {
	const { data: auth } = await supabase.auth.getUser();
	const uid = auth.user?.id;
	if (!uid) throw new Error("Not signed in");
	const existing = await fetchHomeBases();
	const { error } = await supabase.from("user_home_bases").insert({
		...input,
		user_id: uid,
		is_active: existing.length === 0
	});
	if (error) throw error;
}
async function setActiveHomeBase(id) {
	const { data: auth } = await supabase.auth.getUser();
	const uid = auth.user?.id;
	if (!uid) throw new Error("Not signed in");
	await supabase.from("user_home_bases").update({ is_active: false }).eq("user_id", uid);
	const { error } = await supabase.from("user_home_bases").update({ is_active: true }).eq("id", id);
	if (error) throw error;
}
async function updateHomeBase(id, patch) {
	const { error } = await supabase.from("user_home_bases").update({
		...patch,
		updated_at: (/* @__PURE__ */ new Date()).toISOString()
	}).eq("id", id);
	if (error) throw error;
}
async function deleteHomeBase(id) {
	const { error } = await supabase.from("user_home_bases").delete().eq("id", id);
	if (error) throw error;
}
async function fetchMedia(placeIds) {
	if (!placeIds.length) return [];
	const { data, error } = await supabase.from("user_place_media").select("id,place_id,path,kind,caption").in("place_id", placeIds).order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function uploadMedia(placeId, file) {
	const { data: auth } = await supabase.auth.getUser();
	const uid = auth.user?.id;
	if (!uid) throw new Error("Not signed in");
	const ext = file.name.split(".").pop() ?? "bin";
	const path = `${uid}/${placeId}/${crypto.randomUUID()}.${ext}`;
	const up = await supabase.storage.from("place-media").upload(path, file, { contentType: file.type });
	if (up.error) throw up.error;
	const kind = file.type.startsWith("video") ? "video" : "image";
	const { error } = await supabase.from("user_place_media").insert({
		user_id: uid,
		place_id: placeId,
		path,
		kind
	});
	if (error) throw error;
}
async function deleteMedia(item) {
	await supabase.storage.from("place-media").remove([item.path]);
	const { error } = await supabase.from("user_place_media").delete().eq("id", item.id);
	if (error) throw error;
}
async function signedUrl(path) {
	const { data } = await supabase.storage.from("place-media").createSignedUrl(path, 3600);
	return data?.signedUrl ?? null;
}
function reelProvider(url) {
	const u = url.toLowerCase();
	if (u.includes("instagram.")) return "instagram";
	if (u.includes("tiktok.")) return "tiktok";
	if (u.includes("youtube.") || u.includes("youtu.be")) return "youtube";
	return "other";
}
function reelEmbedUrl(url, provider) {
	if (provider === "youtube") {
		const id = url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/)?.[1];
		return id ? `https://www.youtube.com/embed/${id}` : null;
	}
	if (provider === "instagram") return `${url.split("?")[0].replace(/\/$/, "")}/embed`;
	return null;
}
async function fetchReels(placeIds) {
	if (!placeIds.length) return [];
	const { data, error } = await supabase.from("user_place_reels").select("id,place_id,url,provider,title").in("place_id", placeIds).order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function addReel(placeId, url, title) {
	const { data: auth } = await supabase.auth.getUser();
	const uid = auth.user?.id;
	if (!uid) throw new Error("Not signed in");
	const { error } = await supabase.from("user_place_reels").insert({
		user_id: uid,
		place_id: placeId,
		url,
		provider: reelProvider(url),
		title: title ?? null
	});
	if (error) throw error;
}
async function deleteReel(id) {
	const { error } = await supabase.from("user_place_reels").delete().eq("id", id);
	if (error) throw error;
}
//#endregion
export { uploadMedia as S, setActiveHomeBase as _, categoryColor as a, updateMap as b, deletePlace as c, fetchMedia as d, fetchMyMap as f, reelEmbedUrl as g, importStarterPack as h, addReel as i, deleteReel as l, fetchReels as m, addHomeBase as n, deleteHomeBase as o, fetchPlaces as p, addPlace as r, deleteMedia as s, CATEGORIES as t, fetchHomeBases as u, signedUrl as v, updatePlace as x, updateHomeBase as y };
