import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createServerRpc } from "./createServerRpc-CaZln4ht.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/cali.functions-D__RlfR4.js
var getCaliData_createServerFn_handler = createServerRpc({
	id: "35b88cbf9abb11134b4747bcdae8449b2ed97d1a186e50f0ed1a3c07ba564320",
	name: "getCaliData",
	filename: "src/lib/cali.functions.ts"
}, (opts) => getCaliData.__executeServer(opts));
var getCaliData = createServerFn({ method: "GET" }).handler(getCaliData_createServerFn_handler, async () => {
	const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
	const supabase = createClient(process.env["SUPABASE_URL"], key, {
		auth: {
			persistSession: false,
			autoRefreshToken: false
		},
		global: { fetch: (input, init) => {
			const h = new Headers(init?.headers);
			if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
			h.set("apikey", key);
			return fetch(input, {
				...init,
				headers: h
			});
		} }
	});
	const [categories, anchors, places, dayTrips, vintageMarkets, hiddenBars, exclusions, events] = await Promise.all([
		supabase.from("categories").select("key,label,color,sort_order").order("sort_order"),
		supabase.from("anchors").select("key,label,address,lat,lon"),
		supabase.from("places").select("*").order("id"),
		supabase.from("day_trips").select("*").order("id"),
		supabase.from("vintage_markets").select("*").order("id"),
		supabase.from("hidden_bars").select("*").order("id"),
		supabase.from("exclusions").select("*").order("id"),
		supabase.from("events").select("*").neq("status", "discarded").order("start_date", { nullsFirst: false }).order("name")
	]);
	const first = [
		categories,
		anchors,
		places,
		dayTrips,
		vintageMarkets,
		hiddenBars,
		exclusions,
		events
	].find((r) => r.error);
	if (first?.error) throw new Error(first.error.message);
	return {
		categories: categories.data ?? [],
		anchors: anchors.data ?? [],
		places: places.data ?? [],
		dayTrips: dayTrips.data ?? [],
		vintageMarkets: vintageMarkets.data ?? [],
		hiddenBars: hiddenBars.data ?? [],
		exclusions: exclusions.data ?? [],
		events: events.data ?? []
	};
});
//#endregion
export { getCaliData_createServerFn_handler };
