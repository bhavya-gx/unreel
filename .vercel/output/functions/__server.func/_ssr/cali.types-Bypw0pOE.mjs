//#region node_modules/.nitro/vite/services/ssr/assets/cali.types-Bypw0pOE.js
var SOURCE_KIND_META = {
	manual: {
		label: "Curated",
		emoji: "✍️"
	},
	luma: {
		label: "Luma",
		emoji: "🎟️"
	},
	eventbrite: {
		label: "Eventbrite",
		emoji: "🎫"
	},
	web: {
		label: "Web",
		emoji: "🌐"
	},
	instagram: {
		label: "Instagram",
		emoji: "📸"
	}
};
var EVENT_CATEGORY_META = {
	conference: {
		label: "Conferences",
		emoji: "🎤"
	},
	concert: {
		label: "Concerts",
		emoji: "🎶"
	},
	networking: {
		label: "Networking",
		emoji: "🤝"
	},
	community_open: {
		label: "Free & community",
		emoji: "🎪"
	},
	experiential: {
		label: "Experiences",
		emoji: "🎡"
	}
};
var VERDICT_META = {
	go: {
		label: "Worth it",
		className: "bg-verdict-go/12 text-verdict-go"
	},
	explore: {
		label: "Explore",
		className: "bg-verdict-explore/12 text-verdict-explore"
	},
	confirm: {
		label: "Confirm first",
		className: "bg-verdict-confirm/15 text-verdict-confirm"
	}
};
function verdictMeta(v) {
	return v && VERDICT_META[v] || {
		label: "Explore",
		className: "bg-muted text-muted-foreground"
	};
}
//#endregion
export { SOURCE_KIND_META as n, verdictMeta as r, EVENT_CATEGORY_META as t };
