import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import MapView from "@/components/MapView";
import { readSharedMap, type SharedMap } from "@/lib/share.functions";
import { safeReelLink } from "@/lib/reel-url";
import { categoryColor } from "@/lib/user-map";

export const Route = createFileRoute("/m/$shareId")({
  head: () => ({
    meta: [
      { title: "A shared map - Unreel" },
      { name: "robots", content: "noindex, nofollow, noarchive" },
      {
        name: "description",
        content: "Someone shared their map of favourite places and reels with you.",
      },
      { property: "og:title", content: "A shared map - Unreel" },
      { property: "og:description", content: "Favourite places and reels, shared." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SharedMapPage,
});

function SharedMapPage() {
  const { shareId } = Route.useParams();
  const [title, setTitle] = useState("Shared map");
  const [places, setPlaces] = useState<SharedMap["places"]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    (async () => {
      const map = await readSharedMap({ data: { token: shareId } });
      if (!map) return setState("missing");
      setTitle(map.title);
      setPlaces(map.places);
      setState("ready");
    })().catch(() => setState("missing"));
  }, [shareId]);

  if (state === "loading")
    return (
      <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">
        Loading…
      </main>
    );
  if (state === "missing")
    return (
      <main className="grid min-h-screen place-items-center gap-3 px-6 text-center">
        <div>
          <h1 className="text-xl font-bold text-ink">This map isn't shared</h1>
          <p className="mt-1 text-sm text-muted-foreground">The link may have been turned off.</p>
          <Link
            to="/"
            className="mt-4 inline-grid min-h-11 place-items-center rounded-full bg-ink px-5 text-sm font-semibold text-background"
          >
            Make your own
          </Link>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <h1 className="mr-auto truncate text-lg font-bold text-ink">{title}</h1>
        <Link
          to="/auth"
          className="grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background"
        >
          Make your own
        </Link>
      </header>

      <div className="grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]">
          <MapView
            pins={places
              .filter((p) => p.lat != null && p.lon != null)
              .map((p) => ({
                id: p.id,
                lat: p.lat!,
                lon: p.lon!,
                emoji: p.emoji,
                name: p.name,
                color: categoryColor(p.category),
              }))}
          />
        </div>
        <ul className="grid min-w-0 content-start gap-2">
          {places.map((p) => {
            const mine = p.reels;
            return (
              <li key={p.id} className="rounded-2xl border border-border bg-card p-3">
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-9 place-items-center rounded-xl"
                    style={{ backgroundColor: `${categoryColor(p.category)}1f` }}
                  >
                    {p.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.address}</p>
                  </div>
                </div>

                {mine.map((r) => {
                  const link = safeReelLink(r.url);
                  return link ? (
                    <a
                      key={r.id}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block min-h-11 break-all text-sm underline"
                    >
                      Open original reel on {r.provider}
                    </a>
                  ) : null;
                })}
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
