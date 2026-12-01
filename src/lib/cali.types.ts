export type Verdict = "go" | "explore" | "confirm" | string;

export interface Category {
  key: string;
  label: string;
  color: string;
  sort_order: number;
}

export interface Anchor {
  key: string;
  label: string;
  address: string;
  lat: number;
  lon: number;
}

export interface Place {
  id: number;
  cat: string;
  emoji: string;
  name: string;
  lat: number;
  lon: number;
  addr: string;
  rating: string | null;
  reviews: string | null;
  consensus: string | null;
  when: string | null;
  verdict: Verdict;
  note: string | null;
  price: string | null;
  featured: boolean;
  source_url: string | null;
  source_creator: string | null;
  official_url: string | null;
  checked_on: string | null;
  coordinate_source_url: string | null;
  coordinate_precision: string | null;
}

export interface DayTrip {
  id: number;
  name: string;
  emoji: string | null;
  addr: string | null;
  drive: string | null;
  rating: string | null;
  reviews: string | null;
  consensus: string | null;
  verdict: Verdict | null;
  note: string | null;
}

export interface VintageMarket {
  id: number;
  name: string;
  addr: string | null;
  rating: string | null;
  reviews: string | null;
  when: string | null;
  consensus: string | null;
  verdict: Verdict | null;
  note: string | null;
}

export interface HiddenBar {
  id: number;
  name: string;
  addr: string | null;
  rating: string | null;
  reviews: string | null;
  consensus: string | null;
  verdict: Verdict | null;
  note: string | null;
}

export interface Exclusion {
  id: number;
  reason: string;
}

export type EventDateType = "fixed" | "recurring" | "annual_verify" | "evergreen" | "adjacent";

export interface SFEvent {
  id: string;
  type: "event" | "place";
  category: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  date_type: EventDateType;
  venue: string | null;
  address: string | null;
  neighborhood: string | null;
  price: string | null;
  cost: string | null;
  f1_friendly: string | null;
  url: string | null;
  source: string | null;
  confidence: string | null;
  relevance: string | null;
  notes: string | null;
  source_kind: string;
  source_ref: string | null;
  source_post_url: string | null;
  status: string;
  first_seen_at: string;
  last_seen_at: string;
  curated: boolean;
  lat: number | null;
  lon: number | null;
}

export const SOURCE_KIND_META: Record<string, { label: string; emoji: string }> = {
  manual: { label: "Curated", emoji: "✍️" },
  luma: { label: "Luma", emoji: "🎟️" },
  eventbrite: { label: "Eventbrite", emoji: "🎫" },
  web: { label: "Web", emoji: "🌐" },
  instagram: { label: "Instagram", emoji: "📸" },
};

export interface CaliData {
  categories: Category[];
  anchors: Anchor[];
  places: Place[];
  dayTrips: DayTrip[];
  vintageMarkets: VintageMarket[];
  hiddenBars: HiddenBar[];
  exclusions: Exclusion[];
  events: SFEvent[];
}

export const EVENT_CATEGORY_META: Record<string, { label: string; emoji: string }> = {
  conference: { label: "Conferences", emoji: "🎤" },
  concert: { label: "Concerts", emoji: "🎶" },
  networking: { label: "Networking", emoji: "🤝" },
  community_open: { label: "Free & community", emoji: "🎪" },
  experiential: { label: "Experiences", emoji: "🎡" },
};

export const DATE_TYPE_META: Record<string, { label: string; className: string }> = {
  fixed: { label: "Fixed date", className: "bg-verdict-go/12 text-verdict-go" },
  recurring: { label: "Recurring", className: "bg-verdict-explore/12 text-verdict-explore" },
  annual_verify: {
    label: "Verify 2026 date",
    className: "bg-verdict-confirm/15 text-verdict-confirm",
  },
  evergreen: { label: "Open year-round", className: "bg-muted text-muted-foreground" },
  adjacent: { label: "Just outside window", className: "bg-muted text-muted-foreground" },
};

export const VERDICT_META: Record<string, { label: string; className: string }> = {
  go: { label: "Worth it", className: "bg-verdict-go/12 text-verdict-go" },
  explore: { label: "Explore", className: "bg-verdict-explore/12 text-verdict-explore" },
  confirm: { label: "Confirm first", className: "bg-verdict-confirm/15 text-verdict-confirm" },
};

export function verdictMeta(v: Verdict | null | undefined) {
  return (
    (v && VERDICT_META[v]) || { label: "Explore", className: "bg-muted text-muted-foreground" }
  );
}
