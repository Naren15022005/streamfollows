"use client";

import { useState } from "react";
import { FormError, Loading } from "@/components/ui";
import { call, shortDate, useRpc } from "@/lib/admin";

type Row = { id: string; username: string; display_name: string; email: string; created_at: string; total_count: number };
const PAGE = 50;

export default function Requests() {
  const [page, setPage] = useState(0);
  const { data, error, reload } = useRpc<Row[]>("admin_pending", { p_limit: PAGE, p_offset: page * PAGE });
  const [failure, setFailure] = useState<string | null>(null);
  const total = data?.[0]?.total_count ?? 0;

  async function run(fn: string, args: Record<string, unknown>) {
    setFailure(await call(fn, args));
    reload();
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">Cuentas nuevas a la espera. Rechazar suspende la cuenta.</p>
      <FormError error={error ?? failure} />
      {!data && !error && <Loading />}
      {data?.length === 0 && <p className="card py-10 text-center text-sm text-muted">No hay solicitudes.</p>}
      <ul className="space-y-2">
        {data?.map((u) => (
          <li key={u.id} className="card flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">@{u.username}</p>
              <p className="truncate text-muted">{u.email} · {shortDate(u.created_at)}</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => run("admin_approve_user", { p_user: u.id })}>Aprobar</button>
            <button
              type="button"
              className="btn text-danger"
              onClick={() => confirm(`¿Rechazar a @${u.username}?`) && run("admin_suspend_user", { p_user: u.id, p_suspended: true, p_reason: "Solicitud rechazada" })}
            >
              Rechazar
            </button>
          </li>
        ))}
      </ul>
      {total > PAGE && (
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" className="btn" disabled={!page} onClick={() => setPage(page - 1)}>Anterior</button>
          <button type="button" className="btn" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      )}
    </>
  );
}
