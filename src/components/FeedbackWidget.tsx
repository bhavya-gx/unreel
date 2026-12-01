import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/track";

const MOODS = [
  { rating: 1, emoji: "😕", label: "Not great" },
  { rating: 3, emoji: "🙂", label: "Okay" },
  { rating: 5, emoji: "😍", label: "Love it" },
];

/** Sends a note to beta_feedback. Used by the corner button and by the "did it find the right spot?" prompt. */
export async function sendFeedback(input: {
  kind?: "general" | "bug" | "idea" | "wrong_place" | "right_place";
  rating?: number | null;
  message?: string;
  context?: Record<string, unknown>;
}) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sign in to send feedback");
  const { error } = await supabase.from("beta_feedback").insert({
    user_id: data.user.id,
    kind: input.kind ?? "general",
    rating: input.rating ?? null,
    message: (input.message ?? "").slice(0, 2000),
    path: window.location.pathname.startsWith("/m/")
      ? "/m/[shared]"
      : window.location.pathname.slice(0, 300),
    context: (input.context ?? {}) as never,
    user_agent: navigator.userAgent.slice(0, 300),
  });
  if (error) throw error;
  track("feedback_sent", { kind: input.kind ?? "general", rating: input.rating ?? null });
}

/** The corner Beta button. Opens a ten second form, no GitHub account needed. */
export function FeedbackButton({ signedIn }: { signedIn: boolean; issuesUrl: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!rating && !message.trim()) return;
    setBusy(true);
    try {
      await sendFeedback({ rating, message });
      toast.success("Thank you, that helps.");
      setOpen(false);
      setRating(null);
      setMessage("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send that");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed right-3 bottom-24 z-40 inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card/95 px-3 text-xs font-semibold text-ink shadow-sm backdrop-blur"
      >
        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] tracking-wide text-background uppercase">
          Beta
        </span>
        Feedback
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-black/30 p-3 sm:place-items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Send feedback"
            className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {signedIn ? (
              <>
                <h2 className="text-lg font-bold text-ink">How is Unreel so far?</h2>
                <div className="mt-3 flex gap-2">
                  {MOODS.map((m) => (
                    <button
                      key={m.rating}
                      onClick={() => setRating(m.rating)}
                      aria-pressed={rating === m.rating}
                      className={`grid min-h-14 flex-1 place-items-center rounded-2xl border text-2xl ${
                        rating === m.rating ? "border-ink bg-muted" : "border-border"
                      }`}
                      title={m.label}
                    >
                      {m.emoji}
                    </button>
                  ))}
                </div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Anything broken, confusing or missing? (optional)"
                  className="mt-3 w-full rounded-2xl border border-border bg-background p-3 text-sm text-ink"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => setOpen(false)}
                    className="min-h-11 flex-1 rounded-full text-sm text-muted-foreground"
                  >
                    Close
                  </button>
                  <button
                    onClick={submit}
                    disabled={busy || (!rating && !message.trim())}
                    className="min-h-11 flex-1 rounded-full bg-ink text-sm font-semibold text-background disabled:opacity-60"
                  >
                    Send
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold text-ink">Feedback</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Send feedback or get help privately.
                </p>
                <div className="mt-3 flex gap-2">
                  <a
                    href="/auth"
                    className="grid min-h-11 flex-1 place-items-center rounded-full bg-ink text-sm font-semibold text-background"
                  >
                    Start free
                  </a>
                  <a
                    href="/support"
                    className="grid min-h-11 flex-1 place-items-center rounded-full border border-border text-sm text-ink"
                  >
                    Contact support
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
