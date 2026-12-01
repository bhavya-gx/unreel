import { hasRecentOAuth } from "./recent-auth";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminDb, requestBudget, visitorKey } from "./security.server";

export const sendSupport = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.email().max(254),
      message: z.string().trim().min(10).max(2000),
      kind: z.enum(["help", "waitlist", "privacy"]),
      website: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data }) => {
    if (data.website) return { ok: true };
    await requestBudget("support", visitorKey(), 3, 50, 3600);
    const { error } = await adminDb
      .from("support_requests")
      .insert({ email: data.email.toLowerCase(), message: data.message, kind: data.kind });
    if (error) throw new Error("Could not send your message. Please try again later.");
    return { ok: true };
  });

async function removeFiles(prefix: string) {
  const bucket = adminDb.storage.from("place-media");
  const { data, error } = await bucket.list(prefix, { limit: 1000 });
  if (error)
    throw new Error("Could not read your uploads. Nothing has been deleted from your account.");
  for (const entry of data ?? []) {
    const path = `${prefix}/${entry.name}`;
    if (!entry.id) await removeFiles(path);
    else {
      const result = await bucket.remove([path]);
      if (result.error) throw new Error("Could not remove an upload. Please retry deletion.");
    }
  }
}

export const removePlace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    await requestBudget("delete-place", context.userId, 20, 200);
    const found = await context.supabase
      .from("user_places")
      .select("id")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (found.error || !found.data) throw new Error("Place not found.");
    await removeFiles(`${context.userId}/${data.id}`);
    const result = await context.supabase.from("user_places").delete().eq("id", data.id);
    if (result.error) throw new Error("Could not delete the place. Please retry.");
    return { ok: true };
  });

export const exportAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requestBudget("export-account", context.userId, 3, 100, 3600);
    const output: Record<string, unknown> = { exported_at: new Date().toISOString() };
    for (const table of [
      "user_maps",
      "user_places",
      "user_home_bases",
      "user_place_reels",
      "user_place_media",
      "beta_testers",
      "beta_feedback",
      "beta_events",
    ]) {
      const rows: unknown[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await adminDb
          .from(table)
          .select("*")
          .eq("user_id", context.userId)
          .order(table === "beta_testers" ? "user_id" : "id")
          .range(offset, offset + 999);
        if (error) throw new Error("Could not export all your data. Please try again later.");
        rows.push(...data);
        if (data.length < 1000) break;
        if (offset > 50000)
          throw new Error("This export is too large. Contact support for a complete copy.");
      }
      output[table] = rows;
    }
    const profile = await adminDb
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .maybeSingle();
    if (profile.error) throw new Error("Could not export your profile.");
    output["profile"] = profile.data;
    const auth = await context.supabase.auth.getUser();
    output["email"] = auth.data.user?.email;
    const support = await adminDb
      .from("support_requests")
      .select("*")
      .eq("email", auth.data.user?.email ?? "");
    if (support.error) throw new Error("Could not export support requests.");
    output["support_requests"] = support.data;
    const uploads = output["user_place_media"] as { path: string }[];
    output["downloads"] = await Promise.all(
      uploads.map(async ({ path }) => {
        const { data, error } = await adminDb.storage
          .from("place-media")
          .createSignedUrl(path, 3600);
        if (error) throw new Error("Could not export an upload.");
        return { path, url: data.signedUrl, expires_in_seconds: 3600 };
      }),
    );
    return JSON.stringify(output);
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      confirmation: z.literal("DELETE"),
      password: z.string().min(1).max(128).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await requestBudget("delete-account", context.userId, 5, 30, 3600);
    const current = await context.supabase.auth.getUser();
    const email = current.data.user?.email;
    if (!email) throw new Error("Sign in again before deleting your account.");
    if (data.password) {
      const reauth = await context.supabase.auth.signInWithPassword({
        email,
        password: data.password,
      });
      if (reauth.error || reauth.data.user?.id !== context.userId)
        throw new Error("Your password was not accepted.");
    } else if (
      !current.data.user?.identities?.some((identity) => identity.provider === "google") ||
      !hasRecentOAuth(context.claims)
    ) {
      throw new Error(
        "Verify your Google account again, then confirm deletion within five minutes.",
      );
    }
    await removeFiles(context.userId);
    const result = await adminDb.auth.admin.deleteUser(context.userId);
    if (result.error)
      throw new Error("Could not finish deleting your account. Please retry or contact support.");
    return { ok: true };
  });
