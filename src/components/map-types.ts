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
