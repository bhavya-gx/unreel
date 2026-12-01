import { parseReelUrl } from "@/lib/reel-url";
import { toast } from "sonner";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { getCaliData } from "@/lib/cali.functions";
import { verdictMeta } from "@/lib/cali.types";
import MapView from "@/components/MapView";
import { useSession } from "@/lib/auth";
import { Opening, OPENING_KEY } from "@/components/Opening";
import {
  ArrowUpRight,
  ClipboardPaste,
  Compass,
  Link2,
  MapPin,
  Plus,
  Share2,
  Map as MapIcon,
  RotateCcw,
  X,
} from "lucide-react";
import "@/components/landing.css";

const caliQuery = queryOptions({ queryKey: ["cali"], queryFn: () => getCaliData() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Unreel — Your feed. Your next adventure." },
      {
        name: "description",
        content:
          "Turn that saved reel into somewhere you actually go. Find the place, check the match and save it to your own map.",
      },
      { property: "og:title", content: "Unreel — Your feed. Your next adventure." },
      {
        property: "og:description",
        content:
          "Turn that saved reel into somewhere you actually go. Find the place, check the match and save it to your own map.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tryunreel.vercel.app/" },
      { property: "og:image", content: "https://tryunreel.vercel.app/og-unreel-sky-v1.jpg" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content:
          "Unreel: Your feed. Your next adventure. Chrome SF lettering and San Francisco stickers against a blue sky.",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Unreel — Your feed. Your next adventure." },
      {
        name: "twitter:description",
        content:
          "Turn that saved reel into somewhere you actually go. Find the place, check the match and save it to your own map.",
      },
      { name: "twitter:image", content: "https://tryunreel.vercel.app/og-unreel-sky-v1.jpg" },
      {
        name: "twitter:image:alt",
        content:
          "Unreel: Your feed. Your next adventure. Chrome SF lettering and San Francisco stickers against a blue sky.",
      },
    ],
    links: [{ rel: "canonical", href: "https://tryunreel.vercel.app/" }],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(caliQuery);
  },
  errorComponent: ({ error }: { error: unknown }) => (
    <div className="mx-auto max-w-md p-8 text-center" role="alert">
      <h1 className="text-lg font-semibold text-ink">Couldn't load the map</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : String(error)}
      </p>
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-8 text-center text-muted-foreground">Nothing here.</div>
  ),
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
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        sessionStorage.getItem(OPENING_KEY)
      )
        setFlyIn(true);
      else setOpening(true);
    } catch {
      setFlyIn(true);
    }
  }, []);

  const colors = useMemo(
    () => Object.fromEntries(data.categories.map((c) => [c.key, c.color])),
    [data.categories],
  );
  const places = useMemo(
    () => (cat ? data.places.filter((p) => p.cat === cat) : data.places),
    [data.places, cat],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const picked = data.places.find((p) => String(p.id) === selectedId) ?? null;
  const countFor = (key: string) => data.places.filter((p) => p.cat === key).length;

  const submitLink = (e: FormEvent) => {
    e.preventDefault();
    let v: string;
    try {
      v = parseReelUrl(link).url;
    } catch (e) {
      toast.error((e as Error).message);
      return;
    }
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
      if (navigator.share)
        await navigator.share({ title: "Unreel", text: "Your feed. Your next adventure.", url });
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
            <button
              type="button"
              className="l-glass"
              aria-label="Replay animated opening"
              onClick={() => setOpening(true)}
            >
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
          {!session && (
            <p className="text-xs">A free account is needed to look up and save a place.</p>
          )}
          <form className="reel-card" onSubmit={submitLink} aria-label="Save a place from a video">
            <div className="reel-entry">
              <Link2 size={18} />
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="Paste a reel or video link"
                aria-label="Reel or video link"
                inputMode="url"
                maxLength={2048}
                autoComplete="off"
              />
              <button
                type="button"
                className="reel-paste"
                aria-label="Paste from clipboard"
                onClick={pasteFromClipboard}
              >
                <ClipboardPaste size={17} />
              </button>
              <button
                type="submit"
                className="reel-submit"
                aria-label="Find the place in this video"
                disabled={!link.trim()}
              >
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
          {data.categories
            .filter((c) => countFor(c.key) > 0)
            .map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={cat === c.key}
                onClick={() => setCat(cat === c.key ? null : c.key)}
              >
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
                      <span
                        className="place-emoji"
                        style={{ backgroundColor: `${colors[p.cat] ?? "#FF2D78"}1f` }}
                      >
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
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Directions
                      </a>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${q}`}
                        target="_blank"
                        rel="noreferrer"
                      >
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

      {picked &&
        (() => {
          const v = verdictMeta(picked.verdict);
          const q = encodeURIComponent(`${picked.name} ${picked.addr}`);
          const tint = `${colors[picked.cat] ?? "#FF2D78"}1f`;
          const shareIt = async () => {
            const url = `https://www.google.com/maps/search/?api=1&query=${q}`;
            try {
              if (navigator.share)
                await navigator.share({ title: picked.name, text: picked.addr, url });
              else await navigator.clipboard.writeText(url);
            } catch {
              // cancelled
            }
          };
          return (
            <>
              <div className="place-scrim" onClick={() => setSelectedId(null)} aria-hidden />
              <aside className="place-sheet" role="dialog" aria-label={picked.name}>
                <div className="place-sheet-grip" aria-hidden />
                <header className="place-sheet-top">
                  <span className="place-emoji" style={{ backgroundColor: tint }}>
                    {picked.emoji}
                  </span>
                  <div className="place-sheet-title">
                    <strong>{picked.name}</strong>
                    {(picked.rating || picked.reviews) && (
                      <small>
                        ★ {picked.rating}
                        {picked.reviews ? ` · ${picked.reviews} reviews` : ""}
                      </small>
                    )}
                  </div>
                  <button
                    type="button"
                    className="place-icon"
                    aria-label="Share place"
                    onClick={shareIt}
                  >
                    <Share2 size={16} />
                  </button>
                  <button
                    type="button"
                    className="place-icon"
                    aria-label="Close"
                    onClick={() => setSelectedId(null)}
                  >
                    <X size={17} />
                  </button>
                </header>
                <div className="place-sheet-body">
                  <span className={`place-verdict ${v.className}`}>{v.label}</span>
                  <p className="place-sheet-addr">{picked.addr}</p>
                  {picked.consensus && <p className="place-sheet-lead">{picked.consensus}</p>}
                  <dl className="place-facts">
                    {picked.when && (
                      <div>
                        <dt>When to go</dt>
                        <dd>{picked.when}</dd>
                      </div>
                    )}
                    {picked.price && (
                      <div>
                        <dt>Price</dt>
                        <dd>{picked.price}</dd>
                      </div>
                    )}
                    {picked.note && (
                      <div>
                        <dt>Note</dt>
                        <dd>{picked.note}</dd>
                      </div>
                    )}
                  </dl>
                  {picked.source_url && (
                    <div className="place-box">
                      <span className="place-box-label">From your feed</span>
                      <p>Found in a post by @{picked.source_creator}.</p>
                      <a
                        className="place-pink"
                        href={picked.source_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View original post
                      </a>
                      {picked.official_url && (
                        <a
                          className="place-ghost"
                          href={picked.official_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Venue details & visiting info
                        </a>
                      )}
                      {picked.checked_on && (
                        <small>
                          Details checked {picked.checked_on}. Confirm hours and availability before
                          visiting.
                        </small>
                      )}
                    </div>
                  )}
                  <div className="place-box">
                    <span className="place-box-label">Keep it</span>
                    <p>
                      Add the SF starter pack from your map. The original source posts come with it,
                      ready for your own notes.
                    </p>
                    <Link to={session ? "/map" : "/auth"} className="place-dark">
                      {session ? "Open my map" : "Start my map, free"}
                    </Link>
                  </div>
                  <div className="place-card-actions">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${picked.lat},${picked.lon}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Directions
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${q}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in Google Maps
                    </a>
                  </div>
                </div>
              </aside>
            </>
          );
        })()}

      <footer className="mx-auto max-w-4xl px-5 pb-32 pt-8 text-sm text-muted-foreground">
        <p>
          Curated suggestions: check current opening hours, prices and event details with the venue
          before visiting.
        </p>
        <p className="mt-2 text-xs">
          Preset coordinates: © OpenStreetMap contributors, SF Open Data and venue-provided maps.{" "}
          <a
            className="underline"
            href="https://github.com/bhavya-gx/unreel/tree/main/data"
            target="_blank"
            rel="noreferrer"
          >
            Sources & data license
          </a>
        </p>
        <p className="mt-3 flex flex-wrap gap-5">
          <Link to="/privacy" className="underline">
            Privacy
          </Link>
          <Link to="/terms" className="underline">
            Terms
          </Link>
          <Link to="/support" className="underline">
            Help and feedback
          </Link>
          <a
            className="underline"
            href="https://github.com/bhavya-gx/unreel"
            target="_blank"
            rel="noreferrer"
          >
            Open source
          </a>
        </p>
      </footer>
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
