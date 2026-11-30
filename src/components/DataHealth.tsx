import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Database, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { backupMemory, recalculateRoutes, restoreMemory, runDataCheck, verificationStatus } from "@/lib/verify.functions";

const fmt = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "never";

const KIND_LABEL: Record<string, string> = {
  consistency: "Data consistency check",
  routes: "Route recalculation",
};

export function DataHealth() {
  const qc = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const status = useServerFn(verificationStatus);
  const check = useServerFn(runDataCheck);
  const recalc = useServerFn(recalculateRoutes);
  const backup = useServerFn(backupMemory);
  const restore = useServerFn(restoreMemory);

  const { data } = useQuery({ queryKey: ["verification"], queryFn: () => status() });

  const done = (text: string) => {
    setMessage(text);
    void qc.invalidateQueries({ queryKey: ["verification"] });
    void qc.invalidateQueries({ queryKey: ["cali"] });
  };
  const fail = (e: unknown) => setMessage(e instanceof Error ? e.message : "Something went wrong");

  const checkMut = useMutation({
    mutationFn: () => check(),
    onSuccess: (r) =>
      done(
        r.issues_found === 0
          ? `All clear: ${r.issues_fixed} places verified, no issues found.`
          : `${r.issues_found} issue${r.issues_found === 1 ? "" : "s"} found across the data, ${r.issues_fixed} places verified clean.`,
      ),
    onError: fail,
  });
  const recalcMut = useMutation({
    mutationFn: () => recalc(),
    onSuccess: (r) =>
      done(r.issues_fixed === 0 ? "Drive times already up to date." : `Updated ${r.issues_fixed} drive times.`),
    onError: fail,
  });
  const backupMut = useMutation({
    mutationFn: () => backup({ data: { reason: "manual" } }),
    onSuccess: (b) => done(`Backed up ${b.note_count} notes, ${b.media_count} media, ${b.visit_count} visits.`),
    onError: fail,
  });
  const restoreMut = useMutation({
    mutationFn: () => restore(),
    onSuccess: (r) => done(`Restored ${r.restored} records from the backup saved ${fmt(r.created_at)}.`),
    onError: fail,
  });

  const busy = checkMut.isPending || recalcMut.isPending || backupMut.isPending || restoreMut.isPending;
  const btn =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-muted disabled:opacity-40";

  const latest = data?.runs?.[0];

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight text-ink">
          <ShieldCheck className="size-4 text-verdict-go" />
          Data health
        </h2>
        <p className="text-xs text-muted-foreground">
          Last verified: <span className="font-semibold text-ink">{fmt(data?.lastVerifiedAt)}</span>
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => checkMut.mutate()} disabled={busy} className={btn}>
          {checkMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
          Run data check
        </button>
        <button onClick={() => recalcMut.mutate()} disabled={busy} className={btn}>
          {recalcMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          Recalculate routes
        </button>
        <button onClick={() => backupMut.mutate()} disabled={busy} className={btn}>
          {backupMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Database className="size-4" />}
          Back up memory
        </button>
        <button onClick={() => restoreMut.mutate()} disabled={busy} className={btn}>
          {restoreMut.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
          Restore latest
        </button>
      </div>

      {message && (
        <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold text-ink">
          {message}
        </p>
      )}

      <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        Recalculating routes re-estimates every drive time from the two home base pins, so it replaces any hand
        tuned times.
      </p>

      <p className="mt-3 text-xs text-muted-foreground">
        Memory base: {data?.lastBackup
          ? `${data.lastBackup.note_count} notes · ${data.lastBackup.media_count} media · ${data.lastBackup.visit_count} visits, saved ${fmt(data.lastBackup.created_at)}`
          : "no backup saved yet"}
      </p>

      {!!data?.runs?.length && (
        <>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="mt-3 inline-flex min-h-11 items-center text-xs font-semibold text-muted-foreground underline underline-offset-4"
          >
            {open ? "Hide" : "Show"} verification audit log ({data.runs.length})
          </button>
          {open && (
            <ul className="mt-2 divide-y divide-border rounded-2xl bg-muted">
              {data.runs.map((r) => (
                <li key={r.id} className="p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{KIND_LABEL[r.kind] ?? r.kind}</span>
                    <span className="text-[0.7rem] text-muted-foreground">{fmt(r.created_at)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {r.issues_found} found · {r.issues_fixed} {r.kind === "routes" ? "updated" : "verified"}
                  </p>
                  {!!r.details?.length && (
                    <ul className="mt-1.5 space-y-0.5">
                      {r.details.slice(0, 8).map((d, i) => (
                        <li key={i} className="text-[0.7rem] text-muted-foreground">
                          <span className="font-semibold text-ink">{d.name}</span> · {d.field}: {d.problem}
                        </li>
                      ))}
                      {r.details.length > 8 && (
                        <li className="text-[0.7rem] text-muted-foreground">+{r.details.length - 8} more</li>
                      )}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {!latest && <p className="mt-3 text-xs text-muted-foreground">No verification runs logged yet.</p>}
    </section>
  );
}
