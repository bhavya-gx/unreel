import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { getCaliData } from "@/lib/cali.functions";
import { verdictMeta } from "@/lib/cali.types";
import MapView from "@/components/MapView";
import { useSession } from "@/lib/auth";
import { Opening, OPENING_KEY } from "@/components/Opening";
import { ArrowUpRight, ClipboardPaste, Compass, Link2, MapPin, Plus, Share2, Map as MapIcon, RotateCcw, X } from "lucide-react";
import "@/components/landing.css";

const caliQuery = queryOptions({ queryKey: ["cali"], queryFn: () => getCaliData() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Unreel - Save places from reels to your own map" },
      {
        name: "description",
        content:
          "Save your favourite places, add your addresses, ratings, photos and reels, then share your San Francisco map with friends in one tap.",
      },
      { property: "og:title", content: "Unreel - Save places from reels to your own map" },
      {
        property: "og:description",
        content: "Add places, addresses, ratings, photos and reels, then share your map with friends.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://sf-finder.lovable.app/" },
      { property: "og:image", content: "https://sf-finder.lovable.app/og-sf.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://sf-finder.lovable.app/og-sf.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://sf-finder.lovable.app/" }],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(caliQuery);
  },
  errorComponent: ({ error }: { error: unknown }) => (
    <div className="mx-auto max-w-md p-8 text-center" role="alert">
      <h1 className="text-lg font-semibold text-ink">Couldn't load the map</h1>
      <p className="mt-2 text-sm text-muted-foreground">{(error instanceof Error ? error.message : String(error))}</p>
    </div>
  ),
  notFoundComponent: () => <div className="p-8 text-center text-muted-foreground">Nothing here.</div>,
  component: LandingPage,
});

