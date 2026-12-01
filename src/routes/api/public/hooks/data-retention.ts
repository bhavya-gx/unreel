import { createFileRoute } from "@tanstack/react-router";
import { adminDb } from "@/lib/security.server";

/** Daily housekeeping only. This job never sends email or exports user data. */
export const Route = createFileRoute("/api/public/hooks/data-retention")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env["CRON_SECRET"];
        if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
          return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
        }
        const { error } = await adminDb.rpc("prune_operational_data");
        if (error) {
          console.error("[data-retention] Cleanup failed");
          return Response.json({ ok: false, error: "Retention cleanup failed" }, { status: 500 });
        }
        return Response.json({ ok: true, retention: "complete" });
      },
    },
  },
});
