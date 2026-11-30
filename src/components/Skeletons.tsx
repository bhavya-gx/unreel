export function MapSkeleton() {
  return (
    <div className="h-full w-full animate-pulse bg-muted" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading map</span>
    </div>
  );
}

export function PlaceListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <ul
      className="mt-3 divide-y divide-border rounded-3xl border border-border bg-card"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <li className="sr-only">Loading places</li>
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex min-h-14 items-center gap-3 px-3 py-2.5 sm:px-4">
          <span className="size-9 shrink-0 animate-pulse rounded-xl bg-muted" />
          <span className="min-w-0 flex-1 space-y-1.5">
            <span className="block h-3.5 w-2/5 animate-pulse rounded bg-muted" />
            <span className="block h-3 w-3/5 animate-pulse rounded bg-muted" />
          </span>
          <span className="h-3 w-10 shrink-0 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Loading</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-3xl border border-border bg-card p-4">
          <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3 w-full animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
