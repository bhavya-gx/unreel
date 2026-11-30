import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/GoogleMapView-DZtE1lGf.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var loading = null;
/** Loads the Google Maps JS API once, asynchronously, and resolves when ready. */
function loadGoogleMaps() {
	if (typeof window === "undefined") return Promise.reject(/* @__PURE__ */ new Error("Maps only load in the browser"));
	if (window.google?.maps) return Promise.resolve(window.google.maps);
	if (loading) return loading;
	const key = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY": "AIzaSyBmvJph4LmrbtW7skeczzpBIyb9WWzFKo4",
		"VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID": "aff5389676b5717b4aba5a86400e2388",
		"VITE_SUPABASE_PROJECT_ID": "cjldkdievxazabbsjcps",
		"VITE_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_AXIlX-z-pfvPLeodKaOYzg__JeTNBo3",
		"VITE_SUPABASE_URL": "https://cjldkdievxazabbsjcps.supabase.co"
	}["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
	const channel = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY": "AIzaSyBmvJph4LmrbtW7skeczzpBIyb9WWzFKo4",
		"VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID": "aff5389676b5717b4aba5a86400e2388",
		"VITE_SUPABASE_PROJECT_ID": "cjldkdievxazabbsjcps",
		"VITE_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_AXIlX-z-pfvPLeodKaOYzg__JeTNBo3",
		"VITE_SUPABASE_URL": "https://cjldkdievxazabbsjcps.supabase.co"
	}["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
	if (!key) return Promise.reject(/* @__PURE__ */ new Error("Google Maps key is missing"));
	loading = new Promise((resolve, reject) => {
		window.__sfMapReady = () => resolve(window.google.maps);
		const s = document.createElement("script");
		s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__sfMapReady${channel ? `&channel=${channel}` : ""}`;
		s.async = true;
		s.onerror = () => reject(/* @__PURE__ */ new Error("Google Maps failed to load"));
		document.head.appendChild(s);
	});
	return loading;
}
function pinIcon(color) {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 52" width="34" height="44">
    <path d="M20 51C20 51 37 30.5 37 19C37 9.6 29.4 2 20 2C10.6 2 3 9.6 3 19C3 30.5 20 51 20 51Z"
      fill="${color}" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>`;
	return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
function GoogleMapView({ pins, bases = [], selectedId = null, onSelect }) {
	const container = (0, import_react.useRef)(null);
	const mapRef = (0, import_react.useRef)(null);
	const markers = (0, import_react.useRef)({});
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		loadGoogleMaps().then((maps) => {
			if (cancelled || !container.current || mapRef.current) return;
			mapRef.current = new maps.Map(container.current, {
				center: {
					lat: 37.7749,
					lng: -122.4194
				},
				zoom: 12,
				streetViewControl: false,
				mapTypeControl: false,
				fullscreenControl: false
			});
		}).catch((e) => !cancelled && setError(e.message));
		return () => {
			cancelled = true;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		if (!map || !window.google?.maps) return;
		const maps = window.google.maps;
		const wanted = /* @__PURE__ */ new Set([...pins.map((p) => p.id), ...bases.map((b) => `base:${b.id}`)]);
		for (const [id, marker] of Object.entries(markers.current)) if (!wanted.has(id)) {
			marker.setMap(null);
			delete markers.current[id];
		}
		for (const p of pins) {
			const existing = markers.current[p.id];
			if (existing) {
				existing.setPosition({
					lat: p.lat,
					lng: p.lon
				});
				continue;
			}
			const marker = new maps.Marker({
				map,
				position: {
					lat: p.lat,
					lng: p.lon
				},
				title: p.name,
				icon: {
					url: pinIcon(p.color),
					scaledSize: new maps.Size(34, 44),
					labelOrigin: new maps.Point(17, 17)
				},
				label: {
					text: p.emoji,
					fontSize: "16px"
				}
			});
			marker.addListener("click", () => onSelect?.(p.id));
			markers.current[p.id] = marker;
		}
		for (const b of bases) {
			const key = `base:${b.id}`;
			if (markers.current[key]) continue;
			markers.current[key] = new maps.Marker({
				map,
				position: {
					lat: b.lat,
					lng: b.lon
				},
				title: b.label,
				icon: {
					url: pinIcon("#1B1B21"),
					scaledSize: new maps.Size(34, 44),
					labelOrigin: new maps.Point(17, 17)
				},
				label: {
					text: "🏠",
					fontSize: "16px"
				}
			});
		}
		const all = [...pins.map((p) => ({
			lat: p.lat,
			lng: p.lon
		})), ...bases.map((b) => ({
			lat: b.lat,
			lng: b.lon
		}))];
		if (all.length) {
			const bounds = new maps.LatLngBounds();
			all.forEach((c) => bounds.extend(c));
			if (all.length === 1) map.setCenter(all[0]), map.setZoom(14);
			else map.fitBounds(bounds, 48);
		}
	}, [
		pins,
		bases,
		onSelect
	]);
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		if (!map || !selectedId) return;
		const marker = markers.current[selectedId];
		if (marker) {
			const pos = marker.getPosition();
			if (pos) map.panTo(pos);
		}
	}, [selectedId]);
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid h-full w-full place-items-center bg-muted px-6 text-center text-sm text-muted-foreground",
		children: error
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: container,
		className: "h-full w-full"
	});
}
//#endregion
export { GoogleMapView as t };
