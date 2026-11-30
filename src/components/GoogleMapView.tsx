/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/gmaps";

export interface MapPin {
  id: string;
  lat: number;
  lon: number;
  emoji: string;
  name: string;
  color: string;
}

export interface MapBase {
  id: string;
  lat: number;
  lon: number;
  label: string;
}

interface Props {
  pins: MapPin[];
  bases?: MapBase[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Called when the script cannot load or Google rejects the key for this origin. */
  onFail?: () => void;
}

function pinIcon(color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 52" width="34" height="44">
    <path d="M20 51C20 51 37 30.5 37 19C37 9.6 29.4 2 20 2C10.6 2 3 9.6 3 19C3 30.5 20 51 20 51Z"
      fill="${color}" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export default function GoogleMapView({ pins, bases = [], selectedId = null, onSelect, onFail }: Props) {
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  const container = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markers = useRef<Record<string, google.maps.Marker>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Google reports a key or referrer problem here, after the script has loaded.
    window.gm_authFailure = () => {
      if (!cancelled) onFailRef.current?.();
    };
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !container.current || mapRef.current) return;
        mapRef.current = new maps.Map(container.current, {
          center: { lat: 37.7749, lng: -122.4194 },
          zoom: 12,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        });
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        onFailRef.current?.();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.google?.maps) return;
    const maps = window.google.maps;
    const wanted = new Set([...pins.map((p) => p.id), ...bases.map((b) => `base:${b.id}`)]);

    for (const [id, marker] of Object.entries(markers.current)) {
      if (!wanted.has(id)) {
        marker.setMap(null);
        delete markers.current[id];
      }
    }

    for (const p of pins) {
      const existing = markers.current[p.id];
      if (existing) {
        existing.setPosition({ lat: p.lat, lng: p.lon });
        continue;
      }
      const marker = new maps.Marker({
        map,
        position: { lat: p.lat, lng: p.lon },
        title: p.name,
        icon: { url: pinIcon(p.color), scaledSize: new maps.Size(34, 44), labelOrigin: new maps.Point(17, 17) },
        label: { text: p.emoji, fontSize: "16px" },
      });
      marker.addListener("click", () => onSelect?.(p.id));
      markers.current[p.id] = marker;
    }

    for (const b of bases) {
      const key = `base:${b.id}`;
      if (markers.current[key]) continue;
      markers.current[key] = new maps.Marker({
        map,
        position: { lat: b.lat, lng: b.lon },
        title: b.label,
        icon: { url: pinIcon("#1B1B21"), scaledSize: new maps.Size(34, 44), labelOrigin: new maps.Point(17, 17) },
        label: { text: "🏠", fontSize: "16px" },
      });
    }

    const all = [...pins.map((p) => ({ lat: p.lat, lng: p.lon })), ...bases.map((b) => ({ lat: b.lat, lng: b.lon }))];
    if (all.length) {
      const bounds = new maps.LatLngBounds();
      all.forEach((c) => bounds.extend(c));
      if (all.length === 1) map.setCenter(all[0]!), map.setZoom(14);
      else map.fitBounds(bounds, 48);
    }
  }, [pins, bases, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const marker = markers.current[selectedId];
    if (marker) {
      const pos = marker.getPosition();
      if (pos) map.panTo(pos);
    }
  }, [selectedId]);

  if (error) {
    return (
      <div className="grid h-full w-full place-items-center bg-muted px-6 text-center text-sm text-muted-foreground">
        {error}
      </div>
    );
  }
  return <div ref={container} className="h-full w-full" />;
}
