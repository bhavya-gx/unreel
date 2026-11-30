import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime, n as useSuspenseQuery } from "../_libs/react+tanstack__react-query.mjs";
import { h as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as caliQuery } from "./router-DVK0bCS3.mjs";
import { n as useSession } from "./auth-BexnBLkb.mjs";
import { r as verdictMeta } from "./cali.types-Bypw0pOE.mjs";
import { t as GoogleMapView } from "./GoogleMapView-DZtE1lGf.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CbrJGosa.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LandingPage() {
	const { data } = useSuspenseQuery(caliQuery);
	const { session } = useSession();
	const [cat, setCat] = (0, import_react.useState)(null);
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const colors = (0, import_react.useMemo)(() => Object.fromEntries(data.categories.map((c) => [c.key, c.color])), [data.categories]);
	const places = (0, import_react.useMemo)(() => cat ? data.places.filter((p) => p.cat === cat) : data.places, [data.places, cat]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-screen bg-background",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "mr-auto flex items-center gap-2 text-lg font-bold text-ink",
					children: ["Unreel", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase",
						children: "Public beta"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: session ? "/map" : "/auth",
					className: "grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background",
					children: session ? "My map" : "Start my map"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "px-4 pt-8 pb-4 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mx-auto max-w-2xl text-3xl font-bold text-ink sm:text-4xl",
						children: "Save places from reels to your own map"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base",
						children: "That reel you saved? Paste the Instagram, TikTok or YouTube link and we pin the place on your map with the reel attached. Rate it, add photos, share the whole map with a friend in one tap. Start empty or with our San Francisco picks below."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: session ? "/map" : "/auth",
						className: "mt-5 inline-grid min-h-12 place-items-center rounded-full bg-ink px-6 text-sm font-semibold text-background",
						children: session ? "Open my map" : "Start free"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoogleMapView, {
						pins: places.map((p) => ({
							id: String(p.id),
							lat: p.lat,
							lon: p.lon,
							emoji: p.emoji,
							name: p.name,
							color: colors[p.cat] ?? "#FF2D78"
						})),
						selectedId,
						onSelect: setSelectedId
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid min-w-0 content-start gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-ink",
							children: "Our San Francisco picks"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2 overflow-x-auto pb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setCat(null),
								"aria-pressed": cat === null,
								className: `min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${cat === null ? "border-ink bg-ink text-background" : "border-border text-ink"}`,
								children: ["All ", data.places.length]
							}), data.categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setCat(cat === c.key ? null : c.key),
								"aria-pressed": cat === c.key,
								className: `min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${cat === c.key ? "border-ink bg-ink text-background" : "border-border text-ink"}`,
								children: c.label
							}, c.key))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "grid min-w-0 gap-2",
							children: places.map((p) => {
								const v = verdictMeta(p.verdict);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
									className: "min-w-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setSelectedId(String(p.id)),
										className: "flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 text-left",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "grid size-9 shrink-0 place-items-center rounded-xl",
												style: { backgroundColor: `${colors[p.cat] ?? "#FF2D78"}1f` },
												children: p.emoji
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block truncate text-sm font-semibold text-ink",
													children: p.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block truncate text-xs text-muted-foreground",
													children: p.consensus ?? p.addr
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${v.className}`,
												children: v.label
											})
										]
									})
								}, p.id);
							})
						})
					]
				})]
			})
		]
	});
}
//#endregion
export { LandingPage as component };
