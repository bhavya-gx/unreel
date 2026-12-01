import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { track } from "@/lib/track";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { betaStatus, type BetaStatus } from "@/lib/beta.functions";

const ASK_FOR_SEAT_URL =
  (import.meta.env["VITE_ASK_FOR_SEAT_URL"] as string | undefined) || "https://github.com/bhavya-gx/unreel/issues/new?labels=beta-seat&title=Beta+seat+request";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in - Unreel" },
      { name: "description", content: "Sign in to build your own map of places, photos and reels and share it with friends." },
      { property: "og:title", content: "Sign in - Unreel" },
      { property: "og:description", content: "Build your own map of places, photos and reels." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const getBetaStatus = useServerFn(betaStatus);
  const [beta, setBeta] = useState<BetaStatus | null>(null);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaRun, setCaptchaRun] = useState(0);
  const needsCaptcha = !!TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (session) navigate({ to: "/map" });
  }, [session, navigate]);

  useEffect(() => {
    getBetaStatus()
      .then(setBeta)
      .catch(() => setBeta({ seatsUsed: null, seatCap: null, open: true, configured: false }));
  }, [getBetaStatus]);

  const betaFull = beta?.configured === true && !beta.open;

  const withEmail = async () => {
    setBusy(true);
    try {
      if (mode === "up" && betaFull) throw new Error("The beta is full right now. Ask for a seat below.");
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password, options: captcha ? { captchaToken: captcha } : {} });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { ...(captcha ? { captchaToken: captcha } : {}), data: { consent_contact: consent, source: document.referrer ? new URL(document.referrer).hostname : "direct" } },
        });
        if (error) throw error;
        track("signup", { consent });
        // With Confirm email off Supabase returns a session straight away and the redirect above takes over.
        if (!data.session) toast.success("Check your email to confirm, then sign in.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That didn't work");
    } finally {
      setBusy(false);
      // A bot-check token works once: get a fresh one for the next try.
      setCaptcha(null);
      setCaptchaRun((n) => n + 1);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6">
        <Link to="/" className="text-sm text-muted-foreground">
          ← Back
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-ink">Unreel</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "in" ? "Sign in to open your map." : "Create an account to start your map."}
        </p>

        {mode === "up" && betaFull ? (
          <div className="mt-5 grid gap-2">
            <p className="text-sm text-ink">The beta is full right now.</p>
            <a
              href={ASK_FOR_SEAT_URL}
              target="_blank"
              rel="noreferrer"
              className="grid min-h-11 place-items-center rounded-full bg-ink text-sm font-semibold text-background"
            >
              Ask for a seat
            </a>
          </div>
        ) : (
          <div className="mt-5 grid gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              autoComplete="email"
              className="min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              className="min-h-11 rounded-full border border-border bg-background px-4 text-sm text-ink"
            />
            {mode === "up" && (
              <label className="flex items-start gap-2 px-1 py-1 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 size-4 accent-black"
                />
                <span>Email me about Unreel updates and ask for my feedback. I can opt out anytime.</span>
              </label>
            )}
            <Turnstile key={`${mode}-${captchaRun}`} onToken={setCaptcha} />
            <button
              onClick={withEmail}
              disabled={busy || !email || !password || (needsCaptcha && !captcha)}
              className="min-h-11 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60"
            >
              {mode === "in" ? "Sign in" : "Create account"}
            </button>
          </div>
        )}

        <button
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="mt-4 min-h-11 w-full text-sm text-muted-foreground"
        >
          {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          By continuing you join the Unreel open beta. We log usage and errors to fix things, and your email is kept so we can reach our founding testers. Nothing is sold or shared.
        </p>
      </div>
    </main>
  );
}
