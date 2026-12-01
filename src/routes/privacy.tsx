import { createFileRoute, Link } from "@tanstack/react-router";
export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy - Unreel" }] }),
  component: Privacy,
});
function Privacy() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-12">
      <Link to="/" className="underline">
        ← Unreel
      </Link>
      <h1 className="text-3xl font-bold">Privacy notice</h1>
      <p>
        Updated December 1, 2026. Unreel is an early beta operated by Bi Labs. Use our{" "}
        <Link to="/support" className="underline">
          private support form
        </Link>{" "}
        for privacy questions or requests.
      </p>
      <h2 className="text-xl font-semibold">What we store</h2>
      <p>
        Your account email, saved places and reel links, private notes and reviews, home bases,
        uploads and contact preferences. We also store limited first-party usage events, broad error
        categories and feedback to operate and improve the beta. We do not record your browsing
        sessions or sell your personal data.
      </p>
      <h2 className="text-xl font-semibold">Providers and processing</h2>
      <p>
        Supabase hosts authentication, the database and uploads. Vercel hosts the application and
        operational logs. When you submit a public reel link, Firecrawl may retrieve its page text
        and Google Gemini may process that text to suggest a venue. These optional providers run
        only after their free plans are verified. Free Gemini processing may be used by Google to
        improve its products; do not submit confidential text. Google sign-in shares your basic
        profile and verified email with Supabase. Unreel does not request access to your Gmail,
        Drive or contacts. OpenStreetMap Nominatim handles public venue searches, with caching
        and an app-wide rate limit. Private address search, bulk lookup, driving estimates and
        new uploads are unavailable in this beta. Map tiles come from OpenFreeMap. Providers
        receive the information needed for the requested service, which can include IP addresses
        and map coordinates. Do not submit private social links or home addresses to search.
      </p>
      <p>
        Opening a reel on Instagram, TikTok or YouTube takes you to that provider. Embedded players
        load only when you choose to load them. These providers apply their own privacy policies.
        Optional Cloudflare bot protection may process technical browser signals when enabled.
      </p>
      <h2 className="text-xl font-semibold">Sharing</h2>
      <p>
        Your map starts private. Turning on link sharing lets anyone with the link view place names,
        addresses, pins and reel links. Home bases, notes, ratings, reviews, visit history and
        uploads remain private. You can stop sharing or replace the link. Copies made by other
        people cannot be recalled.
      </p>
      <h2 className="text-xl font-semibold">Retention and your controls</h2>
      <p>
        Account data stays until you remove it or delete your account. Shared lookup results expire
        after seven days; error categories and usage events after 30 days; feedback and support
        messages after 90 days. Scheduled cleanup enforces these periods. Hosting and database
        backups may retain deleted records until the provider's backup cycle expires and are not
        part of the live app.
      </p>
      <p>
        In Account, export your data, withdraw optional beta-contact consent or permanently delete
        your account and uploads. Exported upload links are valid for one hour. Support requests use
        your email to respond; this does not enroll you in marketing. Authentication stores a
        session in your browser so you remain signed in. Sign out on shared devices.
      </p>
      <p>
        For access, correction or deletion requests you cannot complete in the app,{" "}
        <Link to="/support" className="underline">
          contact support
        </Link>
        . We may need to verify that the request belongs to your account.
      </p>
    </main>
  );
}
