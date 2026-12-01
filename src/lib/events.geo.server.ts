/** Bulk geocoding is deliberately unavailable on the public search service. */
export async function geocodePendingEvents(_limit = 25): Promise<never> {
  throw new Error("Bulk event geocoding is disabled in the free beta.");
}
