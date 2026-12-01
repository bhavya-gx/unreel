import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { betaStatus, type BetaStatus } from "@/lib/beta.functions";
import { authOptions } from "@/lib/auth-options.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in - Unreel" }, { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});
function AuthPage() {
  const navigate = useNavigate();
  const { session, loading } = useSession();
  const [beta, setBeta] = useState<BetaStatus | null>(null);
  const [google, setGoogle] = useState<boolean | null>(null);
  const [legacy, setLegacy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const redirected = useRef(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaRun, setCaptchaRun] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const error =
      new URLSearchParams(location.hash.slice(1)).get("error") ||
      new URLSearchParams(location.search).get("error");
    if (error) {
      setNotice("Google sign-in wasn't completed. Try again, or use Get help below.");
      history.replaceState(null, "", "/auth");
    }
    void betaStatus()
      .then(setBeta)
      .catch(() => setBeta(null));
    void authOptions()
      .then((options) => setGoogle(options.google))
      .catch(() => setGoogle(false));
  }, []);
  useEffect(() => {
    if (loading || !session || redirected.current) return;
    // Auth can emit multiple session events while the router is changing pages.
    // Consume the re-verification return only once, including account mismatches.
    redirected.current = true;
    const returnUser = sessionStorage.getItem("unreel-delete-reauth");
    if (returnUser) {
      sessionStorage.removeItem("unreel-delete-reauth");
      if (returnUser !== session.user.id) {
        setNotice(
          "You selected a different Google account. Return to the original account before deleting it.",
        );
        return;
      }
      void navigate({ to: "/settings" });
    } else void navigate({ to: "/map" });
  }, [session, loading, navigate]);
  async function submit(provider: "google" | "password") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      if (provider === "google") {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${location.origin}/auth`,
            queryParams: { prompt: "select_account" },
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: captcha ? { captchaToken: captcha } : {},
        });
        if (error) throw error;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Please try again.");
    } finally {
      lock.current = false;
      setBusy(false);
      setCaptcha(null);
      setCaptchaRun((n) => n + 1);
    }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-6">
        <Link to="/" className="text-sm underline">
          ← Back to Unreel
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Your places, together</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Save places to your private map. You decide whether to share a link.
        </p>
        <button
          disabled={busy || !google}
          onClick={() => void submit("google")}
          className="mt-5 min-h-11 w-full rounded-full bg-ink px-4 text-background disabled:opacity-50"
        >
          {busy ? "Please wait…" : "Continue with Google"}
        </button>
        <p className="mt-3 text-xs text-muted-foreground">
          {google === null
            ? "Checking available sign-in options…"
            : google
            ? "Use your Google account. No new password or confirmation email needed."
            : "Google sign-in is being set up. Existing users can sign in with a password below."}
        </p>
        {beta && !beta.open && (
          <p className="mt-3 text-sm">
            New registrations are temporarily paused. Existing accounts can still sign in.{" "}
            <Link to="/support" className="underline">
              Join the waitlist
            </Link>
            .
          </p>
        )}
        <p role="status" className="mt-3 text-sm">
          {notice}
        </p>
        <button
          onClick={() => setLegacy((value) => !value)}
          className="min-h-11 w-full text-sm underline"
        >
          Existing email/password account
        </button>
        {legacy && (
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submit("password");
            }}
          >
            <label className="grid gap-1 text-sm">
              Email
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 rounded-xl border bg-background px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 rounded-xl border bg-background px-3"
              />
            </label>
            {TURNSTILE_SITE_KEY && <Turnstile key={captchaRun} onToken={setCaptcha} />}
            <button
              disabled={busy || (!!TURNSTILE_SITE_KEY && !captcha)}
              className="min-h-11 rounded-full border disabled:opacity-50"
            >
              Sign in
            </button>
            <p className="text-xs">
              Forgot your password? Use Google with the same verified email if available, or{" "}
              <Link to="/support" className="underline">
                contact support
              </Link>
              . Password reset emails are unavailable during this beta.
            </p>
          </form>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          By creating an account, you agree to the{" "}
          <Link to="/terms" className="underline">
            Terms
          </Link>
          . Read our{" "}
          <Link to="/privacy" className="underline">
            Privacy notice
          </Link>
          .{" "}
          <Link to="/support" className="underline">
            Get help
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
