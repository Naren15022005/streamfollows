"use client";

import { useState } from "react";
import { AdminList } from "@/components/admin/list";
import { useImageUrl } from "@/components/media";
import { FormError } from "@/components/ui";
import { call, shortDate } from "@/lib/admin";

type Row = {
  id: string; reason: string; created_at: string; resolved_at: string | null; community_slug: string; community_name: string;
  reporter_username: string; post_id: string | null; comment_id: string | null; content: string | null;
  author_id: string; author_username: string; content_removed: boolean; total_count: number;
  category: string | null; message_id: string | null; user_id: string | null;
  image_path: string | null;
  dm_id: string | null; context: { from_reported: boolean; body: string; at: string }[] | null;
};

const CATEGORY: Record<string, string> = { spam: "Spam", harassment: "Acoso", sexual: "Contenido sexual", violence: "Violencia", malicious_link: "Enlace malicioso", bots: "Bots", other: "Otro" };
const kind = (r: Row) => (r.dm_id ? "Mensaje directo" : r.comment_id ? "Comentario" : r.message_id ? "Mensaje" : r.post_id ? "Publicación" : "Perfil");

/** Difuminada hasta que quien modera decide verla. */
function ReportedImage({ path }: { path: string }) {
  const url = useImageUrl(path);
  const [shown, setShown] = useState(false);
  if (!url) return null;
  return (
    <button type="button" className="mt-2 block overflow-hidden rounded-xl bg-subtle" aria-pressed={shown} onClick={() => setShown(!shown)}>
      {/* URL firmada y temporal: next/image no aplica. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="Imagen denunciada" className={`h-40 w-56 object-contain ${shown ? "" : "blur-xl"}`} />
      <span className="block py-1 text-xs text-muted">{shown ? "Ocultar" : "Ver imagen"}</span>
    </button>
  );
}

export default function Reports() {
  const [openOnly, setOpenOnly] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function act(r: Row, remove: boolean, reload: () => void) {
    if (remove) {
      if (!confirm("¿Eliminar el contenido reportado?")) return;
      const err = r.dm_id
        ? await call("delete_dm", { p_dm: r.dm_id })
        : r.comment_id
        ? await call("remove_comment", { p_comment: r.comment_id, p_reason: r.reason })
        : r.message_id
          ? await call("remove_message", { p_message: r.message_id })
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
              <button key={String(v)} type="button" aria-pressed={openOnly === v} onClick={() => setOpenOnly(v)} className={`btn rounded-full ${openOnly === v ? "btn-primary" : "text-muted"}`}>
                {v ? "Abiertos" : "Todos"}
              </button>
            ))}
          </div>
        }
      >
        {(rows, reload) => (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id} className="card flex flex-wrap items-start justify-between gap-4 p-4">
                <div className="min-w-0 max-w-2xl">
                  <p className="text-sm font-medium">{CATEGORY[r.category ?? ""] ?? "Reporte"}{r.reason && `: ${r.reason}`}</p>
                  <p className="mt-2 text-sm text-muted">
                    {kind(r)} de @{r.author_username}{r.content ? `: «${r.content}»` : ""}
                  </p>
                  {r.context && r.context.length > 0 && (
                    <ul aria-label="Mensajes anteriores" className="mt-2 space-y-1 rounded-xl bg-subtle p-3 text-xs">
                      {r.context.map((m) => (
                        <li key={m.at} className="break-words">
                          <span className="font-semibold">{m.from_reported ? `@${r.author_username}` : `@${r.reporter_username}`}:</span> {m.body}
                        </li>
                      ))}
                    </ul>
                  )}
                  {r.image_path && <ReportedImage path={r.image_path} />}
                  <p className="mt-2 text-xs text-muted">
                    Reportado por @{r.reporter_username}{r.community_name ? ` en ${r.community_name}` : ""} · {shortDate(r.created_at)}
                    {r.content_removed && " · contenido eliminado"}
                    {r.resolved_at && " · resuelto"}
                  </p>
                </div>
                {!r.resolved_at && (
                  <div className="flex gap-2">
                    <button type="button" className="btn" onClick={() => act(r, false, reload)}>Descartar</button>
                    {!r.content_removed && kind(r) !== "Perfil" && <button type="button" className="btn text-danger" onClick={() => act(r, true, reload)}>Eliminar contenido</button>}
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
