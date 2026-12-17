"use client";

import { FormError, Loading } from "@/components/ui";
import { shortDate, useRpc } from "@/lib/admin";

type Row = { id: number; at: string; username: string | null; message: string; path: string | null; detail: string | null };

export default function Errors() {
  const { data, error } = useRpc<Row[]>("admin_errors", { p_limit: 100 });
  if (error) return <FormError error={error} />;
  if (!data) return <Loading />;
  if (!data.length) return <p className="card py-10 text-center text-sm text-muted">Sin errores registrados.</p>;

  return (
    <ul className="space-y-2">
      {data.map((r) => (
        <li key={r.id} className="card p-4 text-sm">
          <p className="break-words font-medium">{r.message}</p>
          <p className="text-muted">{r.path ?? "—"} · @{r.username ?? "?"} · <time dateTime={r.at}>{shortDate(r.at)}</time></p>
          {r.detail && (
            <details className="mt-2">
              <summary className="cursor-pointer text-muted">Detalle</summary>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs">{r.detail}</pre>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}
