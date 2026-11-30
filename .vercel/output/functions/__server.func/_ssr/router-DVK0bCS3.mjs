import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime, r as QueryClientProvider, t as queryOptions } from "../_libs/react+tanstack__react-query.mjs";
import { c as HeadContent, d as Outlet, f as lazyRouteComponent, h as Link, j as redirect, m as createRootRouteWithContext, p as createFileRoute, s as Scripts, u as createRouter, v as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as supabase } from "./client-CoUB5AdU.mjs";
import { c as __exportAll, r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createSsrRpc } from "./createSsrRpc-CQ0oorps.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-DVK0bCS3.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Seats used versus the cap. Open when the SQL is not applied yet, so nothing blocks on setup. */
var betaStatus = createServerFn({ method: "GET" }).handler(createSsrRpc("87b5cf357963e52752936cdf0a51fd125fa5ad3df9010dec0add6029cd9c70a1"));
/** Browser errors land in Vercel logs always, and in public.client_errors once the SQL is applied. */
var reportClientError = createServerFn({ method: "POST" }).inputValidator((input) => ({
	message: String(input?.message ?? "").slice(0, 500),
	stack: String(input?.stack ?? "").slice(0, 4e3),
	path: String(input?.path ?? "").slice(0, 300),
	userAgent: String(input?.userAgent ?? "").slice(0, 300)
})).handler(createSsrRpc("982876d895fcb33b82dc3c8eda8615f0d28cb014d586aa754d310981e3792c60"));
var ISSUES_URL = {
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
}["VITE_ISSUES_URL"] || "https://github.com/bhavya-gx/unreel/issues/new";
var MAX_REPORTS_PER_PAGE = 5;
function issueLink() {
	if (typeof window === "undefined") return ISSUES_URL;
	const body = [
		"**What happened**",
		"",
		"",
		"**What I expected**",
		"",
		"",
		"---",
		`Page: ${window.location.href}`,
		`Browser: ${navigator.userAgent}`
	].join("\n");
	return `${ISSUES_URL}?${new URLSearchParams({
		labels: "bug,beta",
		body
	})}`;
}
/** Beta pill with a bug link, plus the quiet plumbing: error reporting, Vercel analytics, optional PostHog replay. */
function BetaBar() {
	(0, import_react.useEffect)(() => {
		let sent = 0;
		const report = (message, stack) => {
			if (sent >= MAX_REPORTS_PER_PAGE || !message) return;
			sent += 1;
			reportClientError({ data: {
				message,
				stack: stack ?? "",
				path: window.location.pathname,
				userAgent: navigator.userAgent
			} }).catch(() => void 0);
		};
		const onError = (e) => report(e.message, e.error?.stack);
		const onRejection = (e) => {
			const r = e.reason;
			report(typeof r === "string" ? r : r?.message ?? "Unhandled promise rejection", typeof r === "object" ? r?.stack : void 0);
		};
		window.addEventListener("error", onError);
		window.addEventListener("unhandledrejection", onRejection);
		if (!document.querySelector("script[data-unreel-analytics]")) {
			const s = document.createElement("script");
			s.defer = true;
			s.src = "/_vercel/insights/script.js";
			s.dataset["unreelAnalytics"] = "1";
			document.head.appendChild(s);
		}
		const phKey = {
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
		}["VITE_POSTHOG_KEY"];
		const phHost = {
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
		}["VITE_POSTHOG_HOST"] || "https://us.i.posthog.com";
		if (phKey && !window.posthog && !document.querySelector("script[data-unreel-posthog]")) {
			const s = document.createElement("script");
			s.async = true;
			s.src = `${phHost.replace(".i.posthog.com", "-assets.i.posthog.com")}/static/array.js`;
			s.dataset["unreelPosthog"] = "1";
			s.onload = () => window.posthog?.init(phKey, {
				api_host: phHost,
				person_profiles: "identified_only",
				capture_pageview: true,
				session_recording: {
					maskAllInputs: true,
					maskTextSelector: "[data-private]"
				}
			});
			document.head.appendChild(s);
		}
		return () => {
			window.removeEventListener("error", onError);
			window.removeEventListener("unhandledrejection", onRejection);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		href: issueLink(),
		target: "_blank",
		rel: "noreferrer",
		className: "fixed right-3 bottom-3 z-40 inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card/95 px-3 text-xs font-semibold text-ink shadow-sm backdrop-blur",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "rounded-full bg-ink px-2 py-0.5 text-[10px] tracking-wide text-background uppercase",
			children: "Beta"
		}), "Report a bug"]
	});
}
var styles_default = "/assets/styles-DpK4nMtU.css";
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const message = error instanceof Response ? `Response ${error.status}${error.url ? ` at ${error.url}` : ""}` : error instanceof Error ? error.message : String(error);
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message,
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-7xl font-bold text-foreground",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Page not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "The page you're looking for doesn't exist or has been moved."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Go home"
					})
				})
			]
		})
	});
}
function ErrorComponent({ error, reset }) {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Something went wrong on our end. You can try refreshing or head back home."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
						children: "Go home"
					})]
				})
			]
		})
	});
}
var Route$7 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "Unreel" },
			{
				name: "description",
				content: "Paste a reel link, we pin the place to your map. Reel saved, place found, friends invited."
			},
			{
				property: "og:site_name",
				content: "Unreel"
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			},
			{
				name: "theme-color",
				content: "#FF2D78"
			},
			{
				name: "apple-mobile-web-app-title",
				content: "Unreel"
			}
		],
		links: [
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "icon",
				href: "/favicon.png",
				type: "image/png"
			},
			{
				rel: "apple-touch-icon",
				href: "/icon-sf.png"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function RootComponent() {
	const { queryClient } = Route$7.useRouteContext();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(QueryClientProvider, {
		client: queryClient,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BetaBar, {})]
	});
}
var getCaliData = createServerFn({ method: "GET" }).handler(createSsrRpc("35b88cbf9abb11134b4747bcdae8449b2ed97d1a186e50f0ed1a3c07ba564320"));
var caliQuery = queryOptions({
	queryKey: ["cali"],
	queryFn: () => getCaliData()
});
var $$splitComponentImporter$5 = () => import("./routes-CbrJGosa.mjs");
var $$splitNotFoundComponentImporter = () => import("./routes-BH9JdZpu.mjs");
var $$splitErrorComponentImporter = () => import("./routes--dPbnmZk.mjs");
var Route$6 = createFileRoute("/")({
	head: () => ({
		meta: [
			{ title: "Unreel - Save places from reels to your own map" },
			{
				name: "description",
				content: "Save your favourite places, add your addresses, ratings, photos and reels, then share your San Francisco map with friends in one tap."
			},
			{
				property: "og:title",
				content: "Unreel - Save places from reels to your own map"
			},
			{
				property: "og:description",
				content: "Add places, addresses, ratings, photos and reels, then share your map with friends."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				property: "og:url",
				content: "https://sf-finder.lovable.app/"
			},
			{
				property: "og:image",
				content: "https://sf-finder.lovable.app/og-sf.jpg"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			},
			{
				name: "twitter:image",
				content: "https://sf-finder.lovable.app/og-sf.jpg"
			}
		],
		links: [{
			rel: "canonical",
			href: "https://sf-finder.lovable.app/"
		}]
	}),
	loader: ({ context }) => {
		context.queryClient.ensureQueryData(caliQuery);
	},
	errorComponent: lazyRouteComponent($$splitErrorComponentImporter, "errorComponent"),
	notFoundComponent: lazyRouteComponent($$splitNotFoundComponentImporter, "notFoundComponent"),
	component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
var $$splitComponentImporter$4 = () => import("./route-Di7iQBCH.mjs");
var Route$5 = createFileRoute("/_authenticated")({
	ssr: false,
	beforeLoad: async () => {
		const { data, error } = await supabase.auth.getUser();
		if (error || !data.user) throw redirect({ to: "/auth" });
		return { user: data.user };
	},
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("./auth-Bs7kxg_3.mjs");
var Route$4 = createFileRoute("/auth")({
	head: () => ({ meta: [
		{ title: "Sign in - Unreel" },
		{
			name: "description",
			content: "Sign in to build your own map of places, photos and reels and share it with friends."
		},
		{
			property: "og:title",
			content: "Sign in - Unreel"
		},
		{
			property: "og:description",
			content: "Build your own map of places, photos and reels."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("./map-Dg6s-n0N.mjs");
var Route$3 = createFileRoute("/_authenticated/map")({
	head: () => ({ meta: [
		{ title: "My map - Unreel" },
		{
			name: "description",
			content: "Your own map: add places, rate them, keep photos and reels, and share it with friends."
		},
		{
			property: "og:title",
			content: "My map - Unreel"
		},
		{
			property: "og:description",
			content: "Add places, rate them, keep photos and reels, share with friends."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./demo.events-BjKZQ5sj.mjs");
var Route$2 = createFileRoute("/demo/events")({
	head: () => ({ meta: [{ title: "SF events agent demo" }, {
		name: "description",
		content: "Try the agent that reads Luma, Eventbrite and web pages and turns them into a live SF events list."
	}] }),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./m._shareId-BXrHzc6w.mjs");
var Route$1 = createFileRoute("/m/$shareId")({
	head: () => ({ meta: [
		{ title: "A shared map - Unreel" },
		{
			name: "description",
			content: "Someone shared their map of favourite places, ratings and reels with you."
		},
		{
			property: "og:title",
			content: "A shared map - Unreel"
		},
		{
			property: "og:description",
			content: "Favourite places, ratings and reels, shared."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var Route = createFileRoute("/api/public/hooks/refresh-events")({ server: { handlers: { POST: async ({ request }) => {
	const secret = process.env["REFRESH_HOOK_SECRET"];
	if (!secret || request.headers.get("x-hook-secret") !== secret) return Response.json({
		success: false,
		error: "Forbidden"
	}, { status: 403 });
	const { runIngest } = await import("./events.ingest.server-B-zAZWJP.mjs");
	let trigger = "cron";
	try {
		const body = await request.json();
		if (body?.trigger) trigger = String(body.trigger).slice(0, 24);
	} catch {}
	try {
		const result = await runIngest(trigger);
		return Response.json({
			success: true,
			...result
		});
	} catch (err) {
		console.error("refresh-events failed", err);
		return Response.json({
			success: false,
			error: String(err)
		}, { status: 500 });
	}
} } } });
var IndexRoute = Route$6.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$7
});
var AuthenticatedRouteRoute = Route$5.update({
	id: "/_authenticated",
	getParentRoute: () => Route$7
});
var AuthRoute = Route$4.update({
	id: "/auth",
	path: "/auth",
	getParentRoute: () => Route$7
});
var AuthenticatedMapRoute = Route$3.update({
	id: "/map",
	path: "/map",
	getParentRoute: () => AuthenticatedRouteRoute
});
var DemoEventsRoute = Route$2.update({
	id: "/demo/events",
	path: "/demo/events",
	getParentRoute: () => Route$7
});
var MShareIdRoute = Route$1.update({
	id: "/m/$shareId",
	path: "/m/$shareId",
	getParentRoute: () => Route$7
});
var ApiPublicHooksRefreshEventsRoute = Route.update({
	id: "/api/public/hooks/refresh-events",
	path: "/api/public/hooks/refresh-events",
	getParentRoute: () => Route$7
});
var AuthenticatedRouteRouteChildren = { AuthenticatedMapRoute };
var rootRouteChildren = {
	IndexRoute,
	AuthenticatedRouteRoute: AuthenticatedRouteRoute._addFileChildren(AuthenticatedRouteRouteChildren),
	AuthRoute,
	DemoEventsRoute,
	MShareIdRoute,
	ApiPublicHooksRefreshEventsRoute
};
var routeTree = Route$7._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
var getRouter = () => {
	const queryClient = new QueryClient();
	return createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { betaStatus as i, Route$1 as n, caliQuery as r, router_exports as t };
