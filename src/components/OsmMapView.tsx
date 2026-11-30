import { useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapBase, MapPin } from "./GoogleMapView";

// Free vector tiles, no key, no quota to blow: https://openfreemap.org
const STYLE_URL = (import.meta.env["VITE_OSM_STYLE_URL"] as string | undefined) || "https://tiles.openfreemap.org/styles/liberty";

interface Props {
  pins: MapPin[];
  bases?: MapBase[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Fires once the first tiles have drawn, so a loading screen can lift. */
  onReady?: () => void;
  /** Flips true to play a short fly-in from a wider view (the landing intro). */
  flyIn?: boolean;
}

function pinElement(color: string, emoji: string, title: string) {
  const el = document.createElement("div");
  el.title = title;
  el.setAttribute("role", "button");
  el.style.cssText = "width:34px;height:44px;position:relative;cursor:pointer";
  el.innerHTML =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 52" width="34" height="44" style="display:block">` +
    `<path d="M20 51C20 51 37 30.5 37 19C37 9.6 29.4 2 20 2C10.6 2 3 9.6 3 19C3 30.5 20 51 20 51Z" fill="${color}" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>` +
    `<span style="position:absolute;left:0;top:7px;width:34px;text-align:center;font-size:16px;line-height:20px">${emoji}</span>`;
  return el;
}

export default function OsmMapView({ pins, bases = [], selectedId = null, onSelect, onReady, flyIn }: Props) {
  const container = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef<Record<string, Marker>>({});
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;
    // Imported here, not at module level: maplibre touches window on import and this file is server-rendered.
    Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url")]).then(([maplibregl, worker]) => {
      if (cancelled || !container.current || mapRef.current) return;
      // maplibre 6 loads its worker as a separate file that imports a sibling chunk, which Vite does not emit on its
      // own (the map drew only its background colour). Building the worker with its imports bundled fixes that.
      maplibregl.setWorkerUrl(worker.default);
      const created = new maplibregl.Map({
        container: container.current,
        style: STYLE_URL,
        center: [-122.4194, 37.7749],
        zoom: 11.5,
        attributionControl: { compact: true },
      });
      created.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      created.on("error", (e) => console.error("[map]", e.error?.message ?? e));
      created.once("idle", () => onReadyRef.current?.());
      map = created;
      mapRef.current = created;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markers.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    import("maplibre-gl").then((maplibregl) => {
      if (mapRef.current !== map) return;
      const wanted = new Set([...pins.map((p) => p.id), ...bases.map((b) => `base:${b.id}`)]);
      for (const [id, marker] of Object.entries(markers.current)) {
        if (!wanted.has(id)) {
          marker.remove();
          delete markers.current[id];
        }
      }
      for (const p of pins) {
        const existing = markers.current[p.id];
        if (existing) {
          existing.setLngLat([p.lon, p.lat]);
          continue;
        }
        const el = pinElement(p.color, p.emoji, p.name);
        el.addEventListener("click", () => onSelectRef.current?.(p.id));
        markers.current[p.id] = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lon, p.lat]).addTo(map);
      }
      for (const b of bases) {
        const key = `base:${b.id}`;
        if (markers.current[key]) continue;
        markers.current[key] = new maplibregl.Marker({ element: pinElement("#1B1B21", "🏠", b.label), anchor: "bottom" })
          .setLngLat([b.lon, b.lat])
          .addTo(map);
      }
      const all = [...pins.map((p) => [p.lon, p.lat] as [number, number]), ...bases.map((b) => [b.lon, b.lat] as [number, number])];
      if (all.length === 1) map.jumpTo({ center: all[0]!, zoom: 14 });
      else if (all.length > 1) {
        const bounds = all.reduce((acc, c) => acc.extend(c), new maplibregl.LngLatBounds(all[0]!, all[0]!));
        map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
      }
    });
  }, [pins, bases, ready]);

  const flew = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !flyIn || flew.current) return;
    flew.current = true;
    const z = map.getZoom();
    map.jumpTo({ zoom: Math.max(z - 1.6, 3) });
    map.easeTo({ zoom: z, duration: 2000 });
  }, [flyIn, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const marker = markers.current[selectedId];
    if (marker) map.panTo(marker.getLngLat());
  }, [selectedId]);

  return <div ref={container} className="h-full w-full" />;
}
