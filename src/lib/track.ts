import { supabase } from "@/integrations/supabase/client";
/** First-party bounded events. No session replay or third-party analytics. */
export function track(name: string, props: Record<string, unknown> = {}) {
  void supabase.rpc("log_event", { p_name: name, p_props: props as never }).then(
    () => undefined,
    () => undefined,
  );
}
