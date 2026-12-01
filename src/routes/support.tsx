import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { sendSupport } from "@/lib/account.functions";
export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "Help and feedback - Unreel" }] }),
  component: Support,
});
function Support() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<"help" | "waitlist" | "privacy">("help");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <Link to="/" className="underline">
        ← Unreel
      </Link>
      <h1 className="mt-5 text-3xl font-bold">Help and feedback</h1>
      <p className="mt-3">
        Ask for help, join the beta waitlist or send a privacy request. This goes privately to the
        Unreel team. Do not include passwords, API keys or private share links.
      </p>
      <form
        className="mt-6 grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          setStatus("");
          try {
            await sendSupport({
              data: {
                email,
                message,
                kind,
                website: String(new FormData(e.currentTarget).get("website") ?? ""),
              },
            });
            setStatus(
              "Received. We will review your request and can reply to the email you provided.",
            );
            setMessage("");
          } catch (err) {
            setStatus((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="grid gap-1">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-11 rounded border bg-background px-3"
          />
        </label>
        <label className="grid gap-1">
          Topic
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
            className="min-h-11 rounded border bg-background px-3"
          >
            <option value="help">Help or feedback</option>
            <option value="waitlist">Beta waitlist</option>
            <option value="privacy">Privacy request</option>
          </select>
        </label>
        <label className="grid gap-1">
          Message
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rounded border bg-background p-3"
          />
        </label>
        <div hidden aria-hidden="true">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button disabled={busy} className="min-h-11 rounded-full bg-ink text-background">
          {busy ? "Sending…" : "Send privately"}
        </button>
        <p role="status">{status}</p>
      </form>
      <p className="mt-5 text-sm">
        Your email is used to respond to this request.{" "}
        <Link to="/privacy" className="underline">
          Privacy notice
        </Link>
        .
      </p>
    </main>
  );
}
