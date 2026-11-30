import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createServerRpc } from "./createServerRpc-CaZln4ht.mjs";
import { i as searchPlaces, n as geoProvider, r as geocodeOne, t as driveMinutes } from "./geo.server-Bv4xgNRj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/maps.functions-CqOErqPZ.js
var searchAddresses_createServerFn_handler = createServerRpc({
	id: "854568c0ba091f7a0352cb5fef5cb08d44333a606c336eb409db6fb2597d24d7",
	name: "searchAddresses",
	filename: "src/lib/maps.functions.ts"
}, (opts) => searchAddresses.__executeServer(opts));
var searchAddresses = createServerFn({ method: "POST" }).inputValidator((input) => {
	const query = String(input?.query ?? "").trim().slice(0, 200);
	if (query.length < 3) throw new Error("Type at least 3 characters");
	return { query };
}).handler(searchAddresses_createServerFn_handler, async ({ data }) => searchPlaces(data.query, 6));
var geocodeAddresses_createServerFn_handler = createServerRpc({
	id: "7d788b3daf1da5f0f31448083f0c7612eb0090da11b930301832ceede00ca909",
	name: "geocodeAddresses",
	filename: "src/lib/maps.functions.ts"
}, (opts) => geocodeAddresses.__executeServer(opts));
var geocodeAddresses = createServerFn({ method: "POST" }).inputValidator((input) => {
	const addresses = (input?.addresses ?? []).map((a) => String(a).trim()).filter(Boolean).slice(0, 25);
	if (!addresses.length) throw new Error("No addresses given");
	return { addresses };
}).handler(geocodeAddresses_createServerFn_handler, async ({ data }) => {
	const out = [];
	for (const address of data.addresses) {
		const hit = await geocodeOne(address);
		if (hit) out.push({
			input: address,
			name: address,
			address: hit.address,
			lat: hit.lat,
			lon: hit.lon
		});
	}
	return out;
});
var driveTimes_createServerFn_handler = createServerRpc({
	id: "0055d0277bb6a9522b3e61c479512fec17d61672f5a749b5effe4e69c0b73ce8",
	name: "driveTimes",
	filename: "src/lib/maps.functions.ts"
}, (opts) => driveTimes.__executeServer(opts));
var driveTimes = createServerFn({ method: "POST" }).inputValidator((input) => {
	const destinations = (input?.destinations ?? []).slice(0, 25);
	if (!input?.origin || !destinations.length) throw new Error("Origin and destinations are required");
	return {
		origin: input.origin,
		destinations
	};
}).handler(driveTimes_createServerFn_handler, async ({ data }) => driveMinutes(data.origin, data.destinations));
var mapProvider_createServerFn_handler = createServerRpc({
	id: "0e26ee5c24684742e0595d76ac0d5ebbfac506e5ee5454238e6586874e9ee3dc",
	name: "mapProvider",
	filename: "src/lib/maps.functions.ts"
}, (opts) => mapProvider.__executeServer(opts));
var mapProvider = createServerFn({ method: "GET" }).handler(mapProvider_createServerFn_handler, async () => geoProvider());
//#endregion
export { driveTimes_createServerFn_handler, geocodeAddresses_createServerFn_handler, mapProvider_createServerFn_handler, searchAddresses_createServerFn_handler };
