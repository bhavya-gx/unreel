import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createServerRpc } from "./createServerRpc-CaZln4ht.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/events.public.functions-CAqiRliT.js
var COOLDOWN_MS = 27e5;
var requestPublicEventsRefresh_createServerFn_handler = createServerRpc({
	id: "54253f6ccfdf8182c3aed3a7ef41fd02f587357090b0375dd616fd0bbcf3aaf8",
	name: "requestPublicEventsRefresh",
	filename: "src/lib/events.public.functions.ts"
}, (opts) => requestPublicEventsRefresh.__executeServer(opts));
var requestPublicEventsRefresh = createServerFn({ method: "POST" }).handler(requestPublicEventsRefresh_createServerFn_handler, async () => {
	const { supabaseAdmin } = await import("./client.server-KzwUIAkW.mjs");
	let lastRun = null;
	try {
		const { data } = await supabaseAdmin.from("event_ingest_runs").select("created_at, items_added, items_found").order("created_at", { ascending: false }).limit(1).maybeSingle();
		lastRun = data;
	} catch {
		return { state: "not_configured" };
	}
	if (lastRun) {
		if (Date.now() - new Date(lastRun.created_at).getTime() < COOLDOWN_MS) return {
			state: "throttled",
			nextAvailableAt: new Date(new Date(lastRun.created_at).getTime() + COOLDOWN_MS).toISOString(),
			lastRun
		};
	}
	try {
		const { runIngest } = await import("./events.ingest.server-B-zAZWJP.mjs");
		const { found, added, updated, skipped } = await runIngest("public_demo");
		const { geocodePendingEvents } = await import("./events.geo.server-BvUhsRbL.mjs");
		await geocodePendingEvents(15).catch(() => null);
		return {
			state: "ran",
			found,
			added,
			updated,
			skipped
		};
	} catch {
		return { state: "not_configured" };
	}
});
//#endregion
export { requestPublicEventsRefresh_createServerFn_handler };
