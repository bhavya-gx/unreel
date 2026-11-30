import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
import { h as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as useServerFn } from "./useServerFn-CrZF2pjq.mjs";
import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createSsrRpc } from "./createSsrRpc-CQ0oorps.mjs";
import { t as signOut } from "./auth-BexnBLkb.mjs";
import { t as toast } from "../_libs/sonner.mjs";
import { t as GoogleMapView } from "./GoogleMapView-DZtE1lGf.mjs";
import { S as uploadMedia, _ as setActiveHomeBase, a as categoryColor, b as updateMap, c as deletePlace, d as fetchMedia, f as fetchMyMap, g as reelEmbedUrl, h as importStarterPack, i as addReel, l as deleteReel, m as fetchReels, n as addHomeBase, o as deleteHomeBase, p as fetchPlaces, r as addPlace, s as deleteMedia, t as CATEGORIES, u as fetchHomeBases, v as signedUrl, x as updatePlace, y as updateHomeBase } from "./user-map-Dk9UXXSc.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-0bYFZpgs.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/map-Dg6s-n0N.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Address / business search used by the "add a place" box. */
var searchAddresses = createServerFn({ method: "POST" }).inputValidator((input) => {
	const query = String(input?.query ?? "").trim().slice(0, 200);
	if (query.length < 3) throw new Error("Type at least 3 characters");
	return { query };
}).handler(createSsrRpc("854568c0ba091f7a0352cb5fef5cb08d44333a606c336eb409db6fb2597d24d7"));
/** Plain geocoding, used for bulk paste-in of addresses. */
var geocodeAddresses = createServerFn({ method: "POST" }).inputValidator((input) => {
	const addresses = (input?.addresses ?? []).map((a) => String(a).trim()).filter(Boolean).slice(0, 25);
	if (!addresses.length) throw new Error("No addresses given");
	return { addresses };
}).handler(createSsrRpc("7d788b3daf1da5f0f31448083f0c7612eb0090da11b930301832ceede00ca909"));
/** Real driving times from one origin to many destinations, in minutes. */
var driveTimes = createServerFn({ method: "POST" }).inputValidator((input) => {
	const destinations = (input?.destinations ?? []).slice(0, 25);
	if (!input?.origin || !destinations.length) throw new Error("Origin and destinations are required");
	return {
		origin: input.origin,
		destinations
	};
}).handler(createSsrRpc("0055d0277bb6a9522b3e61c479512fec17d61672f5a749b5effe4e69c0b73ce8"));
createServerFn({ method: "GET" }).handler(createSsrRpc("0e26ee5c24684742e0595d76ac0d5ebbfac506e5ee5454238e6586874e9ee3dc"));
function AddPlaceBar({ mapId, onAdded }) {
	const search = useServerFn(searchAddresses);
	const geocode = useServerFn(geocodeAddresses);
	const [query, setQuery] = (0, import_react.useState)("");
	const [hits, setHits] = (0, import_react.useState)([]);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [bulkOpen, setBulkOpen] = (0, import_react.useState)(false);
	const [bulk, setBulk] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)("other");
	const runSearch = async () => {
		if (query.trim().length < 3) return;
		setBusy(true);
		try {
			setHits(await search({ data: { query } }));
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Search failed");
		} finally {
			setBusy(false);
		}
	};
	const pick = async (hit) => {
		try {
			await addPlace({
				mapId,
				name: hit.name,
				address: hit.address,
				lat: hit.lat,
				lon: hit.lon,
				category
			});
			setQuery("");
			setHits([]);
			onAdded();
			toast.success(`${hit.name} added`);
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not add that place");
		}
	};
	const addBulk = async () => {
		const lines = bulk.split("\n").map((l) => l.trim()).filter(Boolean);
		if (!lines.length) return;
		setBusy(true);
		try {
			const results = await geocode({ data: { addresses: lines } });
			for (const r of results) await addPlace({
				mapId,
				name: r.name,
				address: r.address,
				lat: r.lat,
				lon: r.lon,
				category
			});
			setBulk("");
			setBulkOpen(false);
			onAdded();
			toast.success(`${results.length} of ${lines.length} added`);
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not add those addresses");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-3xl border border-border bg-card p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: query,
						onChange: (e) => setQuery(e.target.value),
						onKeyDown: (e) => e.key === "Enter" && runSearch(),
						placeholder: "Add a place or address",
						"aria-label": "Search for a place or address",
						className: "min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: category,
						onChange: (e) => setCategory(e.target.value),
						"aria-label": "Category for new places",
						className: "min-h-11 rounded-full border border-border bg-background px-3 text-sm font-semibold text-ink",
						children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: c.key,
							children: c.label
						}, c.key))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: runSearch,
						disabled: busy,
						className: "min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60",
						children: busy ? "…" : "Search"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setBulkOpen((v) => !v),
						className: "min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
						children: bulkOpen ? "Close" : "Paste many"
					})
				]
			}),
			hits.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border",
				children: hits.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => pick(h),
					className: "flex min-h-14 w-full flex-col justify-center px-3 py-2 text-left hover:bg-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-semibold text-ink",
						children: h.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate text-xs text-muted-foreground",
						children: h.address
					})]
				}) }, h.id))
			}),
			bulkOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					value: bulk,
					onChange: (e) => setBulk(e.target.value),
					rows: 5,
					placeholder: "One address per line\n123 Main St, San Francisco\nFerry Building, SF",
					className: "w-full rounded-2xl border border-border bg-background p-3 text-sm text-ink"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: addBulk,
					disabled: busy,
					className: "mt-2 min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60",
					children: busy ? "Adding…" : "Add all"
				})]
			})
		]
	});
}
/** Reads a reel link, works out the venue it shows, and resolves it to a pin. */
var resolveReelPlace = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => {
	const url = String(input?.url ?? "").trim();
	if (!/^https?:\/\//i.test(url)) throw new Error("Paste a full link starting with https://");
	return {
		url: url.slice(0, 500),
		cityHint: String(input?.cityHint ?? "San Francisco").slice(0, 80)
	};
}).handler(createSsrRpc("85d66b9976fe975ea2dafd3734de470361f610d3f705d3c7dc0ab255080bea35"));
function AddFromReel({ mapId, onAdded }) {
	const resolve = useServerFn(resolveReelPlace);
	const search = useServerFn(searchAddresses);
	const [url, setUrl] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [guess, setGuess] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [address, setAddress] = (0, import_react.useState)("");
	const [coords, setCoords] = (0, import_react.useState)(null);
	const [manual, setManual] = (0, import_react.useState)("");
	const reset = () => {
		setGuess(null);
		setUrl("");
		setName("");
		setAddress("");
		setCoords(null);
		setManual("");
	};
	const look = async () => {
		if (!url.trim()) return;
		setBusy(true);
		try {
			const g = await resolve({ data: { url: url.trim() } });
			setGuess(g);
			setName(g.place?.name ?? g.venue ?? "");
			setAddress(g.place?.address ?? "");
			setCoords(g.place ? {
				lat: g.place.lat,
				lon: g.place.lon
			} : null);
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not read that link");
		} finally {
			setBusy(false);
		}
	};
	const lookUpManually = async () => {
		if (manual.trim().length < 3) return;
		setBusy(true);
		try {
			const hit = (await search({ data: { query: manual.trim() } }))[0];
			if (!hit) throw new Error("No match for that place");
			setName(hit.name);
			setAddress(hit.address);
			setCoords({
				lat: hit.lat,
				lon: hit.lon
			});
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not find that place");
		} finally {
			setBusy(false);
		}
	};
	const save = async () => {
		if (!guess || !name.trim()) return;
		setBusy(true);
		try {
			const place = await addPlace({
				mapId,
				name: name.trim(),
				address: address.trim(),
				lat: coords?.lat ?? null,
				lon: coords?.lon ?? null,
				emoji: guess.emoji,
				category: guess.category
			});
			await addReel(place.id, guess.url, guess.caption ?? void 0);
			toast.success(`${name.trim()} added with the reel`);
			reset();
			onAdded();
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not save that place");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-3xl border border-border bg-card p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-sm font-semibold text-ink",
				children: "Add from a reel"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-0.5 text-xs text-muted-foreground",
				children: "Paste an Instagram, TikTok or YouTube link and we will find the place in it."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: url,
					onChange: (e) => setUrl(e.target.value),
					onKeyDown: (e) => e.key === "Enter" && look(),
					placeholder: "https://instagram.com/reel/…",
					"aria-label": "Reel link",
					className: "min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: look,
					disabled: busy,
					className: "min-h-11 shrink-0 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60",
					children: busy ? "Reading…" : "Find place"
				})]
			}),
			guess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 grid gap-2 rounded-2xl border border-border p-3",
				children: [
					!guess.venue && !coords && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "We could not work out the location from that link. Type the venue name and we will look it up."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: manual,
							onChange: (e) => setManual(e.target.value),
							onKeyDown: (e) => e.key === "Enter" && lookUpManually(),
							placeholder: "Venue name or address",
							"aria-label": "Search for the venue",
							className: "min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: lookUpManually,
							disabled: busy,
							className: "min-h-11 shrink-0 rounded-full border border-border px-4 text-sm font-semibold text-ink disabled:opacity-60",
							children: "Look up"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: name,
							onChange: (e) => setName(e.target.value),
							className: "min-h-11 rounded-2xl border border-border bg-background px-3 text-sm text-ink"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Address", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: address,
							onChange: (e) => setAddress(e.target.value),
							className: "min-h-11 rounded-2xl border border-border bg-background px-3 text-sm text-ink"
						})]
					}),
					coords && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: `https://maps.googleapis.com/maps/api/staticmap?center=${coords.lat},${coords.lon}&zoom=15&size=560x180&scale=2&markers=color:0xFF2D78%7C${coords.lat},${coords.lon}&key=${{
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
						}["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] ?? ""}`,
						alt: `Map preview for ${name}`,
						loading: "lazy",
						className: "h-24 w-full rounded-2xl object-cover"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: save,
							disabled: busy || !name.trim(),
							className: "min-h-11 flex-1 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60",
							children: "Save place with reel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: reset,
							className: "min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
							children: "Cancel"
						})]
					})
				]
			})
		]
	});
}
var VERDICTS = [
	{
		key: "go",
		label: "Worth it"
	},
	{
		key: "explore",
		label: "Explore"
	},
	{
		key: "confirm",
		label: "Confirm first"
	}
];
function UserPlaceSheet({ place, driveMinutes, onClose, onChanged }) {
	const [media, setMedia] = (0, import_react.useState)([]);
	const [urls, setUrls] = (0, import_react.useState)({});
	const [reels, setReels] = (0, import_react.useState)([]);
	const [reelUrl, setReelUrl] = (0, import_react.useState)("");
	const [note, setNote] = (0, import_react.useState)("");
	const [review, setReview] = (0, import_react.useState)("");
	const fileInput = (0, import_react.useRef)(null);
	const load = async (id) => {
		const [m, r] = await Promise.all([fetchMedia([id]), fetchReels([id])]);
		setMedia(m);
		setReels(r);
		const entries = await Promise.all(m.map(async (item) => [item.id, await signedUrl(item.path) ?? ""]));
		setUrls(Object.fromEntries(entries));
	};
	(0, import_react.useEffect)(() => {
		if (!place) return;
		setNote(place.note ?? "");
		setReview(place.review ?? "");
		load(place.id);
	}, [place?.id]);
	if (!place) return null;
	const save = async (patch) => {
		try {
			await updatePlace(place.id, patch);
			onChanged();
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not save");
		}
	};
	const share = async () => {
		const text = `${place.emoji} ${place.name}\n${place.address}`;
		const url = typeof window !== "undefined" ? window.location.href : "";
		if (navigator.share) await navigator.share({
			title: place.name,
			text,
			url
		}).catch(() => {});
		else {
			await navigator.clipboard.writeText(`${text}\n${url}`);
			toast.success("Copied");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] overflow-y-auto rounded-t-3xl border border-border bg-card p-4 shadow-2xl md:inset-y-0 md:right-0 md:left-auto md:w-[26rem] md:max-h-none md:rounded-none md:rounded-l-3xl",
		"aria-label": `${place.name} details`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid size-11 shrink-0 place-items-center rounded-2xl text-xl",
						style: { backgroundColor: `${categoryColor(place.category)}1f` },
						children: place.emoji
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "truncate text-lg font-bold text-ink",
								children: place.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-xs text-muted-foreground",
								children: place.address
							}),
							driveMinutes != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-xs text-muted-foreground",
								children: [
									"🚗 ",
									driveMinutes,
									" min drive"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						"aria-label": "Close",
						className: "grid size-11 place-items-center rounded-full border border-border text-ink",
						children: "✕"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-wrap gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => save({
							visited: !place.visited,
							visited_on: place.visited ? null : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
						}),
						"aria-pressed": place.visited,
						className: `min-h-11 rounded-full border px-4 text-sm font-semibold ${place.visited ? "border-ink bg-ink text-background" : "border-border text-ink"}`,
						children: place.visited ? "✓ Visited" : "Mark visited"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.address}`)}`,
						target: "_blank",
						rel: "noreferrer",
						className: "grid min-h-11 place-items-center rounded-full border border-border px-4 text-sm font-semibold text-ink",
						children: "Open in Maps"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: share,
						className: "min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
						children: "Share"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Category", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: place.category,
							onChange: (e) => save({ category: e.target.value }),
							className: "min-h-11 rounded-2xl border border-border bg-background px-3 text-sm font-semibold text-ink",
							children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: c.key,
								children: c.label
							}, c.key))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Your rating", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-1",
							children: [
								1,
								2,
								3,
								4,
								5
							].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => save({ rating: place.rating === n ? null : n }),
								"aria-label": `${n} star${n > 1 ? "s" : ""}`,
								className: "grid size-11 place-items-center text-xl",
								children: (place.rating ?? 0) >= n ? "★" : "☆"
							}, n))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Verdict", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: place.verdict,
							onChange: (e) => save({ verdict: e.target.value }),
							className: "min-h-11 rounded-2xl border border-border bg-background px-3 text-sm font-semibold text-ink",
							children: VERDICTS.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: v.key,
								children: v.label
							}, v.key))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Your review", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							value: review,
							onChange: (e) => setReview(e.target.value),
							onBlur: () => review !== (place.review ?? "") && save({ review }),
							rows: 3,
							placeholder: "What was it like?",
							className: "rounded-2xl border border-border bg-background p-3 text-sm text-ink"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-xs font-semibold text-muted-foreground",
						children: ["Private note", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							value: note,
							onChange: (e) => setNote(e.target.value),
							onBlur: () => note !== (place.note ?? "") && save({ note }),
							rows: 2,
							className: "rounded-2xl border border-border bg-background p-3 text-sm text-ink"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-ink",
						children: "Photos and videos"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						ref: fileInput,
						type: "file",
						accept: "image/*,video/*",
						className: "hidden",
						onChange: async (e) => {
							const file = e.target.files?.[0];
							if (!file) return;
							try {
								await uploadMedia(place.id, file);
								await load(place.id);
								toast.success("Uploaded");
							} catch (err) {
								toast.error(err instanceof Error ? err.message : "Upload failed");
							}
							e.target.value = "";
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => fileInput.current?.click(),
						className: "mt-2 min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
						children: "Add photo or video"
					}),
					media.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid grid-cols-3 gap-2",
						children: media.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative overflow-hidden rounded-2xl border border-border",
							children: [m.kind === "video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
								src: urls[m.id],
								controls: true,
								className: "h-24 w-full object-cover"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: urls[m.id],
								alt: m.caption ?? place.name,
								className: "h-24 w-full object-cover"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: async () => {
									await deleteMedia(m);
									load(place.id);
								},
								"aria-label": "Delete",
								className: "absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-background/90 text-xs",
								children: "✕"
							})]
						}, m.id))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-ink",
						children: "Reels"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: reelUrl,
							onChange: (e) => setReelUrl(e.target.value),
							placeholder: "Paste a reel link",
							className: "min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-ink"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: async () => {
								if (!reelUrl.trim()) return;
								try {
									await addReel(place.id, reelUrl.trim());
									setReelUrl("");
									load(place.id);
								} catch (e) {
									toast.error(e instanceof Error ? e.message : "Could not add that link");
								}
							},
							className: "min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background",
							children: "Add"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-2 grid gap-2",
						children: reels.map((r) => {
							const embed = reelEmbedUrl(r.url, r.provider);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "overflow-hidden rounded-2xl border border-border",
								children: [embed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
									src: embed,
									title: r.title ?? r.url,
									className: "h-64 w-full",
									allowFullScreen: true,
									loading: "lazy"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: r.url,
									target: "_blank",
									rel: "noreferrer",
									className: "block truncate p-3 text-sm text-ink",
									children: r.url
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: async () => {
										await deleteReel(r.id);
										load(place.id);
									},
									className: "min-h-11 w-full border-t border-border text-xs font-semibold text-muted-foreground",
									children: "Remove reel"
								})]
							}, r.id);
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: async () => {
					if (!confirm(`Remove ${place.name} from your map?`)) return;
					await deletePlace(place.id);
					onClose();
					onChanged();
				},
				className: "mt-6 min-h-11 w-full rounded-full border border-border text-sm font-semibold text-muted-foreground",
				children: "Delete this place"
			})
		]
	});
}
function HomeBases({ bases, onChanged }) {
	const search = useServerFn(searchAddresses);
	const [open, setOpen] = (0, import_react.useState)(false);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [label, setLabel] = (0, import_react.useState)("");
	const [query, setQuery] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const clear = () => {
		setLabel("");
		setQuery("");
		setOpen(false);
		setEditing(null);
	};
	const startEdit = (b) => {
		setEditing(b.id);
		setOpen(false);
		setLabel(b.label);
		setQuery(b.address);
	};
	const save = async () => {
		if (query.trim().length < 3) {
			toast.error("Type an address first");
			return;
		}
		setBusy(true);
		try {
			const hit = (await search({ data: { query: query.trim() } }))[0];
			if (!hit) throw new Error("No match for that address");
			if (editing) {
				await updateHomeBase(editing, {
					label: label.trim() || hit.name,
					address: hit.address,
					lat: hit.lat,
					lon: hit.lon
				});
				toast.success("Address updated");
			} else {
				await addHomeBase({
					label: label.trim() || hit.name,
					address: hit.address,
					lat: hit.lat,
					lon: hit.lon
				});
				toast.success("Address saved");
			}
			clear();
			onChanged();
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not save that address");
		} finally {
			setBusy(false);
		}
	};
	const remove = async (b) => {
		try {
			await deleteHomeBase(b.id);
			if (editing === b.id) clear();
			onChanged();
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Could not remove that address");
		}
	};
	const formOpen = open || editing !== null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-3xl border border-border bg-card p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mr-auto text-sm font-semibold text-ink",
					children: "Your addresses"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => formOpen ? clear() : setOpen(true),
					className: "min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
					children: formOpen ? "Close" : "Add"
				})]
			}),
			bases.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 grid gap-2",
				children: bases.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center gap-2 rounded-2xl border border-border px-3 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setActiveHomeBase(b.id).then(onChanged),
							"aria-pressed": b.is_active,
							className: "min-w-0 flex-1 text-left",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "block truncate text-sm font-semibold text-ink",
								children: [b.is_active ? "🏠 " : "", b.label]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate text-xs text-muted-foreground",
								children: b.address
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => startEdit(b),
							"aria-label": `Change ${b.label}`,
							className: "min-h-11 shrink-0 rounded-full border border-border px-3 text-xs font-semibold text-ink",
							children: "Change"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => remove(b),
							"aria-label": `Remove ${b.label}`,
							className: "grid size-11 shrink-0 place-items-center rounded-full border border-border text-ink",
							children: "✕"
						})
					]
				}, b.id))
			}),
			formOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 grid gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: editing ? "Change this address. Driving times update everywhere." : "Add an address to see driving times."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: label,
						onChange: (e) => setLabel(e.target.value),
						placeholder: "Name it (Home, Work, School)",
						className: "min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: query,
						onChange: (e) => setQuery(e.target.value),
						onKeyDown: (e) => {
							if (e.key === "Enter" && !busy) save();
						},
						placeholder: "Address",
						className: "min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: save,
							disabled: busy,
							className: "min-h-11 flex-1 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60",
							children: busy ? "Saving…" : editing ? "Update address" : "Save address"
						}), editing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: clear,
							className: "min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
							children: "Cancel"
						})]
					})
				]
			}),
			!bases.length && !formOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-xs text-muted-foreground",
				children: "Add one to see driving times to every place."
			})
		]
	});
}
function MyMapPage() {
	const getDriveTimes = useServerFn(driveTimes);
	const [map, setMap] = (0, import_react.useState)(null);
	const [places, setPlaces] = (0, import_react.useState)([]);
	const [bases, setBases] = (0, import_react.useState)([]);
	const [cat, setCat] = (0, import_react.useState)(null);
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [drives, setDrives] = (0, import_react.useState)({});
	const [loading, setLoading] = (0, import_react.useState)(true);
	const reload = async () => {
		const m = await fetchMyMap();
		setMap(m);
		const [p, b] = await Promise.all([m ? fetchPlaces(m.id) : Promise.resolve([]), fetchHomeBases()]);
		setPlaces(p);
		setBases(b);
	};
	(0, import_react.useEffect)(() => {
		reload().catch((e) => toast.error(e.message)).finally(() => setLoading(false));
	}, []);
	const activeBase = bases.find((b) => b.is_active) ?? bases[0] ?? null;
	(0, import_react.useEffect)(() => {
		const located = places.filter((p) => p.lat != null && p.lon != null).slice(0, 25);
		if (!activeBase || !located.length) return;
		getDriveTimes({ data: {
			origin: {
				lat: activeBase.lat,
				lon: activeBase.lon
			},
			destinations: located.map((p) => ({
				lat: p.lat,
				lon: p.lon
			}))
		} }).then((mins) => setDrives(Object.fromEntries(located.map((p, i) => [p.id, mins[i] ?? null])))).catch(() => setDrives({}));
	}, [activeBase?.id, places.length]);
	const shown = (0, import_react.useMemo)(() => cat ? places.filter((p) => p.category === cat) : places, [places, cat]);
	const selected = places.find((p) => p.id === selectedId) ?? null;
	const shareMap = async () => {
		if (!map) return;
		if (map.visibility !== "shared") {
			await updateMap(map.id, { visibility: "shared" });
			setMap({
				...map,
				visibility: "shared"
			});
		}
		const url = `${window.location.origin}/m/${map.share_id}`;
		if (navigator.share) await navigator.share({
			title: map.title,
			url
		}).catch(() => {});
		else {
			await navigator.clipboard.writeText(url);
			toast.success("Share link copied");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-screen bg-background",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mr-auto text-lg font-bold text-ink",
						children: map?.title ?? "Unreel"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "grid min-h-11 place-items-center rounded-full border border-border px-4 text-sm font-semibold text-ink",
						children: "Explore"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: shareMap,
						className: "min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background",
						children: "Share my map"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: signOut,
						className: "min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink",
						children: "Sign out"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoogleMapView, {
						pins: shown.filter((p) => p.lat != null && p.lon != null).map((p) => ({
							id: p.id,
							lat: p.lat,
							lon: p.lon,
							emoji: p.emoji,
							name: p.name,
							color: categoryColor(p.category)
						})),
						bases: bases.map((b) => ({
							id: b.id,
							lat: b.lat,
							lon: b.lon,
							label: b.label
						})),
						selectedId,
						onSelect: setSelectedId
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid min-w-0 content-start gap-3",
					children: [
						map && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddPlaceBar, {
							mapId: map.id,
							onAdded: reload
						}),
						map && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddFromReel, {
							mapId: map.id,
							onAdded: reload
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HomeBases, {
							bases,
							onChanged: reload
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2 overflow-x-auto pb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setCat(null),
								"aria-pressed": cat === null,
								className: `min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${cat === null ? "border-ink bg-ink text-background" : "border-border text-ink"}`,
								children: ["All ", places.length]
							}), CATEGORIES.map((c) => {
								const n = places.filter((p) => p.category === c.key).length;
								if (!n) return null;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setCat(cat === c.key ? null : c.key),
									"aria-pressed": cat === c.key,
									className: `min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${cat === c.key ? "border-ink bg-ink text-background" : "border-border text-ink"}`,
									children: [
										c.label,
										" ",
										n
									]
								}, c.key);
							})]
						}),
						loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "Loading your map…"
						}) : places.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl border border-border bg-card p-5 text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: "Your map is empty. Search a place above, or start with our SF picks."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: async () => {
									try {
										const n = await importStarterPack();
										await reload();
										toast.success(`${n} SF picks added`);
									} catch (e) {
										toast.error(e instanceof Error ? e.message : "Could not import");
									}
								},
								className: "mt-3 min-h-11 rounded-full bg-ink px-5 text-sm font-semibold text-background",
								children: "Start with SF picks"
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "grid gap-2",
							children: shown.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
								className: "min-w-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setSelectedId(p.id),
									className: "flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 text-left",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid size-9 shrink-0 place-items-center rounded-xl",
											style: { backgroundColor: `${categoryColor(p.category)}1f` },
											children: p.emoji
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "truncate text-sm font-semibold text-ink",
													children: p.name
												}), p.visited && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs text-muted-foreground",
													children: "✓"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block truncate text-xs text-muted-foreground",
												children: p.address
											})]
										}),
										drives[p.id] != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "shrink-0 text-xs text-muted-foreground",
											children: [drives[p.id], " min"]
										})
									]
								})
							}, p.id))
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlaceSheet, {
				place: selected,
				driveMinutes: selected ? drives[selected.id] ?? null : null,
				onClose: () => setSelectedId(null),
				onChanged: reload
			})
		]
	});
}
//#endregion
export { MyMapPage as component };
