"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminList } from "@/components/admin/list";
import { FormError } from "@/components/ui";
import { call, shortDate } from "@/lib/admin";

type Row = {
  id: string; username: string; display_name: string; email: string; created_at: string;
  last_sign_in_at: string | null; suspended: boolean; posts_count: number; communities_count: number; total_count: number;
};

export default function Users() {
  const [error, setError] = useState<string | null>(null);

  async function toggle(u: Row, reload: () => void) {
    const reason = u.suspended
      ? (confirm(`¿Reactivar a @${u.username}?`) ? "" : null)
      : prompt(`Motivo para suspender a @${u.username}:`);
    if (reason === null) return;
    const err = await call("admin_suspend_user", { p_user: u.id, p_suspended: !u.suspended, p_reason: reason });
    setError(err);
    if (!err) reload();
  }

  return (
    <>
      <FormError error={error} />
      <AdminList<Row> fn="admin_users" searchLabel="Buscar usuario o correo">
        {(rows, reload) => (
          <div className="relative overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Usuario</th><th>Correo</th><th>Alta</th><th>Último acceso</th><th>Publ.</th><th>Comun.</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <Link href={`/u/${u.username}`} className="font-medium hover:underline">{u.display_name || u.username}</Link>
                      <span className="block text-xs text-muted">@{u.username}{u.suspended && <span className="ml-2 text-danger">Suspendido</span>}</span>
                    </td>
                    <td className="text-muted">{u.email}</td>
                    <td>{shortDate(u.created_at)}</td>
                    <td>{shortDate(u.last_sign_in_at)}</td>
                    <td>{u.posts_count}</td>
                    <td>{u.communities_count}</td>
                    <td className="text-right">
                      <button type="button" className={`btn ${u.suspended ? "" : "text-danger"}`} onClick={() => toggle(u, reload)}>
                        {u.suspended ? "Reactivar" : "Suspender"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminList>
    </>
  );
}
