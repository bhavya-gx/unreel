import { r as __toESM } from "../_runtime.mjs";
import { a as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { t as supabase } from "./client-CoUB5AdU.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth-BexnBLkb.js
var import_react = /* @__PURE__ */ __toESM(require_react());
function useSession() {
	const [session, setSession] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		let alive = true;
		supabase.auth.getSession().then(({ data }) => {
			if (!alive) return;
			setSession(data.session);
			setLoading(false);
		});
		const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
		return () => {
			alive = false;
			sub.subscription.unsubscribe();
		};
	}, []);
	return {
		session,
		user: session?.user ?? null,
		loading
	};
}
async function signOut() {
	await supabase.auth.signOut();
}
//#endregion
export { useSession as n, signOut as t };
