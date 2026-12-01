import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { parseReelUrl, safeReelEmbed, safeReelLink } from "../src/lib/reel-url.ts";
const db = new PGlite({ extensions: { pgcrypto } });
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002";
let ma, mb, pa, pb;
async function as(role, uid, sql, params = []) {
  await db.exec(
    `RESET ROLE; SET ROLE ${role}; SELECT set_config('request.jwt.claim.sub','${uid ?? ""}',false);`,
  );
  return db.query(sql, params);
}
async function admin(sql, params = []) {
  await db.exec("RESET ROLE");
  return db.query(sql, params);
}
before(async () => {
  await db.exec(`CREATE EXTENSION pgcrypto; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS; CREATE ROLE supabase_auth_admin;
 CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}',raw_app_meta_data jsonb DEFAULT '{"provider":"google"}',created_at timestamptz DEFAULT now());
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role,supabase_auth_admin;
 CREATE SCHEMA storage; CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 CREATE TABLE storage.objects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),bucket_id text,name text,owner uuid,metadata jsonb);
 CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql AS $$ SELECT (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
 ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY; GRANT USAGE ON SCHEMA storage TO anon,authenticated,service_role; GRANT ALL ON ALL TABLES IN SCHEMA storage TO anon,authenticated,service_role;
 ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
 ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;`);
  for (const file of (await readdir("supabase/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    try {
      await db.exec(await readFile(`supabase/migrations/${file}`, "utf8"));
    } catch (e) {
      throw new Error(`${file}: ${e.message}`);
    }
  }
  await admin("INSERT INTO auth.users(id,email) VALUES ($1,$2),($3,$4)", [
    a,
    "a@example.invalid",
    b,
    "b@example.invalid",
  ]);
  const maps = await admin("SELECT user_id,id FROM user_maps");
  ma = maps.rows.find((x) => x.user_id === a).id;
  mb = maps.rows.find((x) => x.user_id === b).id;
  pa = (
    await as(
      "authenticated",
      a,
      "INSERT INTO user_places(user_id,map_id,name,address,note,review,visited) VALUES($1,$2,'A cafe','Public address','secret note','private review',true) RETURNING id",
      [a, ma],
    )
  ).rows[0].id;
  pb = (
    await as(
      "authenticated",
      b,
      "INSERT INTO user_places(user_id,map_id,name,address) VALUES($1,$2,'B cafe','Another address') RETURNING id",
      [b, mb],
    )
  ).rows[0].id;
});
after(() => db.close());
test("canonical URL identities preserve platform IDs and reject hostile inputs", () => {
  assert.notEqual(
    parseReelUrl("https://youtube.com/watch?v=AbCdEfGhI12").key,
    parseReelUrl("https://youtube.com/watch?v=abCdEfGhI12").key,
  );
  assert.notEqual(
    parseReelUrl("https://youtube.com/watch?v=AbCdEfGhI12").key,
    parseReelUrl("https://youtube.com/watch?v=ZbCdEfGhI12").key,
  );
  assert.equal(
    parseReelUrl("https://youtu.be/AbCdEfGhI12?si=tracking").key,
    parseReelUrl("https://youtube.com/shorts/AbCdEfGhI12").key,
  );
  for (const url of [
    "http://instagram.com/reel/AbCdE12/",
    "https://instagram.com.evil.test/reel/AbCdE12/",
    "https://instagram.com@evil.test/reel/AbCdE12/",
    "https://localhost/",
    "https://127.0.0.1/",
    "javascript:alert(1)",
    "https://youtube.com/watch?v=one",
    "https://instagram.com:444/reel/AbCdE12/",
  ]) {
    assert.throws(() => parseReelUrl(url));
    assert.equal(safeReelEmbed(url), null);
    assert.equal(safeReelLink(url), null);
  }
});
test("users cannot read or attach places, reels or media to another account", async () => {
  assert.equal(
    (await as("authenticated", a, "SELECT * FROM user_places WHERE id=$1", [pb])).rows.length,
    0,
  );
  await assert.rejects(
    as("authenticated", a, "INSERT INTO user_places(user_id,map_id,name) VALUES($1,$2,'attack')", [
      a,
      mb,
    ]),
    /row-level security/,
  );
  await assert.rejects(
    as("authenticated", a, "UPDATE user_places SET map_id=$1 WHERE id=$2", [mb, pa]),
    /row-level security/,
  );
  await assert.rejects(
    as(
      "authenticated",
      a,
      "INSERT INTO user_place_reels(user_id,place_id,url,provider) VALUES($1,$2,'https://www.youtube.com/watch?v=AbCdEfGhI12','youtube')",
      [a, pb],
    ),
    /row-level security/,
  );
  await assert.rejects(
    as("authenticated", a, "INSERT INTO user_place_media(user_id,place_id,path) VALUES($1,$2,$3)", [
      a,
      pb,
      `${a}/${pb}/attack.jpg`,
    ]),
    /row-level security/,
  );
});
test("shared maps cannot be enumerated and omit personal fields; revocation and rotation invalidate old links", async () => {
  const shared = (await as("authenticated", a, "SELECT (public.set_map_sharing(true)).*")).rows[0];
  await assert.rejects(as("anon", null, "SELECT * FROM user_maps"), /permission denied/);
  await assert.rejects(as("anon", null, "SELECT * FROM user_places"), /permission denied/);
  await assert.rejects(
    as("authenticated", b, "SELECT public.read_shared_map($1)", [shared.share_id]),
    /permission denied/,
  );
  const data = (
    await as("service_role", null, "SELECT public.read_shared_map($1) AS map", [shared.share_id])
  ).rows[0].map;
  assert.equal(data.places[0].name, "A cafe");
  for (const key of ["note", "review", "visited", "user_id", "rating", "visited_on"])
    assert.equal(key in data.places[0], false);
  await as("authenticated", a, "SELECT public.set_map_sharing(true,true)");
  assert.equal(
    (await as("service_role", null, "SELECT public.read_shared_map($1) AS map", [shared.share_id]))
      .rows[0].map,
    null,
  );
  const rotated = (await as("authenticated", a, "SELECT share_id FROM user_maps")).rows[0].share_id;
  await as("authenticated", a, "SELECT public.set_map_sharing(false)");
  assert.equal(
    (await as("service_role", null, "SELECT public.read_shared_map($1) AS map", [rotated])).rows[0]
      .map,
    null,
  );
});
test("reel cache and rate budgets are service-only and enforce actor/global caps", async () => {
  for (const sql of [
    "SELECT * FROM reel_lookups",
    "INSERT INTO reel_lookups(url_key,url,result) VALUES('x','x','{}')",
    "INSERT INTO client_errors(message) VALUES('x')",
    "SELECT consume_app_budget('x','actor',2,3,60)",
  ]) {
    await assert.rejects(as("authenticated", a, sql), /permission denied/);
  }
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await as("service_role", null, "SELECT consume_app_budget('test','a',2,3,60) AS v")).rows[0]
        .v.allowed,
      true,
    );
  assert.equal(
    (await as("service_role", null, "SELECT consume_app_budget('test','a',2,3,60) AS v")).rows[0].v
      .allowed,
    false,
  );
  assert.equal(
    (await as("service_role", null, "SELECT consume_app_budget('test','b',2,3,60) AS v")).rows[0].v
      .allowed,
    true,
  );
  assert.equal(
    (await as("service_role", null, "SELECT consume_app_budget('test','c',2,3,60) AS v")).rows[0].v
      .allowed,
    false,
  );
});
test("atomic reel save rolls back on error and idempotent retry returns one place", async () => {
  const args = [
    "10000000-0000-4000-8000-000000000001",
    ma,
    "Saved cafe",
    "Address",
    37,
    -122,
    "📍",
    "food",
    "https://www.youtube.com/watch?v=AbCdEfGhI12",
    "youtube",
  ];
  const sql = "SELECT save_place_with_reel($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS id";
  const first = (await as("authenticated", a, sql, args)).rows[0].id;
  assert.equal((await as("authenticated", a, sql, args)).rows[0].id, first);
  assert.equal(
    (await as("authenticated", a, "SELECT * FROM user_place_reels WHERE place_id=$1", [first])).rows
      .length,
    1,
  );
  const bad = [...args];
  bad[0] = "10000000-0000-4000-8000-000000000002";
  bad[8] = "javascript:alert(1)";
  await assert.rejects(as("authenticated", a, sql, bad), /reel_supported_url/);
  assert.equal(
    (await as("authenticated", a, "SELECT * FROM user_places WHERE save_request_id=$1", [bad[0]]))
      .rows.length,
    0,
  );
});
test("storage rejects cross-parent uploads, overwrite/move, and oversized record fields", async () => {
  await assert.rejects(
    as("authenticated", a, "INSERT INTO storage.objects(bucket_id,name) VALUES('place-media',$1)", [
      `${a}/${pb}/test.jpg`,
    ]),
    /row-level security/,
  );
  await assert.rejects(
    as("authenticated", a, "INSERT INTO storage.objects(bucket_id,name) VALUES('place-media',$1)", [
      `${a}/${pa}/test.jpg`,
    ]),
    /row-level security/,
  );
  // Existing uploads remain readable/removable; fixtures model a pre-beta upload.
  await admin("INSERT INTO storage.objects(bucket_id,name) VALUES('place-media',$1)", [
    `${a}/${pa}/test.jpg`,
  ]);
  assert.equal(
    (
      await as(
        "authenticated",
        a,
        "UPDATE storage.objects SET name=$1 WHERE name=$2 RETURNING id",
        [`${a}/${pb}/moved.jpg`, `${a}/${pa}/test.jpg`],
      )
    ).rows.length,
    0,
  );
  await assert.rejects(
    as("authenticated", a, "UPDATE user_places SET note=$1 WHERE id=$2", ["x".repeat(2001), pa]),
    /place_text_limits/,
  );
  const bucket = (await admin("SELECT * FROM storage.buckets WHERE id='place-media'")).rows[0];
  assert.equal(bucket.public, false);
  assert.equal(bucket.file_size_limit, 10485760);
});
test("daily reel quota and contact consent are per-user, and deletion cleans account rows", async () => {
  for (let i = 0; i < 3; i++)
    assert.equal(
      (await as("authenticated", a, "SELECT consume_reel_lookup() AS v")).rows[0].v.allowed,
      true,
    );
  assert.equal(
    (await as("authenticated", a, "SELECT consume_reel_lookup() AS v")).rows[0].v.allowed,
    false,
  );
  assert.equal(
    (await as("authenticated", a, "SELECT reel_quota_status() AS v")).rows[0].v.remaining,
    0,
  );
  assert.equal(
    (await as("authenticated", b, "SELECT reel_quota_status() AS v")).rows[0].v.remaining,
    3,
  );
  await as("authenticated", a, "SELECT set_contact_consent(true)");
  await as("authenticated", a, "SELECT set_contact_consent(false)");
  assert.equal(
    (await as("authenticated", a, "SELECT consent_contact FROM beta_testers")).rows[0]
      .consent_contact,
    false,
  );
  await assert.rejects(
    as("authenticated", a, "UPDATE beta_testers SET email='evil@example.invalid'"),
    /permission denied/,
  );
  await admin("DELETE FROM auth.users WHERE id=$1", [a]);
  for (const table of [
    "user_maps",
    "user_places",
    "user_place_reels",
    "user_place_media",
    "user_home_bases",
    "beta_testers",
  ])
    assert.equal((await admin(`SELECT * FROM ${table} WHERE user_id=$1`, [a])).rows.length, 0);
  assert.equal((await admin("SELECT * FROM user_maps WHERE user_id=$1", [b])).rows.length, 1);
});