function LandingPage() {
  const { data } = useSuspenseQuery(caliQuery);
  const { session } = useSession();
  const navigate = useNavigate();
  const [cat, setCat] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [flyIn, setFlyIn] = useState(false);
  const [opening, setOpening] = useState(false);
  const [link, setLink] = useState("");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(OPENING_KEY)) setFlyIn(true);
      else setOpening(true);
    } catch {
      setFlyIn(true);
    }
  }, []);

  const colors = useMemo(() => Object.fromEntries(data.categories.map((c) => [c.key, c.color])), [data.categories]);
  const places = useMemo(() => (cat ? data.places.filter((p) => p.cat === cat) : data.places), [data.places, cat]);
  const picked = data.places.find((p) => String(p.id) === selectedId) ?? null;
  const countFor = (key: string) => data.places.filter((p) => p.cat === key).length;

  const submitLink = (e: FormEvent) => {
    e.preventDefault();
    const v = link.trim();
    if (!v) return;
    try {
      sessionStorage.setItem("unreel-pending-link", v);
    } catch {
      // fine, they can paste it again
    }
    navigate({ to: session ? "/map" : "/auth" });
  };
  const pasteFromClipboard = async () => {
    try {
      setLink((await navigator.clipboard.readText()).trim());
    } catch {
      // clipboard blocked: they can paste by hand
    }
  };
  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "Unreel", text: "Save places from reels to your own map", url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // cancelled
    }
  };

  return (
    <main className="sf-landing">
      <Opening
        open={opening}
        mapReady={mapReady}
        onClose={() => {
          setOpening(false);
          setFlyIn(true);
        }}
      />
      <section className="explore-intro">
        <div className="l-top">
          <Link to="/" className="brand-mark" aria-label="Unreel home">
            unreel<span>↗</span>
            <span className="l-beta">Public beta</span>
          </Link>
          <div className="l-tools">
            <button type="button" className="l-glass" aria-label="Replay animated opening" onClick={() => setOpening(true)}>
              <RotateCcw size={17} />
            </button>
            <button type="button" className="l-glass" aria-label="Share Unreel" onClick={share}>
              <Share2 size={17} />
            </button>
          </div>
        </div>
        <div className="intro-content">
          <h1>
            Your feed.
            <span>Your next adventure.</span>
          </h1>
          <p className="intro-copy">Turn that saved reel into somewhere you actually go.</p>
          <form className="reel-card" onSubmit={submitLink} aria-label="Save a place from a video">
            <div className="reel-entry">
              <Link2 size={18} />
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="Paste a reel or video link"
                aria-label="Reel or video link"
                inputMode="url"
                autoComplete="off"
              />
              <button type="button" className="reel-paste" aria-label="Paste from clipboard" onClick={pasteFromClipboard}>
                <ClipboardPaste size={17} />
              </button>
              <button type="submit" className="reel-submit" aria-label="Find the place in this video" disabled={!link.trim()}>
                <ArrowUpRight size={20} />
              </button>
            </div>
            <div className="reel-providers">
              <span>Instagram</span>·<span>TikTok</span>·<span>YouTube</span>
            </div>
          </form>
        </div>
      </section>

      <section className="explore-workspace">
        <div className="l-head">
          <div>
            <p>A little local know-how</p>
            <h2>
              Find your kind of SF<i>.</i>
            </h2>
          </div>
          <Compass size={22} color="#6f9ab5" aria-hidden />
        </div>
        <div className="category-strip" role="group" aria-label="Filter places by category">
          <button type="button" aria-pressed={cat === null} onClick={() => setCat(null)}>
            All spots <span>{data.places.length}</span>
          </button>
          {data.categories.filter((c) => countFor(c.key) > 0).map((c) => (
            <button key={c.key} type="button" aria-pressed={cat === c.key} onClick={() => setCat(cat === c.key ? null : c.key)}>
              {c.label} <span>{countFor(c.key)}</span>
            </button>
          ))}
        </div>

        <div className="map-layout">
          <div className="explore-map">
            <div className="map-caption">
              <MapPin size={13} /> {places.length} spots on the map
            </div>
            <MapView
              pins={places.map((p) => ({
                id: String(p.id),
                lat: p.lat,
                lon: p.lon,
                emoji: p.emoji,
                name: p.name,
                color: colors[p.cat] ?? "#FF2D78",
              }))}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onReady={() => setMapReady(true)}
              flyIn={flyIn}
            />
          </div>

          <div className="places-panel">
            <header>
              <h3>Worth getting out for</h3>
              <span>{places.length} places</span>
            </header>
            <ul className="place-list">
              {places.map((p) => {
                const v = verdictMeta(p.verdict);
                const q = encodeURIComponent(`${p.name} ${p.addr}`);
                return (
                  <li key={p.id} className="place-card-wrap">
                    <button
                      type="button"
                      className="place-card"
                      aria-pressed={selectedId === String(p.id)}
                      onClick={() => setSelectedId(String(p.id))}
                    >
                      <span className="place-emoji" style={{ backgroundColor: `${colors[p.cat] ?? "#FF2D78"}1f` }}>
                        {p.emoji}
                      </span>
                      <span className="place-copy">
                        <strong>{p.name}</strong>
                        <small>{p.addr}</small>
                        <span className={`place-verdict ${v.className}`}>{v.label}</span>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>
                    <div className="place-card-actions">
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`} target="_blank" rel="noreferrer">
                        Directions
                      </a>
                      <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">
                        Open in Google Maps
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {picked && (() => {
        const v = verdictMeta(picked.verdict);
        const q = encodeURIComponent(`${picked.name} ${picked.addr}`);
        return (
          <aside className="place-sheet" role="dialog" aria-label={picked.name}>
            <button type="button" className="place-sheet-close" aria-label="Close" onClick={() => setSelectedId(null)}>
              <X size={16} />
            </button>
            <div className="place-sheet-head">
              <span className="place-emoji" style={{ backgroundColor: `${colors[picked.cat] ?? "#FF2D78"}1f` }}>
                {picked.emoji}
              </span>
              <div>
                <strong>{picked.name}</strong>
                <small>{picked.addr}</small>
                <span className={`place-verdict ${v.className}`}>{v.label}</span>
              </div>
            </div>
            {(picked.rating || picked.price) && (
              <p className="place-sheet-meta">
                {[picked.rating ? `★ ${picked.rating}${picked.reviews ? ` (${picked.reviews})` : ""}` : null, picked.price].filter(Boolean).join("  ·  ")}
              </p>
            )}
            {picked.consensus && <p className="place-sheet-text">{picked.consensus}</p>}
            {picked.when && <p className="place-sheet-text"><b>When to go:</b> {picked.when}</p>}
            {picked.note && <p className="place-sheet-text">{picked.note}</p>}
            <div className="place-card-actions">
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${picked.lat},${picked.lon}`} target="_blank" rel="noreferrer">
                Directions
              </a>
              <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">
                Open in Google Maps
              </a>
            </div>
          </aside>
        );
      })()}

      <nav className="l-dock" aria-label="Main navigation">
        <a href="/" className="is-on">
          <Compass size={20} />
          <span>Explore</span>
        </a>
        <Link to={session ? "/map" : "/auth"} className="nav-add" aria-label="Save a spot">
          <span>
            <Plus size={20} />
          </span>
          <span>Save a spot</span>
        </Link>
        <Link to={session ? "/map" : "/auth"}>
          <MapIcon size={20} />
          <span>My map</span>
        </Link>
      </nav>
    </main>
  );
}
