import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import GoogleMapView from "@/components/GoogleMapView";
import { supabase } from "@/integrations/supabase/client";
import { categoryColor, reelEmbedUrl, type PlaceReel, type UserPlace } from "@/lib/user-map";

export const Route = createFileRoute("/m/$shareId")({
  head: () => ({
    meta: [
      { title: "A shared map - Unreel" },
      { name: "description", content: "Someone shared their map of favourite places, ratings and reels with you." },
      { property: "og:title", content: "A shared map - Unreel" },
      { property: "og:description", content: "Favourite places, ratings and reels, shared." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SharedMapPage,
});

function SharedMapPage() {
  const { shareId } = Route.useParams();
  const [title, setTitle] = useState("Shared map");
  const [places, setPlaces] = useState<UserPlace[]>([]);
  const [reels, setReels] = useState<PlaceReel[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    (async () => {
      const { data: map } = await supabase
        .from("user_maps")
        .select("id,title")
        .eq("share_id", shareId)
        .eq("visibility", "shared")
        .maybeSingle();
      if (!map) return setState("missing");
      setTitle(map.title);
      const { data: rows } = await supabase.from("user_places").select("*").eq("map_id", map.id).order("name");
      const list = (rows ?? []) as UserPlace[];
      setPlaces(list);
      if (list.length) {
        const { data: r } = await supabase
          .from("user_place_reels")
          .select("id,place_id,url,provider,title")
          .in("place_id", list.map((p) => p.id));
        setReels((r ?? []) as PlaceReel[]);
      }
      setState("ready");
    })().catch(() => setState("missing"));
  }, [shareId]);

  if (state === "loading") return <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading…</main>;
  if (state === "missing")
    return (
      <main className="grid min-h-screen place-items-center gap-3 px-6 text-center">
        <div>
          <h1 className="text-xl font-bold text-ink">This map isn't shared</h1>
          <p className="mt-1 text-sm text-muted-foreground">The link may have been turned off.</p>
          <Link to="/" className="mt-4 inline-grid min-h-11 place-items-center rounded-full bg-ink px-5 text-sm font-semibold text-background">
            Make your own
          </Link>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <h1 className="mr-auto truncate text-lg font-bold text-ink">{title}</h1>
        <Link to="/auth" className="grid min-h-11 place-items-center rounded-full bg-ink px-4 text-sm font-semibold text-background">
          Make your own
        </Link>
      </header>

      <div className="grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]">
          <GoogleMapView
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
            const mine = reels.filter((r) => r.place_id === p.id);
            return (
              <li key={p.id} className="rounded-2xl border border-border bg-card p-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-xl" style={{ backgroundColor: `${categoryColor(p.category)}1f` }}>
                    {p.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.address}</p>
                  </div>
                  {p.rating != null && <span className="text-xs text-muted-foreground">{"★".repeat(p.rating)}</span>}
                </div>
                {p.review && <p className="mt-2 text-sm text-ink">{p.review}</p>}
                {mine.map((r) => {
                  const embed = reelEmbedUrl(r.url, r.provider);
                  return embed ? (
                    <iframe key={r.id} src={embed} title={r.title ?? r.url} className="mt-2 h-64 w-full rounded-xl" loading="lazy" allowFullScreen />
                  ) : (
                    <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="mt-2 block truncate text-xs text-ink underline">
                      {r.url}
                    </a>
                  );
                })}
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
