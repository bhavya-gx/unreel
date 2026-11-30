import { verdictMeta, type Verdict } from "@/lib/cali.types";

export function VerdictBadge({ verdict }: { verdict: Verdict | null | undefined }) {
  const v = verdictMeta(verdict);
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold ${v.className}`}>
      {v.label}
    </span>
  );
}

export function BeyondCard({
  emoji,
  title,
  meta,
  consensus,
  note,
  verdict,
}: {
  emoji?: string | null;
  title: string;
  meta?: string | null;
  consensus?: string | null;
  note?: string | null;
  verdict?: Verdict | null;
}) {
  return (
    <article className="flex flex-col rounded-3xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base leading-snug font-semibold text-ink">
          {emoji ? <span className="mr-1.5">{emoji}</span> : null}
          {title}
        </h3>
        <VerdictBadge verdict={verdict} />
      </div>
      {meta && <p className="mt-1.5 text-sm font-medium text-muted-foreground">{meta}</p>}
      {consensus && <p className="mt-2 text-sm leading-relaxed text-ink/80">{consensus}</p>}
      {note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </article>
  );
}

export function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
