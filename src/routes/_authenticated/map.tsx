import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import MapView from "@/components/MapView";
import { AddPlaceBar } from "@/components/AddPlaceBar";
import { AddFromReel } from "@/components/AddFromReel";
import { UserPlaceSheet } from "@/components/UserPlaceSheet";
import { HomeBases } from "@/components/HomeBases";
import { ShareControls } from "@/components/ShareControls";
import { signOut } from "@/lib/auth";
import { driveTimes } from "@/lib/maps.functions";
import {
  CATEGORIES,
  categoryColor,
  fetchHomeBases,
  fetchMyMap,
  fetchPlaces,
  importStarterPack,
  type HomeBase,
  type UserMap,
  type UserPlace,
} from "@/lib/user-map";

export const Route = createFileRoute("/_authenticated/map")({
  head: () => ({
    meta: [
      { title: "My map - Unreel" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Your own map: add places, rate them, keep photos and reels, and share it with friends.",
      },
      { property: "og:title", content: "My map - Unreel" },
      {
        property: "og:description",
        content: "Add places, rate them, keep photos and reels, share with friends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyMapPage,
});

function MyMapPage() {
  const getDriveTimes = useServerFn(driveTimes);
  const [map, setMap] = useState<UserMap | null>(null);
  const [places, setPlaces] = useState<UserPlace[]>([]);
  const [bases, setBases] = useState<HomeBase[]>([]);
  const [cat, setCat] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drives, setDrives] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    const m = await fetchMyMap();
    setMap(m);
    const [p, b] = await Promise.all([
      m ? fetchPlaces(m.id) : Promise.resolve([]),
      fetchHomeBases(),
    ]);
    setPlaces(p);
    setBases(b);
  };

  useEffect(() => {
    reload()
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const activeBase = bases.find((b) => b.is_active) ?? bases[0] ?? null;

  useEffect(() => {
    const located = places.filter((p) => p.lat != null && p.lon != null).slice(0, 25);
    if (!activeBase || !located.length) {
      setDrives({});
      return;
    }
    let cancelled = false;
    getDriveTimes({
      data: {
        origin: { lat: activeBase.lat, lon: activeBase.lon },
        destinations: located.map((p) => ({ lat: p.lat!, lon: p.lon! })),
      },
    })
      .then(
        (mins) =>
          !cancelled &&
          setDrives(Object.fromEntries(located.map((p, i) => [p.id, mins[i] ?? null]))),
      )
      .catch(() => !cancelled && setDrives({}));
    return () => {
      cancelled = true;
    };
  }, [activeBase?.lat, activeBase?.lon, places.map((p) => `${p.id}:${p.lat}:${p.lon}`).join(",")]);

  const shown = useMemo(
    () => (cat ? places.filter((p) => p.category === cat) : places),
    [places, cat],
  );
  const selected = places.find((p) => p.id === selectedId) ?? null;

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <h1 className="mr-auto text-lg font-bold text-ink">{map?.title ?? "Unreel"}</h1>
        <Link
          to="/"
          className="grid min-h-11 place-items-center rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          Explore
        </Link>
        {map && <ShareControls map={map} onChange={setMap} />}
        <Link to="/settings" className="min-h-11 grid place-items-center px-3 text-sm">
          Account
        </Link>
        <button
          onClick={signOut}
          className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          Sign out
        </button>
      </header>

      <div className="grid min-w-0 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="h-[45dvh] overflow-hidden rounded-3xl border border-border xl:sticky xl:top-20 xl:h-[calc(100dvh-6.5rem)]">
          <MapView
            pins={shown
              .filter((p) => p.lat != null && p.lon != null)
              .map((p) => ({
                id: p.id,
                lat: p.lat!,
                lon: p.lon!,
                emoji: p.emoji,
                name: p.name,
                color: categoryColor(p.category),
              }))}
            bases={bases.map((b) => ({ id: b.id, lat: b.lat, lon: b.lon, label: b.label }))}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        <div className="grid min-w-0 content-start gap-3">
          {map && <AddPlaceBar mapId={map.id} onAdded={reload} />}
          {map && <AddFromReel mapId={map.id} onAdded={reload} />}
          <HomeBases bases={bases} onChanged={reload} />

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setCat(null)}
              aria-pressed={cat === null}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                cat === null ? "border-ink bg-ink text-background" : "border-border text-ink"
              }`}
            >
              All {places.length}
            </button>
            {CATEGORIES.map((c) => {
              const n = places.filter((p) => p.category === c.key).length;
              if (!n) return null;
              return (
                <button
                  key={c.key}
                  onClick={() => setCat(cat === c.key ? null : c.key)}
                  aria-pressed={cat === c.key}
                  className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                    cat === c.key ? "border-ink bg-ink text-background" : "border-border text-ink"
                  }`}
                >
                  {c.label} {n}
                </button>
              );
            })}
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading your map…</p>
          ) : places.length === 0 ? (
            <div className="rounded-3xl border border-border bg-card p-5 text-center">
              <p className="text-sm text-muted-foreground">
                Your map is empty. Search a place above, or start with our SF picks.
              </p>
              <button
                onClick={async () => {
                  try {
                    const n = await importStarterPack();
                    await reload();
                    toast.success(`${n} SF picks added`);
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "Could not import");
                  }
                }}
                className="mt-3 min-h-11 rounded-full bg-ink px-5 text-sm font-semibold text-background"
              >
                Start with SF picks
              </button>
            </div>
          ) : (
            <ul className="grid gap-2">
              {shown.map((p) => (
                <li key={p.id} className="min-w-0">
                  <button
                    onClick={() => setSelectedId(p.id)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 text-left"
                  >
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-xl"
                      style={{ backgroundColor: `${categoryColor(p.category)}1f` }}
                    >
                      {p.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{p.name}</span>
                        {p.visited && <span className="text-xs text-muted-foreground">✓</span>}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p.address}
                      </span>
                    </span>
                    {drives[p.id] != null && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {drives[p.id]} min
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <UserPlaceSheet
        place={selected}
        driveMinutes={selected ? (drives[selected.id] ?? null) : null}
        onClose={() => setSelectedId(null)}
        onChanged={reload}
      />
    </main>
  );
}
