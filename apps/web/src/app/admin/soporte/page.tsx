"use client";

import { useState } from "react";
import Link from "@/components/link";
import { FormError, Loading } from "@/components/ui";
import { shortDate, useRpc } from "@/lib/admin";
import { mutate } from "@/lib/social";

type Row = { id: number; at: string; kind: "access" | "security" | "other"; login: string | null; signed_in: boolean; message: string; resolved_at: string | null; total: number };

const KINDS = { access: "No puede entrar", security: "Seguridad", other: "Otra cosa" };
const PAGE = 20;

export default function SupportInbox() {
  const [openOnly, setOpenOnly] = useState(true);
  const [page, setPage] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const { data, error, reload } = useRpc<Row[]>("admin_support", { p_open_only: openOnly, p_limit: PAGE, p_offset: page * PAGE });
  const total = Number(data?.[0]?.total ?? 0);

  return (
    <>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={openOnly} onChange={(e) => { setOpenOnly(e.target.checked); setPage(0); }} /> Solo pendientes
      </label>
      <FormError error={error ?? failed} />
      {!data && !error && <Loading />}
      {data?.length === 0 && <p className="card py-10 text-center text-sm text-muted">No hay mensajes.</p>}
      <ul className="space-y-2">
        {data?.map((r) => (
          <li key={r.id} className="card p-4 text-sm">
            <p className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium">{KINDS[r.kind]} · {r.login ?? "sin usuario"}</span>
              <time className="text-muted" dateTime={r.at}>{shortDate(r.at)}</time>
            </p>
            <p className="text-xs text-muted">{r.signed_in ? "Con sesión iniciada" : "Sin sesión: el usuario no está comprobado"}</p>
            <p className="mt-2 whitespace-pre-wrap break-words">{r.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.kind === "access" && r.login && <Link href={`/admin/recuperar?login=${encodeURIComponent(r.login)}`} className="btn">Recuperar contraseña</Link>}
              {r.resolved_at ? (
                <span className="self-center text-ok">Resuelto</span>
              ) : (
                <button type="button" className="btn btn-primary" onClick={async () => { const err = await mutate("admin_close_support", { p_id: r.id }); setFailed(err); reload(); }}>Marcar como resuelto</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {(total > PAGE || page > 0) && (
        <div className="mt-6 flex items-center justify-end gap-3 text-sm text-muted">
          <span>{total} en total</span>
          <button type="button" className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button>
          <button type="button" className="btn" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      )}
    </>
  );
}
