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
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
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

/** Seats used versus the cap. Open when the SQL is not applied yet, so nothing blocks on setup. */
export const betaStatus = createServerFn({ method: "GET" }).handler(async (): Promise<BetaStatus> => {
  const { data, error } = await anonClient().rpc("beta_status");
  if (error || !data) return { seatsUsed: null, seatCap: null, open: true, configured: false };
  const d = data as { seats_used: number; seat_cap: number };
  return { seatsUsed: d.seats_used, seatCap: d.seat_cap, open: d.seats_used < d.seat_cap, configured: true };
});

/** Browser errors land in Vercel logs always, and in public.client_errors once the SQL is applied. */
export const reportClientError = createServerFn({ method: "POST" })
  .inputValidator((input: { message: string; stack?: string; path?: string; userAgent?: string }) => ({
    message: String(input?.message ?? "").slice(0, 500),
    stack: String(input?.stack ?? "").slice(0, 4000),
    path: String(input?.path ?? "").slice(0, 300),
    userAgent: String(input?.userAgent ?? "").slice(0, 300),
  }))
  .handler(async ({ data }) => {
    console.error(`[client-error] ${data.path} :: ${data.message}\n${data.stack.slice(0, 600)}`);
    const { error } = await anonClient().from("client_errors").insert({
      path: data.path,
      message: data.message,
      stack: data.stack,
      user_agent: data.userAgent,
    });
    if (error && !/does not exist|Could not find/i.test(error.message)) {
      console.error("[client-error] could not store", error.message);
    }
    return { ok: true };
  });
