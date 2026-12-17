/** Columnas diarias de una sola serie, con valor al pasar o enfocar. */
export function DailyColumns({ label, points, total: caption }: { label: string; points: { day: string; value: number }[]; total?: string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((n, p) => n + p.value, 0);
  const fmt = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00`).toLocaleDateString("es", { day: "numeric", month: "short" });

  return (
    <figure>
      <figcaption className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted">{caption ?? `${total} en 14 días`}</span>
      </figcaption>
      <div className="mt-4 flex h-28 items-end gap-0.5 border-b border-line">
        {points.map((p) => (
          <div key={p.day} tabIndex={0} aria-label={`${fmt(p.day)}: ${p.value}`} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t bg-accent group-hover:opacity-70 group-focus:opacity-70" style={{ height: `${(p.value / max) * 100}%` }} />
            <span className="pointer-events-none absolute -top-2 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-on-ink group-hover:block group-focus:block">
              {fmt(p.day)} · {p.value}
            </span>
          </div>
        ))}
      </div>
      {points.length > 0 && (
        <p className="mt-1.5 flex justify-between text-xs text-muted">
          <span>{fmt(points[0].day)}</span>
          <span>{fmt(points[points.length - 1].day)}</span>
        </p>
      )}
    </figure>
  );
}

export function BarList({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-2"><span className="block h-full rounded-r bg-accent" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="text-right tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}
