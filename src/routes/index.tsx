import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getCaliData } from "@/lib/cali.functions";
import { verdictMeta } from "@/lib/cali.types";
import MapView from "@/components/MapView";
import { useSession } from "@/lib/auth";
import { IntroSplash } from "@/components/IntroSplash";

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
  const [cat, setCat] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [entered, setEntered] = useState(false);

  const colors = useMemo(
    () => Object.fromEntries(data.categories.map((c) => [c.key, c.color])),
    [data.categories],
  );
  const places = useMemo(() => (cat ? data.places.filter((p) => p.cat === cat) : data.places), [data.places, cat]);

  return (
    <main className="min-h-screen bg-background">
      <IntroSplash mapReady={mapReady} onEnter={() => setEntered(true)} />
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <span className="mr-auto flex items-center gap-2 text-lg font-bold text-ink">Unreel<span className="whitespace-nowrap rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Public beta</span></span>
        <Link
          to={session ? "/map" : "/auth"}
          className="grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background"
        >
          {session ? "My map" : "Start my map"}
        </Link>
      </header>

      <section className="px-4 pt-8 pb-4 text-center">
        <h1 className="mx-auto max-w-2xl text-3xl font-bold text-ink sm:text-4xl">
          Save places from reels to your own map
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
          That reel you saved? Paste the Instagram, TikTok or YouTube link and we pin the place on your map with the reel
          attached. Rate it, add photos, share the whole map with a friend in one tap. Start empty or with our San
          Francisco picks below.
        </p>
        <Link
          to={session ? "/map" : "/auth"}
          className="mt-5 inline-grid min-h-12 place-items-center rounded-full bg-ink px-6 text-sm font-semibold text-background"
        >
          {session ? "Open my map" : "Start free"}
        </Link>
      </section>

      <div className="grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]">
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
            flyIn={entered}
          />
        </div>

        <div className="grid min-w-0 content-start gap-3">
          <h2 className="text-sm font-semibold text-ink">Our San Francisco picks</h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setCat(null)}
              aria-pressed={cat === null}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                cat === null ? "border-ink bg-ink text-background" : "border-border text-ink"
              }`}
            >
              All {data.places.length}
            </button>
            {data.categories.map((c) => (
              <button
                key={c.key}
                onClick={() => setCat(cat === c.key ? null : c.key)}
                aria-pressed={cat === c.key}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                  cat === c.key ? "border-ink bg-ink text-background" : "border-border text-ink"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <ul className="grid min-w-0 gap-2">
            {places.map((p) => {
              const v = verdictMeta(p.verdict);
              return (
                <li key={p.id} className="min-w-0">
                  <button
                    onClick={() => setSelectedId(String(p.id))}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 text-left"
                  >
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-xl"
                      style={{ backgroundColor: `${colors[p.cat] ?? "#FF2D78"}1f` }}
                    >
                      {p.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{p.consensus ?? p.addr}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${v.className}`}>
                      {v.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </main>
  );
}
