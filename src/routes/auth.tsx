import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { betaStatus, type BetaStatus } from "@/lib/beta.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in - Unreel" }, { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});
function AuthPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const [beta, setBeta] = useState<BetaStatus | null>(null);
  const [mode, setMode] = useState<"in" | "up" | "forgot" | "resend">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [consent, setConsent] = useState(false);
  const [show, setShow] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaRun, setCaptchaRun] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (session) void navigate({ to: "/map" });
  }, [session, navigate]);
  useEffect(() => {
    void betaStatus()
      .then(setBeta)
      .catch(() => setBeta({ seatsUsed: null, seatCap: null, open: false, configured: false }));
  }, []);
  const betaFull = mode === "up" && (!beta || !beta.open);
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      if (mode === "up") {
        if (betaFull)
          throw new Error("Signups are temporarily unavailable. Join the waitlist below.");
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${location.origin}/auth`,
            ...(captcha ? { captchaToken: captcha } : {}),
            data: { consent_contact: consent, source: "unreel" },
          },
        });
        if (error) throw error;
        if (!data.session)
          setNotice("Check your email for a confirmation link, then sign in. Check spam too.");
      } else if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: captcha ? { captchaToken: captcha } : {},
        });
        if (error) throw error;
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${location.origin}/reset-password`,
          ...(captcha ? { captchaToken: captcha } : {}),
        });
        if (error) throw error;
        setNotice(
          "If this email has an account, a password reset link is on its way. Check spam too.",
        );
      } else {
        const { error } = await supabase.auth.resend({
          type: "signup",
          email,
          options: {
            emailRedirectTo: `${location.origin}/auth`,
            ...(captcha ? { captchaToken: captcha } : {}),
          },
        });
        if (error) throw error;
        setNotice("If confirmation is needed, a fresh link is on its way.");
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
  const label = {
    in: "Sign in",
    up: "Create account",
    forgot: "Send reset link",
    resend: "Resend confirmation",
  }[mode];
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-6">
        <Link to="/" className="text-sm underline">
          ← Back to Unreel
        </Link>
        <h1 className="mt-4 text-2xl font-bold">{label}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Save places to your private map. You decide whether to share a link.
        </p>
        {betaFull ? (
          <p className="mt-4 text-sm">
            {beta?.seatCap === 0
              ? "New registrations are temporarily paused."
              : `Signups are ${beta?.configured ? "full" : "being checked"}.`}{" "}
            <Link to="/support" className="underline">
              Join the waitlist
            </Link>
            .
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="mt-5 grid gap-3"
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
            {(mode === "in" || mode === "up") && (
              <>
                <label className="grid gap-1 text-sm">
                  Password
                  <input
                    type={show ? "text" : "password"}
                    autoComplete={mode === "up" ? "new-password" : "current-password"}
                    required
                    minLength={mode === "up" ? 12 : 1}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="min-h-11 rounded-xl border bg-background px-3"
                  />
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={show}
                    onChange={(e) => setShow(e.target.checked)}
                  />
                  Show password
                </label>
              </>
            )}
            {mode === "up" && (
              <>
                <p className="text-xs">
                  Use at least 12 characters. A password manager can create a strong, unique
                  password.
                </p>
                <label className="flex min-h-11 items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  You may contact me for optional beta feedback. I can withdraw this in Account.
                </label>
              </>
            )}
            {TURNSTILE_SITE_KEY && <Turnstile key={captchaRun} onToken={setCaptcha} />}
            <button
              disabled={busy || (!!TURNSTILE_SITE_KEY && !captcha)}
              className="min-h-11 rounded-full bg-ink text-background disabled:opacity-50"
            >
              {busy ? "Please wait…" : label}
            </button>
          </form>
        )}
        <p role="status" className="mt-3 text-sm">
          {notice}
        </p>
        <div className="mt-3 grid text-sm">
          {(["in", "up", "forgot", "resend"] as const)
            .filter((m) => m !== mode)
            .map((m) => (
              <button
                key={m}
                className="min-h-11 underline"
                onClick={() => {
                  setMode(m);
                  setNotice("");
                }}
              >
                {
                  {
                    in: "Already registered? Sign in",
                    up: "New here? Create an account",
                    forgot: "Forgot password?",
                    resend: "Resend confirmation email",
                  }[m]
                }
              </button>
            ))}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          By creating an account, you agree to the{" "}
          <Link to="/terms" className="underline">
            Terms
          </Link>
          . Read our{" "}
          <Link to="/privacy" className="underline">
            Privacy notice
          </Link>{" "}
          for storage, service providers and deletion.{" "}
          <Link to="/support" className="underline">
            Get help
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
