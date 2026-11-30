import { useCallback, useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection } from "geojson";
import type { Anchor, Category, Place } from "@/lib/cali.types";

interface Props {
  places: Place[];
  anchors: Anchor[];
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Ordered itinerary coordinates, starting at the active home base. */
  routePoints?: [number, number][];
  /** Straight connector from the active home base to the selected place. */
  connector?: [number, number][];
}


const STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    carto: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{ratio}.png",
        "https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{ratio}.png",
        "https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{ratio}.png",
      ],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    },
  },
  layers: [{ id: "carto", type: "raster", source: "carto" }],
};

function pinElement(opts: { emoji: string; color: string; anchor?: boolean }) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "cali-pin" + (opts.anchor ? " cali-pin--anchor" : "");
  el.innerHTML = `
    <svg viewBox="0 0 40 52" width="100%" height="100%" aria-hidden="true">
      <path d="M20 51C20 51 37 30.5 37 19C37 9.6 29.4 2 20 2C10.6 2 3 9.6 3 19C3 30.5 20 51 20 51Z"
        fill="${opts.color}" stroke="white" stroke-width="3" stroke-linejoin="round"/>
    </svg>
    <span class="cali-pin__emoji">${opts.emoji}</span>`;
  return el;
}

export default function CaliMap({
  places,
  anchors,
  categories,
  selectedId,
  onSelect,
  routePoints = [],
  connector = [],
}: Props) {
  const container = useRef<HTMLDivElement | null>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef<Record<number, Marker>>({});
  const geolocate = useRef<maplibregl.GeolocateControl | null>(null);
  const [showRoute, setShowRoute] = useState(true);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;


  const fitAll = useCallback(() => {
    const m = map.current;
    if (!m) return;
    const pts = [
      ...places.map((p) => [p.lon, p.lat] as [number, number]),
      ...anchors.map((a) => [a.lon, a.lat] as [number, number]),
    ];
    if (!pts.length) return;
    const b = pts.reduce((acc, c) => acc.extend(c), new maplibregl.LngLatBounds(pts[0], pts[0]));
    m.fitBounds(b, { padding: { top: 56, bottom: 56, left: 40, right: 40 }, duration: 500, maxZoom: 15 });
  }, [places, anchors]);

  useEffect(() => {
    if (!container.current || map.current) return;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE,
      center: [-122.44, 37.782],
      zoom: 12,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    const geo = new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
      showUserLocation: true,
    });
    geolocate.current = geo;
    m.addControl(geo, "top-right");
    m.keyboard.enable();
    map.current = m;

    for (const a of anchors) {
      new maplibregl.Marker({
        element: pinElement({ emoji: a.key === "usf" ? "🎓" : "🏠", color: "#1B1B21", anchor: true }),
        anchor: "bottom",
      })
        .setLngLat([a.lon, a.lat])
        .setPopup(new maplibregl.Popup({ offset: 18, closeButton: false }).setText(`${a.label} - ${a.address}`))
        .addTo(m);
    }

    return () => {
      m.remove();
      map.current = null;
      geolocate.current = null;
      markers.current = {};
    };
  }, [anchors]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const colors = Object.fromEntries(categories.map((c) => [c.key, c.color]));
    const visible = new Set(places.map((p) => p.id));

    for (const [id, marker] of Object.entries(markers.current)) {
      if (!visible.has(Number(id))) {
        marker.remove();
        delete markers.current[Number(id)];
      }
    }

    for (const p of places) {
      if (markers.current[p.id]) continue;
      const el = pinElement({ emoji: p.emoji, color: colors[p.cat] ?? "#FF2D78" });
      el.setAttribute("aria-label", `${p.name}, ${p.addr}`);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelectRef.current(p.id);
      });
      markers.current[p.id] = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([p.lon, p.lat])
        .addTo(m);
    }

    fitAll();
  }, [places, anchors, categories, fitAll]);

  useEffect(() => {
    for (const [id, marker] of Object.entries(markers.current)) {
      const el = marker.getElement();
      const active = Number(id) === selectedId;
      el.classList.toggle("cali-pin--active", active);
      el.setAttribute("aria-pressed", String(active));
    }
    const m = map.current;
    const place = places.find((p) => p.id === selectedId);
    if (m && place) m.easeTo({ center: [place.lon, place.lat], duration: 450, offset: [0, -60] });
  }, [selectedId, places]);

  // Route line for the itinerary, plus a connector from the home base to the selected place.
  useEffect(() => {
    const m = map.current;
    if (!m) return;

    const paint = () => {
      const route = showRoute ? routePoints : [];
      const link = showRoute ? connector : [];

      const lineData = (coords: [number, number][]): FeatureCollection => ({
        type: "FeatureCollection",
        features: coords.length > 1 ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } }] : [],
      });
      const stopData: FeatureCollection = {
        type: "FeatureCollection",
        features: route.map((c, i) => ({ type: "Feature", properties: { n: i }, geometry: { type: "Point", coordinates: c } })),
      };

      const upsert = (id: string, data: FeatureCollection, add: () => void) => {
        const src = m.getSource(id) as maplibregl.GeoJSONSource | undefined;
        if (src) src.setData(data);
        else {
          m.addSource(id, { type: "geojson", data });
          add();
        }
      };

      upsert("cali-route", lineData(route), () =>
        m.addLayer({
          id: "cali-route-line",
          type: "line",
          source: "cali-route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#1B1B21", "line-width": 4, "line-opacity": 0.75 },
        }),
      );
      upsert("cali-connector", lineData(link), () =>
        m.addLayer({
          id: "cali-connector-line",
          type: "line",
          source: "cali-connector",
          paint: { "line-color": "#FF2D78", "line-width": 3, "line-dasharray": [2, 2], "line-opacity": 0.8 },
        }),
      );
      upsert("cali-route-stops", stopData, () =>
        m.addLayer({
          id: "cali-route-stops-circle",
          type: "circle",
          source: "cali-route-stops",
          paint: {
            "circle-radius": 7,
            "circle-color": "#1B1B21",
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
          },
        }),
      );
    };

    if (m.isStyleLoaded()) paint();
    else m.once("load", paint);
  }, [routePoints, connector, showRoute]);

  const zoomBy = (delta: number) => map.current?.easeTo({ zoom: (map.current.getZoom() ?? 12) + delta, duration: 250 });


  return (
    <div className="relative h-full w-full">
      <div ref={container} className="h-full w-full" />
      {(routePoints.length > 1 || connector.length > 1) && (
        <button
          type="button"
          onClick={() => setShowRoute((s) => !s)}
          aria-pressed={showRoute}
          className="absolute top-3 left-3 z-10 min-h-11 rounded-full border border-border bg-card px-3.5 text-sm font-semibold text-ink shadow-md"
        >
          {showRoute ? "Hide route" : "Show route"}
        </button>
      )}
      {/* Thumb-reachable map controls for phones and tablets */}
      <div className="absolute right-3 bottom-6 z-10 flex flex-col gap-2 md:hidden">

        <button
          type="button"
          onClick={() => zoomBy(1)}
          aria-label="Zoom in"
          className="grid size-11 place-items-center rounded-full border border-border bg-card text-lg font-semibold text-ink shadow-md"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomBy(-1)}
          aria-label="Zoom out"
          className="grid size-11 place-items-center rounded-full border border-border bg-card text-lg font-semibold text-ink shadow-md"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => geolocate.current?.trigger()}
          aria-label="Show my location"
          className="grid size-11 place-items-center rounded-full border border-border bg-card text-base text-ink shadow-md"
        >
          ◎
        </button>
        <button
          type="button"
          onClick={fitAll}
          aria-label="Fit all pins on the map"
          className="grid size-11 place-items-center rounded-full border border-border bg-card text-base text-ink shadow-md"
        >
          ⤢
        </button>
      </div>
    </div>
  );
}

