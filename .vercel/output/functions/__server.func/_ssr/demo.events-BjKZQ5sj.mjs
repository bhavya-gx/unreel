import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
import { h as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as useServerFn } from "./useServerFn-CrZF2pjq.mjs";
import { t as supabase } from "./client-CoUB5AdU.mjs";
import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createSsrRpc } from "./createSsrRpc-CQ0oorps.mjs";
import { n as SOURCE_KIND_META, t as EVENT_CATEGORY_META } from "./cali.types-Bypw0pOE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/demo.events-BjKZQ5sj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Public, unauthenticated: lets the demo page trigger a fresh scrape, rate-limited globally. */
var requestPublicEventsRefresh = createServerFn({ method: "POST" }).handler(createSsrRpc("54253f6ccfdf8182c3aed3a7ef41fd02f587357090b0375dd616fd0bbcf3aaf8"));
function fmtDate(d) {
	if (!d) return "No date found";
	const [y, m, day] = d.split("-").map(Number);
	return new Date(Date.UTC(y, (m ?? 1) - 1, day ?? 1)).toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		timeZone: "UTC"
	});
}
function timeAgo(iso) {
	if (!iso) return "never";
	const ms = Date.now() - new Date(iso).getTime();
	const min = Math.round(ms / 6e4);
	if (min < 1) return "just now";
	if (min < 60) return `${min} min ago`;
	const hr = Math.round(min / 60);
	if (hr < 24) return `${hr} hr ago`;
	return `${Math.round(hr / 24)} days ago`;
}
async function loadSnapshot() {
	const [{ data: events }, { data: runs }] = await Promise.all([supabase.from("events").select("*").eq("status", "live").order("start_date", {
		ascending: true,
		nullsFirst: false
	}).limit(60), supabase.from("event_ingest_runs").select("created_at, items_added, items_found").order("created_at", { ascending: false }).limit(1)]);
	return {
		events: events ?? [],
		lastRun: runs?.[0] ?? null
	};
}
function EventsDemoPage() {
	const refresh = useServerFn(requestPublicEventsRefresh);
	const [events, setEvents] = (0, import_react.useState)([]);
	const [lastRun, setLastRun] = (0, import_react.useState)(null);
	const [state, setState] = (0, import_react.useState)("loading");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [notice, setNotice] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		loadSnapshot().then(({ events, lastRun }) => {
			setEvents(events);
			setLastRun(lastRun);
			setState("ready");
		}).catch(() => setState("ready"));
	}, []);
	const grouped = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const e of events) {
			const key = e.start_date ?? "undated";
			if (!map.has(key)) map.set(key, []);
			map.get(key).push(e);
		}
		return [...map.entries()].sort(([a], [b]) => a === "undated" ? 1 : b === "undated" ? -1 : a.localeCompare(b));
	}, [events]);
	const runAgent = async () => {
		setBusy(true);
		setNotice(null);
		try {
			const result = await refresh();
			if (result.state === "not_configured") setNotice("The agent isn't wired up with API keys yet, check back soon.");
			else if (result.state === "throttled") {
				setLastRun(result.lastRun);
				setNotice(`Already checked recently. Next check available around ${new Date(result.nextAvailableAt).toLocaleTimeString("en-US", {
					hour: "numeric",
					minute: "2-digit"
				})}.`);
			} else {
				setNotice(`Done. Found ${result.found}, added ${result.added} new.`);
				const snap = await loadSnapshot();
				setEvents(snap.events);
				setLastRun(snap.lastRun);
			}
		} catch {
			setNotice("Something went wrong running the agent, try again in a bit.");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-screen bg-background pb-16",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "sticky top-0 z-30 border-b border-border bg-card/95 px-4 py-3 backdrop-blur",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-2xl items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mr-auto truncate text-lg font-bold text-ink",
					children: "SF events agent"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/auth",
					className: "grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background",
					children: "Make your own map"
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-2xl px-4 pt-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-3xl border border-border bg-card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-ink",
						children: "This agent reads Luma, Eventbrite and event-listing pages, works out which posts are real San Francisco events, and adds them below. It runs on a shared cooldown, so your click may show cached results if someone tested it recently."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: runAgent,
							disabled: busy,
							className: "min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-background disabled:opacity-60",
							children: busy ? "Running…" : "Run the agent now"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-muted-foreground",
							children: ["Last checked ", timeAgo(lastRun?.created_at ?? null)]
						})]
					}),
					notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs font-medium text-ink",
						children: notice
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [
					state === "loading" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Loading…"
					}),
					state === "ready" && events.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "No events yet. Run the agent above to pull the first batch."
					}),
					grouped.map(([date, list]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-xs font-bold uppercase tracking-wide text-muted-foreground",
							children: fmtDate(date === "undated" ? null : date)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 grid gap-2",
							children: list.map((e) => {
								const cat = EVENT_CATEGORY_META[e.category] ?? {
									label: e.category,
									emoji: "📍"
								};
								const src = SOURCE_KIND_META[e.source_kind ?? "web"] ?? {
									label: e.source_kind ?? "Web",
									emoji: "🌐"
								};
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: e.url ?? void 0,
									target: "_blank",
									rel: "noreferrer",
									className: "rounded-2xl border border-border bg-card p-3 hover:border-ink/30",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-lg leading-none",
												children: cat.emoji
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "truncate text-sm font-semibold text-ink",
													children: e.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs text-muted-foreground",
													children: [e.venue, e.cost].filter(Boolean).join(" · ") || "Details on source page"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "shrink-0 text-[10px] font-semibold text-muted-foreground",
												children: [
													src.emoji,
													" ",
													src.label
												]
											})
										]
									})
								}, e.id);
							})
						})]
					}, date))
				]
			})]
		})]
	});
}
//#endregion
export { EventsDemoPage as component };
