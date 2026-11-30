import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
import { h as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as supabase } from "./client-CoUB5AdU.mjs";
import { n as Route$1 } from "./router-DVK0bCS3.mjs";
import { t as GoogleMapView } from "./GoogleMapView-DZtE1lGf.mjs";
import { a as categoryColor, g as reelEmbedUrl } from "./user-map-Dk9UXXSc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/m._shareId-BXrHzc6w.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SharedMapPage() {
	const { shareId } = Route$1.useParams();
	const [title, setTitle] = (0, import_react.useState)("Shared map");
	const [places, setPlaces] = (0, import_react.useState)([]);
	const [reels, setReels] = (0, import_react.useState)([]);
	const [state, setState] = (0, import_react.useState)("loading");
	(0, import_react.useEffect)(() => {
		(async () => {
			const { data: map } = await supabase.from("user_maps").select("id,title").eq("share_id", shareId).eq("visibility", "shared").maybeSingle();
			if (!map) return setState("missing");
			setTitle(map.title);
			const { data: rows } = await supabase.from("user_places").select("*").eq("map_id", map.id).order("name");
			const list = rows ?? [];
			setPlaces(list);
			if (list.length) {
				const { data: r } = await supabase.from("user_place_reels").select("id,place_id,url,provider,title").in("place_id", list.map((p) => p.id));
				setReels(r ?? []);
			}
			setState("ready");
		})().catch(() => setState("missing"));
	}, [shareId]);
	if (state === "loading") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-screen place-items-center text-sm text-muted-foreground",
		children: "Loading…"
	});
	if (state === "missing") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-screen place-items-center gap-3 px-6 text-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-bold text-ink",
				children: "This map isn't shared"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "The link may have been turned off."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/",
				className: "mt-4 inline-grid min-h-11 place-items-center rounded-full bg-ink px-5 text-sm font-semibold text-background",
				children: "Make your own"
			})
		] })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-screen bg-background",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mr-auto truncate text-lg font-bold text-ink",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/auth",
				className: "grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background",
				children: "Make your own"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoogleMapView, { pins: places.filter((p) => p.lat != null && p.lon != null).map((p) => ({
					id: p.id,
					lat: p.lat,
					lon: p.lon,
					emoji: p.emoji,
					name: p.name,
					color: categoryColor(p.category)
				})) })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "grid min-w-0 content-start gap-2",
				children: places.map((p) => {
					const mine = reels.filter((r) => r.place_id === p.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-2xl border border-border bg-card p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid size-9 place-items-center rounded-xl",
										style: { backgroundColor: `${categoryColor(p.category)}1f` },
										children: p.emoji
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-sm font-semibold text-ink",
											children: p.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-xs text-muted-foreground",
											children: p.address
										})]
									}),
									p.rating != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs text-muted-foreground",
										children: "★".repeat(p.rating)
									})
								]
							}),
							p.review && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-ink",
								children: p.review
							}),
							mine.map((r) => {
								const embed = reelEmbedUrl(r.url, r.provider);
								return embed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
									src: embed,
									title: r.title ?? r.url,
									className: "mt-2 h-64 w-full rounded-xl",
									loading: "lazy",
									allowFullScreen: true
								}, r.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: r.url,
									target: "_blank",
									rel: "noreferrer",
									className: "mt-2 block truncate text-xs text-ink underline",
									children: r.url
								}, r.id);
							})
						]
					}, p.id);
				})
			})]
		})]
	});
}
//#endregion
export { SharedMapPage as component };
