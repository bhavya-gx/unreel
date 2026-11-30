import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useSession } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in - SF 📍 map builder" },
      { name: "description", content: "Sign in to build your own map of places, photos and reels and share it with friends." },
      { property: "og:title", content: "Sign in - SF 📍 map builder" },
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
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/map" });
  }, [session, navigate]);

  const withEmail = async () => {
    setBusy(true);
    try {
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

  const withGoogle = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) toast.error(result.error.message);
  };

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6">
        <Link to="/" className="text-sm text-muted-foreground">
          ← Back
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-ink">SF 📍</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "in" ? "Sign in to open your map." : "Create an account to start your map."}
        </p>

        <button
          onClick={withGoogle}
          className="mt-5 min-h-11 w-full rounded-full border border-border bg-background text-sm font-semibold text-ink"
        >
          Continue with Google
        </button>

        <div className="my-4 text-center text-xs text-muted-foreground">or</div>

        <div className="grid gap-2">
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

        <button
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="mt-4 min-h-11 w-full text-sm text-muted-foreground"
        >
          {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </div>
    </main>
  );
}
