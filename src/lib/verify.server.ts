import { supabaseAdmin } from "@/integrations/supabase/client.server";

export interface Issue {
  place_id: number | null;
  name: string;
  field: string;
  problem: string;
}

export interface RunResult {
  id: string;
  kind: string;
  status: string;
  issues_found: number;
  issues_fixed: number;
  details: Issue[];
  created_at: string;
}

const SF = { lat: 37.7749, lon: -122.4194 };

function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// City driving estimate: straight line distance inflated for the SF street grid and hills.
export function estimateDrive(km: number) {
  const road = km * 1.35;
  const mid = 4 + road * 2.6;
  const low = Math.max(3, Math.round(mid * 0.85));
  const high = Math.max(low + 2, Math.round(mid * 1.35));
  return `${low} - ${high} min`;
}

async function logRun(kind: string, issues: Issue[], fixed: number): Promise<RunResult> {
  const { data, error } = await supabaseAdmin
    .from("verification_runs")
    .insert({
      kind,
      status: issues.length === 0 ? "ok" : "issues",
      issues_found: issues.length,
      issues_fixed: fixed,
      details: issues as unknown as never,
    })
    .select("id, kind, status, issues_found, issues_fixed, details, created_at")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, details: (data.details ?? []) as unknown as Issue[] } as RunResult;
}

export async function runConsistencyCheck(): Promise<RunResult> {
  const [{ data: places, error: pErr }, { data: categories, error: cErr }] = await Promise.all([
    supabaseAdmin.from("places").select("*"),
    supabaseAdmin.from("categories").select("key"),
  ]);
  if (pErr) throw new Error(pErr.message);
  if (cErr) throw new Error(cErr.message);

  const catKeys = new Set((categories ?? []).map((c) => c.key));
  const issues: Issue[] = [];
  const seen = new Map<string, number>();

  for (const p of places ?? []) {
    const add = (field: string, problem: string) =>
      issues.push({ place_id: p.id, name: p.name, field, problem });

    if (!catKeys.has(p.cat)) add("cat", `Unknown category "${p.cat}"`);
    if (!p.lat || !p.lon) add("coords", "Missing coordinates");
    else if (haversineKm(p.lat, p.lon, SF.lat, SF.lon) > 60) add("coords", "Coordinates far outside the Bay Area");
    if (!p.addr?.trim()) add("addr", "Missing address");
    if (!p.drive_usf) add("drive_usf", "No drive time from USF");
    if (!p.drive_dia) add("drive_dia", "No drive time from Diamond St");
    if (!p.rating || p.rating === "n/a") add("rating", "No rating on file");
    if (!p.consensus?.trim()) add("consensus", "No review consensus");
    if (!["go", "explore", "confirm"].includes(p.verdict)) add("verdict", `Unexpected verdict "${p.verdict}"`);

    const key = p.name.trim().toLowerCase();
    const prev = seen.get(key);
    if (prev !== undefined) add("name", `Duplicate of place #${prev}`);
    else seen.set(key, p.id);
  }

  const cleanIds = (places ?? []).filter((p) => !issues.some((i) => i.place_id === p.id)).map((p) => p.id);
  if (cleanIds.length) {
    const { error } = await supabaseAdmin
      .from("places")
      .update({ verified_at: new Date().toISOString() })
      .in("id", cleanIds);
    if (error) throw new Error(error.message);
  }

  return logRun("consistency", issues, cleanIds.length);
}

