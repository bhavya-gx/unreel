import type { MapBase, MapPin } from "./map-types";
import OsmMapView from "./OsmMapView";

export type { MapBase, MapPin };

interface Props {
  pins: MapPin[];
  bases?: MapBase[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onReady?: () => void;
  flyIn?: boolean;
}

/** Always use the free map; a leftover browser key cannot activate Google billing. */
export default function MapView(props: Props) {
  return <OsmMapView {...props} />;
}
