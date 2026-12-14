"use client";

import { useState } from "react";
import { AdminList } from "@/components/admin/list";
import { FormError } from "@/components/ui";
import { call, shortDate } from "@/lib/admin";

type Row = {
  id: string; reason: string; created_at: string; resolved_at: string | null; community_slug: string; community_name: string;
  reporter_username: string; post_id: string | null; comment_id: string | null; content: string | null;
  author_id: string; author_username: string; content_removed: boolean; total_count: number;
};

export default function Reports() {
  const [openOnly, setOpenOnly] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function act(r: Row, remove: boolean, reload: () => void) {
    if (remove) {
      if (!confirm("¿Eliminar el contenido reportado?")) return;
      const err = r.comment_id
        ? await call("remove_comment", { p_comment: r.comment_id, p_reason: r.reason })
        : await call("remove_post", { p_post: r.post_id, p_reason: r.reason });
      if (err) return setError(err);
    }
    const err = await call("resolve_report", { p_report: r.id });
    setError(err);
    reload();
  }

  return (
    <>
      <FormError error={error} />
      <AdminList<Row>
        key={String(openOnly)}
        fn="admin_reports"
        extra={{ p_open_only: openOnly }}
        toolbar={
          <div className="flex gap-1">
            {[true, false].map((v) => (
              <button key={String(v)} type="button" aria-pressed={openOnly === v} onClick={() => setOpenOnly(v)} className={`btn ${openOnly === v ? "bg-subtle" : "border-transparent text-muted"}`}>
                {v ? "Abiertos" : "Todos"}
              </button>
            ))}
          </div>
        }
      >
        {(rows, reload) => (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-4 py-5">
                <div className="min-w-0 max-w-2xl">
                  <p className="text-sm font-medium">{r.reason}</p>
                  <p className="mt-2 text-sm text-muted">
                    {r.comment_id ? "Comentario" : "Publicación"} de @{r.author_username}: «{r.content}»
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    Reportado por @{r.reporter_username} en {r.community_name} · {shortDate(r.created_at)}
                    {r.content_removed && " · contenido eliminado"}
                    {r.resolved_at && " · resuelto"}
                  </p>
                </div>
                {!r.resolved_at && (
                  <div className="flex gap-2">
                    <button type="button" className="btn" onClick={() => act(r, false, reload)}>Descartar</button>
                    {!r.content_removed && <button type="button" className="btn text-danger" onClick={() => act(r, true, reload)}>Eliminar contenido</button>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </AdminList>
    </>
  );
}
