import { useEffect, useState } from "react";
import { reportClientError } from "@/lib/beta.functions";
import { useSession } from "@/lib/auth";
import { FeedbackButton } from "@/components/FeedbackWidget";

const ISSUES_URL = (import.meta.env["VITE_ISSUES_URL"] as string | undefined) || "https://github.com/bhavya-gx/unreel/issues/new";
const MAX_REPORTS_PER_PAGE = 5;

function issueLink() {
  if (typeof window === "undefined") return ISSUES_URL;
  const body = [
    "**What happened**",
    "",
    "",
    "**What I expected**",
    "",
    "",
    "---",
    `Page: ${window.location.href}`,
    `Browser: ${navigator.userAgent}`,
  ].join("\n");
  const q = new URLSearchParams({ labels: "bug,beta", body });
  return `${ISSUES_URL}?${q}`;
}

declare global {
  interface Window {
    posthog?: { init: (key: string, opts: Record<string, unknown>) => void; capture?: (name: string, props?: Record<string, unknown>) => void };
  }
}

/** Beta pill with a bug link, plus the quiet plumbing: error reporting, Vercel analytics, optional PostHog replay. */
export function BetaBar() {
  // Built after mount: the link includes the page URL and browser, which the server cannot know.
  const [href, setHref] = useState(ISSUES_URL);
  const { session } = useSession();
  useEffect(() => {
    setHref(issueLink());
    let sent = 0;
    const report = (message: string, stack?: string) => {
      if (sent >= MAX_REPORTS_PER_PAGE || !message) return;
      sent += 1;
      reportClientError({
        data: { message, stack: stack ?? "", path: window.location.pathname, userAgent: navigator.userAgent },
      }).catch(() => undefined);
    };
    const onError = (e: ErrorEvent) => report(e.message, e.error?.stack);
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { message?: string; stack?: string } | string | undefined;
      report(typeof r === "string" ? r : (r?.message ?? "Unhandled promise rejection"), typeof r === "object" ? r?.stack : undefined);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    // Vercel Web Analytics. Does nothing until it is switched on in the Vercel dashboard.
    if (!document.querySelector("script[data-unreel-analytics]")) {
      const s = document.createElement("script");
      s.defer = true;
      s.src = "/_vercel/insights/script.js";
      s.dataset["unreelAnalytics"] = "1";
      document.head.appendChild(s);
    }

    // PostHog session replay and product analytics, only when a project key is set.
    const phKey = import.meta.env["VITE_POSTHOG_KEY"] as string | undefined;
    const phHost = (import.meta.env["VITE_POSTHOG_HOST"] as string | undefined) || "https://us.i.posthog.com";
    if (phKey && !window.posthog && !document.querySelector("script[data-unreel-posthog]")) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `${phHost.replace(".i.posthog.com", "-assets.i.posthog.com")}/static/array.js`;
      s.dataset["unreelPosthog"] = "1";
      s.onload = () =>
        window.posthog?.init(phKey, {
          api_host: phHost,
          person_profiles: "identified_only",
          capture_pageview: true,
          session_recording: { maskAllInputs: true, maskTextSelector: "[data-private]" },
        });
      document.head.appendChild(s);
    }

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return <FeedbackButton signedIn={!!session} issuesUrl={href} />;
}
