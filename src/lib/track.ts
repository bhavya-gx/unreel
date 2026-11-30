import { supabase } from "@/integrations/supabase/client";

/** One usage event: stored in beta_events (read by the daily digest) and mirrored to PostHog when it is on. Never throws. */
export function track(name: string, props: Record<string, unknown> = {}) {
  try {
    window.posthog?.capture?.(name, props);
  } catch {
    // analytics must never break the app
  }
  void supabase.rpc("log_event", { p_name: name, p_props: props as never }).then(
    () => undefined,
    () => undefined,
  );
}
