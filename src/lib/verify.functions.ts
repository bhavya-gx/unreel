import { createServerFn } from "@tanstack/react-start";

export const verificationStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { getVerificationStatus } = await import("./verify.server");
  return getVerificationStatus();
});

export const runDataCheck = createServerFn({ method: "POST" }).handler(async () => {
  const { runConsistencyCheck } = await import("./verify.server");
  return runConsistencyCheck();
});

export const recalculateRoutes = createServerFn({ method: "POST" }).handler(async () => {
  const { recalcRoutes } = await import("./verify.server");
  return recalcRoutes();
});

export const backupMemory = createServerFn({ method: "POST" })
  .inputValidator((data: { reason?: string }) => ({ reason: data?.reason ?? "manual" }))
  .handler(async ({ data }) => {
    const { backupJournal } = await import("./verify.server");
    return backupJournal(data.reason);
  });

export const restoreMemory = createServerFn({ method: "POST" }).handler(async () => {
  const { restoreLatestBackup } = await import("./verify.server");
  return restoreLatestBackup();
});
