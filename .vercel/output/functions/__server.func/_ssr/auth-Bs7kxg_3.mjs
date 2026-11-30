import { r as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
import { _ as useNavigate, h as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as useServerFn } from "./useServerFn-CrZF2pjq.mjs";
import { t as supabase } from "./client-CoUB5AdU.mjs";
import { i as betaStatus } from "./router-DVK0bCS3.mjs";
import { n as useSession } from "./auth-BexnBLkb.mjs";
import { t as toast } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth-Bs7kxg_3.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ASK_FOR_SEAT_URL = {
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
}["VITE_ASK_FOR_SEAT_URL"] || "https://github.com/bhavya-gx/unreel/issues/new?labels=beta-seat&title=Beta+seat+request";
function AuthPage() {
	const navigate = useNavigate();
	const { session } = useSession();
	const getBetaStatus = useServerFn(betaStatus);
	const [beta, setBeta] = (0, import_react.useState)(null);
	const [mode, setMode] = (0, import_react.useState)("in");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (session) navigate({ to: "/map" });
	}, [session, navigate]);
	(0, import_react.useEffect)(() => {
		getBetaStatus().then(setBeta).catch(() => setBeta({
			seatsUsed: null,
			seatCap: null,
			open: true,
			configured: false
		}));
	}, [getBetaStatus]);
	const betaFull = beta?.configured === true && !beta.open;
	const withEmail = async () => {
		setBusy(true);
		try {
			if (mode === "up" && betaFull) throw new Error("The beta is full right now. Ask for a seat below.");
			const { error } = await (mode === "in" ? supabase.auth.signInWithPassword : supabase.auth.signUp).call(supabase.auth, {
				email,
				password
			});
			if (error) throw error;
			if (mode === "up") toast.success("Check your email to confirm, then sign in.");
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "That didn't work");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-screen place-items-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-sm rounded-3xl border border-border bg-card p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "text-sm text-muted-foreground",
					children: "← Back"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-3 text-2xl font-bold text-ink",
					children: "Unreel"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: mode === "in" ? "Sign in to open your map." : "Create an account to start your map."
				}),
				beta?.configured && beta.seatsUsed != null && beta.seatCap != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground",
					children: [
						"Public beta: ",
						beta.seatsUsed,
						" of ",
						beta.seatCap,
						" seats taken."
					]
				}),
				mode === "up" && betaFull ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 grid gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-ink",
						children: "The beta is full right now."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: ASK_FOR_SEAT_URL,
						target: "_blank",
						rel: "noreferrer",
						className: "grid min-h-11 place-items-center rounded-full bg-ink text-sm font-semibold text-background",
						children: "Ask for a seat"
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 grid gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "email",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "Email",
							autoComplete: "email",
							className: "min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							value: password,
							onChange: (e) => setPassword(e.target.value),
							placeholder: "Password",
							autoComplete: mode === "in" ? "current-password" : "new-password",
							className: "min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: withEmail,
							disabled: busy || !email || !password,
							className: "min-h-11 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60",
							children: mode === "in" ? "Sign in" : "Create account"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setMode(mode === "in" ? "up" : "in"),
					className: "mt-4 min-h-11 w-full text-sm text-muted-foreground",
					children: mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-[11px] leading-relaxed text-muted-foreground",
					children: "This is an open beta. Errors and usage are logged so we can fix things. Nothing is sold or shared."
				})
			]
		})
	});
}
//#endregion
export { AuthPage as component };
