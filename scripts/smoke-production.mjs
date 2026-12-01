// Explicit opt-in integration check. Creates only uniquely named disposable accounts.
// Run with SUPABASE_SERVICE_ROLE_KEY and the usual Supabase URL/publishable env vars.
import { createClient } from "@supabase/supabase-js";
import { readFile, writeFile, unlink, readdir } from "node:fs/promises";
import { toJSON, fromCrossJSON } from "seroval";
import { createDefaultSerovalPlugins } from "@tanstack/router-core/ssr/client";
import { randomUUID, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
process.loadEnvFile(".env.production.local");
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  (await readFile("/private/tmp/unreel-smoke-service-key", "utf8")).trim();
const url = process.env.SUPABASE_URL,
  pub = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !pub || !key.startsWith("sb_secret_"))
  throw new Error("Missing integration-test credentials");
function client(k) {
  return createClient(url, k, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (h.get("Authorization") === `Bearer ${k}` && k.startsWith("sb_"))
          h.delete("Authorization");
        h.set("apikey", k);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
const admin = client(key),
  anon = client(pub),
  file = ".env.smoke.json";
const mode = process.argv[2];
if (mode === "setup") {
  const accounts = [];
  try {
    for (let i = 0; i < 2; i++) {
      const email = `unreel-smoke-${randomUUID()}@example.invalid`,
        password = randomBytes(24).toString("base64url");
      const result = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (result.error) throw new Error(`Test account creation failed: ${result.error.message}`);
      accounts.push({ id: result.data.user.id, email, password });
      await writeFile(file, JSON.stringify(accounts), { mode: 0o600 });
    }
    console.log("Created 2 isolated smoke-test accounts (no emails sent).");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
} else {
  const accounts = JSON.parse(await readFile(file, "utf8"));
  if (mode === "cleanup") {
    for (const a of accounts) {
      const { data: folders, error } = await admin.storage
        .from("place-media")
        .list(a.id, { limit: 1000 });
      if (error) throw error;
      for (const f of folders ?? []) {
        const prefix = `${a.id}/${f.name}`;
        const { data: files } = await admin.storage
          .from("place-media")
          .list(prefix, { limit: 1000 });
        if (files?.length) {
          const r = await admin.storage
            .from("place-media")
            .remove(files.map((x) => `${prefix}/${x.name}`));
          if (r.error) throw r.error;
        }
      }
      if (!a.deleted) {
        const r = await admin.auth.admin.deleteUser(a.id);
        if (r.error) throw r.error;
      }
    }
    await unlink(file);
    await unlink("/private/tmp/unreel-smoke-service-key").catch(() => {});
    console.log("Removed the disposable accounts, uploaded test files and temporary credentials.");
  } else if (mode === "app") {
    const origin = process.argv[3];
    assert.ok(
      origin && new URL(origin).protocol === "https:",
      "Supply the HTTPS deployment origin",
    );
    const ids = {};
    for (const name of await readdir(".output/server/_ssr")) {
      if (!name.startsWith("account.functions-")) continue;
      const source = await readFile(`.output/server/_ssr/${name}`, "utf8");
      for (const match of source.matchAll(/id: "([a-f0-9]{64})",\s*name: "(\w+)"/g))
        ids[match[2]] = match[1];
    }
    assert.ok(ids.exportAccount && ids.deleteAccount, "Build the matching source first");
    const a = client(pub);
    const login = await a.auth.signInWithPassword(accounts[0]);
    assert.equal(login.error, null);
    const token = login.data.session.access_token;
    async function call(name, data, bearer = token) {
      const response = await fetch(`${origin}/_serverFn/${ids[name]}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-tsr-serverFn": "true",
          origin,
          ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
        },
        body: JSON.stringify(toJSON({ data })),
      });
      const body = await response.json();
      return fromCrossJSON(body, { refs: new Map(), plugins: createDefaultSerovalPlugins() });
    }
    assert.ok((await call("exportAccount", undefined, "")).error, "Anonymous export must fail");
    const exported = await call("exportAccount");
    assert.equal(exported.error, undefined);
    const payload = JSON.parse(exported.result);
    assert.equal(payload.email, accounts[0].email);
    assert.ok(payload.user_places.length >= 1);
    assert.ok(payload.downloads.length >= 1);
    const wrong = await call("deleteAccount", {
      confirmation: "DELETE",
      password: "not-the-password",
    });
    assert.ok(wrong.error, "Deletion must require the current password");
    const removed = await call("deleteAccount", {
      confirmation: "DELETE",
      password: accounts[0].password,
    });
    assert.equal(removed.error, undefined);
    assert.equal(removed.result.ok, true);
    accounts[0].deleted = true;
    await writeFile(file, JSON.stringify(accounts), { mode: 0o600 });
    assert.ok((await call("exportAccount")).error, "Deleted account token must fail immediately");
    for (const table of [
      "user_maps",
      "user_places",
      "user_place_reels",
      "user_place_media",
      "user_home_bases",
      "beta_testers",
    ]) {
      const check = await admin.from(table).select("user_id").eq("user_id", accounts[0].id);
      assert.equal(check.error, null);
      assert.equal(check.data.length, 0, `${table} must be removed`);
    }
    assert.equal((await admin.storage.from("place-media").list(accounts[0].id)).data.length, 0);
    console.log(
      "App checks passed: authenticated export, anonymous rejection, password reauthentication, account/upload deletion, and immediate rejection of the deleted session.",
    );
  } else if (mode === "verify") {
    const a = client(pub),
      b = client(pub);
    assert.equal((await a.auth.signInWithPassword(accounts[0])).error, null);
    assert.equal((await b.auth.signInWithPassword(accounts[1])).error, null);
    const mapA = (await a.from("user_maps").select("*").single()).data;
    const mapB = (await b.from("user_maps").select("*").single()).data;
    assert.ok(mapA?.id && mapB?.id);
    assert.ok(
      (
        await a
          .from("user_places")
          .insert({ user_id: accounts[0].id, map_id: mapB.id, name: "Should fail" })
      ).error,
    );
    const args = {
      p_request_id: randomUUID(),
      p_map_id: mapA.id,
      p_name: "Unreel release test",
      p_address: "Public venue fixture",
      p_lat: 37.7897,
      p_lon: -122.3972,
      p_emoji: "📍",
      p_category: "other",
      p_url: "https://www.youtube.com/watch?v=AbCdEfGhI12",
      p_provider: "youtube",
    };
    const saved = await a.rpc("save_place_with_reel", args);
    assert.equal(saved.error, null);
    assert.ok(saved.data);
    assert.equal((await a.rpc("save_place_with_reel", args)).data, saved.data);
    await a
      .from("user_places")
      .update({ note: "Private integration test note", review: "Private review", visited: true })
      .eq("id", saved.data);
    assert.equal((await b.from("user_places").select("*").eq("id", saved.data)).data.length, 0);
    assert.ok((await anon.from("user_maps").select("*")).error);
    assert.ok((await a.from("reel_lookups").select("*")).error);
    assert.ok((await anon.from("event_sources").select("*")).error);
    const share = await a.rpc("set_map_sharing", { p_enabled: true, p_rotate: false });
    assert.equal(share.error, null);
    const shared = await admin.rpc("read_shared_map", { p_token: share.data.share_id });
    assert.equal(shared.error, null);
    assert.equal(shared.data.places[0].name, args.p_name);
    assert.equal("note" in shared.data.places[0], false);
    assert.equal("review" in shared.data.places[0], false);
    await a.rpc("set_map_sharing", { p_enabled: false, p_rotate: false });
    assert.equal((await admin.rpc("read_shared_map", { p_token: share.data.share_id })).data, null);
    const path = `${accounts[0].id}/${saved.data}/smoke.png`;
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlX0AAAAASUVORK5CYII=",
      "base64",
    );
    const uploaded = await a.storage
      .from("place-media")
      .upload(path, png, { contentType: "image/png" });
    assert.equal(uploaded.error, null);
    assert.ok(
      (
        await a.storage
          .from("place-media")
          .upload(`${accounts[0].id}/${saved.data}/bad.html`, "<html>bad</html>", {
            contentType: "text/html",
          })
      ).error,
    );
    assert.ok((await b.storage.from("place-media").createSignedUrl(path, 60)).error);
    assert.equal((await a.storage.from("place-media").createSignedUrl(path, 60)).error, null);
    const meta = await a
      .from("user_place_media")
      .insert({ user_id: accounts[0].id, place_id: saved.data, path, kind: "image" });
    assert.equal(meta.error, null);
    assert.equal((await a.rpc("reel_quota_status")).error, null);
    assert.equal((await a.rpc("set_contact_consent", { p_consent: false })).error, null);
    console.log(
      "Production checks passed: login, parent ownership, private reads, anonymous denial, cache isolation, source isolation, atomic retry, narrow sharing, revocation, MIME rejection, owner-only uploads and consent.",
    );
  }
}
