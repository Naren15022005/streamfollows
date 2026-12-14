"use client";

import { FormError, Loading } from "@/components/ui";
import { shortDate, useRpc } from "@/lib/admin";

type Row = { id: number; created_at: string; actor_username: string | null; action: string; target_id: string; reason: string };

const ACTIONS: Record<string, string> = {
  remove_post: "eliminó una publicación",
  remove_comment: "eliminó un comentario",
  set_role: "cambió un rol",
  ban: "expulsó a un miembro",
  suspend_user: "suspendió a un usuario",
  unsuspend_user: "reactivó a un usuario",
  resolve_report: "resolvió un reporte",
  update_community: "editó una comunidad",
};

export default function Activity() {
  const { data, error } = useRpc<Row[]>("admin_activity", { p_limit: 100 });
  if (error) return <FormError error={error} />;
  if (!data) return <Loading />;
  if (!data.length) return <p className="py-10 text-center text-sm text-muted">Sin actividad de moderación todavía.</p>;

  return (
    <ul className="divide-y divide-line">
      {data.map((a) => (
        <li key={a.id} className="flex flex-wrap justify-between gap-2 py-4 text-sm">
          <p>
            <span className="font-medium">@{a.actor_username ?? "sistema"}</span> {ACTIONS[a.action] ?? a.action}
            {a.reason && <span className="text-muted"> · {a.reason}</span>}
          </p>
          <time className="text-muted" dateTime={a.created_at}>{shortDate(a.created_at)}</time>
        </li>
      ))}
    </ul>
  );
}