test("public visitors cannot edit ingest sources or read diagnostics", async () => {
  for (const role of ["anon", "authenticated"]) {
    await assert.rejects(as(role, b, "SELECT * FROM event_sources"), /permission denied/);
    await assert.rejects(as(role, b, "SELECT * FROM event_ingest_runs"), /permission denied/);
  }
});

test("new email registrations cannot bypass Google-only signup", async () => {
  await assert.rejects(
    admin(
      'INSERT INTO auth.users(id,email,raw_app_meta_data,raw_user_meta_data) VALUES(gen_random_uuid(),\'blocked@example.invalid\',\'{"provider":"email"}\',\'{"provider":"google"}\')',
    ),
    /Google sign-in/,
  );
});

test("50 public presets match the source dataset and have balanced, credited categories", async () => {
  const source = JSON.parse(await readFile("data/presets.json", "utf8"));
  const { rows } = await as("anon", null, "SELECT * FROM places WHERE featured ORDER BY id");
  assert.equal(rows.length, 50);
  const counts = {};
  for (const place of rows) {
    const expected = source.find((p) => p.id === place.id);
    for (const [key, value] of Object.entries(expected)) {
      const actual =
        place[key] instanceof Date ? place[key].toISOString().slice(0, 10) : place[key];
      assert.equal(actual, value, `${place.name}: ${key}`);
    }
    counts[place.cat] = (counts[place.cat] ?? 0) + 1;
    assert.equal(parseReelUrl(place.source_url).url, place.source_url);
    assert.ok(place.source_creator && place.addr && place.note && place.consensus);
    assert.ok(place.lat > 37.7 && place.lat < 37.84 && place.lon > -122.53 && place.lon < -122.35);
    assert.equal(new URL(place.official_url).protocol, "https:");
    assert.equal(new URL(place.coordinate_source_url).protocol, "https:");
    assert.equal(place.rating, null);
    assert.equal(place.reviews, null);
  }
  assert.deepEqual(counts, {
    food: 8,
    coffee: 8,
    culture: 8,
    activity: 7,
    nature: 7,
    shopping: 6,
    nightlife: 6,
  });
  await assert.rejects(as("anon", null, "SELECT import_starter_pack()"), /permission denied/);
  for (const role of ["anon", "authenticated"]) {
    await assert.rejects(
      as(role, b, "UPDATE places SET name='tampered' WHERE id=1"),
      /permission denied/,
    );
  }
});

