import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/hooks/refresh-events")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Public URL, paid work behind it: require the shared secret set in REFRESH_HOOK_SECRET.
        const secret = process.env["REFRESH_HOOK_SECRET"];
        if (!secret || request.headers.get("x-hook-secret") !== secret) {
          return Response.json({ success: false, error: "Forbidden" }, { status: 403 });
        }
        const { requestBudget, paidFeaturesEnabled } = await import("@/lib/security.server");
        paidFeaturesEnabled();
        await requestBudget("event-refresh", "cron", 1, 1, 3600);
        const { runIngest } = await import("@/lib/events.ingest.server");
        let trigger = "cron";
        try {
          const body = (await request.json()) as { trigger?: string };
          if (body?.trigger) trigger = String(body.trigger).slice(0, 24);
        } catch {
          // empty body is fine
        }

        try {
          const result = await runIngest(trigger);
          return Response.json({ success: true, ...result });
        } catch (err) {
          console.error("refresh-events failed", err);
          return Response.json({ success: false, error: String(err) }, { status: 500 });
        }
      },
    },
  },
});
