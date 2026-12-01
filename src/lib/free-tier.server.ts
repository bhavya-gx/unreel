/** Explicit verification gates: having a key alone never enables a metered provider. */
export function freeProviderKey(provider: "gemini" | "firecrawl"): string | null {
  const name = provider.toUpperCase();
  if (process.env[`${name}_FREE_TIER_VERIFIED`] !== "true") return null;
  return process.env[`${name}_API_KEY`] || null;
}
