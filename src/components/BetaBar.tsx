import { useEffect } from "react";
import { reportClientError } from "@/lib/beta.functions";
import { useSession } from "@/lib/auth";
import { FeedbackButton } from "@/components/FeedbackWidget";

const MAX_REPORTS_PER_PAGE = 5;

/** Beta pill with a bug link, plus the quiet plumbing: bounded first-party error reporting. */
export function BetaBar() {
  const { session } = useSession();
  useEffect(() => {
    let sent = 0;
    const report = (message: string, stack?: string) => {
      if (sent >= MAX_REPORTS_PER_PAGE || !message) return;
      sent += 1;
      reportClientError({
        data: {
          message: /chunk|module/i.test(message) ? "Module load error" : "Browser runtime error",
          path: window.location.pathname.startsWith("/m/")
            ? "/m/[shared]"
            : window.location.pathname,
        },
      }).catch(() => undefined);
    };
    const onError = (e: ErrorEvent) => report(e.message, e.error?.stack);
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { message?: string; stack?: string } | string | undefined;
      report(
        typeof r === "string" ? r : (r?.message ?? "Unhandled promise rejection"),
        typeof r === "object" ? r?.stack : undefined,
      );
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    // Session replay and third-party analytics are deliberately disabled on private map screens.

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return <FeedbackButton signedIn={!!session} issuesUrl="/support" />;
}
