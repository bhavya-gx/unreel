//#region node_modules/.nitro/vite/services/ssr/assets/geo.server-Bv4xgNRj.js
var UA = "Unreel/0.1 (open source beta; https://github.com/bhavya-gx/unreel)";
var BAY_AREA_VIEWBOX = "-123.2,38.3,-121.5,37.0";
function geoProvider() {
	return process.env["GOOGLE_MAPS_API_KEY"] ? "google" : "osm";
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var lastOsmCall = 0;
async function osmThrottle() {
	const wait = 1100 - (Date.now() - lastOsmCall);
	if (wait > 0) await sleep(wait);
	lastOsmCall = Date.now();
}
function nominatimHit(r) {
	const a = r.address ?? {};
	const address = [
		[a["house_number"], a["road"]].filter(Boolean).join(" "),
		a["city"] ?? a["town"] ?? a["village"] ?? a["county"],
		a["state"]
	].filter(Boolean).join(", ") || r.display_name;
	return {
		id: `osm:${r.osm_type}:${r.osm_id}`,
		name: r.name || r.display_name.split(",")[0].trim(),
		address,
		lat: Number(r.lat),
		lon: Number(r.lon)
	};
}
/** Business or address search. */
async function searchPlaces(query, limit = 6) {
	const key = process.env["GOOGLE_MAPS_API_KEY"];
	if (key) {
		const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Goog-Api-Key": key,
				"X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location"
			},
			body: JSON.stringify({
				textQuery: query,
				maxResultCount: limit
			})
		});
		if (!res.ok) throw new Error(`Place search failed [${res.status}]: ${(await res.text()).slice(0, 200)}`);
		return ((await res.json()).places ?? []).filter((p) => p.location).map((p) => ({
			id: p.id,
			name: p.displayName?.text ?? p.formattedAddress ?? query,
			address: p.formattedAddress ?? "",
			lat: p.location.latitude,
			lon: p.location.longitude
		}));
	}
	await osmThrottle();
	const params = new URLSearchParams({
		q: query,
		format: "jsonv2",
		limit: String(limit),
		addressdetails: "1",
		viewbox: BAY_AREA_VIEWBOX,
		bounded: "0"
	});
	const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { headers: {
		"User-Agent": UA,
		"Accept-Language": "en"
	} });
	if (!res.ok) throw new Error(`Place search failed [${res.status}]`);
	return (await res.json()).filter((r) => r.lat && r.lon).map(nominatimHit);
}
/** One address to coordinates. */
async function geocodeOne(address) {
	const key = process.env["GOOGLE_MAPS_API_KEY"];
	if (key) {
		const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${key}`);
		if (!res.ok) throw new Error(`Geocoding failed [${res.status}]`);
		const hit = (await res.json()).results?.[0];
		if (!hit) return null;
		return {
			id: hit.place_id,
			name: address,
			address: hit.formatted_address,
			lat: hit.geometry.location.lat,
			lon: hit.geometry.location.lng
		};
	}
	const hits = await searchPlaces(address, 1);
	return hits[0] ? {
		...hits[0],
		name: address
	} : null;
}
/** Driving minutes from one origin to many destinations. null where no route. */
async function driveMinutes(origin, destinations) {
	const out = destinations.map(() => null);
	if (!destinations.length) return out;
	const key = process.env["GOOGLE_MAPS_API_KEY"];
	if (key) {
		const res = await fetch("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Goog-Api-Key": key,
				"X-Goog-FieldMask": "originIndex,destinationIndex,duration,condition"
			},
			body: JSON.stringify({
				origins: [{ waypoint: { location: { latLng: {
					latitude: origin.lat,
					longitude: origin.lon
				} } } }],
				destinations: destinations.map((d) => ({ waypoint: { location: { latLng: {
					latitude: d.lat,
					longitude: d.lon
				} } } })),
				travelMode: "DRIVE"
			})
		});
		if (!res.ok) throw new Error(`Drive times failed [${res.status}]`);
		const rows = await res.json();
		for (const row of rows) {
			if (row.condition && row.condition !== "ROUTE_EXISTS") continue;
			const seconds = Number(String(row.duration ?? "").replace("s", ""));
			if (Number.isFinite(seconds)) out[row.destinationIndex] = Math.max(1, Math.round(seconds / 60));
		}
		return out;
	}
	const coords = [origin, ...destinations].map((c) => `${c.lon},${c.lat}`).join(";");
	const res = await fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`, { headers: { "User-Agent": UA } });
	if (!res.ok) throw new Error(`Drive times failed [${res.status}]`);
	const json = await res.json();
	if (json.code !== "Ok" || !json.durations?.[0]) return out;
	json.durations[0].slice(1).forEach((seconds, i) => {
		if (typeof seconds === "number") out[i] = Math.max(1, Math.round(seconds / 60));
	});
	return out;
}
//#endregion
export { searchPlaces as i, geoProvider as n, geocodeOne as r, driveMinutes as t };
