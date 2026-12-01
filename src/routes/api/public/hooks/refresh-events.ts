import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/hooks/refresh-events")({
  server: {
    handlers: {
      POST: async () =>
        Response.json(
          { success: false, error: "Event ingestion is unavailable in the free beta." },
          { status: 410 },
        ),
    },
  },
});
