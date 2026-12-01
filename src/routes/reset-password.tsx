import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "Reset password - Unreel" }, { name: "robots", content: "noindex" }],
  }),
  component: Reset,
});
function Reset() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-2xl font-bold">Reset your password</h1>
      {done ? (
        <p className="mt-4">
          Password updated.{" "}
          <Link to="/map" className="underline">
            Open your map
          </Link>
          .
        </p>
      ) : (
        <form
          className="mt-5 grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            try {
              const { data } = await supabase.auth.getSession();
              if (!data.session)
                throw new Error(
                  "Open the reset link from your email first. If it expired, request a new one.",
                );
              const { error } = await supabase.auth.updateUser({ password });
              if (error) throw error;
              setDone(true);
            } catch (err) {
              toast.error((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-sm">
            Open the link from your reset email, then choose a new password of at least 12
            characters.
          </p>
          <label className="grid gap-2">
            New password
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11 rounded border bg-background px-3"
            />
          </label>
          <button disabled={busy} className="min-h-11 rounded bg-ink text-background">
            Update password
          </button>
        </form>
      )}
      <Link to="/auth" className="mt-5 inline-block underline">
        Back to sign in
      </Link>
    </main>
  );
}
