import { useState } from "react";
import GoogleMapView, { type MapBase, type MapPin } from "./GoogleMapView";
import OsmMapView from "./OsmMapView";
import { GOOGLE_BROWSER_KEY } from "@/lib/gmaps";

export type { MapBase, MapPin };

interface Props {
  pins: MapPin[];
  bases?: MapBase[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onReady?: () => void;
  flyIn?: boolean;
}

const GOOGLE_KEY = GOOGLE_BROWSER_KEY;
const FORCED = import.meta.env["VITE_MAP_PROVIDER"] as string | undefined;

/**
 * Google Maps when a browser key is present and allowed for this origin, otherwise a free
 * MapLibre + OpenFreeMap map. VITE_MAP_PROVIDER=osm skips Google entirely (no quota, no referrer setup).
 */
export default function MapView(props: Props) {
  const [provider, setProvider] = useState<"google" | "osm">(FORCED === "osm" || !GOOGLE_KEY ? "osm" : "google");
  if (provider === "google") {
    const { onReady, flyIn: _flyIn, ...rest } = props;
    void onReady;
    return <GoogleMapView {...rest} onFail={() => setProvider("osm")} />;
  }
  return <OsmMapView {...props} />;
}
