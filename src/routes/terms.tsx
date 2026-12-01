import { createFileRoute, Link } from "@tanstack/react-router";
export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms - Unreel" }] }),
  component: Terms,
});
function Terms() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-12">
      <Link to="/" className="underline">
        ← Unreel
      </Link>
      <h1 className="text-3xl font-bold">Beta terms</h1>
      <p>
        Updated December 1, 2026. Unreel by Bi Labs helps you save places from public social links.
        Creating an account means you agree to these terms and have read our{" "}
        <Link to="/privacy" className="underline">
          Privacy notice
        </Link>
        .
      </p>
      <h2 className="text-xl font-semibold">Use the beta responsibly</h2>
      <p>
        Keep your login secure. Submit content you have permission to use. Do not upload unlawful
        material, harass people, probe other people's accounts or bypass service limits. Do not use
        Unreel to publish someone's private address without permission. You retain ownership of your
        content and allow us to store and process it to provide the features you request.
      </p>
      <h2 className="text-xl font-semibold">Check before you go</h2>
      <p>
        AI venue suggestions can be wrong. Confirm the business, address and pin before saving.
        Prices, opening hours, event schedules, accessibility and travel estimates can change. Check
        current information with the venue. Curated picks are suggestions, not safety guarantees. We
        cannot promise that every reel can be read or that a third-party service will remain
        available.
      </p>
      <h2 className="text-xl font-semibold">Limits and availability</h2>
      <p>
        The beta is free with limited seats and daily lookup allowances shown in the app. Failed new
        lookup attempts count toward the allowance. We may pause features or restrict abusive use to
        control cost and protect other users. Features may change or have interruptions. Export
        information you need to keep. No automatic paid subscription is created by joining.
      </p>
      <h2 className="text-xl font-semibold">Leaving and contacting us</h2>
      <p>
        You can revoke shared links, export your data and delete your account in Account. For
        assistance, content concerns or requests, use{" "}
        <Link to="/support" className="underline">
          private support
        </Link>
        . Material changes to these terms will be announced in the app. These terms do not remove
        rights you have under applicable law.
      </p>
    </main>
  );
}
