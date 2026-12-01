import { createServerFn } from "@tanstack/react-start";
export type PublicRefreshResult =
  | { state: "not_configured" }
  | {
      state: "throttled";
      nextAvailableAt: string;
      lastRun: { created_at: string; items_added: number; items_found: number };
    }
  | { state: "ran"; found: number; added: number; updated: number; skipped: number };
/** Paid ingest is restricted to the authenticated scheduled hook. */
export const requestPublicEventsRefresh = createServerFn({ method: "POST" }).handler(
  async (): Promise<PublicRefreshResult> => ({ state: "not_configured" }),
);
