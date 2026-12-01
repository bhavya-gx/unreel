import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

function anonClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export interface BetaStatus {
  seatsUsed: number | null;
  seatCap: number | null;
  open: boolean;
  /** False until the beta SQL has been applied to the database. */
  configured: boolean;
}

/** Seats used versus the cap. Unavailable until the signup gate is configured. */
export const betaStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<BetaStatus> => {
    const { data, error } = await anonClient().rpc("beta_status");
    if (error || !data) return { seatsUsed: null, seatCap: null, open: false, configured: false };
    const d = data as { seats_used: number; seat_cap: number };
    return {
      seatsUsed: d.seats_used,
      seatCap: d.seat_cap,
      open: d.seats_used < d.seat_cap,
      configured: true,
    };
  },
);

/** Bounded first-party error categories. Never store page URLs, tokens or arbitrary error text. */
export const reportClientError = createServerFn({ method: "POST" })
  .validator((input: { message: string; stack?: string; path?: string; userAgent?: string }) => ({
    path: ["/", "/auth", "/map", "/settings", "/support"].includes(input?.path ?? "")
      ? input.path
      : "/other",
    message: /chunk|module/i.test(input?.message ?? "")
      ? "Asset load failure"
      : "Browser runtime error",
  }))
  .handler(async ({ data }) => {
    const { adminDb, requestBudget, visitorKey } = await import("./security.server");
    await requestBudget("client-error", visitorKey(), 5, 200, 3600);
    const { error } = await adminDb.from("client_errors").insert(data);
    return { ok: !error };
  });
