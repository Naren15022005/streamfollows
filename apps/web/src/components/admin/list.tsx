"use client";

import { useState } from "react";
import { useRpc } from "@/lib/admin";
import { FormError, Loading } from "../ui";

export const PAGE = 20;

/** Buscador y paginación comunes a las tablas del panel. */
export function AdminList<T extends { total_count: number }>({
  fn,
  searchLabel,
  extra,
  toolbar,
  children,
}: {
  fn: string;
  searchLabel?: string;
  extra?: Record<string, unknown>;
  toolbar?: React.ReactNode;
  children: (rows: T[], reload: () => void) => React.ReactNode;
}) {
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const { data, error, reload } = useRpc<T[]>(fn, {
    ...(searchLabel ? { p_search: search || null } : {}),
    ...extra,
    p_limit: PAGE,
    p_offset: page * PAGE,
  });
  const total = data?.[0]?.total_count ?? 0;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        {searchLabel ? (
          <form className="flex w-full max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); setPage(0); setSearch(draft.trim()); }}>
            <input type="search" className="field" aria-label={searchLabel} placeholder={searchLabel} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="btn">Buscar</button>
          </form>
        ) : <span />}
        {toolbar}
      </div>
      <FormError error={error} />
      {!data && !error && <Loading />}
      {data && (data.length ? children(data, reload) : <p className="card py-10 text-center text-sm text-muted">Nada que mostrar.</p>)}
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
