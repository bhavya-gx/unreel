import { createServerFn } from "@tanstack/react-start";
import { readVendorJson, vendorFetch } from "./security.server";

/** Supabase's public provider settings, with a closed default during setup/outages. */
export const authOptions = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return { google: false };
  try {
    const settings = await readVendorJson(
      await vendorFetch(
        `${url}/auth/v1/settings`,
        {
          headers: { apikey: key },
        },
        5000,
      ),
    );
    return { google: settings.external?.google === true };
  } catch {
    return { google: false };
  }
});
