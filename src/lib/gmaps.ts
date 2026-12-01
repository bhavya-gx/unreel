/// <reference types="google.maps" />
let loading: Promise<typeof google.maps> | null = null;

declare global {
  interface Window {
    __sfMapReady?: () => void;
    gm_authFailure?: () => void;
  }
}

/** Your own browser key first; the old Lovable connector key only as a fallback. */
export const GOOGLE_BROWSER_KEY = ((import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined) ||
  (import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined)) || undefined;

/** Loads the Google Maps JS API once, asynchronously, and resolves when ready. */
export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === "undefined") return Promise.reject(new Error("Maps only load in the browser"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (loading) return loading;

  const key = GOOGLE_BROWSER_KEY;
  const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"] as string | undefined;
  if (!key) return Promise.reject(new Error("Google Maps key is missing"));

  loading = new Promise((resolve, reject) => {
    window.__sfMapReady = () => resolve(window.google.maps);
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__sfMapReady${
      channel ? `&channel=${channel}` : ""
    }`;
    s.async = true;
    s.onerror = () => reject(new Error("Google Maps failed to load"));
    document.head.appendChild(s);
  });
  return loading;
}
