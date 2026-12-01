/** Event ingestion has no free-beta allowance. No vendor request is made. */
export async function runIngest(_trigger: string): Promise<never> {
  throw new Error("Event ingestion is disabled in the free beta.");
}
