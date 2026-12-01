import { useSession } from "@/lib/auth";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount, exportAccount } from "@/lib/account.functions";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Account - Unreel" }, { name: "robots", content: "noindex" }] }),
  component: Settings,
});
function Settings() {
  const { user } = useSession();
  const googleAccount = user?.identities?.some((identity) => identity.provider === "google");
  const [consent, setConsent] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  useEffect(() => {
    void (supabase as any)
      .from("beta_testers")
      .select("consent_contact")
      .single()
      .then(({ data, error }: { data: { consent_contact: boolean }; error: unknown }) => {
        if (error) {
          toast.error("Could not load contact preferences.");
          return;
        }
        setConsent(data.consent_contact);
        setReady(true);
      });
  }, []);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <Link to="/map" className="underline">
        ← Your map
      </Link>
      <h1 className="mt-5 text-3xl font-bold">Account and privacy</h1>
      <section className="mt-6 grid gap-3 rounded-2xl border p-5">
        <h2 className="font-semibold">Optional beta contact</h2>
        <label className="flex min-h-11 items-center gap-3">
          <input
            disabled={!ready || busy}
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              const value = e.target.checked;
              void run(async () => {
                const { error } = await (supabase as any).rpc("set_contact_consent", {
                  p_consent: value,
                });
                if (error) throw new Error("Could not update contact preferences.");
                setConsent(value);
                toast.success("Contact preference saved");
              });
            }}
          />
          The Unreel team may contact me for beta feedback.
        </label>
        <p className="text-xs">
          Account recovery and replies to your support requests are separate from this optional
          preference.
        </p>
      </section>
      <section className="mt-5 grid gap-3 rounded-2xl border p-5">
        <h2 className="font-semibold">Export your data</h2>
        <p className="text-sm">
          Download your map, notes, preferences and feedback as JSON. Upload download links in the
          export expire after one hour. Keep the file private.
        </p>
        <button
          disabled={busy}
          className="min-h-11 rounded border"
          onClick={() =>
            run(async () => {
              const data = await exportAccount();
              const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = "unreel-export.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 10000);
            })
          }
        >
          Download my data
        </button>
      </section>
      <section className="mt-5 grid gap-3 rounded-2xl border p-5">
        <h2 className="font-semibold">Delete your account</h2>
        <p className="text-sm">
          Permanently remove your map, uploads, home bases, notes, feedback and account. Shared
          links stop working. This cannot be undone. Export anything you want to keep first.
        </p>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await deleteAccount({
                data: { confirmation: "DELETE", ...(googleAccount ? {} : { password }) },
              });
              await supabase.auth.signOut();
              location.assign("/");
            });
          }}
        >
          {googleAccount ? (
            <>
              <p className="text-sm">
                Verify your Google account, then type DELETE within five minutes. Returning from
                Google will not delete anything automatically.
              </p>
              <button
                type="button"
                disabled={busy}
                className="min-h-11 rounded border"
                onClick={() =>
                  void run(async () => {
                    if (!user) return;
                    sessionStorage.setItem("unreel-delete-reauth", user.id);
                    const { error } = await supabase.auth.signInWithOAuth({
                      provider: "google",
                      options: {
                        redirectTo: `${location.origin}/auth`,
                        queryParams: { prompt: "select_account" },
                      },
                    });
                    if (error) {
                      sessionStorage.removeItem("unreel-delete-reauth");
                      throw error;
                    }
                  })
                }
              >
                Verify Google account
              </button>
            </>
          ) : (
            <label className="grid gap-1 text-sm">
              Current password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 rounded border bg-background px-3"
              />
            </label>
          )}
          <label className="grid gap-1 text-sm">
            Type DELETE to confirm
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              className="min-h-11 rounded border bg-background px-3"
            />
          </label>
          <button
            disabled={busy || confirmation !== "DELETE" || (!googleAccount && !password)}
            className="min-h-11 rounded border border-red-700 text-red-700 disabled:opacity-40"
          >
            Permanently delete account
          </button>
        </form>
      </section>
      <p className="mt-6 text-sm">
        <Link to="/privacy" className="underline">
          Privacy notice
        </Link>{" "}
        ·{" "}
        <Link to="/support" className="underline">
          Contact support
        </Link>
      </p>
    </main>
  );
}