export async function recalcRoutes(): Promise<RunResult> {
  const [{ data: places, error: pErr }, { data: anchors, error: aErr }] = await Promise.all([
    supabaseAdmin.from("places").select("id, name, lat, lon, drive_usf, drive_dia"),
    supabaseAdmin.from("anchors").select("key, lat, lon"),
  ]);
  if (pErr) throw new Error(pErr.message);
  if (aErr) throw new Error(aErr.message);

  const usf = (anchors ?? []).find((a) => a.key === "usf");
  const home = (anchors ?? []).find((a) => a.key !== "usf");
  if (!usf || !home) throw new Error("Both home base anchors are required to recalculate routes.");

  const changes: Issue[] = [];
  const now = new Date().toISOString();

  for (const p of places ?? []) {
    if (!p.lat || !p.lon) continue;
    const nextUsf = estimateDrive(haversineKm(p.lat, p.lon, usf.lat, usf.lon));
    const nextDia = estimateDrive(haversineKm(p.lat, p.lon, home.lat, home.lon));
    if (nextUsf === p.drive_usf && nextDia === p.drive_dia) continue;

    if (nextUsf !== p.drive_usf)
      changes.push({ place_id: p.id, name: p.name, field: "drive_usf", problem: `${p.drive_usf ?? "none"} → ${nextUsf}` });
    if (nextDia !== p.drive_dia)
      changes.push({ place_id: p.id, name: p.name, field: "drive_dia", problem: `${p.drive_dia ?? "none"} → ${nextDia}` });

    const { error } = await supabaseAdmin
      .from("places")
      .update({ drive_usf: nextUsf, drive_dia: nextDia, verified_at: now })
      .eq("id", p.id);
    if (error) throw new Error(error.message);
  }

  return logRun("routes", changes, changes.length);
}

export async function backupJournal(reason: string) {
  const [visits, notes, media] = await Promise.all([
    supabaseAdmin.from("place_visits").select("*"),
    supabaseAdmin.from("place_notes").select("*"),
    supabaseAdmin.from("place_media").select("*"),
  ]);
  const err = [visits, notes, media].find((r) => r.error)?.error;
  if (err) throw new Error(err.message);

  const { data, error } = await supabaseAdmin
    .from("journal_backups")
    .insert({
      reason,
      visit_count: visits.data?.length ?? 0,
      note_count: notes.data?.length ?? 0,
      media_count: media.data?.length ?? 0,
      snapshot: { visits: visits.data ?? [], notes: notes.data ?? [], media: media.data ?? [] },
    })
    .select("id, reason, note_count, media_count, visit_count, created_at")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function restoreLatestBackup() {
  const { data, error } = await supabaseAdmin
    .from("journal_backups")
    .select("id, snapshot, created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("No backup saved yet.");

  const snap = data.snapshot as {
    visits?: Record<string, unknown>[];
    notes?: Record<string, unknown>[];
    media?: Record<string, unknown>[];
  };

  if (snap.visits?.length)
    await supabaseAdmin.from("place_visits").upsert(snap.visits as never[], { onConflict: "place_id" });
  if (snap.notes?.length) await supabaseAdmin.from("place_notes").upsert(snap.notes as never[], { onConflict: "id" });
  if (snap.media?.length) await supabaseAdmin.from("place_media").upsert(snap.media as never[], { onConflict: "id" });

  return {
    id: data.id,
    created_at: data.created_at,
    restored:
      (snap.visits?.length ?? 0) + (snap.notes?.length ?? 0) + (snap.media?.length ?? 0),
  };
}

export async function getVerificationStatus() {
  const [runs, places, backup] = await Promise.all([
    supabaseAdmin
      .from("verification_runs")
      .select("id, kind, status, issues_found, issues_fixed, details, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    supabaseAdmin.from("places").select("verified_at")
      .not("verified_at", "is", null)
      .order("verified_at", { ascending: false })
      .limit(1),
    supabaseAdmin
      .from("journal_backups")
      .select("id, reason, note_count, media_count, visit_count, created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const err = [runs, places, backup].find((r) => r.error)?.error;
  if (err) throw new Error(err.message);

  return {
    lastVerifiedAt: places.data?.[0]?.verified_at ?? null,
    runs: (runs.data ?? []) as unknown as RunResult[],
    lastBackup: backup.data ?? null,
  };
}
