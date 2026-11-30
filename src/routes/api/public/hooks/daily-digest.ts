import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

interface Digest {
  testers_total: number;
  seat_cap: number;
  new_testers: { email: string; contact_ok: boolean }[];
  active_testers: number;
  events: Record<string, number>;
  reel_lookups_today: number;
  reel_lookups_cap: number;
  feedback: { kind: string; rating: number | null; message: string | null; path: string | null }[];
  errors: { path: string; message: string; n: number }[];
}

function render(d: Digest) {
  const ev = d.events;
  const lookups = ev["reel_lookup"] ?? 0;
  const failed = ev["reel_lookup_failed"] ?? 0;
  const lines = [
    `Unreel beta, last 24 hours`,
    ``,
    `Testers: ${d.testers_total} total, ${d.new_testers.length} new, ${d.active_testers} active`,
    `Reel lookups: ${lookups} (${failed} failed). Daily cap used: ${d.reel_lookups_today} of ${d.reel_lookups_cap}`,
    `Places saved: ${ev["place_saved"] ?? 0}. Feedback sent: ${d.feedback.length}`,
    ``,
    d.new_testers.length ? `New testers:\n${d.new_testers.map((t) => `- ${t.email}${t.contact_ok ? "" : " (no contact consent)"}`).join("\n")}` : `New testers: none`,
    ``,
    d.feedback.length
      ? `Feedback:\n${d.feedback.map((f) => `- [${f.kind}${f.rating ? ` ${f.rating}/5` : ""}] ${f.message ?? "(no text)"}`).join("\n")}`
      : `Feedback: none`,
    d.errors.length ? `\nTop errors:\n${d.errors.map((e) => `- ${e.n}x ${e.path}: ${e.message}`).join("\n")}` : ``,
  ];
  return lines.join("\n");
}

/** Vercel Cron calls this daily with Authorization: Bearer CRON_SECRET. Delivers by Slack-style webhook and/or Resend email. */
export const Route = createFileRoute("/api/public/hooks/daily-digest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env["CRON_SECRET"];
        if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
          return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
        }
        const url = process.env["SUPABASE_URL"];
        const service = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        if (!url || !service) return Response.json({ ok: false, error: "Missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });

        const db = createClient(url, service, { auth: { persistSession: false } });
        const { data, error } = await db.rpc("beta_digest");
        if (error || !data) return Response.json({ ok: false, error: error?.message ?? "No digest" }, { status: 500 });
        const text = render(data as Digest);

        const delivered: string[] = [];
        const hook = process.env["DIGEST_WEBHOOK_URL"];
        if (hook) {
          const r = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
          if (r.ok) delivered.push("webhook");
        }
        const resend = process.env["RESEND_API_KEY"];
        const to = process.env["DIGEST_EMAIL_TO"];
        if (resend && to) {
          const r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" },
            body: JSON.stringify({ from: process.env["DIGEST_EMAIL_FROM"] || "Unreel <onboarding@resend.dev>", to: [to], subject: "Unreel beta: daily digest", text }),
          });
          if (r.ok) delivered.push("email");
        }
        console.log(`[daily-digest] delivered via ${delivered.join(", ") || "nowhere (no webhook or email configured)"}`);
        return Response.json({ ok: true, delivered, digest: text });
      },
    },
  },
});
