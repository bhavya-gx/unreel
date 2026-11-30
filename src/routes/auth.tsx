import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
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
      const fn = mode === "in" ? supabase.auth.signInWithPassword : supabase.auth.signUp;
      const { error } = await fn.call(supabase.auth, { email, password });
      if (error) throw error;
      if (mode === "up") toast.success("Check your email to confirm, then sign in.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That didn't work");
    } finally {
      setBusy(false);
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

        {beta?.configured && beta.seatsUsed != null && beta.seatCap != null && (
          <p className="mt-3 rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            Public beta: {beta.seatsUsed} of {beta.seatCap} seats taken.
          </p>
        )}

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
            <button
              onClick={withEmail}
              disabled={busy || !email || !password}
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
          This is an open beta. Errors and usage are logged so we can fix things. Nothing is sold or shared.
        </p>
      </div>
    </main>
  );
}
