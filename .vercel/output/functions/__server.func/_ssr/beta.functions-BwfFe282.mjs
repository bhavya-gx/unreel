import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createServerRpc } from "./createServerRpc-CaZln4ht.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/beta.functions-BwfFe282.js
function anonClient() {
	const url = process.env["SUPABASE_URL"];
	const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
	if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
	return createClient(url, key, {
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
}
var betaStatus_createServerFn_handler = createServerRpc({
	id: "87b5cf357963e52752936cdf0a51fd125fa5ad3df9010dec0add6029cd9c70a1",
	name: "betaStatus",
	filename: "src/lib/beta.functions.ts"
}, (opts) => betaStatus.__executeServer(opts));
var betaStatus = createServerFn({ method: "GET" }).handler(betaStatus_createServerFn_handler, async () => {
	const { data, error } = await anonClient().rpc("beta_status");
	if (error || !data) return {
		seatsUsed: null,
		seatCap: null,
		open: true,
		configured: false
	};
	const d = data;
	return {
		seatsUsed: d.seats_used,
		seatCap: d.seat_cap,
		open: d.seats_used < d.seat_cap,
		configured: true
	};
});
var reportClientError_createServerFn_handler = createServerRpc({
	id: "982876d895fcb33b82dc3c8eda8615f0d28cb014d586aa754d310981e3792c60",
	name: "reportClientError",
	filename: "src/lib/beta.functions.ts"
}, (opts) => reportClientError.__executeServer(opts));
var reportClientError = createServerFn({ method: "POST" }).inputValidator((input) => ({
	message: String(input?.message ?? "").slice(0, 500),
	stack: String(input?.stack ?? "").slice(0, 4e3),
	path: String(input?.path ?? "").slice(0, 300),
	userAgent: String(input?.userAgent ?? "").slice(0, 300)
})).handler(reportClientError_createServerFn_handler, async ({ data }) => {
	console.error(`[client-error] ${data.path} :: ${data.message}\n${data.stack.slice(0, 600)}`);
	const { error } = await anonClient().from("client_errors").insert({
		path: data.path,
		message: data.message,
		stack: data.stack,
		user_agent: data.userAgent
	});
	if (error && !/does not exist|Could not find/i.test(error.message)) console.error("[client-error] could not store", error.message);
	return { ok: true };
});
//#endregion
export { betaStatus_createServerFn_handler, reportClientError_createServerFn_handler };
