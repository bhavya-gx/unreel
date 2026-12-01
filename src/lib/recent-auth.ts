/** Only pass claims from a token already validated by Supabase, never client-supplied JSON. */
export function hasRecentOAuth(claims: { amr?: unknown }, nowSeconds = Date.now() / 1000) {
  return (
    Array.isArray(claims.amr) &&
    claims.amr.some((entry: unknown) => {
      if (!entry || typeof entry !== "object") return false;
      const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
      return (
        method === "oauth" &&
        typeof timestamp === "number" &&
        Number.isFinite(timestamp) &&
        timestamp <= nowSeconds &&
        nowSeconds - timestamp <= 300
      );
    })
  );
}