test("starter pack imports 50 with sources, repeats safely and preserves personal edits", async () => {
  const uid = "00000000-0000-4000-8000-000000000050";
  await admin("INSERT INTO auth.users(id,email) VALUES ($1,'presets@example.invalid')", [uid]);
  assert.equal((await as("authenticated", uid, "SELECT import_starter_pack() AS n")).rows[0].n, 50);
  assert.equal(
    (await as("authenticated", uid, "SELECT count(*)::int AS n FROM user_places")).rows[0].n,
    50,
  );
  assert.equal(
    (await as("authenticated", uid, "SELECT count(*)::int AS n FROM user_place_reels")).rows[0].n,
    50,
  );
  await as(
    "authenticated",
    uid,
    "UPDATE user_places SET note='My personal note',name='My pizza' WHERE source_place_id=1",
  );
  assert.equal((await as("authenticated", uid, "SELECT import_starter_pack() AS n")).rows[0].n, 0);
  const personal = (
    await as("authenticated", uid, "SELECT name,note FROM user_places WHERE source_place_id=1")
  ).rows[0];
  assert.deepEqual(personal, { name: "My pizza", note: "My personal note" });
  assert.equal(
    (await as("authenticated", uid, "SELECT count(*)::int AS n FROM user_place_reels")).rows[0].n,
    50,
  );
  assert.equal(
    (
      await as("authenticated", b, "SELECT count(*)::int AS n FROM user_places WHERE user_id=$1", [
        uid,
      ])
    ).rows[0].n,
    0,
  );
  assert.equal(
    (
      await as(
        "authenticated",
        uid,
        "SELECT count(*)::int AS n FROM user_places p JOIN places s ON s.id=p.source_place_id WHERE NOT s.featured",
      )
    ).rows[0].n,
    0,
  );
  // Existing partial imports gain only missing presets and the source links.
  const legacyUid = "00000000-0000-4000-8000-000000000051";
  await admin("INSERT INTO auth.users(id,email) VALUES ($1,'legacy-presets@example.invalid')", [
    legacyUid,
  ]);
  await as(
    "authenticated",
    legacyUid,
    "INSERT INTO user_places(user_id,map_id,name,address,note,source_place_id) SELECT $1,id,'Old pizza name','Old address','Keep me',1 FROM user_maps WHERE user_id=$1",
    [legacyUid],
  );
  assert.equal(
    (await as("authenticated", legacyUid, "SELECT import_starter_pack() AS n")).rows[0].n,
    49,
  );
  assert.equal(
    (await as("authenticated", legacyUid, "SELECT note FROM user_places WHERE source_place_id=1"))
      .rows[0].note,
    "Keep me",
  );
  assert.equal(
    (await as("authenticated", legacyUid, "SELECT count(*)::int AS n FROM user_place_reels"))
      .rows[0].n,
    50,
  );
});
