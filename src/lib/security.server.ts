import { createHash } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const adminDb = supabaseAdmin as any;

export function visitorKey() {
  const request = getRequest();
  // Vercel overwrites this header at its edge. Do not trust arbitrary forwarded IPs locally.
  const ip = process.env["VERCEL"]
    ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : "local";
  return createHash("sha256")
    .update(`${process.env["CRON_SECRET"] ?? "unreel"}:${ip ?? "unknown"}`)
    .digest("hex");
}

export async function requestBudget(
  bucket: string,
  actor: string,
  limit: number,
  globalLimit: number,
  windowSeconds = 60,
) {
  const { data, error } = await adminDb.rpc("consume_app_budget", {
    p_bucket: bucket,
    p_actor: actor,
    p_limit: limit,
    p_global_limit: globalLimit,
    p_window_seconds: windowSeconds,
  });
  if (error || !data)
    throw new Error("This feature is temporarily unavailable. Please try again later.");
  if (!data.allowed)
    throw new Error(
      `Please try again in ${data.retry_after} seconds. This feature's usage limit has been reached.`,
    );
  return data as { allowed: boolean; remaining: number; retry_after: number };
}

export function paidFeaturesEnabled() {
  if (process.env["DISABLE_PAID_FEATURES"] === "true")
    throw new Error("Place lookups are temporarily paused. Your saved places are still available.");
}

export async function vendorFetch(
  url: string | URL,
  init: RequestInit = {},
  timeoutMs = 15000,
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const size = Number(res.headers.get("content-length"));
  if (size > 2_000_000) {
    await res.body?.cancel();
    throw new Error("The provider returned too much data.");
  }
  return res;
}

/** Bound streamed bodies as well as Content-Length; never trust a provider's claimed size. */
export async function readVendorJson(res: Response): Promise<any> {
  if (!res.ok)
    throw new Error(`The lookup provider is unavailable (${res.status}). Please try again later.`);
  if (!res.body) throw new Error("The lookup provider returned an empty response.");
  const reader = res.body.getReader();
  let total = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 2_000_000) throw new Error("The lookup provider returned too much data.");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
