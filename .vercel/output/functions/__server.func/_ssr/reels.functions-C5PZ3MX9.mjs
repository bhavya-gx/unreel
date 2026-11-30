import { r as createServerFn } from "./server-rRwDMmsN.mjs";
import { t as createServerRpc } from "./createServerRpc-CaZln4ht.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-0bYFZpgs.mjs";
import { i as searchPlaces } from "./geo.server-Bv4xgNRj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reels.functions-C5PZ3MX9.js
var FIRECRAWL_URL = "https://api.firecrawl.dev/v2/scrape";
var GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
var GEMINI_MODEL = process.env["GEMINI_MODEL"] || "gemini-3.6-flash";
var FALLBACK_USER_CAP = 10;
var FALLBACK_GLOBAL_CAP = 30;
function isMissingObject(error) {
	if (!error) return false;
	return error.code === "42883" || error.code === "42P01" || error.code === "PGRST202" || /does not exist|Could not find/i.test(error.message ?? "");
}
/** Same reel shared twice should hit the cache: strip query and hash, lowercase host and path. */
function reelUrlKey(url) {
	try {
		const u = new URL(url);
		return `${u.host}${u.pathname}`.toLowerCase().replace(/\/+$/, "");
	} catch {
		return url.trim().toLowerCase();
	}
}
async function scrape(url) {
	const key = process.env["FIRECRAWL_API_KEY"];
	if (!key) {
		console.warn("[reels] FIRECRAWL_API_KEY is not set, using oEmbed titles only");
		return null;
	}
	const res = await fetch(FIRECRAWL_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${key}`
		},
		body: JSON.stringify({
			url,
			formats: ["markdown"],
			onlyMainContent: true,
			waitFor: 2500
		})
	});
	if (!res.ok) {
		console.error(`[reels] Firecrawl failed [${res.status}] for ${url}: ${(await res.text()).slice(0, 300)}`);
		return null;
	}
	const md = (await res.json()).data?.markdown?.trim();
	return md ? md.slice(0, 4e3) : null;
}
async function oembedTitle(url) {
	const lower = url.toLowerCase();
	let endpoint = null;
	if (lower.includes("youtube.") || lower.includes("youtu.be")) endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`;
	if (lower.includes("tiktok.")) endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
	if (!endpoint) return null;
	try {
		const res = await fetch(endpoint);
		if (!res.ok) return null;
		const json = await res.json();
		return [json.title, json.author_name].filter(Boolean).join(" - ") || null;
	} catch {
		return null;
	}
}
async function extractVenue(text) {
	const fallback = {
		venue: null,
		city: null,
		category: "other",
		emoji: "📍"
	};
	const key = process.env["GEMINI_API_KEY"];
	if (!key) {
		console.warn("[reels] GEMINI_API_KEY is not set, cannot extract the venue");
		return fallback;
	}
	const res = await fetch(GEMINI_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${key}`
		},
		body: JSON.stringify({
			model: GEMINI_MODEL,
			messages: [{
				role: "system",
				content: "You read social video captions and page text and identify the single real-world venue being shown. Reply with strict JSON only: {\"venue\": string|null, \"city\": string|null, \"category\": one of food|drinks|activity|shopping|nature|other, \"emoji\": one emoji}. venue must be a searchable business or landmark name, not a person or a hashtag. Use null when unsure."
			}, {
				role: "user",
				content: text.slice(0, 4e3)
			}]
		})
	});
	if (!res.ok) {
		console.error(`[reels] Gemini failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
		return fallback;
	}
	const match = ((await res.json()).choices?.[0]?.message?.content ?? "").match(/\{[\s\S]*\}/);
	if (!match) return fallback;
	try {
		const parsed = JSON.parse(match[0]);
		return {
			venue: parsed.venue?.trim() || null,
			city: parsed.city?.trim() || null,
			category: parsed.category ?? "other",
			emoji: parsed.emoji ?? "📍"
		};
	} catch {
		return fallback;
	}
}
var memoryCounts = /* @__PURE__ */ new Map();
var warnedMissingRpc = false;
function memoryConsume(userId) {
	const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const bump = (key, cap) => {
		const cur = memoryCounts.get(key);
		const count = cur?.day === day ? cur.count : 0;
		if (count >= cap) return null;
		memoryCounts.set(key, {
			day,
			count: count + 1
		});
		return cap - count - 1;
	};
	if (bump("global", FALLBACK_GLOBAL_CAP) === null) return {
		allowed: false,
		remaining: 0,
		reason: "global_cap"
	};
	const user = bump(`user:${userId}`, FALLBACK_USER_CAP);
	if (user === null) return {
		allowed: false,
		remaining: 0,
		reason: "user_cap"
	};
	return {
		allowed: true,
		remaining: user
	};
}
async function consumeQuota(db, userId) {
	const { data, error } = await db.rpc("consume_reel_lookup");
	if (error) {
		if (isMissingObject(error)) {
			if (!warnedMissingRpc) {
				warnedMissingRpc = true;
				console.warn("[reels] consume_reel_lookup() is missing. Apply the beta SQL. Using in-memory caps.");
			}
			return memoryConsume(userId);
		}
		throw new Error(error.message);
	}
	const q = data;
	return {
		allowed: !!q.allowed,
		remaining: typeof q.remaining === "number" ? q.remaining : null,
		reason: q.reason
	};
}
async function readCache(db, key) {
	const { data, error } = await db.from("reel_lookups").select("result").eq("url_key", key).maybeSingle();
	if (error) {
		if (!isMissingObject(error)) console.error("[reels] cache read failed", error.message);
		return null;
	}
	return data?.result ?? null;
}
async function writeCache(db, key, userId, result) {
	const { error } = await db.from("reel_lookups").insert({
		url_key: key,
		url: result.url,
		result,
		created_by: userId
	});
	if (error && error.code !== "23505" && !isMissingObject(error)) console.error("[reels] cache write failed", error.message);
}
/** Reads a reel link, works out the venue it shows, and resolves it to a pin. */
var resolveReelPlace_createServerFn_handler = createServerRpc({
	id: "85d66b9976fe975ea2dafd3734de470361f610d3f705d3c7dc0ab255080bea35",
	name: "resolveReelPlace",
	filename: "src/lib/reels.functions.ts"
}, (opts) => resolveReelPlace.__executeServer(opts));
var resolveReelPlace = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => {
	const url = String(input?.url ?? "").trim();
	if (!/^https?:\/\//i.test(url)) throw new Error("Paste a full link starting with https://");
	return {
		url: url.slice(0, 500),
		cityHint: String(input?.cityHint ?? "San Francisco").slice(0, 80)
	};
}).handler(resolveReelPlace_createServerFn_handler, async ({ data, context }) => {
	const db = context.supabase;
	const key = reelUrlKey(data.url);
	const cached = await readCache(db, key);
	if (cached) return {
		...cached,
		url: data.url,
		cached: true,
		remaining: null
	};
	const quota = await consumeQuota(db, context.userId);
	if (!quota.allowed) throw new Error(quota.reason === "global_cap" ? "The beta hit today's reel limit. Try again tomorrow." : `You have used today's ${FALLBACK_USER_CAP} reel lookups. Back tomorrow.`);
	const caption = await scrape(data.url) ?? await oembedTitle(data.url);
	if (!caption) return {
		url: data.url,
		caption: null,
		venue: null,
		place: null,
		category: "other",
		emoji: "📍",
		cached: false,
		remaining: quota.remaining
	};
	const guess = await extractVenue(caption);
	const place = guess.venue ? (await searchPlaces(`${guess.venue} ${guess.city ?? data.cityHint}`, 1))[0] ?? null : null;
	const result = {
		url: data.url,
		caption: caption.slice(0, 300),
		venue: guess.venue,
		place,
		category: guess.category,
		emoji: guess.emoji
	};
	if (result.venue || result.place) await writeCache(db, key, context.userId, result);
	return {
		...result,
		cached: false,
		remaining: quota.remaining
	};
});
//#endregion
export { resolveReelPlace_createServerFn_handler };
